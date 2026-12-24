package expo.modules.harpocfeedback

import android.app.assist.AssistStructure
import android.content.Context
import android.graphics.Rect
import android.os.Build
import android.view.View
import android.view.autofill.AutofillId
import java.util.Locale

internal data class FillField(val id: AutofillId, val password: Boolean, val box: Rect? = null)

// Where the boxes are. SITE is a checked browser showing an https address. PAGE is web content
// Harpoc can't vouch for, such as a page inside another app, so nothing is matched or remembered.
internal enum class PlaceKind { APP, SITE, PAGE }
internal data class FillPlace(val kind: PlaceKind, val packageName: String, val host: String? = null)
internal data class SignIn(val fields: List<FillField>, val place: FillPlace, val focused: AutofillId?)
internal class Reading(val signIn: SignIn?, val reason: FillReason)

private data class PageAddress(val scheme: String?, val host: String?)
private class Candidate(val field: LoginFieldMetadata<AutofillId>, val box: Rect, val page: PageAddress?,
  val window: Int, val around: String)

internal fun readSignIn(c: Context, structure: AssistStructure): Reading {
  val component = structure.activityComponent ?: return Reading(null, FillReason.UNREADABLE_SCREEN)
  val pkg = component.packageName
  if (pkg == c.packageName || pkg == "android" || pkg == "com.android.systemui" || pkg == "com.android.settings")
    return Reading(null, FillReason.NO_SIGN_IN_FORM)
  val browser = Browsers.kind(c, pkg)
  if (browser == BrowserKind.COPYCAT) return Reading(null, FillReason.NOT_SAFE)

  val found = mutableListOf<Candidate>()
  fun visit(node: AssistStructure.ViewNode, window: Int, x: Int, y: Int, page: PageAddress?, around: String) {
    if (node.visibility != View.VISIBLE || !node.isEnabled) return
    if (node.importantForAutofill == View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS) return
    val left = x + node.left
    val top = y + node.top
    // The address sits on the web view, never on the boxes, so pass it down.
    val here = when {
      !node.webDomain.isNullOrEmpty() -> PageAddress(if (Build.VERSION.SDK_INT >= 28) node.webScheme else null, node.webDomain)
      page != null -> page
      node.webDomain != null || node.htmlInfo != null || node.className?.contains("WebView", ignoreCase = true) == true ->
        PageAddress(null, null)
      else -> null
    }
    val id = node.autofillId
    if ((here != null || node.importantForAutofill != View.IMPORTANT_FOR_AUTOFILL_NO) && id != null &&
      node.autofillType == View.AUTOFILL_TYPE_TEXT && node.width > 0 && node.height > 0) {
      val attributes = node.htmlInfo?.attributes.orEmpty().associate { it.first to it.second }
      val html = if (here == null) "" else attributes["type"]?.lowercase(Locale.ROOT).orEmpty().ifEmpty { "text" }
      val name = if (here == null) node.idEntry else listOfNotNull(attributes["name"], attributes["id"]).joinToString(" ")
      val label = if (here == null) node.hint else listOfNotNull(attributes["label"], node.hint).firstOrNull { it.isNotBlank() }
      found.add(Candidate(LoginFieldMetadata(id, node.inputType, node.autofillHints?.toList().orEmpty(), name, label,
        node.isFocused, html), Rect(left, top, left + node.width, top + node.height), here, window, around))
    }
    if (node.importantForAutofill == View.IMPORTANT_FOR_AUTOFILL_YES_EXCLUDE_DESCENDANTS) return
    val inside = if (node.childCount > 0 && node.idEntry != null) around + " " + normalized(node.idEntry) else around
    for (child in 0 until node.childCount)
      visit(node.getChildAt(child), window, left - node.scrollX, top - node.scrollY, here, inside)
  }
  for (i in 0 until structure.windowNodeCount) structure.getWindowNodeAt(i).let {
    visit(it.rootViewNode, i, it.left, it.top, null, "") }

  // Browser address bars and menus are never sign-in boxes.
  val usable = if (browser == BrowserKind.NONE) found else found.filter { it.page != null }
  val groups = usable.groupBy { it.window to it.page }.values
  val focused = groups.firstOrNull { group -> group.any { it.field.focused } }
  val activity = component.className.substringAfterLast('.')
  fun match(group: List<Candidate>): List<FillField> {
    // The view ids around a web page describe the app, not the page.
    val screen = if (group.first().page != null) "" else activity + " " + group.joinToString(" ") { it.around }
    val boxes = group.associate { it.field.id to it.box }
    return matchLoginFields(group.map { it.field }, screen).map { (id, password) -> FillField(id, password, boxes[id]) }
  }
  val group = focused ?: groups.singleOrNull { match(it).isNotEmpty() } ?: return Reading(null, FillReason.NO_SIGN_IN_FORM)
  val fields = match(group)
  if (fields.isEmpty()) return Reading(null, FillReason.NO_SIGN_IN_FORM)
  val page = group.first().page
  if (page?.scheme.equals("http", ignoreCase = true)) return Reading(null, FillReason.NOT_SAFE)
  val site = if (browser == BrowserKind.KNOWN && page?.scheme.equals("https", ignoreCase = true)) Browsers.site(c, page?.host) else null
  val place = when {
    page == null -> FillPlace(PlaceKind.APP, pkg)
    site != null -> FillPlace(PlaceKind.SITE, pkg, site)
    else -> FillPlace(PlaceKind.PAGE, pkg)
  }
  return Reading(SignIn(fields, place, group.firstOrNull { it.field.focused }?.field?.id), FillReason.OFFERED)
}

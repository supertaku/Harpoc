package expo.modules.harpocfeedback

import android.app.PendingIntent
import android.app.assist.AssistStructure
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.service.autofill.Dataset
import android.service.autofill.FillRequest
import android.service.autofill.FillResponse
import android.service.autofill.InlinePresentation
import android.service.autofill.SaveInfo
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.View
import android.view.autofill.AutofillId
import android.view.autofill.AutofillManager
import android.view.autofill.AutofillValue
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RemoteViews
import android.widget.ScrollView
import androidx.annotation.RequiresApi
import androidx.autofill.inline.UiVersions
import androidx.autofill.inline.v1.InlineSuggestionUi
import java.util.UUID

// The suggestion carries no login, name or count. It belongs to one app and its boxes, ends after three minutes,
// and each tap on it needs a new lock check and reads the screen again before anything is filled.
@RequiresApi(31)
internal object VaultFill {
  private fun card(c: Context) = RemoteViews(c.packageName, R.layout.harpoc_suggestion)

  @Suppress("RestrictedApi")
  private fun inline(c: Context, request: FillRequest): InlinePresentation? = runCatching {
    val spec = request.inlineSuggestionsRequest?.inlinePresentationSpecs?.firstOrNull() ?: return null
    if (!UiVersions.getVersions(spec.style).contains(UiVersions.INLINE_UI_VERSION_1)) return null
    val about = PendingIntent.getActivity(c, 0, c.packageManager.getLaunchIntentForPackage(c.packageName) ?: Intent(),
      PendingIntent.FLAG_IMMUTABLE)
    val chip = InlineSuggestionUi.newContentBuilder(about).setTitle(c.getString(R.string.harpoc_suggestion))
      .setContentDescription(c.getString(R.string.harpoc_suggestion))
      .setStartIcon(Icon.createWithResource(c, R.drawable.harpoc_pip_head).apply { setTintBlendMode(android.graphics.BlendMode.DST) })
      .build()
    InlinePresentation(chip.slice, spec, false)
  }.getOrNull()

  @Suppress("DEPRECATION")
  fun offer(c: Context, signIn: SignIn, request: FillRequest): FillResponse {
    val fields = signIn.fields
    val approval = Intent(c, VaultFillActivity::class.java).apply {
      data = Uri.parse("harpoc-fill://request/" + UUID.randomUUID())
      putExtra("target", signIn.place.packageName)
      putExtra("deadline", SystemClock.elapsedRealtime() + 180_000L)
      putParcelableArrayListExtra("fields", ArrayList(fields.map { it.id }))
    }
    // Android keeps one suggestion for as long as the screen is open, so it has to work for a second tap as well.
    val sender = PendingIntent.getActivity(c, 0, approval, PendingIntent.FLAG_MUTABLE)
    val dataset = Dataset.Builder(card(c)).setAuthentication(sender.intentSender)
    inline(c, request)?.let(dataset::setInlinePresentation)
    for (field in fields) dataset.setValue(field.id, null)
    return FillResponse.Builder().addDataset(dataset.build()).apply { saving(signIn)?.let(::setSaveInfo) }.build()
  }

  // Saving is only offered where Harpoc can be sure which app or website it is for.
  private fun saving(signIn: SignIn): SaveInfo? {
    if (signIn.place.kind == PlaceKind.PAGE) return null
    val password = signIn.fields.firstOrNull { it.password }?.id
    val identity = signIn.fields.firstOrNull { !it.password }?.id
    // A username-first screen waits for the password on the next one.
    if (password == null) return SaveInfo.Builder(SaveInfo.SAVE_DATA_TYPE_USERNAME, arrayOf(identity!!))
      .setFlags(SaveInfo.FLAG_DELAY_SAVE).build()
    return SaveInfo.Builder(SaveInfo.SAVE_DATA_TYPE_PASSWORD or SaveInfo.SAVE_DATA_TYPE_USERNAME, arrayOf(password))
      .apply { if (identity != null) setOptionalIds(arrayOf(identity)) }
      .setFlags(SaveInfo.FLAG_SAVE_ON_ALL_VIEWS_INVISIBLE).build()
  }

  // Same app with the same certificate, or the same website. Names are never enough.
  fun likely(c: Context, login: SavedLogin, place: FillPlace) = when (place.kind) {
    PlaceKind.APP -> login.apps.any { it.packageName == place.packageName && InstalledApps.matches(c, it) }
    PlaceKind.SITE -> login.sites.any { Browsers.same(c, it, place.host) }
    PlaceKind.PAGE -> false
  }

  fun label(c: Context, place: FillPlace) = when (place.kind) {
    PlaceKind.SITE -> place.host!!
    else -> InstalledApps.label(c, place.packageName)
  }

  fun remember(c: Context, selection: VaultAccess.Selection, id: Int, place: FillPlace) = when (place.kind) {
    PlaceKind.APP -> InstalledApps.target(c, place.packageName)?.let { app ->
      InstalledApps.matches(c, app) && VaultAccess.write(c, selection) { VaultFormat.addApp(it, id, app) } } == true
    PlaceKind.SITE -> VaultAccess.write(c, selection) { VaultFormat.addSite(it, id, place.host!!) }
    PlaceKind.PAGE -> false
  }
}

// What Pip wrote in last, and where. It holds no login, and is forgotten after two minutes.
internal object LastFill {
  private var place: FillPlace? = null
  private var boxes = emptyList<AutofillId>()
  private var id = -1
  private var until = 0L

  @Synchronized fun note(where: FillPlace, fields: List<AutofillId>, login: Int) {
    place = where; boxes = fields; id = login; until = SystemClock.elapsedRealtime() + 120_000L
  }
  // The password page after the username page: still the same person.
  @Synchronized fun here(where: FillPlace) = id.takeIf { place == where && SystemClock.elapsedRealtime() < until }
  // The very same boxes once more: what he wrote wasn't what they wanted.
  @Synchronized fun again(where: FillPlace, fields: List<AutofillId>) = here(where) != null && boxes == fields
}

// Choosing a login, shared by filling and by one-tap sign-in.
@RequiresApi(31)
abstract class LoginPicker : PipScene() {
  internal lateinit var place: FillPlace
  internal var selection: VaultAccess.Selection? = null

  internal val label by lazy { VaultFill.label(this, place) }
  internal abstract fun use(login: SavedLogin)

  // Long enough to read, short enough not to be in the way.
  internal fun signOff() {
    Sounds.play(this, "success")
    if (!motion) return finish()
    speak(getString(R.string.harpoc_written), getString(R.string.harpoc_written_plain), 7L)
    root.postDelayed({ finish() }, 900)
  }

  // Pip says hello at the top, and Android's own lock check opens underneath, so both can be read.
  internal fun check(pose: Pose, line: String, title: String, result: (VaultAccess.Selection?) -> Unit) {
    move(up = true)
    act(pose, line)
    checking = true
    root.postDelayed({
      if (isFinishing || isDestroyed) return@postDelayed
      VaultAccess.select(this, title, ::stranger) { found ->
        checking = false
        if (isFinishing || isDestroyed) found?.close() else result(found)
      }
    }, if (motion) 420 else 0)
  }

  internal fun hello(result: (VaultAccess.Selection?) -> Unit) =
    check(Pose.PEEK, if (place.kind == PlaceKind.PAGE) getString(R.string.harpoc_hello_page) else getString(R.string.harpoc_hello, label),
      getString(R.string.harpoc_fill_title, label), result)

  internal fun begin(): Unit = hello { found ->
    selection = found
    if (found == null) cancelled() else choose()
  }

  // The boxes on this screen, when Android says which ones they are.
  internal open val boxes: List<AutofillId> = emptyList()
  internal open val passwordOnly = false

  // After a phone lock reset, only the master password helps, and that is typed in Harpoc itself.
  internal fun lockChanged(leaving: () -> Unit = {}): Boolean {
    if (!VaultKeys.phoneLockChanged(this)) return false
    act(Pose.OOPS, getString(R.string.harpoc_lock_changed))
    show {
      gap(button(getString(R.string.harpoc_open), honey) {
        leaving()
        packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
        finish()
      })
      gap(quiet(getString(R.string.harpoc_not_now)) { leave() }, 4)
    }
    return true
  }

  private fun cancelled() {
    if (lockChanged()) return
    act(Pose.OOPS, getString(R.string.harpoc_cancelled))
    show {
      gap(button(getString(R.string.harpoc_try_again), honey) { hideCard(); begin() })
      gap(quiet(getString(R.string.harpoc_not_now)) { leave() }, 4)
    }
  }

  private fun choose() {
    val logins = selection!!.logins
    val known = logins.filter { VaultFill.likely(this, it, place) }
    root.postDelayed({ if (alive) { selection?.close(); leave() } }, 85_000)
    // One account here is one login, so there is nothing to ask. The same login saved twice counts as one.
    val one = known.distinctBy { SameLogin.plain(it.identity) to it.password }.singleOrNull()
      ?: LastFill.here(place)?.takeIf { passwordOnly }?.let { last -> known.firstOrNull { it.id == last } }
    val again = LastFill.again(place, boxes)
    when {
      logins.isEmpty() -> {
        act(Pose.SEARCH, getString(R.string.harpoc_none))
        show {
          gap(button(getString(R.string.harpoc_open), honey) {
            packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
            finish()
          })
          gap(quiet(getString(R.string.harpoc_not_now)) { leave() }, 4)
        }
      }
      one != null && !again -> use(one)
      else -> everyone(logins, known, again && known.isNotEmpty())
    }
  }

  private fun everyone(logins: List<SavedLogin>, known: List<SavedLogin>, again: Boolean) {
    if (again) act(Pose.THINK, getString(R.string.harpoc_again))
    else if (known.size > 1) act(Pose.KEY, getString(R.string.harpoc_matches))
    else if (place.kind == PlaceKind.PAGE) act(Pose.SEARCH, getString(R.string.harpoc_page_warning))
    else act(Pose.SEARCH, getString(R.string.harpoc_pick, label))
    // A similar name only moves a login up the list. It is never called a match.
    val others = logins.filter { it !in known }.sortedWith(compareBy({ !alike(it) }, { it.name.lowercase() }))
    show {
      val list = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
      fun fill(query: String) {
        list.removeAllViews()
        val terms = query.lowercase().split(' ').filter { it.isNotBlank() }
        fun hit(login: SavedLogin) = terms.all { it in (listOf(login.name, login.identity) + login.sites + login.apps.map { app -> app.label }).joinToString(" ").lowercase() }
        val first = known.filter(::hit)
        val rest = others.filter(::hit)
        if (first.isNotEmpty()) {
          list.gap(text(getString(R.string.harpoc_heading_match, label), 14f, soft))
          first.forEach { login -> list.gap(loginRow(login, mint) { use(login) }, 7) }
        }
        if (rest.isNotEmpty()) {
          if (first.isNotEmpty()) list.gap(text(getString(R.string.harpoc_heading_all), 14f, soft), 14)
          rest.forEach { login -> list.gap(loginRow(login) { ask(login) }, 7) }
        }
        if (first.isEmpty() && rest.isEmpty()) list.gap(text(getString(R.string.harpoc_no_results), 16f, soft).apply { setPadding(px(6), px(14), px(6), px(14)) })
      }
      if (logins.size > 4) gap(field(getString(R.string.harpoc_search)) { fill(it) })
      fill("")
      gap(CappedScroll(context, px(300)).apply { addView(list); isVerticalScrollBarEnabled = true })
      gap(quiet(getString(R.string.harpoc_not_now)) { leave() }, 4)
    }
  }

  internal fun field(label: String, changed: (String) -> Unit): EditText = PrivateBox(this).apply {
    hint = label
    contentDescription = label
    background = panel(Color.WHITE, 14, 0)
    setTextColor(ink); setHintTextColor(soft); textSize = 16f
    setPadding(px(14), 0, px(14), 0)
    isSingleLine = true
    inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
    // A single line resets the smallest height, so it comes after.
    minHeight = px(52)
    typeface = round
    imeOptions = android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING
    addTextChangedListener(object : TextWatcher {
      override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
      override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
      override fun afterTextChanged(s: Editable) = changed(s.toString())
    })
  }

  // First time together: say exactly where it goes, and let the person decide about next time.
  internal fun ask(login: SavedLogin) {
    val page = place.kind == PlaceKind.PAGE
    act(if (page) Pose.SEARCH else Pose.THINK, if (page) getString(R.string.harpoc_page_warning) else getString(R.string.harpoc_remember, label))
    show {
      gap(loginRow(login) { }.apply { isClickable = false })
      if (!page) gap(button(getString(R.string.harpoc_fill_remember), honey) { remembering = login.id; use(login) })
      gap(button(getString(R.string.harpoc_fill_once), if (page) honey else Color.WHITE) { use(login) })
      gap(quiet(getString(R.string.harpoc_not_now)) { leave() }, 4)
    }
  }

  private fun words(text: String) = text.lowercase().split(Regex("[^\\p{L}\\p{N}]+")).filter { it.length > 2 && it !in plainWords }.toSet()
  private val here by lazy { words(label + " " + place.packageName) }
  internal fun alike(login: SavedLogin) = alike(login.name)
  internal fun alike(name: String) = words(name).any { it in here }

  private var remembering: Int? = null

  // The fill is already prepared when this runs, so a failed save here never spoils it.
  internal fun rememberIfAsked() {
    val held = selection ?: return
    remembering?.let { VaultFill.remember(this, held, it, place) }
    held.close()
    selection = null
  }

  override fun onDestroy() {
    selection?.close()
    selection = null
    super.onDestroy()
  }
}

// Parts of app and website names that say nothing about whose they are.
private val plainWords = setOf("com", "net", "org", "www", "app", "apps", "the", "and", "mobile", "android", "login", "account", "official")

private class CappedScroll(c: Context, private val most: Int) : ScrollView(c) {
  override fun onMeasure(width: Int, height: Int) =
    super.onMeasure(width, MeasureSpec.makeMeasureSpec(most, MeasureSpec.AT_MOST))
}

@RequiresApi(31)
class VaultFillActivity : LoginPicker() {
  private lateinit var signIn: SignIn
  private var deadline = 0L
  private var used = false
  override val boxes get() = signIn.fields.map { it.id }
  override val passwordOnly get() = signIn.fields.all { it.password }

  @Suppress("DEPRECATION")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (isFinishing) return
    val structure = intent.getParcelableExtra<AssistStructure>(AutofillManager.EXTRA_ASSIST_STRUCTURE) ?: return finish()
    val ids = intent.getParcelableArrayListExtra<AutofillId>("fields") ?: return finish()
    val found = readSignIn(this, structure).signIn
    deadline = intent.getLongExtra("deadline", 0L)
    if (found == null || found.place.packageName != intent.getStringExtra("target") ||
      found.fields.map { it.id } != ids) return finish()
    signIn = found
    place = found.place
    // Android makes a fresh suggestion only when the page is opened again.
    if (SystemClock.elapsedRealtime() >= deadline) {
      act(Pose.OOPS, getString(R.string.harpoc_too_old))
      return leave(4200)
    }
    begin()
  }

  override fun use(login: SavedLogin) {
    val held = selection
    if (used || held == null) return
    if (!VaultAccess.current(this, held) || SystemClock.elapsedRealtime() >= deadline) {
      act(Pose.OOPS, getString(R.string.harpoc_changed))
      return leave(2600)
    }
    // Nothing goes in the username box of a login that has none.
    val boxes = signIn.fields.filter { it.password || SameLogin.hasUsername(login.identity) }
    if (boxes.isEmpty()) return act(Pose.THINK, getString(R.string.harpoc_no_username))
    used = true
    LastFill.note(place, this.boxes, login.id)
    val blank = RemoteViews(packageName, R.layout.harpoc_suggestion)
    @Suppress("DEPRECATION") val dataset = Dataset.Builder(blank)
    for (field in boxes) dataset.setValue(field.id, AutofillValue.forText(if (field.password) login.password else login.identity))
    val result = Intent().putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT, dataset.build())
      .putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET, true)
    rememberIfAsked()
    write(boxes.mapNotNull { it.box }) {
      setResult(RESULT_OK, result)
      signOff()
    }
  }
}

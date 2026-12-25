package expo.modules.harpocfeedback

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.service.autofill.AutofillService
import android.service.autofill.FillCallback
import android.service.autofill.FillRequest
import android.service.autofill.SaveCallback
import android.service.autofill.SaveRequest
import android.app.assist.AssistStructure
import android.view.autofill.AutofillId
import android.widget.Toast

class HarpocAutofillService : AutofillService() {
  override fun onFillRequest(request: FillRequest, cancellationSignal: CancellationSignal, callback: FillCallback) {
    if (Build.VERSION.SDK_INT < 31 || !VaultAccess.enabled(this)) return callback.onSuccess(null)
    var reason = FillReason.FAILED
    val response = runCatching {
      if (!VaultAccess.unlocked(this)) { reason = FillReason.PHONE_LOCKED; return@runCatching null }
      val structure = request.fillContexts.lastOrNull()?.structure
      val reading = if (structure == null) Reading(null, FillReason.UNREADABLE_SCREEN) else readSignIn(this, structure)
      val signIn = reading.signIn ?: run { reason = reading.reason; return@runCatching null }
      if (!VaultStore.exists(this)) { reason = FillReason.NOTHING_SAVED; return@runCatching null }
      VaultFill.offer(this, signIn, request).also { reason = FillReason.OFFERED }
    }.onFailure { reason = FillReason.FAILED }.getOrNull()
    if (cancellationSignal.isCanceled) return callback.onSuccess(null)
    runCatching { FillCheck.record(this, reason) }
    callback.onSuccess(response)
  }

  // Android has already asked "Save to Harpoc?". Nothing is written until the person passes the
  // lock check and says yes on Harpoc's own screen.
  override fun onSaveRequest(saved: SaveRequest, callback: SaveCallback) {
    if (Build.VERSION.SDK_INT < 31 || !VaultAccess.enabled(this) || !VaultAccess.unlocked(this) || !VaultStore.exists(this))
      return callback.onSuccess()
    var request = ""
    val sender = runCatching {
      var place: FillPlace? = null
      var identity = ""
      var password = ""
      // A username screen followed by a password screen arrives as two steps of the same place.
      for (context in saved.fillContexts) {
        val signIn = readSignIn(this, context.structure).signIn ?: continue
        if (signIn.place.kind == PlaceKind.PAGE) continue
        if (signIn.place != place) { identity = ""; password = "" }
        place = signIn.place
        for (field in signIn.fields) typed(context.structure, field.id)?.let { if (field.password) password = it else identity = it }
      }
      val where = place
      if (where == null || password.isBlank() || password.length > 4096 || identity.length > 320) return@runCatching null
      request = PendingLogin.hold(where, identity.trim(), password)
      val open = PendingLogin.screen(this, request)
      PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_ONE_SHOT or PendingIntent.FLAG_IMMUTABLE).intentSender
    }.getOrNull()
    if (sender == null) return callback.onSuccess()
    callback.onSuccess(sender)
    // Early Android 14 won't open the save screen over newer apps. It waits two minutes inside Harpoc instead.
    Handler(Looper.getMainLooper()).postDelayed({
      if (PendingLogin.waiting() == request) PendingLogin.front?.invoke() ?: Toast.makeText(this, R.string.harpoc_save_waiting, Toast.LENGTH_LONG).show()
    }, 1_500L)
  }

  private fun typed(structure: AssistStructure, id: AutofillId): String? {
    fun look(node: AssistStructure.ViewNode): String? {
      if (node.autofillId == id) return node.autofillValue?.takeIf { it.isText }?.textValue?.toString() ?: node.text?.toString()
      for (i in 0 until node.childCount) look(node.getChildAt(i))?.let { return it }
      return null
    }
    return (0 until structure.windowNodeCount).firstNotNullOfOrNull { look(structure.getWindowNodeAt(it).rootViewNode) }
      ?.takeIf { it.isNotEmpty() }
  }
}

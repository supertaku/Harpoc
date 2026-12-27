package expo.modules.harpocfeedback

import android.content.Intent
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise

class HarpocFeedbackModule : Module() {
  private val context get() = appContext.reactContext

  private fun open(vararg intents: Intent): Boolean = intents.any { intent ->
    runCatching { requireNotNull(context).startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true }.getOrDefault(false) }

  // Typed in another app moments ago, still waiting for a yes.
  private fun offerWaiting(a: android.app.Activity) {
    if (a.isFinishing || a.isDestroyed) return
    PendingLogin.waiting()?.let { VaultAccess.errand(true); a.startActivity(PendingLogin.screen(a, it).putExtra("home", true)) }
  }

  override fun definition() = ModuleDefinition {
    Name("HarpocFeedback")
    OnCreate { context?.let { Sounds.prepare(it.applicationContext) } }
    // Someone the phone doesn't know touched the sensor. Only the count travels.
    // And a copied password left the clipboard by itself.
    Events("stranger", "dropped")
    Function("play") { name: String -> context?.let { Sounds.play(it, name) }; Unit }
    Function("lastFillCheck") { appContext.reactContext?.let { FillCheck.last(it) } }
    Function("vaultMode") {
      val c = context
      when {
        c == null -> "unsupported"
        !VaultAccess.enabled(c) -> "off"
        VaultStore.exists(c) -> "open"
        else -> "create"
      }
    }
    AsyncFunction("openVault") { setup: Boolean, recovery: Boolean, promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.enabled(a)) promise.resolve(null)
      else a.runOnUiThread {
        VaultKeys.open(a, setup, recovery, stranger = { sendEvent("stranger", mapOf("misses" to it)) }) { result ->
          if (result == null) promise.resolve(mapOf("problem" to VaultKeys.problem, "misses" to VaultKeys.misses))
          else {
            promise.resolve(mapOf("token" to VaultAccess.start(a, result), "payload" to result.payload, "misses" to VaultKeys.misses))
            // Let the town appear first.
            if (recovery) a.window.decorView.postDelayed({ if (!VaultKeys.phoneLockChanged(a)) offerWaiting(a) }, 1200)
          }
        }
      }
    }
    // A new Harpoc, filled from a backup before anything else exists.
    AsyncFunction("restoreVault") { promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.enabled(a) || VaultStore.exists(a)) promise.resolve(mapOf("problem" to "failed"))
      else a.runOnUiThread { Backups.open(a, null) { answer -> promise.resolve(if ("token" in answer) answer else mapOf("problem" to answer["result"])) } }
    }
    Function("saveVault") { token: String, payload: String ->
      context?.let { VaultAccess.save(it, token, payload) } ?: "failed"
    }
    Function("vaultChanged") { token: String -> VaultAccess.changed(token) }
    Function("reloadVault") { token: String -> context?.let { VaultAccess.reload(it, token) } }
    Function("vaultActive") { token: String -> VaultAccess.active(token) }
    Function("closeVault") { token: String -> VaultAccess.close(token) }
    Function("listAutofillApps") {
      runCatching { InstalledApps.list(requireNotNull(context)).map {
        mapOf("packageName" to it.packageName, "label" to it.label, "signers" to it.signers) } }.getOrDefault(emptyList())
    }
    Function("readSite") { address: String -> runCatching { Browsers.typed(requireNotNull(context), address) }.getOrNull() }
    Function("copyText") { value: String, secret: Boolean -> context?.let { Clipboard.copy(it, value, secret) { sendEvent("dropped", mapOf("gone" to true)) } } ?: false }
    Function("pasteText") { context?.let { Clipboard.paste(it) } }
    Function("forgetCopied") { context?.let { Clipboard.forget(it) } ?: false }
    Function("hearing") { context?.let { Sounds.hearing(it) } }
    Function("makePassword") { length: Int, symbols: Boolean -> PasswordMaker.make(length, symbols) }

    AsyncFunction("saveBackup") { token: String, promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.active(token)) promise.resolve("failed")
      else a.runOnUiThread { Backups.save(a, token) { promise.resolve(it) } }
    }
    AsyncFunction("openBackup") { token: String, chosen: Boolean, promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.active(token)) promise.resolve(mapOf("result" to "failed"))
      else a.runOnUiThread {
        val file = if (chosen) PasswordFiles.handOver(token) else null
        if (chosen && file == null) promise.resolve(mapOf("result" to "failed")) else Backups.open(a, token, file) { promise.resolve(it) }
      }
    }
    Function("useBackup") { token: String -> context?.let { Backups.use(it, token) } ?: false }
    Function("backupInfo") { context?.let { Backups.info(it) } }
    AsyncFunction("changeMaster") { promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.enabled(a)) promise.resolve(false)
      else a.runOnUiThread {
        VaultAccess.errand(true)
        VaultKeys.changeMaster(a) { VaultAccess.errand(false); promise.resolve(it) }
      }
    }
    AsyncFunction("openPasswordFile") { token: String, promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.active(token)) promise.resolve(mapOf("result" to "failed"))
      else a.runOnUiThread { PasswordFiles.open(a, token) { promise.resolve(it) } }
    }
    Function("deletePasswordFile") { token: String -> appContext.currentActivity?.let { PasswordFiles.delete(it, token) } ?: false }
    AsyncFunction("takeOut") { token: String, promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.active(token)) promise.resolve("failed")
      else a.runOnUiThread { PasswordFiles.takeOut(a, token) { promise.resolve(it) } }
    }
    AsyncFunction("practise") { token: String, promise: Promise ->
      val a = appContext.currentActivity
      if (a == null || !VaultAccess.active(token)) promise.resolve("failed")
      else a.runOnUiThread { PasswordFiles.askMaster(a, token, MasterPasswordDialog.Kind.PRACTICE) { promise.resolve(it) } }
    }
    AsyncFunction("printSheet") { promise: Promise ->
      val a = appContext.currentActivity
      if (a == null) promise.resolve(false) else a.runOnUiThread { promise.resolve(ReminderSheet.print(a)) }
    }
    // For problem reports. Only the versions and the phone model.
    Function("aboutPhone") {
      val version = context?.let { it.packageManager.getPackageInfo(it.packageName, 0).versionName }
      "Harpoc $version, Android ${Build.VERSION.RELEASE}, ${Build.MANUFACTURER} ${Build.MODEL}"
    }
    Function("installedAt") { (context?.let { it.packageManager.getPackageInfo(it.packageName, 0).firstInstallTime } ?: 0L).toDouble() }
    Function("awayLimit") { (context?.let { VaultAccess.awayLimit(it) } ?: 300_000L).toDouble() }
    Function("errand") { on: Boolean -> VaultAccess.errand(on) }
    OnActivityResult { activity, payload ->
      val file = payload.data?.data.takeIf { payload.resultCode == android.app.Activity.RESULT_OK }
      when (payload.requestCode) {
        Backups.SAVE, Backups.OPEN -> Backups.result(activity, payload.requestCode, file)
        PasswordFiles.SAVE, PasswordFiles.OPEN -> PasswordFiles.result(activity, payload.requestCode, file)
      }
    }

    // What still needs doing before filling works. Fixed answers only.
    Function("fillSetup") { (appContext.currentActivity ?: context)?.let { FillSetup.read(it) } ?: emptyMap<String, Any>() }
    Function("phoneLockChanged") { context?.let { VaultKeys.phoneLockChanged(it) } ?: false }
    Function("openSetup") { step: String -> context?.let { VaultAccess.errand(true); open(*FillSetup.screens(it, step)) } ?: false }
    OnActivityEntersBackground {
      PendingLogin.front = null
      context?.let { VaultAccess.background(it, true) }
    }
    OnActivityEntersForeground {
      context?.let { VaultAccess.background(it, false) }
      // Keep the last visible login out of the task switcher during the return window.
      appContext.currentActivity?.let { activity ->
        activity.runOnUiThread {
          activity.volumeControlStream = android.media.AudioManager.STREAM_MUSIC
          // After a phone lock reset the master password comes first, or the two screens would go in circles.
          val offer = { if (!VaultKeys.phoneLockChanged(activity)) offerWaiting(activity) }
          PendingLogin.front = offer
          offer()
          if (VaultAccess.enabled(activity)) VaultKeys.secure(activity)
          if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(false)
          else activity.window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        }
      }
    }
    OnActivityDestroys {
      PendingLogin.front = null
      VaultAccess.close()
    }
    OnDestroy {
      VaultAccess.close()
      Sounds.release()
    }
  }
}

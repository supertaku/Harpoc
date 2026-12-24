package expo.modules.harpocfeedback

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.view.autofill.AutofillManager

// Reads the switches a person has to turn on. Harpoc only opens the right page, never flips them.
internal object FillSetup {
  private const val CHROME = "com.android.chrome"

  // Chrome 135 and later let another app fill only after its own switch is on.
  private fun chrome(c: Context): String {
    if (runCatching { c.packageManager.getPackageInfo(CHROME, 0) }.isFailure) return "missing"
    val state = runCatching {
      c.contentResolver.query(Uri.parse("content://$CHROME.AutofillThirdPartyModeContentProvider/autofill_third_party_mode"),
        arrayOf("autofill_third_party_state"), null, null, null)?.use {
        if (it.moveToFirst()) it.getInt(it.getColumnIndexOrThrow("autofill_third_party_state")) else null }
    }.getOrNull()
    return when (state) { null -> "unknown"; 0 -> "off"; else -> "on" }
  }

  // After a phone restart or an update, Android answers "no" here until some app has asked for filling.
  // isEnabled makes Android load the chosen service first. It only works with a screen as its context.
  private fun chosen(c: Context) = c.getSystemService(AutofillManager::class.java)?.let {
    it.isEnabled
    it.hasEnabledAutofillServices()
  } == true

  fun read(c: Context): Map<String, Any> = mapOf(
    "phoneLock" to VaultKeys.phoneLocked(c),
    "chosen" to chosen(c),
    "chrome" to chrome(c),
    "tested" to (FillCheck.last(c)?.get("reason") == FillReason.OFFERED.name),
  )

  fun screens(c: Context, step: String): Array<Intent> {
    val own = Uri.parse("package:${c.packageName}")
    return when (step) {
      "phoneLock" -> arrayOf(Intent(android.app.admin.DevicePolicyManager.ACTION_SET_NEW_PASSWORD), Intent(Settings.ACTION_SECURITY_SETTINGS))
      "chosen" -> arrayOf(Intent(Settings.ACTION_REQUEST_SET_AUTOFILL_SERVICE, own)) +
        if (Build.VERSION.SDK_INT >= 34) arrayOf(Intent(Settings.ACTION_CREDENTIAL_PROVIDER, own)) else emptyArray()
      "chrome" -> arrayOf(
        Intent(Intent.ACTION_APPLICATION_PREFERENCES).addCategory(Intent.CATEGORY_DEFAULT)
          .addCategory(Intent.CATEGORY_APP_BROWSER).addCategory(Intent.CATEGORY_PREFERENCE).setPackage(CHROME))
      else -> emptyArray()
    }
  }
}

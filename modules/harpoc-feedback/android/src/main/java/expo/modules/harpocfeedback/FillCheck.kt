package expo.modules.harpocfeedback

import android.content.Context
import android.util.Log

// Why the last sign-in screen did or didn't get a suggestion. Fixed codes only.
// Never add an app name, website, field text, username or password here.
internal enum class FillReason {
  OFFERED,
  PHONE_LOCKED,
  UNREADABLE_SCREEN,
  NOTHING_SAVED,
  NO_SIGN_IN_FORM,
  NOT_SAFE,
  FAILED,
}

internal object FillCheck {
  private const val FILE = "fill-check"

  fun record(c: Context, reason: FillReason) {
    c.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit()
      .putString("reason", reason.name)
      .putLong("time", System.currentTimeMillis())
      .apply()
    // Only the separate test build, which holds made-up logins, writes to the system log.
    if (VaultAccess.lab(c)) Log.i("HarpocFillCheck", reason.name)
  }

  fun last(c: Context): Map<String, Any>? {
    val saved = c.getSharedPreferences(FILE, Context.MODE_PRIVATE)
    val reason = saved.getString("reason", null) ?: return null
    return mapOf("reason" to reason, "time" to saved.getLong("time", 0L).toDouble())
  }
}

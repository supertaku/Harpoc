package expo.modules.harpocfeedback

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri

// COPYCAT carries a known browser's name without its certificate.
internal enum class BrowserKind { NONE, KNOWN, OTHER, COPYCAT }

// Only these browsers are believed when they say which website is open. Certificates come from
// Google's public list, https://www.gstatic.com/gpm-passkeys-privileged-apps/apps.json (2026-12-24).
internal object Browsers {
  private val known = mapOf(
    "com.android.chrome" to setOf("f0fd6c5b410f25cb25c3b53346c8972fae30f8ee7411df910480ad6b2d60db83"),
    "com.chrome.beta" to setOf("da633d34b69e63ae2103b49d53ce052fc5f7f3c53aab94fdc2a208bdfd14249c",
      "3d7a1223019aa39d9ea0e3436ab7c0896bfb4fb679f4de5fe7c23f326c8f994a"),
    "com.brave.browser" to setOf("9c2db70513515fdbfbbc585b3edf3d7123d4dc67c94ffd306361c1d79bbf18ac"),
    "com.microsoft.emmx" to setOf("01e1999710a82c2749b4d50c445dc85d670b6136089d0a766a73827c82a1eac9"),
    "org.mozilla.firefox" to setOf("a78b62a5165b4494b2fead9e76a280d22d937fee6251aece599446b2ea319b04"),
    "com.opera.browser" to setOf("5d6afbf87f652af04647ada0df634cf22370900b164b09d50bd23aa2cb5285b8"),
    "com.sec.android.app.sbrowser" to setOf("34df0e7a9f1cf1892e45c056b4973cd81ccf148a4050d11aea4ac5a65f900a42"),
    "com.duckduckgo.mobile.android" to setOf("bb7bb31c573c46a1da7fc5c528a6acf432108456feec50810c7f33694eb3d2d4"),
    "com.vivaldi.browser" to setOf("e8a78544655ba8c09817f732768f5689b1662ec4b2bc5a0bc0ec138d33ca3d1e"),
  )
  @Volatile private var rules: SiteRules? = null

  private fun installed(pm: PackageManager): Set<String> = pm.queryIntentActivities(
    Intent(Intent.ACTION_VIEW, Uri.parse("https://harpoc-browser-check.invalid")).addCategory(Intent.CATEGORY_BROWSABLE),
    PackageManager.MATCH_ALL
  ).map { it.activityInfo.packageName }.toSet() + known.keys

  fun packages(c: Context) = installed(c.packageManager)

  fun kind(c: Context, pkg: String): BrowserKind {
    val expected = known[pkg]
    if (expected != null) return if (InstalledApps.signers(c.packageManager, pkg) in expected) BrowserKind.KNOWN else BrowserKind.COPYCAT
    return if (pkg in installed(c.packageManager)) BrowserKind.OTHER else BrowserKind.NONE
  }

  private fun rules(c: Context) = rules ?: synchronized(this) {
    rules ?: c.resources.openRawResource(R.raw.harpoc_domain_rules).bufferedReader().useLines { SiteRules(it) }.also { rules = it }
  }
  fun site(c: Context, host: String?): String? = rules(c).site(host)
  fun typed(c: Context, address: String): String? = rules(c).typed(address)
  fun same(c: Context, first: String?, second: String?): Boolean = rules(c).same(first, second)
}

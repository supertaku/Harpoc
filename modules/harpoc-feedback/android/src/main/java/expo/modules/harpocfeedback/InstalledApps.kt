package expo.modules.harpocfeedback

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import java.security.MessageDigest

internal object InstalledApps {
  @Suppress("DEPRECATION")
  fun signers(pm: PackageManager, packageName: String): String? = runCatching {
    val signatures = if (Build.VERSION.SDK_INT >= 28) {
      pm.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES)
        .signingInfo?.apkContentsSigners
    } else {
      pm.getPackageInfo(packageName, PackageManager.GET_SIGNATURES).signatures
    }
    signatures?.takeIf { it.isNotEmpty() }?.map {
      MessageDigest.getInstance("SHA-256").digest(it.toByteArray())
        .joinToString("") { byte -> "%02x".format(byte.toInt() and 0xff) }
    }?.sorted()?.joinToString(",")
  }.getOrNull()

  // Browsers show many people's websites, so they are never an app a login can belong to.
  fun list(c: Context): List<AppTarget> {
    val pm = c.packageManager
    val excluded = Browsers.packages(c) + c.packageName
    return pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
      .map { it.activityInfo.packageName }.distinct().filter { it !in excluded }
      .mapNotNull { target(c, it) }.sortedBy { it.label.lowercase() }
  }

  fun target(c: Context, pkg: String): AppTarget? = runCatching {
    val pm = c.packageManager
    val signers = signers(pm, pkg) ?: return null
    AppTarget(pkg, label(c, pkg), signers)
  }.getOrNull()

  fun label(c: Context, pkg: String): String = runCatching {
    val pm = c.packageManager
    pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString().trim()
  }.getOrNull()?.takeIf { it.isNotEmpty() } ?: pkg

  fun matches(c: Context, target: AppTarget): Boolean = target.packageName != c.packageName &&
    target.packageName !in Browsers.packages(c) && signers(c.packageManager, target.packageName) == target.signers
}

package expo.modules.harpocfeedback

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.autofill.AutofillId
import java.security.MessageDigest
import java.util.UUID

internal data class AppTarget(val packageName: String, val label: String, val signers: String)
internal data class FillField(val id: AutofillId, val password: Boolean)
internal data class BoundLogin(val target: AppTarget, val resident: String, val identity: String, val password: String, val portrait: String)
internal data class FillPrompt(val token: String, val loginId: Int, val target: AppTarget, val field: FillField,
  val resident: String, val identity: String, val portrait: String, val expires: Long)

internal object InstalledAutofillApps {
  private fun browsers(pm: PackageManager): Set<String> = pm.queryIntentActivities(
    Intent(Intent.ACTION_VIEW, Uri.parse("https://harpoc-browser-check.invalid")).addCategory(Intent.CATEGORY_BROWSABLE),
    PackageManager.MATCH_DEFAULT_ONLY
  ).map { it.activityInfo.packageName }.toSet()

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

  fun list(context: Context): List<AppTarget> {
    val pm = context.packageManager
    val excluded = browsers(pm) + context.packageName
    return pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
      .filter { it.activityInfo.packageName !in excluded }
      .distinctBy { it.activityInfo.packageName }
      .mapNotNull {
        val packageName = it.activityInfo.packageName
        val signers = signers(pm, packageName) ?: return@mapNotNull null
        AppTarget(packageName, it.loadLabel(pm).toString(), signers)
      }.sortedBy { it.label.lowercase() }
  }

  fun matches(context: Context, target: AppTarget): Boolean =
    target.packageName != context.packageName &&
      target.packageName !in browsers(context.packageManager) &&
      signers(context.packageManager, target.packageName) == target.signers
}

// Vault-facing bridge shared by the Expo module, AutofillService and authentication activity.
// All data is session-only; the system receives actual values only after explicit approval.
internal object AutofillSession {
  private const val BACKGROUND_LIMIT_MS = 300_000L
  private const val PROMPT_LIMIT_MS = 60_000L
  private val handler = Handler(Looper.getMainLooper())
  private val expiry = Runnable { expireIfNeeded() }
  private var session: String? = null
  private var expires = Long.MAX_VALUE
  private val logins = mutableMapOf<Int, BoundLogin>()
  private val prompts = mutableMapOf<String, FillPrompt>()

  @Synchronized fun begin(): String {
    clear()
    return UUID.randomUUID().toString().also { session = it }
  }

  @Synchronized fun clear() {
    session = null
    logins.clear()
    prompts.clear()
    expires = Long.MAX_VALUE
    handler.removeCallbacks(expiry)
  }

  @Synchronized fun end(token: String) {
    if (session == token) clear()
  }

  @Synchronized private fun expireIfNeeded() {
    if (SystemClock.elapsedRealtime() >= expires) clear()
  }

  @Synchronized fun background(value: Boolean) {
    expireIfNeeded()
    if (session == null) return
    if (value) {
      if (expires != Long.MAX_VALUE) return
      expires = SystemClock.elapsedRealtime() + BACKGROUND_LIMIT_MS
      handler.postDelayed(expiry, BACKGROUND_LIMIT_MS)
    } else {
      expires = Long.MAX_VALUE
      handler.removeCallbacks(expiry)
    }
  }

  @Synchronized fun background(token: String, value: Boolean) {
    if (session == token) background(value)
  }

  @Synchronized fun bind(context: Context, token: String, id: Int, packageName: String, signers: String,
    resident: String, identity: String, password: String, portrait: String): Boolean {
    expireIfNeeded()
    if (session != token) return false
    val target = InstalledAutofillApps.list(context).firstOrNull {
      it.packageName == packageName && it.signers == signers
    } ?: return false
    if (resident.isBlank() || identity.isBlank() || password.isBlank()) return false
    unbind(token, id)
    logins[id] = BoundLogin(target, resident, identity, password, portrait.takeIf { it.length <= 100000 } ?: "")
    return true
  }

  @Synchronized fun unbind(token: String, id: Int) {
    if (session != token) return
    logins.remove(id)
    prompts.entries.removeAll { it.value.loginId == id }
  }

  @Synchronized fun offers(context: Context, packageName: String, field: FillField): List<FillPrompt> {
    expireIfNeeded()
    val now = SystemClock.elapsedRealtime()
    prompts.entries.removeAll { it.value.expires <= now }
    if (session == null) return emptyList()
    return logins.filter { (_, login) ->
      login.target.packageName == packageName && InstalledAutofillApps.matches(context, login.target)
    }.map { (id, login) ->
      FillPrompt(UUID.randomUUID().toString(), id, login.target, field, login.resident,
        login.identity, login.portrait, minOf(expires, now + PROMPT_LIMIT_MS)).also { prompts[it.token] = it }
    }
  }

  @Synchronized fun prompt(context: Context, token: String): FillPrompt? {
    expireIfNeeded()
    val prompt = prompts[token] ?: return null
    if (prompt.expires <= SystemClock.elapsedRealtime() ||
      logins[prompt.loginId]?.target != prompt.target ||
      !InstalledAutofillApps.matches(context, prompt.target)) {
      prompts.remove(token)
      return null
    }
    return prompt
  }

  @Synchronized fun discard(token: String) {
    prompts.remove(token)
  }

  @Synchronized fun approve(context: Context, token: String, field: FillField,
    packageName: String): String? {
    val prompt = prompt(context, token)
    prompts.remove(token)
    if (prompt == null || prompt.field != field || prompt.target.packageName != packageName) return null
    val login = logins[prompt.loginId] ?: return null
    return if (field.password) login.password else login.identity
  }
}

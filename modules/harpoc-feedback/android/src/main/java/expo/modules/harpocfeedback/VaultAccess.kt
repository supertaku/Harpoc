package expo.modules.harpocfeedback

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import java.util.UUID
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import org.json.JSONObject

internal object VaultAccess {
  private var token: String? = null
  private var key: ByteArray? = null
  private var deadline = Long.MAX_VALUE
  private val handler = Handler(Looper.getMainLooper())
  private val expiry = Runnable { expire() }
  private var revision = 0L
  private const val INDEX_KEY = "harpoc.index.v1"

  // Only the Android identities using the verified native build path.
  // Never import entries or trust settings from the public-code preview.
  fun enabled(c: Context) = Build.VERSION.SDK_INT >= 31 && (
    c.packageName == "com.harpoc.app.uievaluation.vaulttest" ||
    c.packageName == "com.harpoc.app.uievaluation"
  )

  fun unlocked(c: Context) = c.getSystemService(KeyguardManager::class.java)?.isDeviceLocked == false

  @Synchronized fun close(id: String? = null) {
    if (id != null && token != id) return
    key?.fill(0)
    CredentialChoice.clear()
    token = null
    key = null
    revision++
    deadline = Long.MAX_VALUE
    handler.removeCallbacks(expiry)
  }

  @Synchronized private fun expire() {
    if (SystemClock.elapsedRealtime() >= deadline) close()
  }

  @Synchronized fun background(away: Boolean) {
    expire()
    if (token == null) return
    if (away && deadline == Long.MAX_VALUE) {
      deadline = SystemClock.elapsedRealtime() + 300000L
      handler.postDelayed(expiry, 300000L)
    } else if (!away) {
      deadline = Long.MAX_VALUE
      handler.removeCallbacks(expiry)
    }
  }

  @Synchronized fun active(id: String): Boolean {
    expire()
    return token == id
  }

  @Synchronized fun start(c: Context, result: VaultKeys.Opened): String {
    close()
    key = result.key
    runCatching { index(c, result.payload) }
    return UUID.randomUUID().toString().also { token = it }
  }

  @Synchronized fun save(c: Context, id: String, payload: String): Boolean {
    if (!active(id) || !unlocked(c) || !enabled(c)) return false
    return runCatching {
      check(JSONObject(payload).getInt("version") == 1)
      VaultStore.save(c, requireNotNull(key), payload)
      CredentialChoice.clear()
      revision++
      // Discovery only. A stale or missing hint can never authorize filling.
      runCatching { index(c, payload) }
      true
    }.getOrDefault(false)
  }

  // Store only opaque app/signature routing tags outside the encrypted DB.
  private fun mac(): Mac {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val secret = store.getKey(INDEX_KEY, null) ?: KeyGenerator.getInstance("HmacSHA256","AndroidKeyStore").apply {
      init(KeyGenParameterSpec.Builder(INDEX_KEY, KeyProperties.PURPOSE_SIGN).build())
    }.generateKey()
    return Mac.getInstance("HmacSHA256").apply { init(secret) }
  }
  private fun Mac.tag(pkg: String, signers: String) =
    Base64.encodeToString(doFinal("$pkg:$signers".toByteArray()), Base64.NO_WRAP)
  private fun hints(c: Context) = c.getSharedPreferences("linked-apps", Context.MODE_PRIVATE)
  private fun index(c: Context, payload: String) {
    val entries = JSONObject(payload).optJSONArray("bindings")
    val tags = mutableSetOf<String>()
    if (entries != null && entries.length() > 0) {
      val mac = mac()
      for (i in 0 until entries.length()) {
        val target = entries.getJSONArray(i).getJSONObject(1)
        tags.add(mac.tag(target.getString("packageName"), target.getString("signers")))
      }
    }
    hints(c).edit().putStringSet("apps", tags).apply()
  }
  @Synchronized fun linked(c: Context, pkg: String): Boolean = runCatching {
    if (!enabled(c) || !unlocked(c) || !VaultStore.exists(c)) return false
    val signers = InstalledAutofillApps.signers(c.packageManager, pkg) ?: return false
    val tags = hints(c).getStringSet("apps", null) ?: return false
    tags.isNotEmpty() && mac().tag(pkg, signers) in tags &&
      InstalledAutofillApps.matches(c, AppTarget(pkg, pkg, signers))
  }.getOrDefault(false)

  class Selection(val options: List<Pair<Int, BoundLogin>>, val revision: Long, val expires: Long)
  @Synchronized fun current(c: Context, selection: Selection): Boolean {
    expire()
    return selection.revision == revision && selection.expires > SystemClock.elapsedRealtime() && unlocked(c)
  }
  private fun parse(payload: String, pkg: String, c: Context): List<Pair<Int, BoundLogin>> {
    val data = JSONObject(payload)
    check(data.getInt("version") == 1)
    val friends = data.getJSONArray("friends")
    val records = data.getJSONArray("records")
    val entries = data.getJSONArray("bindings")
    val people = (0 until friends.length()).map { friends.getJSONObject(it) }.associateBy { it.getInt("id") }
    val secrets = (0 until records.length()).map { records.getJSONArray(it) }.associate {
      it.getInt(0) to it.getJSONObject(1)
    }
    return (0 until entries.length()).mapNotNull { i ->
      val pair = entries.getJSONArray(i)
      val binding = pair.getJSONObject(1)
      if (binding.getString("packageName") != pkg) return@mapNotNull null
      val target = AppTarget(pkg, binding.getString("label"), binding.getString("signers"))
      if (!InstalledAutofillApps.matches(c, target)) return@mapNotNull null
      val id = pair.getInt(0)
      val person = people.getValue(id)
      val record = secrets.getValue(id)
      if (person.optBoolean("note") || record.getBoolean("note") ||
          record.has("question") || record.has("answer")) return@mapNotNull null
      id to BoundLogin(target, person.getString("name"), person.getString("identity"),
        record.getString("value"), binding.optString("portrait").takeIf { it.length <= 100000 } ?: "")
    }
  }

  // An external unlock is scoped to this request. It never unlocks the town.
  fun select(a: Activity, pkg: String, result: (Selection?) -> Unit) {
    if (!linked(a, pkg)) return result(null)
    val before = synchronized(this) { expire(); revision }
    fun complete(payload: String?) {
      val choice = payload?.let { runCatching {
        Selection(parse(it, pkg, a), before, SystemClock.elapsedRealtime() + 60000L)
      }.getOrNull() }
      result(choice?.takeIf { current(a, it) && it.options.isNotEmpty() })
    }
    // Each external request must perform a new, user-authorized key operation.
    VaultKeys.open(a, false, false) { it?.key?.fill(0); complete(it?.payload) }
  }
}

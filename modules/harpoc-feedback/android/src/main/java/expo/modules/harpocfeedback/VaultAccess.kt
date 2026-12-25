package expo.modules.harpocfeedback

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.io.File
import java.security.KeyStore
import java.util.UUID
import org.json.JSONObject

internal object VaultAccess {
  private var token: String? = null
  private var key: ByteArray? = null
  private var deadline = Long.MAX_VALUE
  private val handler = Handler(Looper.getMainLooper())
  private val expiry = Runnable { expire() }
  private var revision = 0L
  private var changed = false

  // Only the Android identities using the verified native build path.
  // Never import entries or trust settings from the public-code preview.
  private const val LAB = "com.harpoc.app.uievaluation.vaulttest"
  fun enabled(c: Context) = Build.VERSION.SDK_INT >= 31 && (
    c.packageName == LAB || c.packageName == "com.harpoc.app.uievaluation"
  )

  // The separate test install with made-up logins. Only this one allows screen captures.
  fun lab(c: Context) = c.packageName == LAB

  fun unlocked(c: Context) = c.getSystemService(KeyguardManager::class.java)?.isDeviceLocked == false

  @Synchronized fun close(id: String? = null) {
    if (id != null && token != id) return
    key?.fill(0)
    CredentialChoice.clear()
    Backups.forget()
    PasswordFiles.forget()
    errand = false
    token = null
    key = null
    changed = false
    revision++
    deadline = Long.MAX_VALUE
    handler.removeCallbacks(expiry)
  }

  @Synchronized private fun expire() { if (SystemClock.elapsedRealtime() >= deadline) close() }

  // Harpoc itself opened another screen, such as the file picker. That never counts as leaving early.
  private var errand = false
  @Synchronized fun errand(on: Boolean) { errand = on }

  // How long Harpoc stays open after leaving it. Chosen in Settings, kept as empty files (see prefs.ts).
  @Synchronized fun awayLimit(c: Context): Long = when {
    errand -> 300_000L
    File(c.filesDir, "lock-right-away").exists() -> 0L
    File(c.filesDir, "lock-one-minute").exists() -> 60_000L
    else -> 300_000L
  }

  @Synchronized fun background(c: Context, away: Boolean) {
    expire()
    if (token == null) return
    if (away && deadline == Long.MAX_VALUE) {
      val limit = awayLimit(c)
      if (limit == 0L) return close()
      deadline = SystemClock.elapsedRealtime() + limit
      handler.postDelayed(expiry, limit)
    } else if (!away) {
      errand = false
      deadline = Long.MAX_VALUE
      handler.removeCallbacks(expiry)
    }
  }

  @Synchronized fun active(id: String): Boolean {
    expire()
    return token == id
  }

  // Harpoc 0.6 kept scrambled hints of linked apps outside the vault. They are no longer needed.
  private fun forgetOldHints(c: Context) = runCatching {
    c.deleteSharedPreferences("linked-apps")
    KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.deleteEntry("harpoc.index.v1")
  }

  @Synchronized fun start(c: Context, result: VaultKeys.Opened): String {
    close()
    key = result.key
    forgetOldHints(c)
    return UUID.randomUUID().toString().also { token = it }
  }

  // "stale" means a sign-in screen saved something first. The app reloads instead of overwriting it.
  @Synchronized fun save(c: Context, id: String, payload: String): String {
    if (!active(id) || !unlocked(c) || !enabled(c)) return "failed"
    return try {
      VaultStore.save(c, requireNotNull(key), payload)
      CredentialChoice.clear()
      revision++
      changed = false
      "saved"
    } catch (_: StaleSave) { changed = true; "stale" } catch (_: Exception) { "failed" }
  }

  @Synchronized fun changed(id: String) = active(id) && changed

  @Synchronized fun reload(c: Context, id: String): String? {
    if (!active(id) || !unlocked(c)) return null
    return runCatching { VaultStore.load(c, requireNotNull(key)) }.getOrNull()?.also { changed = false }
  }

  // A copy for making a backup. The caller wipes it.
  @Synchronized fun copyKey(c: Context, id: String): ByteArray? =
    if (active(id) && unlocked(c)) key?.copyOf() else null

  // Puts a checked backup in place of what is saved now, as one normal save.
  @Synchronized fun replace(c: Context, id: String, document: JSONObject): Boolean {
    if (!active(id) || !unlocked(c)) return false
    val held = requireNotNull(key)
    document.put("revision", VaultFormat.revision(VaultStore.load(c, held)))
    VaultStore.save(c, held, VaultFormat.encode(document))
    CredentialChoice.clear()
    revision++
    changed = true
    return true
  }

  // One authorised look at the logins for one request. It never unlocks the town, holds the key
  // only so the person can choose to remember or save, and wipes it when closed.
  class Selection(val logins: List<SavedLogin>, val guarded: List<SameLogin.Known>, private val key: ByteArray, internal var revision: Long) {
    internal val expires = SystemClock.elapsedRealtime() + 90_000L
    internal fun key() = key
    fun close() = key.fill(0)
  }

  @Synchronized fun current(c: Context, selection: Selection): Boolean {
    expire()
    return selection.revision == revision && selection.expires > SystemClock.elapsedRealtime() && unlocked(c)
  }

  // Reads the newest copy, makes one change and writes it back in one step.
  @Synchronized fun write(c: Context, selection: Selection, change: (JSONObject) -> Unit): Boolean {
    if (!current(c, selection)) return false
    return runCatching {
      val doc = requireNotNull(VaultFormat.parse(VaultStore.load(c, selection.key())))
      change(doc)
      VaultStore.save(c, selection.key(), VaultFormat.encode(doc))
      revision++
      selection.revision = revision
      if (token != null) changed = true
      true
    }.getOrDefault(false)
  }

  // Every outside request needs its own fresh fingerprint or phone lock check.
  // `stranger` hears about every finger or face that isn't the owner's.
  fun select(a: Activity, title: String, stranger: (Int) -> Unit = {}, result: (Selection?) -> Unit) {
    if (!enabled(a) || !unlocked(a) || !VaultStore.exists(a)) return result(null)
    val before = synchronized(this) { expire(); revision }
    VaultKeys.open(a, setup = false, recovery = false, title = title, stranger = stranger) { opened ->
      val selection = opened?.let {
        runCatching {
          val doc = VaultFormat.parse(it.payload)
          Selection(doc?.let(VaultFormat::logins).orEmpty(), doc?.let(VaultFormat::guarded).orEmpty(), it.key, before)
        }
          .getOrElse { _ -> it.key.fill(0); null }
      }
      if (selection != null && !current(a, selection)) { selection.close(); result(null) } else result(selection)
    }
  }
}

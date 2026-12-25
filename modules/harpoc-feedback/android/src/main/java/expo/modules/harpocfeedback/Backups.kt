package expo.modules.harpocfeedback

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.provider.DocumentsContract
import android.util.Base64
import java.io.File
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors
import org.json.JSONObject

// Saves and opens one locked backup file, wherever the person chooses to keep it.
// Everything is prepared and checked in memory first. A bad file never touches saved logins.
internal object Backups {
  const val SAVE = 7411
  const val OPEN = 7412
  private const val MOST_PICTURES = 48L * 1024 * 1024
  private const val MOST_FILE = 90 * 1024 * 1024
  private val pictureName = Regex("[a-f0-9]{32}\\.(jpeg|png|gif)")
  private val worker = Executors.newSingleThreadExecutor()

  private class Ready(val token: String, val file: ByteArray, val digest: ByteArray, val revision: Long, val partial: Boolean, val done: (String) -> Unit)
  private class Found(val token: String, val document: JSONObject, val expires: Long)
  private var saving: Ready? = null
  // No token: Harpoc is new, and this backup is how it starts.
  private var opening: Pair<String?, (Map<String, Any>) -> Unit>? = null
  private var found: Found? = null

  private fun pictures(c: Context) = File(c.filesDir, "resident-images/images")
  private fun sha(bytes: ByteArray) = MessageDigest.getInstance("SHA-256").digest(bytes)
  private fun md5(bytes: ByteArray) = MessageDigest.getInstance("MD5").digest(bytes).joinToString("") { "%02x".format(it) }

  fun info(c: Context): Map<String, Any>? {
    val saved = c.getSharedPreferences("backup", Context.MODE_PRIVATE)
    if (!saved.contains("time")) return null
    return mapOf("time" to saved.getLong("time", 0).toDouble(), "revision" to saved.getLong("revision", 0).toDouble(), "older" to saved.getBoolean("older", false))
  }

  // Files made before now keep opening with the earlier master password.
  fun masterChanged(c: Context) {
    val saved = c.getSharedPreferences("backup", Context.MODE_PRIVATE)
    if (saved.contains("time")) saved.edit().putBoolean("older", true).apply()
  }

  // "weak" means the master password is an older short one, too easy to guess for a file that travels.
  fun save(a: Activity, token: String, done: (String) -> Unit) {
    MasterPasswordDialog(a, MasterPasswordDialog.Kind.BACKUP) { pass ->
      if (pass == null) return@MasterPasswordDialog done("cancelled")
      worker.execute {
        val copy = pass.copyOf()
        val result = runCatching {
          val key = VaultAccess.copyKey(a, token) ?: return@runCatching "failed"
          try {
            if (!VaultKeys.masterOpens(a, pass, key)) return@runCatching "wrong"
            if (!MasterPasswordRules.check(java.nio.CharBuffer.wrap(copy)).valid) return@runCatching "weak"
            val payload = VaultStore.load(a, key)
            val document = requireNotNull(VaultFormat.parse(payload))
            val (images, partial) = collect(a, document)
            val plain = JSONObject().put("made", System.currentTimeMillis()).put("vault", document).put("pictures", images).toString().toByteArray()
            val file = BackupCodec.lock(copy.copyOf(), plain)
            // Prove it opens before offering to save it.
            check(BackupCodec.unlock(copy.copyOf(), file)?.contentEquals(plain) == true)
            plain.fill(0)
            saving = Ready(token, file, sha(file), VaultFormat.revision(payload), partial, done)
            "ready"
          } finally { key.fill(0) }
        }.getOrDefault("failed")
        pass.fill(' ')
        copy.fill(' ')
        a.runOnUiThread {
          if (result != "ready") return@runOnUiThread done(result)
          val name = "Harpoc backup " + SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()) + ".harpoc"
          VaultAccess.errand(true)
          try {
            a.startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
              .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, name), SAVE)
          } catch (_: Exception) { saving = null; VaultAccess.errand(false); done("failed") }
        }
      }
    }.show()
  }

  // Pictures people added themselves. Anything unreadable falls back to a drawn icon on restore.
  private fun collect(c: Context, document: JSONObject): Pair<JSONObject, Boolean> {
    val images = JSONObject()
    var total = 0L
    var partial = false
    each(document) { uri ->
      val file = File(pictures(c), uri.substringAfterLast('/'))
      if (pictureName.matches(file.name) && !images.has(file.name)) {
        if (file.isFile && total + file.length() <= MOST_PICTURES) {
          total += file.length()
          images.put(file.name, Base64.encodeToString(file.readBytes(), Base64.NO_WRAP))
        } else partial = true
      }
      uri
    }
    return images to partial
  }

  // Runs over every picture address in the logins, replacing it with the result.
  private fun each(document: JSONObject, change: (String) -> String?) {
    val friends = document.getJSONArray("friends")
    for (i in 0 until friends.length()) {
      val friend = friends.getJSONObject(i)
      for (field in listOf("badge", "head")) {
        val value = friend.optString(field)
        if (!value.startsWith("file:")) continue
        val next = change(value)
        if (next != null) friend.put(field, next) else if (field == "head") friend.remove(field) else friend.put(field, "🍓")
      }
    }
  }

  private fun answer(result: String) = mapOf<String, Any>("result" to result)

  // `chosen` is a file picked a moment ago in Bring passwords in.
  fun open(a: Activity, token: String?, chosen: Uri? = null, done: (Map<String, Any>) -> Unit) {
    opening = token to done
    if (chosen != null) return result(a, OPEN, chosen)
    VaultAccess.errand(true)
    try {
      a.startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        .putExtra(DocumentsContract.EXTRA_INITIAL_URI, downloads), OPEN)
    } catch (_: Exception) { opening = null; VaultAccess.errand(false); done(answer("failed")) }
  }

  fun result(a: Activity, code: Int, uri: Uri?) {
    if (code == SAVE) {
      val ready = saving ?: return
      saving = null
      if (uri == null) return ready.done("cancelled")
      worker.execute {
        val ok = runCatching {
          a.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(ready.file) }
          sha(a.contentResolver.openInputStream(uri)!!.use { it.readBytes() }).contentEquals(ready.digest)
        }.getOrDefault(false)
        if (ok) a.getSharedPreferences("backup", Context.MODE_PRIVATE).edit()
          .putLong("time", System.currentTimeMillis()).putLong("revision", ready.revision).remove("older").apply()
        else runCatching { DocumentsContract.deleteDocument(a.contentResolver, uri) }
        a.runOnUiThread { ready.done(if (!ok) "failed" else if (ready.partial) "partial" else "saved") }
      }
    } else if (code == OPEN) {
      val (token, done) = opening ?: return
      opening = null
      if (uri == null) return done(answer("cancelled"))
      worker.execute {
        val file = runCatching { a.contentResolver.openInputStream(uri)!!.use { read(it) } }.getOrNull()
        a.runOnUiThread {
          if (a.isFinishing || a.isDestroyed) return@runOnUiThread done(answer("failed"))
          if (file == null || !BackupCodec.looksRight(file)) return@runOnUiThread done(answer("notBackup"))
          ask(a, token, file, 0, done)
        }
      }
    }
  }

  // A mistyped password only means typing it again, not finding the file again.
  private fun ask(a: Activity, token: String?, file: ByteArray, tries: Int, done: (Map<String, Any>) -> Unit) {
    MasterPasswordDialog(a, MasterPasswordDialog.Kind.RESTORE, tries) { pass ->
      if (pass == null) return@MasterPasswordDialog done(answer(if (tries > 0) "wrong" else "cancelled"))
      worker.execute {
        val copy = pass.copyOf()
        val document = unlock(pass, file)
        a.runOnUiThread {
          if (document == null || token != null) copy.fill(' ')
          if (a.isFinishing || a.isDestroyed) { copy.fill(' '); done(answer("failed")) }
          else if (document == null) { Sounds.play(a, "oops"); ask(a, token, file, tries + 1, done) }
          else if (token == null) begin(a, document, copy, done)
          else done(about(token, document))
        }
      }
    }.show()
  }

  // Null when the password is wrong or the file was changed.
  private fun unlock(pass: CharArray, file: ByteArray): JSONObject? {
    val plain = BackupCodec.unlock(pass, file) ?: return null
    return runCatching { JSONObject(String(plain)).also { it.put("vault", requireNotNull(VaultFormat.parse(it.getJSONObject("vault").toString()))) } }
      .getOrDefault(JSONObject()).also { plain.fill(0) }
  }

  // The first launch on a new phone. The backup's own master password carries on, and the phone's lock is added to it.
  private fun begin(a: Activity, document: JSONObject, pass: CharArray, done: (Map<String, Any>) -> Unit) {
    worker.execute {
      val added = mutableListOf<File>()
      val payload = runCatching { VaultFormat.encode(unpack(a, document, added)) }.getOrNull()
      a.runOnUiThread {
        fun stop(why: String) { pass.fill(' '); worker.execute { added.forEach(File::delete) }; done(answer(why)) }
        if (payload == null) return@runOnUiThread stop("notBackup")
        if (a.isFinishing || a.isDestroyed) return@runOnUiThread stop("failed")
        VaultKeys.open(a, setup = true, recovery = false, given = pass, payload = payload) { opened ->
          // The phone can lock right after everyone was saved. Then they are home, and only the door is shut.
          if (opened == null && !VaultStore.exists(a)) return@open stop(if (VaultKeys.problem == "cancelled") "cancelled" else "failed")
          a.getSharedPreferences("backup", Context.MODE_PRIVATE).edit().putLong("time", document.optLong("made"))
            .putLong("revision", VaultFormat.revision(payload)).remove("older").apply()
          if (opened == null) done(answer("saved"))
          else done(mapOf("token" to VaultAccess.start(a, opened), "payload" to opened.payload))
        }
      }
    }
  }

  private fun read(stream: java.io.InputStream): ByteArray? {
    val out = java.io.ByteArrayOutputStream()
    val buffer = ByteArray(64 * 1024)
    while (true) {
      val n = stream.read(buffer)
      if (n < 0) return out.toByteArray()
      if (out.size() + n > MOST_FILE) return null
      out.write(buffer, 0, n)
    }
  }

  private fun about(token: String, document: JSONObject): Map<String, Any> = runCatching {
    val friends = document.getJSONObject("vault").getJSONArray("friends")
    val kept = (0 until friends.length()).map(friends::getJSONObject).filter { !it.optBoolean("empty") && !it.has("deletedAt") }
    synchronized(this) { found = Found(token, document, SystemClock.elapsedRealtime() + 180_000L) }
    mapOf<String, Any>("result" to "ready", "made" to document.optLong("made").toDouble(),
      "logins" to kept.count { !it.optBoolean("note") }, "notes" to kept.count { it.optBoolean("note") })
  }.getOrDefault(answer("notBackup"))

  @Synchronized fun forget() { found = null; saving = null }

  // Pictures first, then the logins in one all-or-nothing save.
  fun use(c: Context, token: String): Boolean {
    // Locking Harpoc takes these two locks in the other order, so never hold this one while saving.
    val backup = synchronized(this) { found.also { found = null } }
      ?.takeIf { it.token == token && it.expires > SystemClock.elapsedRealtime() } ?: return false
    return runCatching { VaultAccess.replace(c, token, unpack(c, backup.document)) }.getOrDefault(false)
  }

  // Puts the pictures in their folder and points the logins at them. `added` lists the files that weren't there before.
  private fun unpack(c: Context, document: JSONObject, added: MutableList<File> = mutableListOf()): JSONObject {
    val images = document.optJSONObject("pictures") ?: JSONObject()
    val vault = document.getJSONObject("vault")
    val folder = pictures(c).apply { mkdirs() }
    each(vault) { uri ->
      val name = uri.substringAfterLast('/')
      val bytes = if (pictureName.matches(name)) images.optString(name).takeIf { it.isNotEmpty() }?.let { Base64.decode(it, Base64.DEFAULT) } else null
      // The name is a fingerprint of the picture, so a swapped picture is refused.
      if (bytes == null || md5(bytes) != name.substringBefore('.')) null
      else File(folder, name).also { if (!it.exists()) { added.add(it); it.writeBytes(bytes) } }.let { "file://" + it.absolutePath }
    }
    return vault
  }
}

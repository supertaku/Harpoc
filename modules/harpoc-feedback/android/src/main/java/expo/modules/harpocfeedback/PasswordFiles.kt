package expo.modules.harpocfeedback

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors

// File choosers start in Downloads, where most apps save. A phone that doesn't know this place ignores it.
internal val downloads: Uri get() = DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Download")

// Brings logins in from another app's password file, and takes them out again. The file is read
// once into memory. It is never copied, logged or kept.
internal object PasswordFiles {
  const val OPEN = 7413
  const val SAVE = 7414
  private const val MOST = 5 * 1024 * 1024
  private val worker = Executors.newSingleThreadExecutor()
  private class Leaving(val token: String, val done: (String) -> Unit)
  private var opening: Pair<String, (Map<String, Any>) -> Unit>? = null
  private var leaving: Leaving? = null
  // The file chosen last, so it can be deleted once everyone has moved in.
  private var chosen: Pair<String, Uri>? = null

  private fun sha(bytes: ByteArray) = MessageDigest.getInstance("SHA-256").digest(bytes)
  // Stops just past the limit, so a huge file is never held in memory.
  private fun read(input: InputStream): ByteArray {
    val out = ByteArrayOutputStream()
    val part = ByteArray(16 * 1024)
    while (out.size() <= MOST) {
      val n = input.read(part)
      if (n < 0) break
      out.write(part, 0, n)
    }
    part.fill(0)
    return out.toByteArray()
  }
  private fun answer(result: String) = mapOf<String, Any>("result" to result)

  fun open(a: Activity, token: String, done: (Map<String, Any>) -> Unit) {
    chosen = null
    opening = token to done
    VaultAccess.errand(true)
    try {
      a.startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(DocumentsContract.EXTRA_INITIAL_URI, downloads)
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION), OPEN)
    } catch (_: Exception) { opening = null; VaultAccess.errand(false); done(answer("failed")) }
  }

  fun delete(a: Activity, token: String): Boolean {
    val (owner, uri) = chosen ?: return false
    if (owner != token || !VaultAccess.active(token)) return false
    return runCatching { DocumentsContract.deleteDocument(a.contentResolver, uri) }.getOrDefault(false).also { if (it) chosen = null }
  }

  // It turned out to be a Harpoc backup, so Backups opens it instead. It is never offered for deleting.
  fun handOver(token: String): Uri? = chosen?.takeIf { it.first == token }?.second.also { chosen = null }

  // The master password is asked every time, because this file can be read by anyone.
  fun takeOut(a: Activity, token: String, done: (String) -> Unit) {
    askMaster(a, token, MasterPasswordDialog.Kind.TAKE_OUT) { result ->
      if (result != "right") return@askMaster done(result)
      leaving = Leaving(token, done)
      VaultAccess.errand(true)
      val name = "Harpoc logins " + SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()) + ".csv"
      try {
        a.startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
          .setType("text/csv").putExtra(Intent.EXTRA_TITLE, name), SAVE)
      } catch (_: Exception) { leaving = null; VaultAccess.errand(false); done("failed") }
    }
  }

  // "right", "wrong", "cancelled" or "failed". Nothing changes either way, so it also works as practice.
  fun askMaster(a: Activity, token: String, kind: MasterPasswordDialog.Kind, done: (String) -> Unit) {
    MasterPasswordDialog(a, kind) { pass ->
      if (pass == null) return@MasterPasswordDialog done("cancelled")
      worker.execute {
        val result = runCatching {
          val key = VaultAccess.copyKey(a, token) ?: return@runCatching "failed"
          try { if (VaultKeys.masterOpens(a, pass, key)) "right" else "wrong" } finally { key.fill(0) }
        }.getOrDefault("failed")
        pass.fill(' ')
        a.runOnUiThread { done(result) }
      }
    }.show()
  }

  fun result(a: Activity, code: Int, uri: Uri?) {
    if (code == OPEN) {
      val (token, done) = opening ?: return
      opening = null
      if (uri == null) return done(answer("cancelled"))
      worker.execute {
        val found = runCatching {
          val bytes = a.contentResolver.openInputStream(uri)!!.use { read(it) }
          if (BackupCodec.looksRight(bytes)) answer("backup")
          else if (bytes.size > MOST) answer("tooBig")
          else PasswordTable.text(bytes)?.let { mapOf("result" to "ready", "text" to it) } ?: answer("wrongKind")
        }.getOrDefault(answer("failed"))
        a.runOnUiThread {
          if (!VaultAccess.active(token)) return@runOnUiThread done(answer("failed"))
          if (found["result"] == "ready" || found["result"] == "backup") chosen = token to uri
          done(found)
        }
      }
    } else if (code == SAVE) {
      val (token, done) = leaving?.let { it.token to it.done } ?: return
      leaving = null
      if (uri == null) return done("cancelled")
      worker.execute {
        val ok = runCatching {
          val key = requireNotNull(VaultAccess.copyKey(a, token))
          val file = try { PasswordTable.write(requireNotNull(VaultFormat.parse(VaultStore.load(a, key)))).toByteArray() } finally { key.fill(0) }
          a.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(file) }
          sha(a.contentResolver.openInputStream(uri)!!.use { it.readBytes() }).contentEquals(sha(file)).also { file.fill(0) }
        }.getOrDefault(false)
        // Never leave half a file with passwords behind.
        val gone = ok || runCatching { DocumentsContract.deleteDocument(a.contentResolver, uri) }.getOrDefault(false)
        a.runOnUiThread { done(if (ok) "saved" else if (gone) "failed" else "leftover") }
      }
    }
  }

  @Synchronized fun forget() { chosen = null; leaving = null }
}

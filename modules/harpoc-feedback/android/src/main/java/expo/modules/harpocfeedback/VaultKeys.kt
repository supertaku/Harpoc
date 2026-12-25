package expo.modules.harpocfeedback

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.hardware.biometrics.BiometricManager.Authenticators
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import android.util.Base64
import android.view.View
import android.view.WindowManager
import java.io.File
import java.security.KeyStore
import java.security.SecureRandom
import java.util.concurrent.Executors
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec
import org.json.JSONObject

// The database key never crosses the Expo bridge. Both independent envelopes
// authenticate the key, their role and format. No key or password is logged.
internal object VaultKeys {
  // Two names, so a replacement key can be made and proven before the old one is dropped.
  private val aliases = listOf("harpoc.vault.1", "harpoc.vault.2")
  private const val transform = "AES/GCM/NoPadding"
  private const val modes = Authenticators.BIOMETRIC_STRONG or Authenticators.DEVICE_CREDENTIAL
  private val worker = Executors.newSingleThreadExecutor()
  private val rng = SecureRandom()
  private fun file(c: Context) = AtomicFile(File(c.noBackupFilesDir, "vault-keys-v1"))
  private fun random(n: Int) = ByteArray(n).also(rng::nextBytes)
  private fun encode(b: ByteArray) = Base64.encodeToString(b, Base64.NO_WRAP)
  private fun JSONObject.bytes(name: String) = Base64.decode(getString(name), Base64.NO_WRAP)
  private fun master(pass: CharArray, salt: ByteArray): SecretKey {
    require(salt.size == 16)
    val spec = PBEKeySpec(pass, salt, 600000, 256)
    try {
      val bytes = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
      return try { SecretKeySpec(bytes, "AES") } finally { bytes.fill(0) }
    } finally { spec.clearPassword(); pass.fill(' ') }
  }

  private fun cipher(key: SecretKey, iv: ByteArray? = null) = Cipher.getInstance(transform).apply {
    if (iv == null) init(Cipher.ENCRYPT_MODE, key)
    else {
      require(iv.size == 12)
      init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, iv))
    }
  }

  private fun Cipher.wrapKey(bytes: ByteArray, role: String): ByteArray {
    updateAAD("Harpoc:v1:$role".toByteArray())
    return doFinal(bytes)
  }

  private fun readEnvelope(c: Context) = JSONObject(file(c).readFully().toString(Charsets.UTF_8)).also {
    require(it.getInt("version") == 1 && it.bytes("device").size == 48 && it.bytes("recovery").size == 48)
  }

  private fun alias(data: JSONObject) = data.optString("alias", aliases[0]).also { require(it in aliases) }

  private fun deviceKey(create: Boolean, alias: String = aliases[0]): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    if (!create) return store.getKey(alias, null) as SecretKey
    val spec = KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256).setUserAuthenticationRequired(true)
      .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG or KeyProperties.AUTH_DEVICE_CREDENTIAL)
      .build()
    return KeyGenerator.getInstance("AES", "AndroidKeyStore").apply { init(spec) }.generateKey()
  }

  private fun writeEnvelope(c: Context, data: JSONObject) {
    val keys = file(c)
    val output = keys.startWrite()
    try {
      output.write(data.toString().toByteArray())
      keys.finishWrite(output)
    } catch (e: Throwable) { keys.failWrite(output); throw e }
  }

  // Changing the phone's lock can destroy the phone key. The master password still opens the
  // vault, but filling stays broken until a new key is made. Only a broken key is replaced.
  private fun phoneKeyWorks(c: Context) = runCatching {
    val data = readEnvelope(c)
    cipher(deviceKey(false, alias(data)), data.bytes("deviceIV"))
  }.isSuccess

  // True only when trying again can never work, and the master password is the way in.
  fun phoneLockChanged(c: Context) = VaultStore.exists(c) && phoneLocked(c) && !phoneKeyWorks(c)

  private fun repairPhoneKey(a: Activity, opened: Opened, done: () -> Unit) {
    val old = runCatching { alias(readEnvelope(a)) }.getOrDefault(aliases[0])
    val fresh = aliases.first { it != old }
    fun drop(name: String) = runCatching { KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.deleteEntry(name) }
    try {
      drop(fresh)
      val prompt = BiometricPrompt.Builder(a).setAllowedAuthenticators(modes)
        .setTitle(a.getString(R.string.harpoc_repair_title)).setDescription(a.getString(R.string.harpoc_repair_text)).build()
      prompt.authenticate(BiometricPrompt.CryptoObject(cipher(deviceKey(true, fresh))), CancellationSignal(), a.mainExecutor,
        object : BiometricPrompt.AuthenticationCallback() {
          // The old name is untouched until the new envelope is safely written.
          override fun onAuthenticationError(code: Int, message: CharSequence?) { drop(fresh); done() }
          override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
            val saved = runCatching {
              val crypt = requireNotNull(result.cryptoObject?.cipher)
              val sealed = crypt.wrapKey(opened.key, "device")
              writeEnvelope(a, readEnvelope(a).put("device", encode(sealed)).put("deviceIV", encode(crypt.iv)).put("alias", fresh))
            }.isSuccess
            drop(if (saved) old else fresh)
            done()
          }
        })
    } catch (_: Exception) { drop(fresh); done() }
  }

  // Successful SQLCipher probe and a real, protected Android Keystore operation
  // are mandatory before a new database can exist. A missing half never triggers reset.
  private fun create(c: Context, pass: CharArray, authorized: Cipher, payload: String): ByteArray {
    // A key file with no database protects nothing. It is what's left when setup was cut short.
    check(!VaultStore.exists(c))
    file(c).delete()
    VaultStore.probe(c)
    val db = random(32)
    try {
      val sealed = authorized.wrapKey(db, "device")
      check(runCatching {
        cipher(deviceKey(false), authorized.iv).wrapKey(sealed, "device")
      }.isFailure) { "Keystore authentication was not enforced" }
      val salt = random(16)
      val recovery = cipher(master(pass, salt))
      val backup = recovery.wrapKey(db, "recovery")
      val data = JSONObject().put("version", 1)
        .put("salt", encode(salt)).put("recovery", encode(backup)).put("recoveryIV", encode(recovery.iv))
        .put("device", encode(sealed)).put("deviceIV", encode(authorized.iv))
      val keys = file(c)
      writeEnvelope(c, data)
      try { VaultStore.create(c, db, payload) }
      catch (e: Throwable) { if (!VaultStore.exists(c)) keys.delete(); throw e }
      return db
    } catch (e: Throwable) { db.fill(0); throw e }
  }

  fun secure(a: Activity) {
    if (!VaultAccess.lab(a)) a.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    if (Build.VERSION.SDK_INT >= 31) a.window.setHideOverlayWindows(true)
    a.window.decorView.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
  }

  // Wipes the password.
  fun masterOpens(c: Context, pass: CharArray, key: ByteArray) = runCatching {
    val data = readEnvelope(c)
    val opened = cipher(master(pass, data.bytes("salt")), data.bytes("recoveryIV")).wrapKey(data.bytes("recovery"), "recovery")
    java.security.MessageDigest.isEqual(opened, key).also { opened.fill(0) }
  }.getOrDefault(false)

  // Fingerprint first, then a new master password. The old one works until the new one is proven.
  fun changeMaster(a: Activity, done: (Boolean) -> Unit) {
    open(a, setup = false, recovery = false, title = a.getString(R.string.harpoc_change_title)) { opened ->
      if (opened == null) return@open done(false)
      MasterPasswordDialog(a, MasterPasswordDialog.Kind.CHANGE) { pass ->
        if (pass == null) { opened.key.fill(0); return@MasterPasswordDialog done(false) }
        worker.execute {
          val ok = runCatching {
            val before = readEnvelope(a)
            val salt = random(16)
            val check = pass.copyOf()
            val crypt = cipher(master(pass, salt))
            val sealed = crypt.wrapKey(opened.key, "recovery")
            writeEnvelope(a, readEnvelope(a).put("salt", encode(salt)).put("recovery", encode(sealed)).put("recoveryIV", encode(crypt.iv)))
            masterOpens(a, check, opened.key).also { if (!it) writeEnvelope(a, before) }
          }.getOrDefault(false)
          pass.fill(' ')
          opened.key.fill(0)
          if (ok) Backups.masterChanged(a)
          a.runOnUiThread { done(ok) }
        }
      }.show()
    }
  }

  data class Opened(val key: ByteArray, val payload: String)

  // How the last try at opening went, in fixed words only: how often it was wrong, and why it stopped.
  var misses = 0
    private set
  var problem = "failed"
    private set

  fun phoneLocked(c: Context) = c.getSystemService(KeyguardManager::class.java)?.isDeviceSecure == true

  // `given` and `payload` fill a new Harpoc from a backup, with the master password that opened it.
  fun open(a: Activity, setup: Boolean, recovery: Boolean, title: String? = null, tries: Int = 0, given: CharArray? = null, payload: String = "{}",
    stranger: (Int) -> Unit = {}, done: (Opened?) -> Unit) {
    misses = tries
    problem = "failed"
    if (Build.VERSION.SDK_INT < 31 || !VaultAccess.enabled(a) ||
        a.getSystemService(KeyguardManager::class.java)?.isDeviceSecure != true ||
        setup == VaultStore.exists(a) || (!setup && !file(a).baseFile.exists())) { given?.fill(' '); return done(null) }
    secure(a)
    fun unlock(pass: CharArray?) {
      fun cancel(why: String = "failed") { problem = why; pass?.fill(' '); done(null) }
      var wrong = false
      fun finish(operation: () -> ByteArray) {
        worker.execute {
          val result = runCatching {
            val key = operation()
            try { Opened(key, VaultStore.load(a, key)) }
            catch (t: Throwable) { key.fill(0); throw t }
          }.getOrNull()
          pass?.fill(' ')
          a.runOnUiThread {
            if (a.isFinishing || a.isDestroyed || a.getSystemService(KeyguardManager::class.java).isDeviceLocked) {
              result?.key?.fill(0)
              done(null)
            } else if (wrong) { Sounds.play(a, "who"); open(a, setup, recovery, title, tries + 1, stranger = stranger, done = done) }
            else if (result != null && recovery && !phoneKeyWorks(a)) repairPhoneKey(a, result) { done(result) }
            else done(result)
          }
        }
      }
      if (!setup && recovery) {
        finish {
          val data = readEnvelope(a)
          try {
            cipher(master(requireNotNull(pass), data.bytes("salt")), data.bytes("recoveryIV"))
              .wrapKey(data.bytes("recovery"), "recovery")
          } catch (e: AEADBadTagException) { wrong = true; throw e }
        }
        return
      }
      try {
        val data = if (!setup) readEnvelope(a) else null
        val crypt = cipher(deviceKey(setup, data?.let(::alias) ?: aliases[0]), data?.bytes("deviceIV"))
        val prompt = BiometricPrompt.Builder(a).setAllowedAuthenticators(modes)
          .setTitle(title ?: a.getString(if (setup) R.string.harpoc_protect_title else R.string.harpoc_unlock_title)).build()
        prompt.authenticate(BiometricPrompt.CryptoObject(crypt), CancellationSignal(), a.mainExecutor,
          object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationError(code: Int, message: CharSequence?) = cancel(when (code) {
              BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT -> "rest"
              BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT_PERMANENT -> "phoneLock"
              BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED, BiometricPrompt.BIOMETRIC_ERROR_CANCELED -> "cancelled"
              else -> "failed"
            })
            // A real finger or face, but not one this phone knows.
            override fun onAuthenticationFailed() { misses++; stranger(misses) }
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
              val authorized = result.cryptoObject?.cipher ?: return cancel()
              finish {
                if (data == null) create(a, requireNotNull(pass), authorized, payload)
                else authorized.wrapKey(data.bytes("device"), "device")
              }
            }
          })
      } catch (_: Exception) { cancel() }
    }
    if (given != null) unlock(given)
    else if (setup || recovery) MasterPasswordDialog(a, if (setup) MasterPasswordDialog.Kind.SETUP else MasterPasswordDialog.Kind.OPEN, tries) {
      if (it == null) { problem = "cancelled"; done(null) } else unlock(it)
    }.show()
    else unlock(null)
  }
}

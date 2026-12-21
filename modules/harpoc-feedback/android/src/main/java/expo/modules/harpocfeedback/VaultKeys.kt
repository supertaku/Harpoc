package expo.modules.harpocfeedback

import android.app.Activity
import android.app.AlertDialog
import android.app.KeyguardManager
import android.content.Context
import android.hardware.biometrics.BiometricManager.Authenticators
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.text.InputType
import android.util.AtomicFile
import android.util.Base64
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.LinearLayout
import java.io.File
import java.security.KeyStore
import java.security.SecureRandom
import java.util.concurrent.Executors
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
  private const val alias = "harpoc.vault.1"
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

  private fun deviceKey(create: Boolean): SecretKey {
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

  // Successful SQLCipher probe and a real, protected Android Keystore operation
  // are mandatory before a new database can exist. A missing half never triggers reset.
  private fun create(c: Context, pass: CharArray, authorized: Cipher): ByteArray {
    check(!VaultStore.exists(c) && !file(c).baseFile.exists())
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
      val output = keys.startWrite()
      try {
        output.write(data.toString().toByteArray())
        keys.finishWrite(output)
      } catch (e: Throwable) { keys.failWrite(output); throw e }
      try { VaultStore.create(c, db, "{}") }
      catch (e: Throwable) { if (!VaultStore.exists(c)) keys.delete(); throw e }
      return db
    } catch (e: Throwable) { db.fill(0); throw e }
  }

  fun secure(a: Activity) {
    a.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    if (Build.VERSION.SDK_INT >= 31) a.window.setHideOverlayWindows(true)
    a.window.decorView.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
  }

  private fun password(a: Activity, setup: Boolean, done: (CharArray?) -> Unit) {
    val dp = a.resources.displayMetrics.density
    val box = LinearLayout(a).apply {
      orientation = LinearLayout.VERTICAL
      setPadding((22*dp).toInt(), 0, (22*dp).toInt(), 0)
      importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
    }
    fun input(label: String) = EditText(a).apply {
      hint = label
      isSaveEnabled = false
      inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
      imeOptions = EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING or EditorInfo.IME_ACTION_DONE
      box.addView(this)
    }
    val first = input("Master password")
    val repeat = if (setup) input("Type it again") else null
    val dialog = AlertDialog.Builder(a).setTitle(if (setup) "Make a private vault" else "Open your vault")
      .setMessage(if (setup) "Use at least 15 characters. Keep this password safe in case your phone lock changes. Uninstalling erases this local vault." else "Use your master password to open this vault.")
      .setView(box).setPositiveButton(if (setup) "Continue" else "Unlock", null)
      .setNegativeButton("Cancel") { _, _ -> done(null) }.setOnCancelListener { done(null) }.create()
    dialog.window?.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    dialog.window?.setHideOverlayWindows(true)
    dialog.setOnDismissListener { first.text.clear(); repeat?.text?.clear() }
    dialog.show()
    dialog.getButton(AlertDialog.BUTTON_POSITIVE).apply {
      filterTouchesWhenObscured = true
      setOnClickListener {
        if (setup && (first.text.length < 15 || first.text.isBlank())) first.error = "Try a longer phrase."
        else if (repeat != null && !android.text.TextUtils.equals(first.text, repeat.text)) repeat.error = "Those don’t match."
        else {
          val value = CharArray(first.text.length) { first.text[it] }
          dialog.dismiss()
          done(value)
        }
      }
    }
  }

  data class Opened(val key: ByteArray, val payload: String)

  fun open(a: Activity, setup: Boolean, recovery: Boolean, done: (Opened?) -> Unit) {
    if (Build.VERSION.SDK_INT < 31 || !VaultAccess.enabled(a) ||
        a.getSystemService(KeyguardManager::class.java)?.isDeviceSecure != true ||
        setup != !VaultStore.exists(a) || setup == file(a).baseFile.exists()) return done(null)
    secure(a)
    fun unlock(pass: CharArray?) {
      fun cancel() { pass?.fill(' '); done(null) }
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
            } else done(result)
          }
        }
      }
      if (!setup && recovery) {
        finish {
          val data = readEnvelope(a)
          cipher(master(requireNotNull(pass), data.bytes("salt")), data.bytes("recoveryIV"))
            .wrapKey(data.bytes("recovery"), "recovery")
        }
        return
      }
      try {
        val data = if (!setup) readEnvelope(a) else null
        val crypt = cipher(deviceKey(setup), data?.bytes("deviceIV"))
        val prompt = BiometricPrompt.Builder(a).setAllowedAuthenticators(modes)
          .setTitle(if (setup) "Protect your Harpoc vault" else "Unlock Harpoc").build()
        prompt.authenticate(BiometricPrompt.CryptoObject(crypt), CancellationSignal(), a.mainExecutor,
          object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationError(code: Int, message: CharSequence?) = cancel()
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
              val authorized = result.cryptoObject?.cipher ?: return cancel()
              finish {
                if (data == null) create(a, requireNotNull(pass), authorized)
                else authorized.wrapKey(data.bytes("device"), "device")
              }
            }
          })
      } catch (_: Exception) { cancel() }
    }
    if (setup || recovery) password(a, setup) { if (it == null) done(null) else unlock(it) }
    else unlock(null)
  }
}

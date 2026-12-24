package expo.modules.harpocfeedback

import java.nio.ByteBuffer
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

// The locked backup file: a readable header, then everything else encrypted and tamper-checked.
// The key comes from the master password with its own salt, so the file opens on any phone.
internal object BackupCodec {
  private val magic = "HARPOC\u0001\u0000".toByteArray(Charsets.ISO_8859_1)
  private const val HEADER = 8 + 4 + 16 + 12
  private const val ROUNDS = 600_000

  fun looksRight(file: ByteArray) = file.size > HEADER + 16 && magic.indices.all { file[it] == magic[it] }

  // Both functions wipe the password they are given.
  fun lock(password: CharArray, plain: ByteArray): ByteArray {
    val rng = SecureRandom()
    val header = ByteBuffer.allocate(HEADER).put(magic).putInt(ROUNDS)
      .put(ByteArray(16).also(rng::nextBytes)).put(ByteArray(12).also(rng::nextBytes)).array()
    return header + cipher(Cipher.ENCRYPT_MODE, password, header).doFinal(plain)
  }

  // Null when the password is wrong or the file was changed. The two can't be told apart.
  fun unlock(password: CharArray, file: ByteArray): ByteArray? {
    if (!looksRight(file)) { password.fill(' '); return null }
    return try {
      cipher(Cipher.DECRYPT_MODE, password, file.copyOf(HEADER)).doFinal(file, HEADER, file.size - HEADER)
    } catch (_: Exception) { null } finally { password.fill(' ') }
  }

  private fun cipher(mode: Int, password: CharArray, header: ByteArray): Cipher {
    val parts = ByteBuffer.wrap(header, 8, HEADER - 8)
    val rounds = parts.getInt()
    // A damaged file must not freeze the phone.
    require(rounds in ROUNDS..5_000_000)
    val salt = ByteArray(16).also { parts.get(it) }
    val iv = ByteArray(12).also { parts.get(it) }
    val spec = PBEKeySpec(password, salt, rounds, 256)
    val bytes = try { SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded }
      finally { spec.clearPassword(); password.fill(' ') }
    return Cipher.getInstance("AES/GCM/NoPadding").apply {
      init(mode, SecretKeySpec(bytes, "AES"), GCMParameterSpec(128, iv))
      bytes.fill(0)
      updateAAD(header)
    }
  }
}

package expo.modules.harpocfeedback

// Standalone JVM test. Compile alongside BackupCodec.kt.
fun main() {
  val plain = "{\"made\":1,\"text\":\"測試 🦉 mango\"}".toByteArray()
  fun pass(text: String = "mango boat sings") = text.toCharArray()
  val first = pass()
  val file = BackupCodec.lock(first, plain)
  check(first.all { it == ' ' }) { "password kept" }
  check(BackupCodec.looksRight(file))
  check(BackupCodec.unlock(pass(), file)!!.contentEquals(plain))
  check(!BackupCodec.lock(pass(), plain).contentEquals(file)) { "salt reused" }
  check(!String(file, Charsets.ISO_8859_1).contains("mango")) { "readable" }
  check(BackupCodec.unlock(pass("mango boat sing"), file) == null)
  for (at in listOf(0, 9, 13, 30, 41, file.size - 1))
    check(BackupCodec.unlock(pass(), file.copyOf().also { it[at] = (it[at].toInt() xor 1).toByte() }) == null) { "changed byte $at" }
  check(BackupCodec.unlock(pass(), file.copyOf(file.size - 1)) == null)
  check(BackupCodec.unlock(pass(), ByteArray(0)) == null)
  check(BackupCodec.unlock(pass(), ByteArray(500)) == null)
  println("15 backup file checks passed")
}

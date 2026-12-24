package expo.modules.harpocfeedback

// Standalone JVM test. Compile alongside MasterPasswordRules.kt.
fun main() {
  fun accepts(text: String) = MasterPasswordRules.check(StringBuilder(text)).valid
  val good = listOf("mango boat sings", "three tired otters", "Sample.Lab7town", "Malamig na halo-halo", "correct horse battery",
    "春のうららの隅田川のぼりくだりの", "🦉 owls eat noodles", "password for my green bike")
  val bad = listOf("", "Pip123!", "short words", "passwordpassword", "Password1234!", "aaaaaaaaaaaaaaaa", "123456789012345",
    "abcdefghijklmnop", "qwertyuiop123", "iloveyou12345", "Harpoc123456!", "            ", "abababababababab", "98765432109876")
  for (text in good) check(accepts(text)) { "refused: $text" }
  for (text in bad) check(!accepts(text)) { "accepted: $text" }
  println("${good.size + bad.size} master password rule checks passed")
}

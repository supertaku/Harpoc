package expo.modules.harpocfeedback

// Standalone JVM test. Compile alongside MasterPasswordRules.kt.
fun main() {
  fun accepts(text: String) = MasterPasswordRules.check(StringBuilder(text)).valid
  check(accepts("Pip123!"))
  check(accepts("Pip123_"))
  check(accepts("Pip123$"))
  check(accepts("Pip123🦉"))
  check(accepts("Äbcdef９。"))
  check(accepts("A much longer phrase 4!"))
  check(!accepts(""))
  check(!accepts("Pip12!"))
  check(!accepts("Pip12🦉"))
  check(!accepts("pip123!"))
  check(!accepts("PIP123!"))
  check(!accepts("Pipppp!"))
  check(!accepts("Pip1234"))
  check(!accepts("Pip123 "))
  check(!accepts("Pip123\u200B"))
  check(!accepts("Pip123字"))
  println("16 master password rule checks passed")
}

package expo.modules.harpocfeedback

// Inspect the native editable in place. Keep only the results, never a copy of the password.
internal data class MasterPasswordRules(
  val length: Boolean,
  val uppercase: Boolean,
  val lowercase: Boolean,
  val number: Boolean,
  val symbol: Boolean,
) {
  val valid get() = length && uppercase && lowercase && number && symbol

  companion object {
    const val MIN_LENGTH = 7

    fun check(value: CharSequence): MasterPasswordRules {
      var count = 0
      var upper = false
      var lower = false
      var digit = false
      var special = false
      var index = 0
      while (index < value.length) {
        val cp = Character.codePointAt(value, index)
        index += Character.charCount(cp)
        count++
        upper = upper || Character.isUpperCase(cp)
        lower = lower || Character.isLowerCase(cp)
        digit = digit || Character.isDigit(cp)
        // Unicode punctuation and symbols, including underscores and emoji. Spaces don't qualify.
        when (Character.getType(cp)) {
          in Character.DASH_PUNCTUATION.toInt()..Character.FINAL_QUOTE_PUNCTUATION.toInt() -> special = true
        }
      }
      return MasterPasswordRules(count >= MIN_LENGTH, upper, lower, digit, special)
    }
  }
}

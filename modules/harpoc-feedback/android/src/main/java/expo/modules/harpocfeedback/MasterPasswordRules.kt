package expo.modules.harpocfeedback

// Inspect the native editable in place. Keep only the results, never a copy of the password.
// Only new master passwords are checked. Older ones always keep opening the vault.
// Length matters most, because someone who gets hold of a backup file can guess at leisure.
internal data class MasterPasswordRules(val length: Boolean, val uncommon: Boolean) {
  val valid get() = length && uncommon

  companion object {
    const val MIN_LENGTH = 12
    private const val LEFT_OVER = 7
    // Things people type first. Whatever is left after removing them has to do the work.
    private val common = listOf(
      "passwords", "password", "passw0rd", "p@ssw0rd", "p@ssword", "qwertyuiop", "qwerty", "asdfghjkl", "zxcvbnm", "azerty",
      "iloveyou", "letmein", "welcome", "harpoc", "administrator", "admin", "master", "secret", "sunshine", "princess",
      "football", "basketball", "baseball", "dragon", "monkey", "superman", "batman", "pokemon", "facebook", "google",
      "android", "samsung", "philippines", "pilipinas", "mahalkita", "mahal", "love", "login", "hello", "pogi", "ganda",
    ).sortedByDescending { it.length }

    fun check(value: CharSequence): MasterPasswordRules {
      val points = IntArray(value.length)
      var count = 0
      var index = 0
      while (index < value.length) {
        val cp = Character.codePointAt(value, index)
        index += Character.charCount(cp)
        points[count++] = Character.toLowerCase(cp)
      }
      var useful = 0
      val seen = IntArray(count)
      var distinct = 0
      var i = 0
      while (i < count) {
        val skip = common.firstOrNull { word -> word.length <= count - i && word.indices.all { points[i + it] == word[it].code } }?.length ?: 0
        if (skip > 0) { i += skip; continue }
        val cp = points[i]
        // aaaa, 1234 and 9876 add nothing after their first two characters.
        val step = if (i >= 2) points[i - 1] - points[i - 2] else 9
        val run = i >= 2 && step in -1..1 && cp - points[i - 1] == step
        if (!run && !Character.isWhitespace(cp)) {
          useful++
          if ((0 until distinct).none { seen[it] == cp }) seen[distinct++] = cp
        }
        i++
      }
      points.fill(0)
      seen.fill(0)
      return MasterPasswordRules(count >= MIN_LENGTH, useful >= LEFT_OVER && distinct >= 5)
    }
  }
}

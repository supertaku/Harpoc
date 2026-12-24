package expo.modules.harpocfeedback

import java.security.SecureRandom

// Letters and signs that are easy to mix up (l, I, 1, O, 0) are left out.
internal object PasswordMaker {
  private const val LOWER = "abcdefghijkmnopqrstuvwxyz"
  private const val UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"
  private const val DIGITS = "23456789"
  private const val SIGNS = "!@#$%&*?-_+="
  private val random = SecureRandom()

  fun make(length: Int, symbols: Boolean): String {
    val size = length.coerceIn(8, 64)
    val groups = listOf(LOWER, UPPER, DIGITS) + if (symbols) listOf(SIGNS) else emptyList()
    val all = groups.joinToString("")
    // One from each group first, because many sites insist on it, then a fair shuffle.
    val picked = groups.map { it[random.nextInt(it.length)] }.toMutableList()
    while (picked.size < size) picked.add(all[random.nextInt(all.length)])
    for (i in picked.lastIndex downTo 1) { val j = random.nextInt(i + 1); picked[i] = picked[j].also { picked[j] = picked[i] } }
    return String(picked.toCharArray())
  }
}

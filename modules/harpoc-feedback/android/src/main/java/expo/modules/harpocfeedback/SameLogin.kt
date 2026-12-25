package expo.modules.harpocfeedback

// The one rule for "is this the same login?", as in src/features/demo/same.ts.
// Both sides run tests/same-login/samples.json, so change them together.
internal object SameLogin {
  // Kept for a login saved without a username. The saved format always needs one.
  const val NO_USERNAME = "No username"

  // Sure: one account. Maybe: ask first. Null: two different logins.
  enum class Likeness { SURE, MAYBE }
  class Known(val name: String, val identity: String, val sites: List<String>, val packages: List<String>)

  fun plain(text: String): String {
    val out = StringBuilder()
    for (c in VaultFormat.trimmed(text)) if (!VaultFormat.isSpace(c)) out.append(c) else if (!out.endsWith(" ")) out.append(' ')
    return out.toString().lowercase()
  }
  fun hasUsername(identity: String) = plain(identity).let { it.isNotEmpty() && it != NO_USERNAME.lowercase() }
  private fun user(identity: String) = if (hasUsername(identity)) plain(identity) else ""
  fun sameUser(a: String, b: String) = user(a) == user(b)

  fun likeness(a: Known, b: Known): Likeness? {
    val name = user(a.identity)
    if (name != user(b.identity)) return null
    if (a.sites.any { it in b.sites } || a.packages.any { it in b.packages }) return if (name.isEmpty()) Likeness.MAYBE else Likeness.SURE
    // Two websites that both call themselves Portal are two logins, even with one username.
    if (a.sites.isNotEmpty() && b.sites.isNotEmpty()) return null
    return if (plain(a.name) == plain(b.name)) Likeness.MAYBE else null
  }
}

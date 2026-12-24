package expo.modules.harpocfeedback

import java.net.IDN
import java.net.URI
import java.util.Locale

// Decides when two web addresses belong to the same owner. Pure code with no Android
// calls, so it is tested on its own. An address that can't be read is never a match.
internal class SiteRules(lines: Sequence<String>) {
  private val rules = HashSet<String>()
  private val exceptions = HashSet<String>()

  init {
    for (raw in lines) {
      val line = raw.trim()
      when {
        line.isEmpty() || line.startsWith("//") -> Unit
        line.startsWith("!") -> exceptions.add(line.substring(1))
        else -> rules.add(line)
      }
    }
    // A missing or cut-short list would treat shared endings such as com.ph as one owner.
    check("com" in rules && "com.ph" in rules && "github.io" in rules) { "Domain rules are incomplete" }
  }

  // accounts.example.com.ph -> example.com.ph. Null for shared endings, numbers and odd hosts.
  fun site(host: String?): String? {
    val name = cleanHost(host) ?: return null
    val labels = name.split('.')
    var suffix = 1
    for (start in labels.indices) {
      val candidate = labels.subList(start, labels.size)
      val text = candidate.joinToString(".")
      if (text in exceptions) { suffix = candidate.size - 1; break }
      val wild = (listOf("*") + candidate.drop(1)).joinToString(".")
      if (text in rules || (candidate.size > 1 && wild in rules)) { suffix = candidate.size; break }
    }
    if (labels.size <= suffix) return null
    return labels.takeLast(suffix + 1).joinToString(".")
  }

  fun same(first: String?, second: String?): Boolean {
    val site = site(first) ?: return false
    return site == site(second)
  }

  // What a person may type or paste: example.com, www.example.com or a full https address.
  fun typed(text: String?): String? {
    val value = text?.trim().orEmpty()
    if (value.isEmpty() || value.length > 2000 || value.any { it.isWhitespace() || it.isISOControl() }) return null
    if (!value.contains("://")) return site(value.substringBefore('/').substringBefore('?').substringBefore('#'))
    val uri = runCatching { URI(value) }.getOrNull() ?: return null
    if (!uri.scheme.equals("https", ignoreCase = true) || uri.userInfo != null) return null
    return site(uri.host)
  }

  companion object {
    private val label = Regex("[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?")

    fun cleanHost(host: String?): String? {
      val text = host?.trim()?.removeSuffix(".") ?: return null
      if (text.isEmpty() || text.length > 253) return null
      val ascii = runCatching { IDN.toASCII(text, IDN.USE_STD3_ASCII_RULES) }.getOrNull()
        ?.lowercase(Locale.ROOT) ?: return null
      val labels = ascii.split('.')
      if (ascii.length > 253 || labels.size < 2 || !labels.all(label::matches)) return null
      // 192.168.1.1 and similar have no owner that can be compared.
      if (labels.last().all { it in '0'..'9' }) return null
      return ascii
    }
  }
}

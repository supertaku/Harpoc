package expo.modules.harpocfeedback

import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction
import org.json.JSONObject

// Password files that travel between apps: plain text, one login per line. Pure code, tested on its own.
internal object PasswordTable {
  // Null when the file isn't text, such as a locked or zipped one.
  fun text(bytes: ByteArray): String? {
    val wide = bytes.size >= 2 && ((bytes[0] == 0xff.toByte() && bytes[1] == 0xfe.toByte()) || (bytes[0] == 0xfe.toByte() && bytes[1] == 0xff.toByte()))
    val set = if (wide) Charsets.UTF_16 else Charsets.UTF_8
    val text = runCatching {
      set.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT)
        .decode(ByteBuffer.wrap(bytes)).toString()
    }.getOrNull() ?: return null
    val start = text.trimStart('\ufeff', ' ', '\n', '\r', '\t')
    // A table never starts like this. Those are other kinds of files.
    return text.takeIf { '\u0000' !in it && start.isNotEmpty() && start[0] != '{' && start[0] != '[' && start[0] != '<' }
  }

  private fun cell(value: String) =
    if (value.any { it == '"' || it == ',' || it == '\n' || it == '\r' } || value != value.trim()) "\"" + value.replace("\"", "\"\"") + "\"" else value

  // The layout Google uses, which most password apps can read. Deleted logins stay behind.
  fun write(doc: JSONObject): String {
    fun pairs(key: String) = doc.getJSONArray(key).let { list ->
      (0 until list.length()).associate { list.getJSONArray(it).getInt(0) to list.getJSONArray(it).getJSONObject(1) } }
    val records = pairs("records")
    val links = pairs("links")
    val out = StringBuilder("name,url,username,password,note\r\n")
    val friends = doc.getJSONArray("friends")
    for (i in 0 until friends.length()) {
      val friend = friends.getJSONObject(i)
      val record = records[friend.getInt("id")] ?: continue
      if (friend.has("deletedAt") || friend.optBoolean("empty")) continue
      val name = friend.getString("name")
      val line = if (record.getBoolean("note")) listOf(name, "", "", "", record.getString("value")) else {
        val link = links[friend.getInt("id")]
        val sites = link?.getJSONArray("sites")?.let { list -> (0 until list.length()).map(list::getString) }.orEmpty()
        val apps = link?.getJSONArray("apps")?.let { list -> (0 until list.length()).map { list.getJSONObject(it).getString("label") } }.orEmpty()
        val more = listOf(record.optString("memo"),
          if (sites.size > 1) "Also used on: " + sites.drop(1).joinToString(", ") else "",
          if (apps.isNotEmpty()) "Apps: " + apps.joinToString(", ") else "").filter { it.isNotEmpty() }
        listOf(name, sites.firstOrNull()?.let { "https://$it/" } ?: "", friend.getString("identity").takeIf(SameLogin::hasUsername).orEmpty(), record.getString("value"), more.joinToString("\n"))
      }
      out.append(line.joinToString(",", transform = ::cell)).append("\r\n")
    }
    return out.toString()
  }
}

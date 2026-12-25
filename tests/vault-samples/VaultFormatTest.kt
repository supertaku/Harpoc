package expo.modules.harpocfeedback

import java.io.File
import org.json.JSONArray
import org.json.JSONObject

// Standalone test, run by tests/evaluation/kotlin-tests.sh or on a phone. Android's JSONObject has no keySet().
private val JSONObject.keySet get() = keys().asSequence().toSet()
private fun same(a: Any?, b: Any?): Boolean = when {
  a is JSONObject && b is JSONObject -> a.keySet == b.keySet && a.keySet.all { same(a.get(it), b.get(it)) }
  a is JSONArray && b is JSONArray -> a.length() == b.length() && (0 until a.length()).all { same(a.get(it), b.get(it)) }
  a is Number && b is Number -> a.toDouble() == b.toDouble()
  else -> a == b
}

fun main(args: Array<String>) {
  val samples = JSONObject(File(args[0]).readText())
  fun list(key: String) = samples.getJSONArray(key).let { a -> (0 until a.length()).map(a::getJSONObject) }
  fun parsed(doc: JSONObject) = runCatching { VaultFormat.parse(doc.toString()) }
  for (s in list("good")) check(same(parsed(s.getJSONObject("doc")).getOrThrow(), s.getJSONObject("doc"))) { s.getString("name") }
  for (s in list("bad")) check(parsed(s.getJSONObject("doc")).isFailure) { "Accepted: ${s.getString("name")}" }
  for (s in list("repairable") + list("upgrade"))
    check(same(parsed(s.getJSONObject("doc")).getOrThrow(), s.getJSONObject("result"))) { s.getString("name") }

  check(VaultFormat.parse("{}") == null && VaultFormat.revision("{}") == 0L)
  val two = list("upgrade").first { it.getString("name") == "version 2" }.getJSONObject("doc").toString()
  check(VaultFormat.revision(two) == 7L && VaultFormat.revision(VaultFormat.encode(VaultFormat.parse(two)!!)) == 8L)
  val old = list("upgrade").first { it.getString("name") == "version 1" }.getJSONObject("doc").toString()
  check(VaultFormat.revision(old) == 0L)
  val doc = VaultFormat.parse(old)!!
  // Only ordinary logins may be offered: not the note, the blank, or the one with a question.
  check(VaultFormat.logins(doc).map { it.id } == listOf(0, 4))
  check(VaultFormat.logins(doc)[0].apps.single().packageName == "com.example.mail")
  VaultFormat.addSite(doc, 4, "shop.example")
  VaultFormat.addSite(doc, 4, "shop.example")
  VaultFormat.addApp(doc, 0, AppTarget("com.example.mail", "Mail", "new"))
  VaultFormat.addApp(doc, 0, AppTarget("com.example.two", "Two", "cd"))
  check(runCatching { VaultFormat.addSite(doc, 1, "a.example") }.isFailure)
  check(runCatching { VaultFormat.addSite(doc, 2, "a.example") }.isFailure)
  VaultFormat.setPassword(doc, 0, "Changed", 50)
  VaultFormat.setPassword(doc, 0, "Changed", 60)
  fun record(from: JSONObject) = from.getJSONArray("records").getJSONArray(0).getJSONObject(1)
  check(record(doc).getLong("changedAt") == 50L && record(doc).getJSONArray("oldPasswords").length() == 1)
  val id = VaultFormat.addLogin(doc, " Fresh ", " me@example.com ", " keeps spaces ", 10_001)
  check(id == 9)
  VaultFormat.tellApart(doc, id, listOf(4))
  val saved = VaultFormat.encode(doc)
  check(VaultFormat.revision(saved) == 1L)
  check(VaultFormat.parse(saved)!!.getJSONArray("apart").toString() == "[[4,9]]")
  val back = VaultFormat.logins(VaultFormat.parse(saved)!!).associateBy { it.id }
  check(back.keys == setOf(0, 4, 9) && back[0]!!.password == "Changed" && back[0]!!.portrait == "aGk=")
  check(back[0]!!.apps.map { it.signers } == listOf("new", "cd") && back[4]!!.sites == listOf("shop.example"))
  check(back[9]!!.name == "Fresh" && back[9]!!.identity == "me@example.com" && back[9]!!.password == " keeps spaces ")
  check(runCatching { VaultFormat.addLogin(doc, "x", " \u00a0", "y", 1) }.isFailure)
  val deleted = VaultFormat.parse(list("good")[0].getJSONObject("doc").toString())!!
  check(VaultFormat.logins(deleted).map { it.id } == listOf(0))
  for (i in 1..9) VaultFormat.setPassword(deleted, 0, "Next $i", 100L + i)
  val kept = record(VaultFormat.parse(VaultFormat.encode(deleted))!!)
  check(kept.getJSONArray("oldPasswords").let { it.length() == 5 && it.getJSONObject(0).getString("value") == "Next 8" })
  check(kept.getString("memo").startsWith("PIN 0000"))
  // Password files: every odd symbol survives, notes and extras come along, deleted logins stay behind.
  val out = VaultFormat.parse("{}") ?: VaultFormat.parse(old)!!
  VaultFormat.setPassword(out, 4, "a,\"b\"\n é漢 ", 50)
  val file = PasswordTable.write(out)
  check(file.startsWith("name,url,username,password,note\r\n") && "\"a,\"\"b\"\"\n é漢 \"" in file) { "Written badly" }
  check(PasswordTable.text(file.toByteArray()) == file)
  check(PasswordTable.text(("\ufeffa,b").toByteArray(Charsets.UTF_16LE)) == "a,b" && PasswordTable.text(ByteArray(9) { 0xff.toByte() }) == null)
  check(listOf("", "{\"items\":[]}", "<xml>", "PK\u0000x").all { PasswordTable.text(it.toByteArray()) == null })
  println("VaultFormat: ${samples.keySet.sumOf { samples.getJSONArray(it).length() }} shared samples and edits passed")
}

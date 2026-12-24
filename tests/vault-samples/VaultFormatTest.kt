package expo.modules.harpocfeedback

import java.io.File
import org.json.JSONArray
import org.json.JSONObject

// Standalone JVM test, run by tests/evaluation/kotlin-tests.sh.
private fun same(a: Any?, b: Any?): Boolean = when {
  a is JSONObject && b is JSONObject -> a.keySet() == b.keySet() && a.keySet().all { same(a.get(it), b.get(it)) }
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
  val old = list("upgrade")[0].getJSONObject("doc").toString()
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
  VaultFormat.setPassword(doc, 0, "Changed")
  val id = VaultFormat.addLogin(doc, " Fresh ", " me@example.com ", " keeps spaces ", 10_001)
  check(id == 9)
  val saved = VaultFormat.encode(doc)
  check(VaultFormat.revision(saved) == 1L)
  val back = VaultFormat.logins(VaultFormat.parse(saved)!!).associateBy { it.id }
  check(back.keys == setOf(0, 4, 9) && back[0]!!.password == "Changed" && back[0]!!.portrait == "aGk=")
  check(back[0]!!.apps.map { it.signers } == listOf("new", "cd") && back[4]!!.sites == listOf("shop.example"))
  check(back[9]!!.name == "Fresh" && back[9]!!.identity == "me@example.com" && back[9]!!.password == " keeps spaces ")
  check(runCatching { VaultFormat.addLogin(doc, "x", " \u00a0", "y", 1) }.isFailure)
  val deleted = VaultFormat.parse(list("good")[0].getJSONObject("doc").toString())!!
  check(VaultFormat.logins(deleted).map { it.id } == listOf(0))
  println("VaultFormat: ${samples.keySet().sumOf { samples.getJSONArray(it).length() }} shared samples and edits passed")
}

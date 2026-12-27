package expo.modules.harpocfeedback

import org.json.JSONArray
import org.json.JSONObject

internal data class SavedLogin(val id: Int, val name: String, val identity: String, val password: String,
  val portrait: String, val apps: List<AppTarget>, val sites: List<String>)

// The saved document, version 3. These checks mirror parseVault in src/features/demo/vaultDocument.ts,
// and both sides run tests/vault-samples/samples.json. Accepting something here that the app
// rejects would lock a person out of their logins, so change both together.
internal object VaultFormat {
  private const val MAX_ID = 2_147_483_647L
  private const val MAX_SAFE = 9_007_199_254_740_991L
  private const val TEMPLATES = 17
  private const val MARKERS = 5
  private const val OLD_PASSWORDS = 5
  private const val LONGEST_MEMO = 10_000
  private const val LONGEST_NAME = 40
  private const val SPOTS = 1_200_000L
  private val site = Regex("(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?")

  private fun need(valid: Boolean) = check(valid) { "Invalid saved logins" }

  // The same characters JavaScript's trim() removes. Kotlin's isBlank differs on a few.
  fun isSpace(c: Char) = c.jsSpace()
  private fun Char.jsSpace() = this in '\t'..'\r' || this == ' ' || this == '\u00a0' || this == '\u1680' ||
    this in '\u2000'..'\u200a' || this == '\u2028' || this == '\u2029' || this == '\u202f' ||
    this == '\u205f' || this == '\u3000' || this == '\ufeff'
  fun isText(value: Any?): Boolean = value is String && value.any { !it.jsSpace() }
  fun trimmed(value: String) = value.trim { it.jsSpace() }

  // JSONObject.getInt("1") silently converts, so look at the value itself.
  private fun whole(value: Any?): Long? = when (value) {
    is Int -> value.toLong()
    is Long -> value
    is Number -> value.toDouble().takeIf { it == Math.floor(it) && Math.abs(it) <= MAX_SAFE }?.toLong()
    else -> null
  }
  private fun index(value: Any?, limit: Long = MAX_ID) = whole(value)?.let { it in 0 until limit } == true
  private fun JSONObject.only(vararg keys: String) = keys().asSequence().all { it in keys }
  private fun JSONObject.id(): Int = whole(opt("id"))!!.toInt()
  private fun JSONObject.yes(key: String) = opt(key) == true
  private fun JSONObject.optionalFlag(key: String) = !has(key) || opt(key) is Boolean
  private fun JSONObject.optionalText(key: String) = !has(key) || opt(key) is String
  private fun JSONArray.objects() = (0 until length()).map { get(it) as? JSONObject ?: error("Invalid saved logins") }
  private fun JSONArray.pairs(): List<Pair<Int, JSONObject>> = (0 until length()).map { i ->
    val pair = get(i) as? JSONArray
    need(pair != null && pair.length() == 2 && index(pair.get(0)) && pair.get(1) is JSONObject)
    whole(pair!!.get(0))!!.toInt() to pair.getJSONObject(1)
  }
  private fun JSONObject.list(key: String) = opt(key) as? JSONArray ?: error("Invalid saved logins")

  private fun look(value: Any?): Boolean {
    if (value !is JSONObject || !value.only("id", "bodyAssetId", "topAssetId", "pantsAssetId", "footwearAssetId",
        "eyeAssetId", "outfitAssetId", "hairAssetIds", "accessoryAssetIds", "paletteSelections")) return false
    if (listOf("id", "bodyAssetId", "topAssetId", "pantsAssetId", "footwearAssetId").any { value.opt(it) !is String }) return false
    if (!value.optionalText("eyeAssetId") || !value.optionalText("outfitAssetId")) return false
    for (key in listOf("hairAssetIds", "accessoryAssetIds")) if (value.has(key)) {
      val list = value.opt(key) as? JSONArray ?: return false
      if ((0 until list.length()).any { list.get(it) !is String }) return false
    }
    if (!value.has("paletteSelections")) return true
    val palette = value.opt("paletteSelections") as? JSONObject ?: return false
    return palette.keys().asSequence().all { palette.opt(it) is String }
  }

  private fun date(value: Any?) = whole(value)?.let { it in 1..MAX_SAFE } == true
  // Extra details, the change date and earlier passwords. Only logins have them.
  private fun extras(record: JSONObject): Boolean {
    if (record.yes("note")) return listOf("memo", "changedAt", "oldPasswords").none(record::has)
    if (record.has("memo") && !(isText(record.opt("memo")) && record.getString("memo").length <= LONGEST_MEMO)) return false
    if (record.has("changedAt") && !date(record.opt("changedAt"))) return false
    if (!record.has("oldPasswords")) return true
    val list = record.opt("oldPasswords") as? JSONArray ?: return false
    return list.length() in 1..OLD_PASSWORDS && list.objects().all {
      it.only("value", "replacedAt") && isText(it.opt("value")) && date(it.opt("replacedAt")) }
  }

  // Null means the vault was created but the town has never been opened.
  fun parse(payload: String): JSONObject? {
    val data = JSONObject(payload)
    if (data.length() == 0) return null
    val version = whole(data.opt("version"))
    need(version in 1L..3L)
    // Version 3 only added the optional extras of a login, so version 2 needs no other change.
    val latest = version != 1L
    if (latest) {
      need(data.only("version", "revision", "friends", "rooms", "records", "links", "nextId", "apart", "owner"))
      need(whole(data.opt("revision"))?.let { it in 0..MAX_SAFE } == true)
    }
    val rooms = data.list("rooms").objects()
    need(rooms.isNotEmpty() && rooms.all {
      it.only("name", "theme") && isText(it.opt("name")) && index(it.opt("theme"), TEMPLATES.toLong()) })

    val people = LinkedHashMap<Int, JSONObject>()
    for (friend in data.list("friends").objects()) {
      need(index(friend.opt("id")) && friend.id() !in people)
      val id = friend.id()
      need(friend.only("id", "name", "identity", "space", "sprite", "badge", "head", "marker", "look",
        "note", "empty", "originRoom", "originSprite", *(if (latest) arrayOf("deletedAt", "seat") else emptyArray())))
      need(isText(friend.opt("name")))
      need(friend.optionalFlag("empty") && friend.optionalFlag("note"))
      if (friend.yes("empty")) need(friend.opt("identity") == "" && friend.opt("badge") == "" && !friend.yes("note") &&
        !friend.has("deletedAt"))
      else need(isText(friend.opt("identity")) && isText(friend.opt("badge")))
      need(index(friend.opt("space"), rooms.size.toLong()))
      // Looks are only decoration. Never lose a login over a missing outfit number.
      if (!index(friend.opt("sprite"))) friend.put("sprite", 10_000 + id % 1_000_000)
      need(friend.optionalText("head"))
      need(!friend.has("marker") || index(friend.opt("marker"), MARKERS.toLong()))
      need(!friend.has("originRoom") || index(friend.opt("originRoom"), rooms.size.toLong()))
      if (friend.has("originSprite") && !index(friend.opt("originSprite"))) friend.put("originSprite", friend.get("sprite"))
      need(!friend.has("look") || look(friend.opt("look")))
      // Only where they sit in town.
      if (friend.has("seat") && !index(friend.opt("seat"), SPOTS)) friend.remove("seat")
      need(!friend.has("deletedAt") || whole(friend.opt("deletedAt"))?.let { it in 1..MAX_SAFE } == true)
      people[id] = friend
    }

    val records = HashMap<Int, JSONObject>()
    for ((id, record) in data.list("records").pairs()) {
      need(id in people && id !in records && isText(record.opt("value")) && record.opt("note") is Boolean)
      need((!record.has("question") || isText(record.opt("question"))) && (!record.has("answer") || isText(record.opt("answer"))))
      need(record.has("question") == record.has("answer"))
      need(extras(record))
      need(index(record.opt("misses"), 3) && whole(record.opt("until"))?.let { it in 0..MAX_SAFE } == true)
      records[id] = record
    }
    for ((id, friend) in people) need(if (friend.yes("empty")) id !in records
      else records[id]?.get("note") == friend.yes("note"))
    if (latest || data.has("nextId"))
      need(index(data.opt("nextId"), MAX_ID + 1) && people.keys.all { it < whole(data.opt("nextId"))!! })

    fun linkable(id: Int) = records[id].let { it != null && it.get("note") == false && !it.has("question") }
    val seen = HashSet<Int>()
    if (!latest) {
      val links = JSONArray()
      for ((id, app) in data.list("bindings").pairs()) {
        need(linkable(id) && seen.add(id) && listOf("packageName", "label", "signers").all { isText(app.opt(it)) } &&
          app.opt("portrait") is String)
        links.put(JSONArray().put(id).put(JSONObject().put("portrait", app.get("portrait"))
          .put("apps", JSONArray().put(target(app.getString("packageName"), app.getString("label"), app.getString("signers"))))
          .put("sites", JSONArray())))
      }
      val next = if (data.has("nextId")) whole(data.get("nextId"))!! else (people.keys.maxOrNull() ?: -1) + 1L
      return JSONObject().put("version", 3).put("revision", 0).put("friends", data.get("friends"))
        .put("rooms", data.get("rooms")).put("records", data.get("records")).put("links", links).put("nextId", next)
    }
    for ((id, link) in data.list("links").pairs()) {
      need(linkable(id) && seen.add(id) && link.only("portrait", "apps", "sites") && link.opt("portrait") is String)
      val apps = link.list("apps").objects()
      need(apps.all { app -> app.only("packageName", "label", "signers") &&
        listOf("packageName", "label", "signers").all { isText(app.opt(it)) } })
      need(apps.distinctBy { it.getString("packageName") }.size == apps.size)
      val sites = link.list("sites")
      val hosts = (0 until sites.length()).map { sites.get(it) }
      need(hosts.all { it is String && validSite(it) } && hosts.distinct().size == hosts.size)
    }
    // Only a hint, so a damaged one is left out instead of locking anyone out.
    if (!apart(data.opt("apart"), records)) data.remove("apart")
    if (!owner(data.opt("owner"))) data.remove("owner")
    return data.put("version", 3)
  }

  // Whose Harpoc this is and since when, for their Harpoc ID.
  private fun owner(value: Any?) = value is JSONObject && value.only("since", "name") && date(value.opt("since")) &&
    (!value.has("name") || (isText(value.opt("name")) && value.getString("name").length <= LONGEST_NAME))

  // Logins someone said are different, as groups in which everyone differs from everyone else.
  private fun apart(value: Any?, records: Map<Int, JSONObject>): Boolean {
    val groups = value as? JSONArray ?: return false
    return groups.length() > 0 && (0 until groups.length()).all { g ->
      val group = groups.get(g) as? JSONArray ?: return false
      val ids = (0 until group.length()).map { group.get(it) }
      ids.size > 1 && ids.all { index(it) && records[whole(it)!!.toInt()]?.get("note") == false } && ids.distinctBy { whole(it) }.size == ids.size
    }
  }

  // The new login only looks like these. Harpoc won't ask about them again.
  fun tellApart(doc: JSONObject, id: Int, others: List<Int>) {
    if (others.isEmpty()) return
    val groups = doc.optJSONArray("apart") ?: JSONArray().also { doc.put("apart", it) }
    for (other in others) groups.put(JSONArray().put(other).put(id))
  }

  // Shape only. The domain list is never consulted here, or updating it could stop a vault opening.
  fun validSite(value: String) = site.matches(value) && !value.substringAfterLast('.').all { it in '0'..'9' }

  // What the store compares before it accepts a save. Version 1 and a new vault count as 0.
  fun revision(payload: String): Long {
    val data = JSONObject(payload)
    return if ((whole(data.opt("version")) ?: 0L) >= 2L) whole(data.opt("revision")) ?: error("Invalid saved logins") else 0L
  }

  fun encode(doc: JSONObject): String {
    doc.put("revision", whole(doc.opt("revision"))!! + 1)
    return doc.toString().also { parse(it) }
  }

  // Everything that may be offered. Notes, blanks, deleted logins and logins with a question are left out.
  fun logins(doc: JSONObject): List<SavedLogin> {
    val records = doc.getJSONArray("records").pairs().toMap()
    val links = doc.getJSONArray("links").pairs().toMap()
    return doc.getJSONArray("friends").objects().mapNotNull { friend ->
      val record = records[friend.id()] ?: return@mapNotNull null
      if (friend.yes("empty") || friend.yes("note") || friend.has("deletedAt") || record.has("question")) return@mapNotNull null
      val link = links[friend.id()]
      SavedLogin(friend.id(), friend.getString("name"), friend.getString("identity"), record.getString("value"),
        link?.getString("portrait")?.takeIf { it.length <= 100_000 } ?: "",
        link?.getJSONArray("apps")?.objects()?.map {
          AppTarget(it.getString("packageName"), it.getString("label"), it.getString("signers")) }.orEmpty(),
        link?.getJSONArray("sites")?.let { list -> (0 until list.length()).map(list::getString) }.orEmpty())
    }
  }

  // Names only, so Harpoc can say one like this is already here. Their passwords stay behind the question.
  fun guarded(doc: JSONObject): List<SameLogin.Known> {
    val records = doc.getJSONArray("records").pairs().toMap()
    return doc.getJSONArray("friends").objects().filter { friend ->
      !friend.yes("empty") && !friend.yes("note") && !friend.has("deletedAt") && records[friend.id()]?.has("question") == true
    }.map { SameLogin.Known(it.getString("name"), it.getString("identity"), emptyList(), emptyList()) }
  }

  private fun target(pkg: String, label: String, signers: String) =
    JSONObject().put("packageName", pkg).put("label", label).put("signers", signers)

  private fun link(doc: JSONObject, id: Int): JSONObject {
    check(logins(doc).any { it.id == id }) { "Login can't be linked" }
    val links = doc.getJSONArray("links")
    links.pairs().firstOrNull { it.first == id }?.let { return it.second }
    return JSONObject().put("portrait", "").put("apps", JSONArray()).put("sites", JSONArray())
      .also { links.put(JSONArray().put(id).put(it)) }
  }

  fun addApp(doc: JSONObject, id: Int, app: AppTarget) {
    val entry = link(doc, id)
    val others = entry.getJSONArray("apps").objects().filter { it.getString("packageName") != app.packageName }
    entry.put("apps", JSONArray(others).put(target(app.packageName, app.label, app.signers)))
  }

  fun addSite(doc: JSONObject, id: Int, host: String) {
    val sites = link(doc, id).getJSONArray("sites")
    if ((0 until sites.length()).none { sites.getString(it) == host }) sites.put(host)
  }

  // The password it replaces is kept, in case the website never saved the new one.
  fun setPassword(doc: JSONObject, id: Int, password: String, now: Long = System.currentTimeMillis()) {
    check(isText(password) && logins(doc).any { it.id == id }) { "Login can't be updated" }
    val record = doc.getJSONArray("records").pairs().first { it.first == id }.second
    val old = record.getString("value")
    if (old == password) return
    val earlier = record.optJSONArray("oldPasswords")?.objects().orEmpty()
    val kept = listOf(JSONObject().put("value", old).put("replacedAt", now)) + earlier
    record.put("value", password).put("changedAt", now).put("oldPasswords", JSONArray(kept.take(OLD_PASSWORDS)))
  }

  // A new character moves into the first place holding this login.
  fun addLogin(doc: JSONObject, name: String, identity: String, password: String, look: Int,
    now: Long = System.currentTimeMillis()): Int {
    check(isText(name) && isText(identity) && isText(password)) { "Login is incomplete" }
    val id = whole(doc.get("nextId"))!!.toInt()
    doc.getJSONArray("friends").put(JSONObject().put("id", id).put("name", trimmed(name)).put("identity", trimmed(identity))
      .put("space", 0).put("sprite", look).put("badge", "🔑"))
    doc.getJSONArray("records").put(JSONArray().put(id).put(JSONObject().put("value", password).put("note", false)
      .put("misses", 0).put("until", 0).put("changedAt", now)))
    doc.put("nextId", id + 1)
    return id
  }
}

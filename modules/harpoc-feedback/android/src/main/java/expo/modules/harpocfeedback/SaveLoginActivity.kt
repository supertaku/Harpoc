package expo.modules.harpocfeedback

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import androidx.annotation.RequiresApi
import java.util.UUID

// A typed login waiting for its owner to say yes. Memory only, for two minutes at most.
internal object PendingLogin {
  class Entry(val place: FillPlace, val identity: String, val password: String, val expires: Long)
  private val handler = Handler(Looper.getMainLooper())
  private var id: String? = null
  private var entry: Entry? = null

  @Synchronized fun clear() {
    handler.removeCallbacksAndMessages(null)
    id = null
    entry = null
  }
  @Synchronized fun hold(place: FillPlace, identity: String, password: String): String {
    clear()
    entry = Entry(place, identity, password, SystemClock.elapsedRealtime() + 120_000L)
    handler.postDelayed({ clear() }, 120_000L)
    return UUID.randomUUID().toString().also { id = it }
  }
  // The one still waiting, if nobody has opened it yet.
  @Synchronized fun waiting(): String? = id?.takeIf { (entry?.expires ?: 0) > SystemClock.elapsedRealtime() }
  fun screen(c: Context, request: String) = Intent(c, SaveLoginActivity::class.java).setData(Uri.parse("harpoc-save://request/$request"))
    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_MULTIPLE_TASK or Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS)
  @Synchronized fun take(request: String?): Entry? {
    val found = entry?.takeIf { request != null && request == id && it.expires > SystemClock.elapsedRealtime() }
    clear()
    return found
  }
}

@RequiresApi(31)
class SaveLoginActivity : LoginPicker() {
  private lateinit var entry: PendingLogin.Entry
  private var name = ""
  private var identity = ""
  private var saving = false
  override val backdrop get() = if (intent.getBooleanExtra("home", false)) Color.rgb(170, 233, 250) else super.backdrop

  override fun use(login: SavedLogin, from: View) = Unit

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (isFinishing) return
    entry = PendingLogin.take(intent.data?.lastPathSegment) ?: return finish()
    place = entry.place
    identity = entry.identity
    // example.com becomes Example. An app keeps its own name.
    name = if (place.kind == PlaceKind.SITE) label.substringBefore('.').replaceFirstChar { it.uppercase() } else label
    check()
  }

  private fun check() {
    act(Pose.GUARD, getString(R.string.harpoc_save_hello))
    checking = true
    root.postDelayed({
      if (isFinishing || isDestroyed) return@postDelayed
      VaultAccess.select(this, getString(R.string.harpoc_save_title)) { found ->
        checking = false
        if (isFinishing || isDestroyed) { found?.close(); return@select }
        selection = found
        // The login waits two more minutes, so Harpoc can offer to save it once it's open.
        if (found == null && lockChanged { PendingLogin.hold(place, identity, entry.password) }) return@select
        if (found == null) {
          act(Pose.OOPS, getString(R.string.harpoc_save_cancelled))
          show {
            gap(button(getString(R.string.harpoc_try_again), honey) { hideCard(); check() })
            gap(button(getString(R.string.harpoc_not_now), Color.WHITE) { leave() })
          }
        } else decide(found)
      }
    }, if (motion) 800 else 0)
  }

  private fun decide(held: VaultAccess.Selection) {
    val here = held.logins.filter { VaultFill.likely(this, it, place) }
    val same = here.firstOrNull { it.identity.equals(identity, ignoreCase = true) }
      ?: here.singleOrNull()?.takeIf { identity.isEmpty() }
    // The same login may have been typed by hand before Harpoc knew this place. Many people reuse a
    // password, so the name has to agree too, and a login that already belongs somewhere is left alone.
    val elsewhere = held.logins.firstOrNull { it.identity.equals(identity, ignoreCase = true) && it.password == entry.password &&
      it.apps.isEmpty() && it.sites.isEmpty() && alike(it) }
    when {
      same != null && same.password == entry.password -> done(R.string.harpoc_save_same, Pose.GUARD)
      same != null -> {
        act(Pose.THINK, getString(R.string.harpoc_save_update))
        show {
          gap(loginRow(same) { }.apply { isClickable = false })
          gap(button(getString(R.string.harpoc_update), honey) {
            store { VaultAccess.write(this@SaveLoginActivity, held) { VaultFormat.setPassword(it, same.id, entry.password) } } })
          gap(button(getString(R.string.harpoc_keep_old), Color.WHITE) { leave() })
        }
      }
      elsewhere != null -> {
        VaultFill.remember(this, held, elsewhere.id, place)
        done(R.string.harpoc_save_same, Pose.GUARD)
      }
      else -> {
        act(Pose.LETTER, getString(R.string.harpoc_save_ask))
        show {
          lateinit var save: View
          fun refresh() { val ok = name.isNotBlank() && identity.isNotBlank(); save.isEnabled = ok; save.alpha = if (ok) 1f else 0.45f }
          val first = field(getString(R.string.harpoc_name_label)) { name = it; refresh() }
          val second = field(getString(R.string.harpoc_identity_label)) { identity = it; refresh() }
          save = button(getString(R.string.harpoc_save), honey) {
            store(R.string.harpoc_saved) { VaultAccess.write(this@SaveLoginActivity, held) { doc ->
              val id = VaultFormat.addLogin(doc, name, identity, entry.password, 2_000_000 + kotlin.random.Random.nextInt(1_000_000))
              when (place.kind) {
                PlaceKind.SITE -> VaultFormat.addSite(doc, id, place.host!!)
                else -> InstalledApps.target(this@SaveLoginActivity, place.packageName)?.let { VaultFormat.addApp(doc, id, it) }
              }
            } }
          }
          // Kept short: a long page name would push the button off small phones.
          val startName = name.take(40); val startIdentity = identity
          first.setText(startName); second.setText(startIdentity)
          gap(text(getString(R.string.harpoc_name_label), 13f, soft)); gap(first, 4)
          gap(text(getString(R.string.harpoc_identity_label), 13f, soft)); gap(second, 4)
          gap(text(getString(R.string.harpoc_password_hidden), 15f, soft), 12)
          gap(save, 14)
          gap(button(getString(R.string.harpoc_not_now), Color.WHITE) { leave() })
        }
      }
    }
  }

  private fun store(line: Int = R.string.harpoc_updated, write: () -> Boolean) {
    if (saving) return
    saving = true
    if (write()) done(line, Pose.DONE) else {
      Sounds.play(this, "oops")
      // The one lock check may simply have run out. What was typed is still here, so ask again.
      saving = false
      act(Pose.OOPS, getString(R.string.harpoc_save_failed))
      selection?.close()
      show {
        gap(button(getString(R.string.harpoc_try_again), honey) { hideCard(); check() })
        gap(button(getString(R.string.harpoc_not_now), Color.WHITE) { leave() })
      }
    }
  }

  private fun done(line: Int, pose: Pose) {
    Sounds.play(this, "save")
    act(pose, getString(line, name))
    hideCard()
    selection?.close()
    leave(2300)
  }
}

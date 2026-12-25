package expo.modules.harpocfeedback

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.OutcomeReceiver
import android.view.View
import androidx.annotation.RequiresApi
import androidx.credentials.GetCredentialResponse
import androidx.credentials.GetPasswordOption
import androidx.credentials.PasswordCredential
import androidx.credentials.exceptions.ClearCredentialException
import androidx.credentials.exceptions.CreateCredentialException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.provider.*
import java.security.MessageDigest
import java.util.UUID

// Require an ordinary app identified by Android, with the same certificates the phone reports.
// Browsers ask on behalf of websites, which arrive through autofill instead.
@RequiresApi(34)
private fun CallingAppInfo.trusted(c: Context): Boolean = runCatching {
  if (isOriginPopulated() || packageName == c.packageName || Browsers.kind(c, packageName) != BrowserKind.NONE) return false
  val actual = signingInfo.apkContentsSigners?.map { signer ->
    MessageDigest.getInstance("SHA-256").digest(signer.toByteArray())
      .joinToString("") { byte -> "%02x".format(byte.toInt() and 255) }
  }?.sorted()?.joinToString(",")
  !actual.isNullOrEmpty() && actual == InstalledApps.signers(c.packageManager,packageName)
}.getOrDefault(false)

@RequiresApi(34)
private fun Context.request(action: String, pkg: String, id: String): PendingIntent {
  val intent = Intent(this, CredentialChoiceActivity::class.java)
    .setAction(action).setData(Uri.parse("harpoc-choice://request/$id")).putExtra("target",pkg)
  return PendingIntent.getActivity(this,id.hashCode(),intent,PendingIntent.FLAG_MUTABLE)
}

// Holds one authenticated choice for the two OS selector stages. A lock, edit,
// timeout or selection consumes the grant. Nothing is serialized into a route.
internal object CredentialChoice {
  private var current: VaultAccess.Selection? = null
  private val choices = mutableMapOf<String,SavedLogin>()
  private val timer = Handler(Looper.getMainLooper())
  @Synchronized fun clear() {
    timer.removeCallbacksAndMessages(null)
    current?.close()
    current = null
    choices.clear()
  }
  @Synchronized fun begin(value: VaultAccess.Selection) {
    clear()
    current = value
    timer.postDelayed({ clear() },60000)
  }
  @Synchronized fun add(login: SavedLogin) = UUID.randomUUID().toString().also { choices[it] = login }
  @Synchronized fun consume(id: String): Pair<VaultAccess.Selection,SavedLogin>? {
    val choice = choices[id] ?: return null
    val group = current ?: return null
    // The key now belongs to the caller, so forget it here without wiping it.
    current = null
    clear()
    return group to choice
  }
}

@RequiresApi(34)
class HarpocCredentialProvider : CredentialProviderService() {
  override fun onBeginGetCredentialRequest(request: BeginGetCredentialRequest, cancellationSignal: CancellationSignal,
    callback: OutcomeReceiver<BeginGetCredentialResponse, GetCredentialException>) {
    val builder = BeginGetCredentialResponse.Builder()
    val caller = request.callingAppInfo
    if (!cancellationSignal.isCanceled && caller != null && VaultAccess.enabled(this) && VaultStore.exists(this) &&
      request.beginGetCredentialOptions.any { it is BeginGetPasswordOption } && caller.trusted(this)) {
      val intent = request("unlock",caller.packageName, UUID.randomUUID().toString())
      builder.addAuthenticationAction(AuthenticationAction(getString(R.string.harpoc_suggestion), intent))
    }
    callback.onResult(builder.build())
  }
  override fun onClearCredentialStateRequest(request: ProviderClearCredentialStateRequest,
    cancellationSignal: CancellationSignal,callback: OutcomeReceiver<Void?,ClearCredentialException>) {
    CredentialChoice.clear()
    callback.onResult(null)
  }
  override fun onBeginCreateCredentialRequest(request: BeginCreateCredentialRequest,
    cancellationSignal: CancellationSignal,callback: OutcomeReceiver<BeginCreateCredentialResponse,CreateCredentialException>) {
    // Only the user can create and link passwords in Harpoc.
    callback.onResult(BeginCreateCredentialResponse())
  }
}

@RequiresApi(34)
class CredentialChoiceActivity : LoginPicker() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (isFinishing) return
    val pkg = intent.getStringExtra("target") ?: return finish()
    place = FillPlace(PlaceKind.APP, pkg)
    when (intent.action) {
      "unlock" -> unlock(pkg)
      "deliver" -> confirm(pkg)
      else -> finish()
    }
  }

  private fun unlock(pkg: String) {
    val begin = PendingIntentHandler.retrieveBeginGetCredentialRequest(intent) ?: return finish()
    val caller = begin.callingAppInfo ?: return finish()
    val options = begin.beginGetCredentialOptions.filterIsInstance<BeginGetPasswordOption>()
    if (options.isEmpty() || caller.packageName != pkg || !caller.trusted(this)) return finish()
    act(Pose.PEEK, getString(R.string.harpoc_hello, label))
    checking = true
    root.postDelayed({
      if (isFinishing || isDestroyed) return@postDelayed
      VaultAccess.select(this, getString(R.string.harpoc_fill_title, label), ::stranger) { group ->
        checking = false
        if (group == null || !caller.trusted(this)) { group?.close(); finish(); return@select }
        val response = BeginGetCredentialResponse.Builder()
        CredentialChoice.begin(group)
        // Android draws this list, so logins already used here come alone when there are any.
        // It also needs a username for each one.
        val able = group.logins.filter { SameLogin.hasUsername(it.identity) }
        val known = able.filter { VaultFill.likely(this, it, place) }
        for (login in known.ifEmpty { able.sortedBy { it.name.lowercase() } }.take(40)) {
          val option = options.firstOrNull { it.allowedUserIds.isEmpty() || login.identity in it.allowedUserIds } ?: continue
          val next = request("deliver", pkg, CredentialChoice.add(login))
          response.addCredentialEntry(PasswordCredentialEntry.Builder(this, login.identity, next, option)
            .setAutoSelectAllowed(false).setDisplayName(login.name).build())
        }
        val output = Intent()
        PendingIntentHandler.setBeginGetCredentialResponse(output, response.build())
        setResult(RESULT_OK, output)
        finish()
      }
    }, if (motion) 700 else 0)
  }

  private fun confirm(pkg: String) {
    val final = PendingIntentHandler.retrieveProviderGetCredentialRequest(intent) ?: return finish()
    if (final.callingAppInfo.packageName != pkg || !final.callingAppInfo.trusted(this)) return finish()
    val option = final.credentialOptions.singleOrNull() as? GetPasswordOption ?: return finish()
    val (group, login) = CredentialChoice.consume(intent.data?.lastPathSegment ?: return finish()) ?: return finish()
    selection = group
    if (option.allowedUserIds.isNotEmpty() && login.identity !in option.allowedUserIds) return finish()
    if (VaultFill.likely(this, login, place)) use(login, root) else ask(login)
  }

  override fun use(login: SavedLogin, from: View) {
    val held = selection ?: return
    if (!VaultAccess.current(this, held)) return finish()
    val output = Intent()
    PendingIntentHandler.setGetCredentialResponse(output, GetCredentialResponse(PasswordCredential(login.identity, login.password)))
    rememberIfAsked()
    setResult(RESULT_OK, output)
    act(Pose.DONE, getString(R.string.harpoc_done))
    Sounds.play(this, "success")
    hideCard()
    if (motion) root.postDelayed({ finish() }, 620) else finish()
  }
}

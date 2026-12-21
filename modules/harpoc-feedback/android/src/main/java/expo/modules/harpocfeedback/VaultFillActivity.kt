package expo.modules.harpocfeedback

import android.app.Activity
import android.app.KeyguardManager
import android.app.PendingIntent
import android.app.assist.AssistStructure
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.service.autofill.Dataset
import android.service.autofill.FillResponse
import android.view.Gravity
import android.view.View
import android.view.autofill.AutofillManager
import android.view.autofill.AutofillValue
import android.widget.*
import java.util.UUID

// Only the system can obtain this mutable PendingIntent. Do not put a credential
// or an account identifier in it. Recheck the authenticated structure on return.
internal object VaultFill {
  @Suppress("DEPRECATION")
  fun offer(c: Context, pkg: String, fields: List<FillField>): FillResponse? {
    if (fields.isEmpty() || !VaultAccess.linked(c,pkg)) return null
    val presentation = RemoteViews(c.packageName, android.R.layout.simple_list_item_1).apply {
      setTextViewText(android.R.id.text1, "Ask Pip  ·  Harpoc")
    }
    val approval = Intent(c,VaultFillActivity::class.java).apply {
      data = Uri.parse("harpoc-fill://request/" + UUID.randomUUID())
      putExtra("target", pkg)
      putExtra("deadline", SystemClock.elapsedRealtime() + 120000L)
      putParcelableArrayListExtra("fields", ArrayList(fields.map { it.id }))
      putExtra("roles", fields.map { it.password }.toBooleanArray())
    }
    val sender = PendingIntent.getActivity(c, 0, approval, PendingIntent.FLAG_ONE_SHOT or PendingIntent.FLAG_MUTABLE)
    val dataset = Dataset.Builder(presentation).setAuthentication(sender.intentSender)
    for (field in fields) dataset.setValue(field.id, null)
    return FillResponse.Builder().addDataset(dataset.build()).build()
  }
}

// A regular protected system-launched Activity, never a draw-over-other-apps overlay.
open class ResidentApproval : Activity() {
  private val ink = Color.rgb(58,39,47)
  private var pending = false
  private var used = false
  private fun px(value: Int) = (value * resources.displayMetrics.density).toInt()
  private fun panel(fill: Int) = GradientDrawable().apply {
    setColor(fill); setStroke(px(2), ink); cornerRadius = px(16).toFloat()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setResult(RESULT_CANCELED)
    if (!VaultAccess.enabled(this) || !VaultAccess.unlocked(this) || savedInstanceState != null) return finish()
    VaultKeys.secure(this)
    window.setBackgroundDrawableResource(android.R.color.transparent)
    window.setDimAmount(0.40f)
  }

  internal fun ask(pkg: String, heading: String, explanation: String, action: String, accept: () -> Unit) {
    val body = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      background = panel(Color.rgb(255,248,228))
      setPadding(px(18),px(14),px(18),px(12))
    }
    val top = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
    fun label(copy: String, size: Float) = TextView(this).apply {
      text = copy; textSize = size; setTextColor(ink); gravity = Gravity.CENTER
    }
    top.addView(label(heading, 21f).apply { setTypeface(null, Typeface.BOLD) }, LinearLayout.LayoutParams(0,-2,1f))
    val owl = ImageView(this).apply {
      setImageResource(R.drawable.harpoc_autofill_pip)
      translationX = px(84).toFloat()
      rotation = 18f
    }
    top.addView(owl, px(90), px(90))
    body.addView(top, -1,-2)
    body.addView(label(explanation, 16f), -1,-2)
    body.addView(label(pkg, 13f).apply { setPadding(0,px(4),0,px(14)) }, -1,-2)
    val buttons = LinearLayout(this)
    fun button(text: String, fill: Int, click: () -> Unit) {
      val btn = label(text, 16f).apply {
        setTypeface(null, Typeface.BOLD)
        background = panel(fill)
        minHeight = px(52)
        isFocusable = true
        filterTouchesWhenObscured = true
        setOnClickListener { if (!pending && !used) click() }
      }
      buttons.addView(btn, LinearLayout.LayoutParams(0,-2,1f).apply { setMargins(px(3),0,px(3),0) })
    }
    button("Cancel", Color.WHITE) { finish() }
    button(action, Color.rgb(255,211,104)) { pending = true; accept() }
    body.addView(buttons,-1,-2)
    setContentView(ScrollView(this).apply { addView(body) })
    window.setLayout(minOf(resources.displayMetrics.widthPixels - px(32), px(410)), -2)
    owl.animate().translationX(px(8).toFloat()).rotation(-6f).setDuration(370)
      .setInterpolator(android.view.animation.OvershootInterpolator()).start()
  }

  internal fun choose(pkg: String, selection: VaultAccess.Selection, action: String, options: List<BoundLogin>,
                      send: (BoundLogin) -> Unit) {
    if (isFinishing || isDestroyed || options.isEmpty() || !VaultAccess.current(this,selection)) return finish()
    pending = false
    val body = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = panel(Color.rgb(255,248,228))
      setPadding(px(18),px(18),px(18),px(12))
    }
    fun label(copy: String, size: Float) = TextView(this).apply { text = copy; textSize = size; setTextColor(ink) }
    body.addView(label(action,20f).apply { setTypeface(null, Typeface.BOLD) })
    body.addView(label(pkg,13f).apply { setPadding(0,px(4),0,px(12)) })
    fun valid(login: BoundLogin) = !isFinishing && !isDestroyed && hasWindowFocus() &&
      VaultAccess.current(this,selection) && login.target.packageName == pkg &&
      InstalledAutofillApps.matches(this, login.target)
    options.forEach { login ->
      val row = LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL
        setPadding(px(8),px(4),px(8),px(4))
        background = panel(Color.rgb(177,236,207))
        filterTouchesWhenObscured = true
        isFocusable = true
      }
      val portrait = ImageView(this).apply {
        val pic = runCatching {
          val bytes = android.util.Base64.decode(login.portrait, android.util.Base64.DEFAULT)
          android.graphics.BitmapFactory.decodeByteArray(bytes,0,bytes.size)
        }.getOrNull()
        if (pic == null) setImageResource(R.drawable.harpoc_autofill_pip) else setImageBitmap(pic)
      }
      row.addView(portrait,px(68),px(76))
      val copy = label(login.resident + "\n" + login.identity,16f)
      row.addView(copy,LinearLayout.LayoutParams(0,-2,1f))
      row.setOnClickListener {
        if (used) return@setOnClickListener
        if (!valid(login)) return@setOnClickListener finish()
        used = true
        copy.text = "Special delivery!"
        portrait.animate().rotationBy(360f).translationY(-px(24).toFloat()).setDuration(280).withEndAction {
          if (!isDestroyed) portrait.animate().translationY(0f).setDuration(140).start()
        }.start()
        row.postDelayed({
          if (valid(login)) send(login)
          finish()
        }, 460L)
      }
      body.addView(row, LinearLayout.LayoutParams(-1,-2).apply { bottomMargin = px(8) })
    }
    body.addView(label("Cancel",16f).apply {
      minHeight = px(48); gravity = Gravity.CENTER
      setOnClickListener { finish() }
    },-1,-2)
    setContentView(ScrollView(this).apply { addView(body) })
    body.postDelayed({ if (!isFinishing && !isDestroyed) finish() },60000L)
  }
  override fun onStop() {
    super.onStop()
    if (!pending) finish()
  }
}

class VaultFillActivity : ResidentApproval() {
  @Suppress("DEPRECATION")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (isFinishing) return
    val structure = intent.getParcelableExtra<AssistStructure>(AutofillManager.EXTRA_ASSIST_STRUCTURE) ?: return finish()
    val pkg = structure.activityComponent?.packageName ?: return finish()
    val ids = intent.getParcelableArrayListExtra<android.view.autofill.AutofillId>("fields") ?: return finish()
    val roles = intent.getBooleanArrayExtra("roles") ?: return finish()
    val fields = loginFields(structure)
    val deadline = intent.getLongExtra("deadline",0L)
    if (pkg != intent.getStringExtra("target") || fields.isEmpty() || fields.map { it.id } != ids ||
      fields.map { it.password } != roles.toList() || !VaultAccess.linked(this,pkg) ||
      SystemClock.elapsedRealtime() >= deadline) return finish()
    val kind = if (fields.size == 2) "username and password" else if (fields.first().password) "password" else "username"
    ask(pkg, "Psst! Need a hand?", "Verify to fill your $kind in", "Verify") {
      VaultAccess.select(this,pkg) { selection ->
        if (selection == null) finish()
        else choose(pkg,selection,"Fill $kind with…",selection.options.map { it.second }) { login ->
          if (SystemClock.elapsedRealtime() < deadline) {
            val rv = RemoteViews(packageName,android.R.layout.simple_list_item_1).apply {
              setTextViewText(android.R.id.text1,"Harpoc")
            }
            val dataset = Dataset.Builder(rv)
            for (field in fields) dataset.setValue(field.id,
              AutofillValue.forText(if (field.password) login.password else login.identity))
            setResult(RESULT_OK, Intent().putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT,dataset.build())
              .putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET,true))
          }
        }
      }
    }
  }
}

package expo.modules.harpocfeedback

import android.app.Activity
import android.app.Dialog
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.InputType
import android.text.TextUtils
import android.text.method.PasswordTransformationMethod
import android.view.Gravity
import android.view.View
import android.view.Window
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.*
import androidx.core.widget.doAfterTextChanged

// Only opened on Android 12+. The edit buffers and visibility flags stay inside this window.
internal class MasterPasswordDialog(
  private val activity: Activity,
  private val kind: Kind,
  // How many tries were wrong so far, so say so.
  private val tries: Int = 0,
  private val done: (CharArray?) -> Unit,
) : Dialog(activity) {
  enum class Kind(val fresh: Boolean, val tag: Int, val title: Int, val text: Int, val button: Int) {
    SETUP(true, R.string.harpoc_master_setup_tag, R.string.harpoc_master_setup, R.string.harpoc_master_setup_text, R.string.harpoc_master_setup_button),
    OPEN(false, R.string.harpoc_master_open_tag, R.string.harpoc_master_open, R.string.harpoc_master_open_text, R.string.harpoc_master_open_button),
    CHANGE(true, R.string.harpoc_master_change_tag, R.string.harpoc_master_change, R.string.harpoc_master_setup_text, R.string.harpoc_master_change_button),
    BACKUP(false, R.string.harpoc_master_backup_tag, R.string.harpoc_master_backup, R.string.harpoc_master_backup_text, R.string.harpoc_master_backup_button),
    RESTORE(false, R.string.harpoc_master_restore_tag, R.string.harpoc_master_restore, R.string.harpoc_master_restore_text, R.string.harpoc_master_restore_button),
    TAKE_OUT(false, R.string.harpoc_master_out_tag, R.string.harpoc_master_out, R.string.harpoc_master_out_text, R.string.harpoc_master_out_button),
    PRACTICE(false, R.string.harpoc_master_practice_tag, R.string.harpoc_master_practice, R.string.harpoc_master_practice_text, R.string.harpoc_master_practice_button),
  }
  private val setup = kind.fresh
  // Pip only shouts at Harpoc's own door. A wrong try with a backup or in practice stays gentle.
  private val shouts = tries > 0 && kind == Kind.OPEN
  private val moves by lazy { android.animation.ValueAnimator.areAnimatorsEnabled() && !java.io.File(context.filesDir, "calm-motion").exists() }
  private fun words(id: Int) = context.getString(id)
  private val ink = Color.rgb(64, 44, 54)
  private val muted = Color.rgb(106, 84, 82)
  private val amber = Color.rgb(255, 208, 100)
  private val cream = Color.rgb(255, 248, 228)
  private val mint = Color.rgb(209, 245, 221)
  private val green = Color.rgb(22, 94, 68)
  private val neutral = Color.rgb(242, 230, 209)
  private fun dp(n: Int) = (n * context.resources.displayMetrics.density + .5f).toInt()
  private fun panel(fill: Int, radius: Int, border: Int = 0) = GradientDrawable().apply {
    setColor(fill)
    cornerRadius = dp(radius).toFloat()
    if (border > 0) setStroke(dp(border), ink)
  }

  private fun label(copy: String, size: Int, bold: Boolean = false) = TextView(context).apply {
    text = copy
    textSize = size.toFloat()
    setTextColor(ink)
    typeface = round
    if (!bold) setLineSpacing(0f, 1.08f)
  }
  private val round by lazy { runCatching { context.resources.getFont(R.font.harpoc_round) }.getOrDefault(Typeface.DEFAULT_BOLD) }

  private val body = LinearLayout(context).apply {
    orientation = LinearLayout.VERTICAL
    setPadding(dp(18), dp(16), dp(18), dp(18))
    importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
    isSaveFromParentEnabled = false
  }

  private fun block(view: View, gap: Int = 0) {
    body.addView(view, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(gap) })
  }

  private inner class PasswordField(private val name: String, next: Boolean) {
    val edit = PrivateBox(context).apply {
      isSaveEnabled = false
      isSingleLine = true
      inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
      imeOptions = EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING or
        (if (next) EditorInfo.IME_ACTION_NEXT else EditorInfo.IME_ACTION_DONE)
      background = null
      setTextColor(ink)
      setHintTextColor(muted)
      hint = name
      textSize = 16f
      setPadding(dp(14), dp(10), 0, dp(10))
      minHeight = dp(52)
      // A password box turns its words into typewriter text unless told otherwise.
      typeface = round
    }
    private val eye = ImageButton(context).apply {
      background = panel(cream, 12)
      filterTouchesWhenObscured = true
      setOnClickListener { display(edit.transformationMethod != null) }
    }

    init {
      val row = LinearLayout(context).apply {
        gravity = Gravity.CENTER_VERTICAL
        setPadding(0, dp(3), dp(5), dp(3))
        background = panel(Color.WHITE, 16, 1)
        addView(edit, LinearLayout.LayoutParams(0, -2, 1f))
        addView(eye, dp(48), dp(48))
      }
      edit.setOnFocusChangeListener { _, focused ->
        row.background = panel(Color.WHITE, 16, if (focused) 2 else 1)
      }
      display(false)
      block(row, 10)
    }

    fun display(visible: Boolean) {
      val start = edit.selectionStart
      val end = edit.selectionEnd
      edit.transformationMethod = if (visible) null else PasswordTransformationMethod.getInstance()
      if (start >= 0 && end >= 0) edit.setSelection(start, end)
      eye.setImageResource(if (visible) R.drawable.harpoc_eye_off else R.drawable.harpoc_eye)
      eye.contentDescription = words(if (visible) R.string.harpoc_hide else R.string.harpoc_show)
    }
  }

  private lateinit var first: PasswordField
  private lateinit var pip: PipView
  private var shout: View? = null
  private var repeat: PasswordField? = null
  private lateinit var submit: Button
  private val checks = mutableListOf<TextView>()
  private var finished = false

  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    requestWindowFeature(Window.FEATURE_NO_TITLE)
    window?.apply {
      if (!VaultAccess.lab(activity)) addFlags(WindowManager.LayoutParams.FLAG_SECURE)
      setHideOverlayWindows(true)
      setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
      setDimAmount(.58f)
      setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    }
    val heading = LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      val copy = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        addView(label(words(kind.tag).uppercase(), 12, true).apply {
          setTextColor(green)
          letterSpacing = .12f
        })
        addView(label(words(kind.title), 22, true))
      }
      addView(copy, LinearLayout.LayoutParams(0, -2, 1f))
      pip = PipView(context, moves).apply {
        if (tries > 0) play(if (!shouts) PipAct.OOPS else if (tries == 2) PipAct.FIND else PipAct.ANGRY, if (shouts) PipAct.GUARD else PipAct.HUM) else play(PipAct.HUM)
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      }
      addView(pip, dp(if (shouts) 96 else 76), dp(if (shouts) 96 else 76))
    }
    block(heading)
    if (shouts) {
      val hush = Sounds.resting(context)
      shout = label(words(if (tries > 2) R.string.harpoc_who_third else if (tries == 2) R.string.harpoc_who_again else if (hush) R.string.harpoc_who_hush else R.string.harpoc_who),
        if (tries > 1 || hush) 18 else 27, true).apply {
        gravity = Gravity.CENTER
        background = panel(if (tries > 1 || hush) Color.WHITE else 0xffffd3c4.toInt(), 18, if (tries > 1) 2 else 3)
        setPadding(dp(12), dp(10), dp(12), dp(10))
        // The sentence below says what to do. The joke is only for eyes.
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      }
      block(shout!!, 6)
    }
    block(label(words(if (tries == 0) kind.text else if (kind == Kind.RESTORE) R.string.harpoc_master_restore_wrong
      else if (tries > 2) R.string.harpoc_master_help else R.string.harpoc_master_wrong), 15).apply {
      if (tries > 0) accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
    }, if (shouts) 10 else 4)
    first = PasswordField(words(R.string.harpoc_master_field), setup)
    if (setup) {
      repeat = PasswordField(words(R.string.harpoc_master_again), false)
      addChecks(context.getString(R.string.harpoc_master_length, MasterPasswordRules.MIN_LENGTH), words(R.string.harpoc_master_uncommon))
      addChecks(words(R.string.harpoc_master_match), null)
      checks.last().accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
      block(label(words(R.string.harpoc_master_warning), 13).apply { setTextColor(muted) }, 10)
    }

    val actions = LinearLayout(context)
    fun action(copy: String, weight: Float, click: () -> Unit) = Button(context).apply {
      isAllCaps = false
      text = copy
      setTextColor(ink)
      textSize = 16f
      typeface = round
      background = panel(Color.WHITE, 16, 2)
      minHeight = dp(52)
      setPadding(dp(6), dp(8), dp(6), dp(8))
      filterTouchesWhenObscured = true
      setOnClickListener { click() }
      actions.addView(this, LinearLayout.LayoutParams(0, -2, weight))
    }
    action(words(R.string.harpoc_not_now), 1f) { cancel() }
    actions.addView(Space(context), dp(10), 1)
    submit = action(words(kind.button), 1.4f) {
      if (!finished && validate()) {
        val text = first.edit.text
        val value = CharArray(text.length) { text[it] }
        finished = true
        dismiss()
        done(value)
      }
    }
    block(actions, 16)
    val scroll = ScrollView(context).apply {
      background = panel(cream, 26, 3)
      clipToOutline = true
      addView(body)
    }
    setContentView(scroll)
    // Android resets the size while the content is set, so this has to come after.
    val width = activity.windowManager.currentWindowMetrics.bounds.width()
    window?.setLayout(minOf(dp(410), width - dp(28)), WindowManager.LayoutParams.WRAP_CONTENT)
    first.edit.doAfterTextChanged { validate() }
    repeat?.edit?.doAfterTextChanged { validate() }
    first.edit.setOnEditorActionListener { _, action, _ ->
      if (action == EditorInfo.IME_ACTION_NEXT) repeat?.edit?.requestFocus() == true else false
    }
    (repeat ?: first).edit.setOnEditorActionListener { _, action, _ ->
      if (action != EditorInfo.IME_ACTION_DONE) false
      else {
        if (submit.isEnabled) submit.performClick()
        else scroll.fullScroll(View.FOCUS_DOWN)
        true
      }
    }
    validate()
    // Coming back in is one box, so be ready to type. Setup has things to read first.
    if (!setup) {
      window?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE or WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE)
      first.edit.requestFocus()
    }
    if (shouts && moves) startle(scroll)
    setOnDismissListener {
      first.edit.text.clear()
      repeat?.edit?.text?.clear()
      if (!finished) {
        finished = true
        done(null)
      }
    }
  }

  // One jump and one shake, then everything is still and ready to type.
  private fun startle(window: View) {
    window.post {
      android.animation.ObjectAnimator.ofFloat(window, View.TRANSLATION_X, 0f, -dp(11).toFloat(), dp(10).toFloat(), -dp(7).toFloat(), dp(5).toFloat(), -dp(2).toFloat(), 0f)
        .setDuration(430).start()
      val bounce = android.view.animation.OvershootInterpolator(3f)
      pip.translationY = 0f
      pip.animate().translationY(-dp(16).toFloat()).setDuration(110).withEndAction {
        pip.animate().translationY(0f).setDuration(340).setInterpolator(bounce).start() }.start()
      shout?.apply {
        scaleX = 0.5f; scaleY = 0.5f; rotation = -5f
        animate().scaleX(1f).scaleY(1f).rotation(0f).setDuration(380).setInterpolator(bounce).start()
      }
    }
  }

  private fun addChecks(left: String, right: String?) {
    val row = LinearLayout(context).apply { isBaselineAligned = false }
    for (name in listOfNotNull(left, right)) {
      val check = label(name, 13, true).apply {
        tag = name
        gravity = Gravity.CENTER_VERTICAL
        setPadding(dp(8), dp(6), dp(4), dp(6))
      }
      checks.add(check)
      row.addView(check, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
      if (name == left && right != null) row.addView(Space(context), dp(6), 1)
    }
    block(row, if (checks.size == 2) 12 else 6)
  }

  private fun validate(): Boolean {
    if (finished) return false
    val text = first.edit.text
    val allowed = if (setup) {
      val rules = MasterPasswordRules.check(text)
      val confirm = requireNotNull(repeat).edit.text
      val match = text.isNotEmpty() && TextUtils.equals(text, confirm)
      val results = listOf(rules.length, rules.uncommon, match)
      checks.forEachIndexed { i, view ->
        val met = results[i]
        val mismatch = i == checks.lastIndex && confirm.isNotEmpty() && !met
        val name = if (mismatch) words(R.string.harpoc_master_mismatch) else view.tag
        view.text = (if (met) "✓  " else if (mismatch) "×  " else "○  ") + name
        view.contentDescription = if (mismatch) name.toString() else
          words(if (met) R.string.harpoc_master_met else R.string.harpoc_master_needed) + " " + name
        view.setTextColor(if (met) green else muted)
        view.background = panel(if (met) mint else if (mismatch) 0xffffdcd1.toInt() else neutral, 10)
      }
      rules.valid && match
    } else text.isNotEmpty() // Existing vaults must remain accessible with their original password.
    submit.isEnabled = allowed
    submit.setTextColor(if (allowed) ink else muted)
    submit.background = panel(if (allowed) amber else neutral, 16, if (allowed) 2 else 0)
    return allowed
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (!hasFocus && ::first.isInitialized) {
      first.display(false)
      repeat?.display(false)
    }
  }
}

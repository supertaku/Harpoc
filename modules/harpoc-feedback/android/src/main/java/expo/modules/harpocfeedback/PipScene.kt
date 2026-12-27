package expo.modules.harpocfeedback

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.app.Activity
import android.content.Context
import android.graphics.*
import android.graphics.drawable.Drawable
import android.os.Bundle
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.util.Base64
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.accessibility.AccessibilityEvent
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.*
import kotlin.math.sin

// What Pip is up to, and what he settles into when a short act ends.
internal enum class Pose(val act: PipAct, val then: PipAct? = null) {
  PEEK(PipAct.PEEK), GUARD(PipAct.GUARD), SEARCH(PipAct.FIND), THINK(PipAct.THINK), KEY(PipAct.KEY, PipAct.TALK),
  LETTER(PipAct.LETTER, PipAct.TALK), OOPS(PipAct.OOPS, PipAct.THINK), WHO(PipAct.ANGRY, PipAct.FIND), DONE(PipAct.CHEER, PipAct.GUARD), WRITE(PipAct.WRITE)
}

// How long the three lines of the WRITE act take.
private const val WRITING_MS = 870L

// The stage for filling and saving: the other app stays visible behind, Pip leans in from the
// side and talks, and a card holds the choices. He talks from the top of the screen while Android's
// own lock check covers the bottom, and comes down once there is something to choose. A normal protected screen, never an overlay
// drawn on top of other apps. With animations removed on the phone, everything appears at once.
abstract class PipScene : Activity() {
  protected val ink = Color.rgb(58, 39, 47)
  protected val soft = Color.rgb(116, 86, 73)
  protected val cream = Color.rgb(255, 248, 228)
  protected val honey = Color.rgb(255, 211, 104)
  protected val mint = Color.rgb(148, 231, 202)
  protected lateinit var root: FrameLayout
  private lateinit var shade: View
  private lateinit var sheet: LinearLayout
  private lateinit var stage: FrameLayout
  private lateinit var card: LinearLayout
  private lateinit var bubble: TextView
  private lateinit var pip: PipView
  private var pose = Pose.PEEK
  private var quip = 0
  private var typing: Animator? = null
  private var ending = false
  private var high = true
  // True while Android's own lock check is in front, so leaving the screen then isn't "going away".
  protected var checking = false
  // Off when the phone removes animations, or when "Movement" is off in Harpoc's settings.
  protected val motion by lazy { ValueAnimator.areAnimatorsEnabled() && !java.io.File(filesDir, "calm-motion").exists() }
  protected val round by lazy { runCatching { resources.getFont(R.font.harpoc_round) }.getOrDefault(Typeface.DEFAULT_BOLD) }

  protected fun px(value: Int) = (value * resources.displayMetrics.density).toInt()
  // See-through over another app. Solid when Harpoc itself is behind.
  protected open val backdrop get() = Color.argb(110, 37, 22, 39)
  protected val alive get() = !isFinishing && !isDestroyed && !ending

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setResult(RESULT_CANCELED)
    if (!VaultAccess.enabled(this) || !VaultAccess.unlocked(this) || savedInstanceState != null) return finish()
    VaultKeys.secure(this)
    Sounds.prepare(applicationContext)
    volumeControlStream = android.media.AudioManager.STREAM_MUSIC
    window.setDecorFitsSystemWindows(false)
    window.statusBarColor = Color.TRANSPARENT
    window.navigationBarColor = Color.TRANSPARENT
    build()
  }

  private fun build() {
    root = FrameLayout(this)
    shade = View(this).apply { setBackgroundColor(backdrop); setOnClickListener { } }
    root.addView(shade, -1, -1)
    sheet = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; clipChildren = false; clipToPadding = false }
    stage = FrameLayout(this).apply { clipChildren = false; clipToPadding = false }
    bubble = text("", 17f).apply {
      background = SpeechShape(cream, ink, px(2).toFloat(), px(16).toFloat(), px(12).toFloat())
      setPadding(px(16), px(12), px(28), px(12))
      accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
    }
    stage.addView(bubble, FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM or Gravity.START).apply {
      setMargins(px(12), px(20), px(146), px(52)) })
    pip = PipView(this, motion).apply {
      play(pose.act, pose.then)
      contentDescription = getString(R.string.harpoc_pip)
      setOnClickListener { tickle() }
    }
    stage.addView(pip, FrameLayout.LayoutParams(px(168), px(168), Gravity.BOTTOM or Gravity.END))
    sheet.addView(stage, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = -px(12) })
    card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = panel(cream, 24, 4)
      setPadding(px(16), px(18), px(16), px(18))
      visibility = View.GONE
    }
    sheet.addView(card, LinearLayout.LayoutParams(-1, -2).apply { setMargins(px(10), 0, px(10), px(10)) })
    root.addView(sheet, FrameLayout.LayoutParams(minOf(resources.displayMetrics.widthPixels, px(560)), -2, Gravity.TOP or Gravity.CENTER_HORIZONTAL))
    root.setOnApplyWindowInsetsListener { _, insets ->
      val area = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime() or WindowInsets.Type.displayCutout())
      sheet.setPadding(0, area.top + px(8), 0, area.bottom)
      insets
    }
    setContentView(root)
    pip.pivotX = px(168).toFloat()
    pip.pivotY = px(168).toFloat()
    lean()
    if (motion) {
      shade.alpha = 0f
      shade.animate().alpha(1f).setDuration(220).start()
      bubble.alpha = 0f
      val home = pip.translationX
      pip.translationX = px(170).toFloat()
      pip.rotation = 14f
      pip.animate().translationX(home).rotation(0f).setStartDelay(60).setDuration(460).setInterpolator(OvershootInterpolator(1.3f)).start()
    }
    root.postDelayed({ Sounds.play(this, "hoot") }, 260)
  }

  // Up while the lock check is open, down next to a card with choices.
  protected fun move(up: Boolean) {
    if (up == high) return
    high = up
    val from = sheet.top + stage.top
    sheet.layoutParams = (sheet.layoutParams as FrameLayout.LayoutParams).apply {
      gravity = (if (up) Gravity.TOP else Gravity.BOTTOM) or Gravity.CENTER_HORIZONTAL }
    if (!motion) return
    root.viewTreeObserver.addOnPreDrawListener(object : android.view.ViewTreeObserver.OnPreDrawListener {
      override fun onPreDraw(): Boolean {
        root.viewTreeObserver.removeOnPreDrawListener(this)
        stage.translationY = (from - sheet.top - stage.top).toFloat()
        stage.animate().translationY(0f).setDuration(420).setInterpolator(DecelerateInterpolator(2f)).start()
        return true
      }
    })
  }

  // Peeking keeps half his coat past the edge of the screen. Otherwise he steps right in.
  private fun lean() { pip.translationX = if (pose == Pose.PEEK) px(44).toFloat() else px(8).toFloat() }

  private fun tickle() {
    if (!alive || checking || pose == Pose.WRITE) return
    Sounds.play(this, "hoot")
    val quips = resources.getStringArray(R.array.harpoc_quips)
    speak(quips[quip++ % quips.size])
    pip.play(PipAct.GIGGLE, if (pose.act.loop) pose.act else pose.then ?: pose.act)
    if (!motion) return
    pip.animate().cancel()
    pip.animate().rotation(-9f).scaleX(1.08f).setDuration(110).withEndAction {
      pip.animate().rotation(0f).scaleX(1f).setDuration(420).setInterpolator(OvershootInterpolator(3.4f)).start()
    }.start()
  }

  internal fun act(next: Pose, line: String) {
    if (next != pose) {
      pose = next
      pip.play(pose.act, pose.then)
      if (motion) {
        val from = pip.translationX
        lean()
        val to = pip.translationX
        pip.translationX = from
        pip.animate().translationX(to).rotation(0f).setStartDelay(0).setDuration(320).setInterpolator(OvershootInterpolator(1.6f)).start()
      } else lean()
    }
    speak(line)
  }

  // A finger or face this phone doesn't know. Pip never says which login or how many there are.
  internal fun stranger(misses: Int) {
    if (!alive) return
    val hush = Sounds.resting(this)
    Sounds.play(this, "who")
    pose = Pose.PEEK
    act(if (misses == 2) Pose.SEARCH else Pose.WHO, getString(
      if (misses > 2) R.string.harpoc_who_third else if (misses == 2) R.string.harpoc_who_again else if (hush) R.string.harpoc_who_hush else R.string.harpoc_who))
    bubble.contentDescription = getString(R.string.harpoc_who_plain)
    if (!motion || misses > 1) return
    pip.animate().cancel()
    // He may still have been sliding in.
    lean(); pip.rotation = 0f
    pip.animate().translationY(-px(26).toFloat()).setStartDelay(0).setDuration(110).withEndAction {
      pip.animate().translationY(0f).setDuration(380).setInterpolator(OvershootInterpolator(3f)).start() }.start()
    android.animation.ObjectAnimator.ofFloat(sheet, View.TRANSLATION_X, 0f, -px(9).toFloat(), px(8).toFloat(), -px(5).toFloat(), px(3).toFloat(), 0f).setDuration(420).start()
  }

  // Letters appear as Pip talks. The full line is laid out at once so nothing jumps, and
  // screen readers hear it whole, or the plain sentence behind a joke.
  internal fun speak(line: String, plain: String = line, pace: Long = 17L) {
    typing?.cancel()
    bubble.contentDescription = plain
    if (!motion) { bubble.text = line; return }
    if (bubble.alpha < 1f) {
      bubble.pivotX = bubble.width.toFloat(); bubble.pivotY = px(40).toFloat()
      bubble.scaleX = 0.7f; bubble.scaleY = 0.7f
      bubble.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(if (bubble.text.isEmpty()) 260 else 0)
        .setDuration(260).setInterpolator(OvershootInterpolator(1.8f)).start()
    }
    typing = ValueAnimator.ofInt(0, line.length).apply {
      duration = minOf(900L, line.length * pace)
      startDelay = if (bubble.text.isEmpty()) 300 else 0
      interpolator = null
      addUpdateListener {
        val shown = it.animatedValue as Int
        bubble.text = SpannableString(line).apply {
          if (shown < line.length) setSpan(ForegroundColorSpan(Color.TRANSPARENT), shown, line.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) }
        if (shown < line.length) pip.rotation = sin(it.animatedFraction * 22.0).toFloat() * 1.2f
      }
      addListener(object : AnimatorListenerAdapter() {
        override fun onAnimationEnd(animation: Animator) { pip.rotation = 0f } })
      start()
    }
    bubble.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
  }

  internal fun show(content: LinearLayout.() -> Unit) {
    val fresh = card.visibility != View.VISIBLE
    fun fillCard() {
      card.removeAllViews()
      card.content()
      card.visibility = View.VISIBLE
      move(up = false)
      if (!motion) return
      card.animate().cancel()
      card.alpha = if (fresh) 1f else 0f
      card.translationY = if (fresh) px(320).toFloat() else px(14).toFloat()
      card.animate().alpha(1f).translationY(0f).setStartDelay(0).setDuration(if (fresh) 380 else 220)
        .setInterpolator(DecelerateInterpolator(2f)).start()
      // Choices arrive one after another, like characters lining up.
      (0 until minOf(card.childCount, 7)).map(card::getChildAt).forEachIndexed { i, child ->
        child.alpha = 0f
        child.translationY = px(18).toFloat()
        child.animate().alpha(1f).translationY(0f).setStartDelay(80L + i * 45L).setDuration(260).setInterpolator(OvershootInterpolator(1.1f)).start()
      }
    }
    if (motion && !fresh) card.animate().alpha(0f).setDuration(90).withEndAction { if (alive) fillCard() }.start() else fillCard()
  }

  protected fun hideCard() {
    if (card.visibility != View.VISIBLE) return
    if (motion) card.animate().translationY(card.height + px(80).toFloat()).setDuration(240).withEndAction { card.visibility = View.INVISIBLE }.start()
    else card.visibility = View.INVISIBLE
  }

  protected fun text(value: String, size: Float, color: Int = ink) = TextView(this).apply {
    text = value; textSize = size; setTextColor(color); typeface = round; includeFontPadding = false
    setLineSpacing(px(2).toFloat(), 1f)
  }

  protected fun panel(fill: Int, radius: Int = 16, lift: Int = 3): Drawable =
    PanelShape(fill, ink, px(2).toFloat(), px(radius).toFloat(), px(lift).toFloat())

  // Presses sink, bounce back and click. Taps hidden under another window are ignored.
  protected fun pressable(view: View, action: () -> Unit) = view.apply {
    isClickable = true
    isFocusable = true
    filterTouchesWhenObscured = true
    setOnTouchListener { v, event ->
      if (motion) when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> v.animate().scaleX(0.97f).scaleY(0.95f).setStartDelay(0).setDuration(70).start()
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL ->
          v.animate().scaleX(1f).scaleY(1f).setDuration(260).setInterpolator(OvershootInterpolator(3f)).start()
      }
      false
    }
    setOnClickListener { if (alive && !checking) { Sounds.play(this@PipScene, "tap"); action() } }
  }

  protected fun button(label: String, fill: Int, action: () -> Unit) = pressable(text(label, 17f).apply {
    gravity = Gravity.CENTER
    background = panel(fill)
    minHeight = px(54)
    setPadding(px(14), px(8), px(14), px(10))
    accessibilityDelegate = object : View.AccessibilityDelegate() {
      override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) {
        super.onInitializeAccessibilityNodeInfo(host, info)
        info.className = Button::class.java.name
      }
    }
  }, action)

  // Only words, for Not now. Everything else looks like a button, and yellow is the one thing to do.
  protected fun quiet(label: String, action: () -> Unit) = pressable(text(label, 16f, soft).apply {
    gravity = Gravity.CENTER; minHeight = px(48) }, action)

  protected fun LinearLayout.gap(view: View, top: Int = 10) =
    addView(view, LinearLayout.LayoutParams(-1, -2).apply { topMargin = if (childCount == 0) 0 else px(top) })

  // Characters carry empty space above their hair for tall hats. Up close it only looks off-centre.
  private fun trimmed(picture: android.graphics.Bitmap): android.graphics.Bitmap {
    val row = IntArray(picture.width)
    val top = (0 until picture.height).firstOrNull { y ->
      picture.getPixels(row, 0, picture.width, 0, y, picture.width, 1)
      row.any { it ushr 24 > 20 }
    } ?: return picture
    val side = picture.height - top
    val left = ((picture.width - side) / 2).coerceAtLeast(0)
    return android.graphics.Bitmap.createBitmap(picture, left, top, side.coerceAtMost(picture.width), side)
  }

  protected fun portrait(data: String, size: Int) = ImageView(this).apply {
    val picture = runCatching {
      Base64.decode(data, Base64.DEFAULT).let { BitmapFactory.decodeByteArray(it, 0, it.size) }?.let(::trimmed) }.getOrNull()
    if (picture != null) setImageDrawable(android.graphics.drawable.BitmapDrawable(resources, picture).apply { isFilterBitmap = false })
    else setImageResource(R.drawable.harpoc_pip_head)
    scaleType = ImageView.ScaleType.FIT_CENTER
    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    layoutParams = LinearLayout.LayoutParams(px(size), px(size))
  }

  internal fun loginRow(login: SavedLogin, fill: Int = Color.WHITE, action: () -> Unit): View {
    val row = LinearLayout(this).apply {
      gravity = Gravity.CENTER_VERTICAL
      background = panel(fill)
      setPadding(px(10), px(6), px(14), px(9))
      minimumHeight = px(66)
      addView(portrait(login.portrait, 52))
      addView(LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(px(10), 0, 0, 0)
        for ((value, size, color) in listOf(Triple(login.name, 17f, ink), Triple(login.identity, 14f, soft)))
          addView(text(value, size, color).apply { maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END })
      }, LinearLayout.LayoutParams(0, -2, 1f))
      contentDescription = login.name + ", " + login.identity
    }
    return pressable(row, action)
  }

  // Pip writes it in himself, and each real box lights up as its line is done.
  // His page only ever has the same three waves. No value, letter or length is drawn.
  internal fun write(boxes: List<Rect>, written: () -> Unit) {
    if (!motion) return written()
    hideCard()
    act(Pose.WRITE, getString(R.string.harpoc_writing))
    shade.animate().alpha(0.35f).setDuration(240).start()
    val origin = IntArray(2).also(root::getLocationOnScreen)
    // Out of the way of the boxes he writes in.
    if (high && boxes.any { it.top - origin[1] < sheet.top + stage.bottom && it.bottom - origin[1] < root.height / 2 }) move(up = false)
    boxes.forEachIndexed { i, box ->
      root.postDelayed({ if (alive) sparkle((box.centerX() - origin[0]).toFloat(), (box.centerY() - origin[1]).toFloat(), box) }, WRITING_MS * (i + 1) / boxes.size)
    }
    root.postDelayed({ if (alive) written() }, WRITING_MS)
  }

  private fun sparkle(x: Float, y: Float, box: Rect) {
    val ring = View(this).apply { background = PanelShape(Color.argb(60, 148, 231, 202), Color.rgb(47, 160, 121), px(3).toFloat(), px(12).toFloat(), 0f) }
    root.addView(ring, FrameLayout.LayoutParams(box.width() + px(8), box.height() + px(8)))
    ring.translationX = x - (box.width() + px(8)) / 2f; ring.translationY = y - (box.height() + px(8)) / 2f
    ring.scaleX = 0.9f; ring.scaleY = 0.7f
    ring.animate().scaleX(1f).scaleY(1f).setDuration(220).setInterpolator(OvershootInterpolator(2.4f))
      .withEndAction { ring.animate().alpha(0f).setDuration(200).start() }.start()
    for (n in 0 until 7) {
      val angle = n * 2 * Math.PI / 7
      val star = View(this).apply { background = StarShape(if (n % 2 == 0) honey else Color.WHITE, ink, px(1).toFloat()) }
      root.addView(star, FrameLayout.LayoutParams(px(16), px(16)))
      star.translationX = x - px(8); star.translationY = y - px(8)
      star.animate().translationXBy(Math.cos(angle).toFloat() * px(62)).translationYBy(Math.sin(angle).toFloat() * px(34))
        .rotation(150f).alpha(0f).setDuration(430).setInterpolator(DecelerateInterpolator()).start()
    }
  }

  // Pip slips back out before the screen closes.
  protected fun leave(after: Long = 0) {
    if (ending) return
    root.postDelayed({
      if (ending || isDestroyed) return@postDelayed
      ending = true
      if (!motion) return@postDelayed finish()
      hideCard()
      bubble.animate().alpha(0f).setStartDelay(0).setDuration(120).start()
      shade.animate().alpha(0f).setDuration(200).start()
      pip.animate().translationX(px(180).toFloat()).rotation(10f).setStartDelay(0).setDuration(210).setInterpolator(null)
        .withEndAction { finish() }.start()
    }, after)
  }

  // Only once. Android 14 refuses to take the same list of logins twice, and Harpoc would crash.
  override fun finish() {
    ending = true
    if (isFinishing) return
    super.finish()
    @Suppress("DEPRECATION") overridePendingTransition(0, 0)
  }

  @Deprecated("Deprecated in Java")
  override fun onBackPressed() { if (!checking) leave() }

  override fun onStop() {
    super.onStop()
    if (!checking) finish()
  }

  override fun onDestroy() {
    typing?.cancel()
    super.onDestroy()
  }
}

internal class PanelShape(private val fill: Int, private val line: Int, private val stroke: Float, private val radius: Float,
  private val lift: Float) : Drawable() {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  override fun draw(canvas: Canvas) {
    val b = RectF(bounds)
    paint.style = Paint.Style.FILL
    if (lift > 0) { paint.color = line; canvas.drawRoundRect(b, radius, radius, paint) }
    b.set(b.left + stroke / 2, b.top + stroke / 2, b.right - stroke / 2, b.bottom - stroke / 2 - lift)
    paint.color = fill; canvas.drawRoundRect(b, radius, radius, paint)
    paint.style = Paint.Style.STROKE; paint.strokeWidth = stroke; paint.color = line
    canvas.drawRoundRect(b, radius, radius, paint)
  }
  override fun setAlpha(alpha: Int) {}
  override fun setColorFilter(filter: ColorFilter?) {}
  @Deprecated("Deprecated in Java") override fun getOpacity() = PixelFormat.TRANSLUCENT
}

// A bubble whose tail points right, at Pip.
private class SpeechShape(private val fill: Int, private val line: Int, private val stroke: Float, private val radius: Float,
  private val tail: Float) : Drawable() {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeJoin = Paint.Join.ROUND }
  override fun draw(canvas: Canvas) {
    val s = stroke / 2
    val right = bounds.right - tail
    val shape = Path().apply { addRoundRect(bounds.left + s, bounds.top + s, right, bounds.bottom - s, radius, radius, Path.Direction.CW) }
    val y = bounds.bottom - radius - tail
    val point = Path().apply { moveTo(right - tail, y - tail * 0.75f); lineTo(bounds.right - s, y + tail * 0.35f); lineTo(right - tail, y + tail * 0.75f); close() }
    shape.op(point, Path.Op.UNION)
    paint.style = Paint.Style.FILL; paint.color = fill; canvas.drawPath(shape, paint)
    paint.style = Paint.Style.STROKE; paint.strokeWidth = stroke; paint.color = line; canvas.drawPath(shape, paint)
  }
  override fun setAlpha(alpha: Int) {}
  override fun setColorFilter(filter: ColorFilter?) {}
  @Deprecated("Deprecated in Java") override fun getOpacity() = PixelFormat.TRANSLUCENT
}

private class StarShape(private val fill: Int, private val line: Int, private val stroke: Float) : Drawable() {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  override fun draw(canvas: Canvas) {
    val cx = bounds.exactCenterX(); val cy = bounds.exactCenterY(); val r = bounds.width() / 2f - stroke; val q = r * 0.3f
    val star = Path().apply { moveTo(cx, cy - r); lineTo(cx + q, cy - q); lineTo(cx + r, cy); lineTo(cx + q, cy + q)
      lineTo(cx, cy + r); lineTo(cx - q, cy + q); lineTo(cx - r, cy); lineTo(cx - q, cy - q); close() }
    paint.style = Paint.Style.FILL; paint.color = fill; canvas.drawPath(star, paint)
    paint.style = Paint.Style.STROKE; paint.strokeWidth = stroke; paint.color = line; canvas.drawPath(star, paint)
  }
  override fun setAlpha(alpha: Int) {}
  override fun setColorFilter(filter: ColorFilter?) {}
  @Deprecated("Deprecated in Java") override fun getOpacity() = PixelFormat.TRANSLUCENT
}

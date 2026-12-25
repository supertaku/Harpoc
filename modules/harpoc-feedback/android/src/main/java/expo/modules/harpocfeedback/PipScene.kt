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
  LETTER(PipAct.LETTER, PipAct.TALK), OOPS(PipAct.OOPS, PipAct.THINK), WHO(PipAct.OOPS, PipAct.GUARD), DONE(PipAct.CHEER, PipAct.GUARD)
}

// The stage for filling and saving: the other app stays visible behind, Pip leans in from the
// side and talks, and a card holds the choices. A normal protected screen, never an overlay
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
  private lateinit var card: LinearLayout
  private lateinit var bubble: TextView
  private lateinit var pip: PipView
  private var pose = Pose.PEEK
  private var quip = 0
  private var typing: Animator? = null
  private var ending = false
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
    val stage = FrameLayout(this).apply { clipChildren = false; clipToPadding = false }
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
    root.addView(sheet, FrameLayout.LayoutParams(minOf(resources.displayMetrics.widthPixels, px(560)), -2, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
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

  // Peeking keeps half his coat past the edge of the screen. Otherwise he steps right in.
  private fun lean() { pip.translationX = if (pose == Pose.PEEK) px(44).toFloat() else px(8).toFloat() }

  private fun tickle() {
    if (!alive || checking) return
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
  // screen readers hear it whole.
  private fun speak(line: String) {
    typing?.cancel()
    bubble.contentDescription = line
    if (!motion) { bubble.text = line; return }
    if (bubble.alpha < 1f) {
      bubble.pivotX = bubble.width.toFloat(); bubble.pivotY = px(40).toFloat()
      bubble.scaleX = 0.7f; bubble.scaleY = 0.7f
      bubble.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(if (bubble.text.isEmpty()) 260 else 0)
        .setDuration(260).setInterpolator(OvershootInterpolator(1.8f)).start()
    }
    typing = ValueAnimator.ofInt(0, line.length).apply {
      duration = minOf(900L, line.length * 17L)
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

  internal fun loginRow(login: SavedLogin, fill: Int = Color.WHITE, action: (View) -> Unit): View {
    val face = portrait(login.portrait, 52)
    val row = LinearLayout(this).apply {
      gravity = Gravity.CENTER_VERTICAL
      background = panel(fill)
      setPadding(px(10), px(6), px(14), px(9))
      minimumHeight = px(66)
      addView(face)
      addView(LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(px(10), 0, 0, 0)
        for ((value, size, color) in listOf(Triple(login.name, 17f, ink), Triple(login.identity, 14f, soft)))
          addView(text(value, size, color).apply { maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END })
      }, LinearLayout.LayoutParams(0, -2, 1f))
      contentDescription = login.name + ", " + login.identity
    }
    return pressable(row) { action(face) }
  }

  // Sealed envelopes hop from the character to the real boxes behind. No value is ever drawn.
  internal fun deliver(from: View, boxes: List<Rect>, landed: () -> Unit) {
    if (!motion || boxes.isEmpty()) return landed()
    val start = IntArray(2).also(from::getLocationOnScreen)
    val origin = IntArray(2).also(root::getLocationOnScreen)
    val x0 = start[0] - origin[0] + from.width / 2f
    val y0 = start[1] - origin[1] + from.height / 2f
    shade.animate().alpha(0.35f).setDuration(240).start()
    hideCard()
    Sounds.play(this, "whoosh")
    boxes.forEachIndexed { i, box ->
      val x1 = (box.centerX() - origin[0]).toFloat()
      val y1 = (box.centerY() - origin[1]).toFloat()
      val note = View(this).apply { background = EnvelopeShape(Color.WHITE, ink, honey, px(2).toFloat()) }
      val w = px(44); val h = px(32)
      root.addView(note, FrameLayout.LayoutParams(w, h))
      note.translationX = x0 - w / 2; note.translationY = y0 - h / 2; note.scaleX = 0.2f; note.scaleY = 0.2f
      ValueAnimator.ofFloat(0f, 1f).apply {
        startDelay = i * 90L
        duration = 440
        interpolator = DecelerateInterpolator(1.4f)
        addUpdateListener {
          val t = it.animatedValue as Float
          note.translationX = x0 + (x1 - x0) * t - w / 2
          note.translationY = y0 + (y1 - y0) * t - h / 2 - sin(t * Math.PI).toFloat() * px(56)
          note.rotation = (1 - t) * (if (i % 2 == 0) -24f else 22f)
          val size = if (t < 0.25f) 0.2f + t * 4f else 1.2f - (t - 0.25f) * 0.55f
          note.scaleX = size; note.scaleY = size
        }
        addListener(object : AnimatorListenerAdapter() {
          override fun onAnimationEnd(animation: Animator) {
            root.removeView(note)
            if (!alive) return
            sparkle(x1, y1, box)
            if (i == boxes.lastIndex) landed()
          }
        })
        start()
      }
    }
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

  override fun finish() {
    ending = true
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

private class PanelShape(private val fill: Int, private val line: Int, private val stroke: Float, private val radius: Float,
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

private class EnvelopeShape(private val fill: Int, private val line: Int, private val seal: Int, private val stroke: Float) : Drawable() {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeJoin = Paint.Join.ROUND }
  override fun draw(canvas: Canvas) {
    val b = RectF(bounds).apply { inset(stroke, stroke) }
    val flap = Path().apply { moveTo(b.left, b.top); lineTo(b.centerX(), b.top + b.height() * 0.58f); lineTo(b.right, b.top) }
    paint.style = Paint.Style.FILL; paint.color = fill; canvas.drawRoundRect(b, stroke * 2, stroke * 2, paint)
    paint.style = Paint.Style.STROKE; paint.strokeWidth = stroke; paint.color = line
    canvas.drawRoundRect(b, stroke * 2, stroke * 2, paint); canvas.drawPath(flap, paint)
    for ((style, color) in listOf(Paint.Style.FILL to seal, Paint.Style.STROKE to line)) {
      paint.style = style; paint.color = color; canvas.drawCircle(b.centerX(), b.top + b.height() * 0.58f, b.height() * 0.2f, paint) }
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

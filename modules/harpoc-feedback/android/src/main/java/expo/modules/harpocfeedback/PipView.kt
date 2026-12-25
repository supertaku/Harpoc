package expo.modules.harpocfeedback

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.os.SystemClock
import android.view.View
import java.util.concurrent.Executors

// Pip's film strips, five drawings a row, made from his Blender model by scripts/assets/pip-sheets.py.
// zoom and x undo each strip's camera, so he keeps his size and place from one act to the next.
internal enum class PipAct(val art: Int, val frames: Int, val loop: Boolean, val pose: Int, val zoom: Float = 1f, val x: Float = 0f) {
  PEEK(R.drawable.harpoc_act_peek, 28, true, 13, 1.019f),
  TALK(R.drawable.harpoc_act_talk, 12, true, 4),
  GUARD(R.drawable.harpoc_act_guard, 20, true, 0),
  FIND(R.drawable.harpoc_act_find, 28, true, 8),
  THINK(R.drawable.harpoc_act_think, 24, true, 0),
  KEY(R.drawable.harpoc_act_key, 24, false, 23, 1.192f, -.058f),
  LETTER(R.drawable.harpoc_act_letter, 24, false, 20, 1.058f),
  CHEER(R.drawable.harpoc_act_cheer, 20, false, 9, 1.192f),
  OOPS(R.drawable.harpoc_act_oops, 20, false, 10, 1.192f),
  GIGGLE(R.drawable.harpoc_act_giggle, 16, false, 7),
  HUM(R.drawable.harpoc_act_hum, 20, true, 0),
  CHAT(R.drawable.harpoc_act_chat, 12, true, 4),
  WRITE(R.drawable.harpoc_act_write, 18, false, 13, 1.019f),
  ANGRY(R.drawable.harpoc_act_angry, 24, false, 9, 1.192f)
}

internal class PipView(context: Context, private val motion: Boolean) : View(context) {
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
  private val from = Rect()
  private val to = RectF()
  private var strip: Bitmap? = null
  private var act: PipAct? = null
  private var wanted: PipAct? = null
  private var after: PipAct? = null
  private var began = 0L

  // Plays an act, then moves on to another if one is given. Short acts hold their last drawing.
  fun play(next: PipAct, then: PipAct? = null) {
    wanted = next
    after = then
    if (next == act) { began = SystemClock.uptimeMillis(); invalidate(); return }
    loader.execute {
      val picture = runCatching { BitmapFactory.decodeResource(resources, next.art, BitmapFactory.Options().apply { inScaled = false }) }.getOrNull()
      post {
        if (wanted != next || picture == null) return@post
        strip = picture
        act = next
        began = SystemClock.uptimeMillis()
        invalidate()
      }
    }
  }

  override fun onDraw(canvas: Canvas) {
    val sheet = strip ?: return
    val now = act ?: return
    val drawing = ((SystemClock.uptimeMillis() - began) * 12 / 1000).toInt()
    val done = !now.loop && drawing >= now.frames
    val i = if (!motion) now.pose else if (now.loop) drawing % now.frames else drawing.coerceAtMost(now.frames - 1)
    val cell = sheet.width / 5
    from.set(i % 5 * cell, i / 5 * cell, i % 5 * cell + cell, i / 5 * cell + cell)
    val side = width * now.zoom
    val left = (width - side) / 2 + now.x * width
    to.set(left, height - side, left + side, height.toFloat())
    canvas.drawBitmap(sheet, from, to, paint)
    if (motion && !done) postInvalidateDelayed(42)
    val then = after
    if (then != null && !now.loop && wanted == now) {
      if (done) play(then) else if (!motion) { after = null; postDelayed({ if (wanted == now) play(then) }, 1600) }
    }
  }

  override fun onDetachedFromWindow() { super.onDetachedFromWindow(); wanted = null; after = null; strip = null; act = null }

  private companion object { val loader = Executors.newSingleThreadExecutor() }
}

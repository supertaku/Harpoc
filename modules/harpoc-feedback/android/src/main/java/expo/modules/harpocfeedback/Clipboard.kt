package expo.modules.harpocfeedback

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.PersistableBundle

// The way in for apps that block filling. Hidden from the clipboard preview and wiped after a minute.
internal object Clipboard {
  private const val LABEL = "Harpoc"
  private const val KEEP_MS = 60_000L
  private val handler = Handler(Looper.getMainLooper())

  fun copy(c: Context, value: String, secret: Boolean): Boolean = runCatching {
    val board = c.applicationContext.getSystemService(ClipboardManager::class.java)
    val clip = ClipData.newPlainText(LABEL, value)
    clip.description.extras = PersistableBundle().apply {
      putBoolean(if (android.os.Build.VERSION.SDK_INT >= 33) ClipDescription.EXTRA_IS_SENSITIVE else "android.content.extra.IS_SENSITIVE", secret) }
    handler.removeCallbacksAndMessages(null)
    board.setPrimaryClip(clip)
    handler.postDelayed({ clear(board) }, KEEP_MS)
    true
  }.getOrDefault(false)

  // Android hides the clipboard from apps in the background, so the label can't always be read.
  // Clearing something copied since is better than leaving a password behind.
  private fun clear(board: ClipboardManager) = runCatching {
    val label = board.primaryClipDescription?.label
    if (label == null || label == LABEL) board.clearPrimaryClip()
  }
}

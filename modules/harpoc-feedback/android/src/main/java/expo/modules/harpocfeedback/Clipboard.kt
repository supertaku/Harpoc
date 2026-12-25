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
  // When the pasted text was copied. Tells it from anything copied since, without reading that.
  private var pasted: Long? = null

  /** `gone` is called if Harpoc sees its own secret leave the clipboard when the minute is up. */
  fun copy(c: Context, value: String, secret: Boolean, gone: () -> Unit = {}): Boolean = runCatching {
    val board = c.applicationContext.getSystemService(ClipboardManager::class.java)
    val clip = ClipData.newPlainText(LABEL, value)
    clip.description.extras = PersistableBundle().apply {
      putBoolean(if (android.os.Build.VERSION.SDK_INT >= 33) ClipDescription.EXTRA_IS_SENSITIVE else "android.content.extra.IS_SENSITIVE", secret) }
    handler.removeCallbacksAndMessages(null)
    board.setPrimaryClip(clip)
    handler.postDelayed({ if (clear(board) && secret) runCatching(gone) }, KEEP_MS)
    true
  }.getOrDefault(false)

  // Read only when someone taps Paste. Long notes are cut at the same length as the box they land in.
  fun paste(c: Context): String? = runCatching {
    val clip = c.applicationContext.getSystemService(ClipboardManager::class.java).primaryClip
    pasted = clip?.description?.timestamp
    clip?.getItemAt(0)?.text?.toString()?.take(200_000)
  }.getOrNull()

  /** Clears what was pasted, unless something else was copied since. */
  fun forget(c: Context): Boolean = runCatching {
    val board = c.applicationContext.getSystemService(ClipboardManager::class.java)
    val mine = pasted != null && board.primaryClipDescription?.timestamp == pasted
    pasted = null
    if (mine) board.clearPrimaryClip()
    mine
  }.getOrDefault(false)

  // Android hides the clipboard from apps in the background, so the label can't always be read.
  // Clearing something copied since is better than leaving a password behind.
  private fun clear(board: ClipboardManager): Boolean = runCatching {
    val label = board.primaryClipDescription?.label
    if (label == null || label == LABEL) board.clearPrimaryClip()
    label == LABEL && board.primaryClipDescription == null
  }.getOrDefault(false)
}

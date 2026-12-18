package expo.modules.harpocfeedback

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.min
import kotlin.math.sin

// Very short bell and wooden-key sounds. No recording, streaming or audio focus changes.
class HarpocFeedbackModule : Module() {
  private var pool: SoundPool? = null
  private val samples = mutableMapOf<String, Int>()

  override fun definition() = ModuleDefinition {
    Name("HarpocFeedback")
    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
      val player = SoundPool.Builder().setMaxStreams(5).setAudioAttributes(attrs).build()
      pool = player
      mapOf("tap" to listOf(790), "enter" to listOf(660, 988, 1318),
        "arrive" to listOf(784, 1175), "travel" to listOf(523, 659),
        "back" to listOf(440, 330), "drop" to listOf(523, 784)).forEach { (name, notes) ->
        runCatching {
          val file = File(context.cacheDir, "harpoc-ui-$name.wav")
          file.writeBytes(chime(notes))
          samples[name] = player.load(file.absolutePath, 1)
        }
      }
    }
    Function("play") { name: String ->
      val manager = appContext.reactContext?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
      val id = samples[name]
      if (id != null && manager?.ringerMode == AudioManager.RINGER_MODE_NORMAL) {
        val level = if (name == "tap") 0.36f else 0.5f
        pool?.play(id, level, level, 1, 0, 1f)
      }
      Unit
    }
    OnDestroy { pool?.release(); pool = null; samples.clear() }
  }

  private fun chime(notes: List<Int>): ByteArray {
    val rate = 24000
    val length = if (notes.size == 1) 0.068 else 0.173
    val count = (rate * (length + 0.065 * (notes.size - 1))).toInt()
    val bytes = ByteBuffer.allocate(44 + count * 2).order(ByteOrder.LITTLE_ENDIAN)
    bytes.put("RIFF".toByteArray()).putInt(count * 2 + 36).put("WAVEfmt ".toByteArray())
    bytes.putInt(16).putShort(1).putShort(1).putInt(rate).putInt(rate * 2)
    bytes.putShort(2).putShort(16).put("data".toByteArray()).putInt(count * 2)
    repeat(count) { index ->
      var sample = 0.0
      notes.forEachIndexed { i, note ->
        val t = index.toDouble() / rate - 0.065 * i
        if (t in 0.0..length) {
          val phase = 2 * PI * note * t
          val envelope = min(1.0, t * 550) * exp(-5.4 * t / length)
          sample += envelope * (sin(phase) + 0.19 * sin(phase * 2.03))
        }
      }
      bytes.putShort((sample * 18100).toInt().coerceIn(-32767,32767).toShort())
    }
    return bytes.array()
  }
}

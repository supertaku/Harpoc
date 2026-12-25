package expo.modules.harpocfeedback

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Random
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.min
import kotlin.math.sin

// Short sounds made on the phone. No recordings, streaming or interrupting music.
// Every sound says only what kind of thing happened, never which login.
internal object Sounds {
  private const val RATE = 24_000
  private class Note(val hz: Double, val at: Double, val length: Double, val gain: Double = 1.0, val to: Double = hz, val air: Double = 0.0)
  private fun bells(vararg hz: Int, step: Double = 0.065, length: Double = 0.18, gain: Double = 1.0) =
    hz.mapIndexed { i, note -> Note(note.toDouble(), i * step, length, gain) }

  private val cues: Map<String, List<Note>> = mapOf(
    "tap" to listOf(Note(790.0, 0.0, 0.06, 1.0, 640.0)),
    "open" to listOf(Note(420.0, 0.0, 0.10, 0.8, 640.0), Note(880.0, 0.05, 0.14, 0.8)),
    "close" to listOf(Note(620.0, 0.0, 0.12, 0.9, 400.0)),
    "enter" to bells(660, 988, 1318), "arrive" to bells(784, 1175), "travel" to bells(523, 659),
    "back" to bells(440, 330), "drop" to bells(523, 784),
    "save" to bells(587, 784, 1175, length = 0.24), "copy" to bells(1046, 1318, step = 0.045, length = 0.09),
    "success" to bells(659, 784, 988, 1318, step = 0.07, length = 0.3),
    "oops" to listOf(Note(392.0, 0.0, 0.14, 0.8), Note(330.0, 0.11, 0.2, 0.8)),
    "lock" to listOf(Note(520.0, 0.0, 0.05, 0.8, 300.0), Note(260.0, 0.07, 0.09, 0.9, 200.0)),
    "delete" to listOf(Note(520.0, 0.0, 0.22, 0.6, 180.0)),
    "switch" to listOf(Note(700.0, 0.0, 0.04, 0.6), Note(930.0, 0.045, 0.06, 0.6)),
    "whoosh" to listOf(Note(300.0, 0.0, 0.34, 0.6, 900.0, air = 1.0)),
    "hoot" to listOf(Note(410.0, 0.0, 0.13, 0.8, 350.0, air = 0.05), Note(390.0, 0.19, 0.24, 0.9, 320.0, air = 0.05)),
    // "Whoo?!" Two quick hoots that jump up.
    "who" to listOf(Note(430.0, 0.0, 0.12, 0.9, 520.0, air = 0.05), Note(560.0, 0.13, 0.34, 1.0, 880.0, air = 0.05)),
  )
  private var pool: SoundPool? = null
  private val ids = mutableMapOf<String, Int>()
  private val ready = mutableSetOf<Int>()

  // Games and music share one volume, the one the side buttons change while Harpoc is open.
  @Synchronized fun prepare(c: Context) {
    if (pool != null) return
    val player = SoundPool.Builder().setMaxStreams(5).setAudioAttributes(AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_GAME)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build()
    player.setOnLoadCompleteListener { _, id, status -> if (status == 0) synchronized(this) { ready.add(id) } }
    pool = player
    for ((name, notes) in cues) runCatching {
      val file = File(c.cacheDir, "harpoc-sound-3-$name.wav")
      if (!file.exists()) file.writeBytes(wave(notes))
      ids[name] = player.load(file.absolutePath, 1)
    }
  }

  // The same switch as Settings in the app. See src/features/pocket/audio.ts.
  private fun off(c: Context) = File(c.filesDir, "quiet-buttons").exists()

  // Do Not Disturb. Reading it needs no permission.
  private fun disturbed(c: Context) = c.getSystemService(android.app.NotificationManager::class.java)?.currentInterruptionFilter.let {
    it != null && it > android.app.NotificationManager.INTERRUPTION_FILTER_ALL }

  // Quiet Hours, for the windows Harpoc shows over other apps. The same plan as src/features/pocket/quiet.ts.
  fun resting(c: Context, now: java.util.Calendar = java.util.Calendar.getInstance()): Boolean = runCatching {
    val plan = org.json.JSONObject(File(c.filesDir, "quiet-hours-v1.json").readText())
    if (!plan.getBoolean("scheduled") || plan.optDouble("until", 0.0) > now.timeInMillis) return plan.getBoolean("manual")
    val t = now.get(java.util.Calendar.HOUR_OF_DAY) * 60 + now.get(java.util.Calendar.MINUTE)
    val start = plan.getInt("start"); val end = plan.getInt("end")
    if (start < end) t in start until end else t >= start || t < end
  }.getOrDefault(false)

  // Why a sound might not be heard, for the line beside the switch.
  fun hearing(c: Context): Map<String, Any>? {
    val manager = c.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return null
    return mapOf("ringer" to when (manager.ringerMode) { AudioManager.RINGER_MODE_SILENT -> "silent"; AudioManager.RINGER_MODE_VIBRATE -> "vibrate"; else -> "normal" },
      "volume" to manager.getStreamVolume(AudioManager.STREAM_MUSIC).toDouble() / manager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1),
      "resting" to disturbed(c))
  }

  @Synchronized fun play(c: Context, name: String) {
    val id = ids[name] ?: return
    val manager = c.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
    if (id !in ready || off(c) || manager == null || resting(c)) return
    // On vibrate Harpoc is quiet too, unless someone chose otherwise in Settings.
    if (manager.ringerMode == AudioManager.RINGER_MODE_SILENT || disturbed(c)) return
    if (manager.ringerMode == AudioManager.RINGER_MODE_VIBRATE && !File(c.filesDir, "sounds-on-vibrate").exists()) return
    val level = if (name == "tap") 0.6f else 0.85f
    pool?.play(id, level, level, 1, 0, 1f)
  }

  @Synchronized fun release() {
    pool?.release()
    pool = null
    ids.clear()
    ready.clear()
  }

  private fun wave(notes: List<Note>): ByteArray {
    val count = (RATE * (notes.maxOf { it.at + it.length } + 0.02)).toInt()
    val bytes = ByteBuffer.allocate(44 + count * 2).order(ByteOrder.LITTLE_ENDIAN)
    bytes.put("RIFF".toByteArray()).putInt(count * 2 + 36).put("WAVEfmt ".toByteArray())
    bytes.putInt(16).putShort(1).putShort(1).putInt(RATE).putInt(RATE * 2)
    bytes.putShort(2).putShort(16).put("data".toByteArray()).putInt(count * 2)
    val random = Random(7)
    var soft = 0.0
    repeat(count) { index ->
      var sample = 0.0
      for (note in notes) {
        val t = index.toDouble() / RATE - note.at
        if (t < 0 || t > note.length) continue
        val part = t / note.length
        val phase = 2 * PI * (note.hz * t + (note.to - note.hz) * t * part / 2)
        val shape = if (note.air >= 1) sin(PI * part) else min(1.0, t * 550) * exp(-5.0 * part)
        soft += 0.12 * (random.nextDouble() * 2 - 1 - soft)
        sample += note.gain * shape * ((1 - note.air) * (sin(phase) + 0.19 * sin(phase * 2.03)) + note.air * soft * 2.4)
      }
      bytes.putShort((sample * 16500).toInt().coerceIn(-32767, 32767).toShort())
    }
    return bytes.array()
  }
}

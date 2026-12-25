package expo.modules.harpocfeedback

import java.io.File
import org.json.JSONArray

// Runs the same samples as tests/features/same.test.ts.
fun main(args: Array<String>) {
  val samples = JSONArray(File(args[0]).readText())
  fun JSONArray.words() = (0 until length()).map(::getString)
  fun known(from: JSONArray) = SameLogin.Known(from.getString(0), from.getString(1), from.getJSONArray(2).words(), from.getJSONArray(3).words())
  for (i in 0 until samples.length()) samples.getJSONObject(i).let { sample ->
    val a = known(sample.getJSONArray("a")); val b = known(sample.getJSONArray("b"))
    val wanted = if (sample.isNull("is")) null else sample.getString("is").uppercase()
    check(SameLogin.likeness(a, b)?.name == wanted && SameLogin.likeness(b, a)?.name == wanted) { sample.getString("why") }
  }
  println("SameLogin: ${samples.length()} shared samples passed")
}

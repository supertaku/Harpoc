package expo.modules.harpocfeedback

import android.app.Activity
import android.os.Bundle
import android.widget.TextView
import java.util.concurrent.Executors

// Only declared in the isolated lab manifest. Uses disposable data and never opens a user vault.
class VaultCheckActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (!packageName.endsWith(".vaulttest")) return finish()
    val status = TextView(this).apply {
      setPadding(48,140,48,48)
      textSize = 19f
      text = "Checking encrypted storage…"
    }
    setContentView(status)
    val worker = Executors.newSingleThreadExecutor()
    worker.execute {
      val note = try {
        "SQLCipher " + VaultStore.probe(this) + " • reopen, write, wrong key, plaintext scan and tamper checks passed" +
          " • interrupted save recovered (read-only opening would have failed: " + VaultStore.probeInterrupted(this) + ")"
      } catch (t: Throwable) {
        "Storage check failed: " + t.javaClass.simpleName + " " +
          t.stackTrace.take(5).joinToString(" ") { it.methodName + "@" + it.lineNumber }
      }
      runOnUiThread { status.text = note }
    }
    worker.shutdown()
  }
}

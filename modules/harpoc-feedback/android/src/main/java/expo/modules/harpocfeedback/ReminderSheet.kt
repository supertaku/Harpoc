package expo.modules.harpocfeedback

import android.app.Activity
import android.content.Context
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient

// A page with empty lines, to print and fill in by hand. Harpoc never puts anything of the person's on it.
internal object ReminderSheet {
  // Kept until the page is handed to Android's print screen.
  private var page: WebView? = null

  fun print(a: Activity): Boolean = runCatching {
    fun words(id: Int) = a.getString(id).replace("&", "&amp;").replace("<", "&lt;")
    val lines = a.resources.getStringArray(R.array.harpoc_sheet_lines).joinToString("") { "<p>${it.replace("&", "&amp;")}</p><hr>" }
    val html = "<html><body style='font-family:sans-serif;font-size:21pt;line-height:1.3;color:#47332B'><h1>${words(R.string.harpoc_sheet_title)}</h1>" +
      "<p>${words(R.string.harpoc_sheet_text)}</p><style>hr{margin:44pt 0 18pt}</style>$lines<p>${words(R.string.harpoc_sheet_end)}</p></body></html>"
    page = WebView(a).apply {
      webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView, url: String?) {
          page = null
          runCatching {
            VaultAccess.errand(true)
            (a.getSystemService(Context.PRINT_SERVICE) as PrintManager)
              .print("Harpoc", view.createPrintDocumentAdapter("Harpoc"), PrintAttributes.Builder().build())
          }.onFailure { VaultAccess.errand(false) }
        }
      }
      loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
    }
    true
  }.getOrDefault(false)
}

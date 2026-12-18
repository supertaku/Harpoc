package expo.modules.harpocfeedback

import android.app.Activity
import android.app.AlertDialog
import android.app.KeyguardManager
import android.app.PendingIntent
import android.app.assist.AssistStructure
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.service.autofill.AutofillService
import android.service.autofill.Dataset
import android.service.autofill.FillCallback
import android.service.autofill.FillRequest
import android.service.autofill.FillResponse
import android.service.autofill.SaveCallback
import android.service.autofill.SaveRequest
import android.view.View
import android.view.WindowManager
import android.view.autofill.AutofillManager
import android.view.autofill.AutofillValue
import android.widget.RemoteViews
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView

// Android can prefetch a response before focus arrives. Each visible, explicitly
// hinted field gets its own empty dataset and its own approval. Skip ambiguous forms.
internal fun loginFields(structure: AssistStructure): List<FillField> {
  val matches = mutableListOf<FillField>()
  fun visit(node: AssistStructure.ViewNode) {
    if (node.visibility != View.VISIBLE || node.webDomain != null || node.htmlInfo != null ||
      node.className?.contains("WebView", ignoreCase = true) == true) return
    if (node.isEnabled && node.autofillType == View.AUTOFILL_TYPE_TEXT) {
      val hints = node.autofillHints?.toSet() ?: emptySet()
      val id = node.autofillId
      if (id != null) {
        when {
          // Android TextView appends passwordAuto to masked fields. Still require
          // an explicit current-password hint and reject other roles (e.g. newPassword).
          View.AUTOFILL_HINT_PASSWORD in hints &&
            hints.all { it == View.AUTOFILL_HINT_PASSWORD || it == "passwordAuto" } ->
            matches.add(FillField(id, true))
          hints.isNotEmpty() && hints.all { it == View.AUTOFILL_HINT_USERNAME || it == View.AUTOFILL_HINT_EMAIL_ADDRESS } ->
            matches.add(FillField(id, false))
        }
      }
    }
    for (i in 0 until node.childCount) visit(node.getChildAt(i))
  }
  for (i in 0 until structure.windowNodeCount) visit(structure.getWindowNodeAt(i).rootViewNode)
  return matches.groupBy { it.password }.values.mapNotNull { it.singleOrNull() }
}

class HarpocAutofillService : AutofillService() {
  override fun onFillRequest(request: FillRequest, cancellationSignal: CancellationSignal, callback: FillCallback) {
    val response = runCatching {
      if (Build.VERSION.SDK_INT < 31 || getSystemService(KeyguardManager::class.java)?.isDeviceLocked != false)
        return@runCatching null
      val structure = request.fillContexts.lastOrNull()?.structure ?: return@runCatching null
      val packageName = structure.activityComponent?.packageName ?: return@runCatching null
      if (cancellationSignal.isCanceled) return@runCatching null
      val offers = loginFields(structure).flatMap { AutofillSession.offers(this, packageName, it) }
      if (offers.isEmpty()) return@runCatching null
      val builder = FillResponse.Builder()
      for (offer in offers) {
        val presentation = RemoteViews(this.packageName, android.R.layout.simple_list_item_1).apply {
          setTextViewText(android.R.id.text1, "${offer.resident} · Ask resident")
        }
        val intent = Intent(this, AutofillApprovalActivity::class.java)
          .setAction("expo.modules.harpocfeedback.APPROVE_AUTOFILL")
          .setData(android.net.Uri.parse("harpoc-autofill://approve/${offer.token}"))
        val flags = PendingIntent.FLAG_ONE_SHOT or PendingIntent.FLAG_CANCEL_CURRENT or
          if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
        val sender = PendingIntent.getActivity(this, 0, intent, flags).intentSender
        @Suppress("DEPRECATION")
        builder.addDataset(Dataset.Builder(presentation)
          .setValue(offer.field.id, null)
          .setAuthentication(sender)
          .build())
      }
      builder.build()
    }.getOrNull()
    callback.onSuccess(if (cancellationSignal.isCanceled) null else response)
  }

  override fun onSaveRequest(request: SaveRequest, callback: SaveCallback) = callback.onFailure("Saving is disabled")
}

class AutofillApprovalActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    setResult(RESULT_CANCELED)
    if (Build.VERSION.SDK_INT < 31 || getSystemService(KeyguardManager::class.java)?.isDeviceLocked != false) return finish()
    window.setHideOverlayWindows(true)
    val token = intent.data?.lastPathSegment ?: return finish()
    @Suppress("DEPRECATION")
    val structure = intent.getParcelableExtra<AssistStructure>(AutofillManager.EXTRA_ASSIST_STRUCTURE)
      ?: return finish()
    val packageName = structure.activityComponent?.packageName ?: return finish()
    val prompt = AutofillSession.prompt(this, token)
    if (prompt == null || prompt.target.packageName != packageName || prompt.field !in loginFields(structure)) {
      AutofillSession.discard(token)
      finish()
      return
    }
    val field = prompt.field
    val type = if (field.password) "password" else "username or email"
    val dp = resources.displayMetrics.density
    val content = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding((24 * dp).toInt(), 0, (24 * dp).toInt(), (12 * dp).toInt())
      addView(ImageView(this@AutofillApprovalActivity).apply {
        val portrait = runCatching {
          val bytes = android.util.Base64.decode(prompt.portrait, android.util.Base64.DEFAULT)
          android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        }.getOrNull()
        if (portrait != null) setImageBitmap(portrait)
        else setImageResource(R.drawable.harpoc_autofill_pip)
        contentDescription = prompt.resident
        scaleType = ImageView.ScaleType.FIT_CENTER
      }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, (96 * dp).toInt()))
      addView(TextView(this@AutofillApprovalActivity).apply {
        text = "Fill the $type for ${prompt.identity} in ${prompt.target.label} ($packageName)?"
        textSize = 16f
      })
    }
    val dialog = AlertDialog.Builder(this)
      .setTitle("${prompt.resident} is here")
      .setView(content)
      .setNegativeButton("Cancel") { _, _ -> finish() }
      .setPositiveButton("Fill $type") { _, _ ->
        val value = if (getSystemService(KeyguardManager::class.java)?.isDeviceLocked != false) null else
          AutofillSession.approve(this, token, field, packageName)
        if (value != null) {
          val presentation = RemoteViews(this.packageName, android.R.layout.simple_list_item_1).apply {
            setTextViewText(android.R.id.text1, prompt.resident)
          }
          @Suppress("DEPRECATION")
          val dataset = Dataset.Builder(presentation).setValue(field.id, AutofillValue.forText(value)).build()
          setResult(RESULT_OK, Intent().putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT, dataset)
            .putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET, true))
        }
        finish()
      }
      .setOnCancelListener { finish() }
      .create()
    dialog.show()
    dialog.window?.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    dialog.window?.setHideOverlayWindows(true)
    dialog.getButton(AlertDialog.BUTTON_POSITIVE).filterTouchesWhenObscured = true
  }

  override fun onDestroy() {
    intent.data?.lastPathSegment?.let(AutofillSession::discard)
    super.onDestroy()
  }
}

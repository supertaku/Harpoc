package expo.modules.harpocfeedback

import android.annotation.SuppressLint
import android.content.Context
import android.view.View
import android.widget.EditText

// A text box no password app ever sees. Android 14 can ignore "not important for autofill" and
// offer to save what was typed, even the master password. A box without a fill type is always skipped.
@SuppressLint("AppCompatCustomView", "ViewConstructor")
internal class PrivateBox(c: Context) : EditText(c) {
  override fun getAutofillType() = View.AUTOFILL_TYPE_NONE
}

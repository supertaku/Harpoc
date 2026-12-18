package com.harpoc.autofillfixture;

import android.app.Activity;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.View;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

public class FixtureActivity extends Activity {
    private EditText username;
    private EditText password;
    private TextView status;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int padding = (int) (24 * getResources().getDisplayMetrics().density);
        content.setPadding(padding, padding, padding, padding);
        content.setFocusableInTouchMode(true);
        TextView title = new TextView(this);
        title.setText("Autofill test fixture\nUse only fictional values.");
        title.setTextSize(22);
        content.addView(title);
        username = field("Username or email", View.AUTOFILL_HINT_USERNAME,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS, content);
        password = field("Password", View.AUTOFILL_HINT_PASSWORD,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD, content);
        status = new TextView(this);
        status.setTextSize(18);
        content.addView(status);
        TextWatcher watcher = new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            public void onTextChanged(CharSequence s, int start, int before, int count) {}
            public void afterTextChanged(Editable s) { updateStatus(); }
        };
        username.addTextChangedListener(watcher);
        password.addTextChangedListener(watcher);
        setContentView(content);
        content.requestFocus();
        updateStatus();
    }

    private EditText field(String label, String hint, int type, LinearLayout content) {
        EditText field = new EditText(this);
        field.setId(View.generateViewId());
        field.setHint(label);
        field.setAutofillHints(hint);
        field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_YES);
        field.setSingleLine(true);
        field.setInputType(type);
        field.setSaveEnabled(false);
        content.addView(field);
        return field;
    }

    private void updateStatus() {
        boolean userReady = username.getText().length() > 0;
        boolean passReady = password.getText().length() > 0;
        status.setText(userReady && passReady ? "Both fields filled" :
                "Username: " + (userReady ? "filled" : "empty") +
                " | Password: " + (passReady ? "filled" : "empty"));
    }
}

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
        String mode = getIntent().getStringExtra("mode");
        if (mode == null) mode = "explicit";
        if (mode.startsWith("web")) {
            web(mode, getIntent().getStringExtra("origin"));
            return;
        }
        boolean unhinted = mode.equals("unhinted") || mode.equals("ambiguous") || mode.equals("username-only");
        if (mode.equals("phone")) {
            username = field("Phone number", null, InputType.TYPE_CLASS_PHONE, content);
        } else if (!mode.equals("password-only") && !mode.equals("otp")) {
            username = field("Username or email", unhinted ? null : View.AUTOFILL_HINT_USERNAME,
                    InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS, content);
        }
        if (mode.equals("otp")) {
            password = field("Verification code", "smsOTPCode", InputType.TYPE_CLASS_NUMBER, content);
        } else if (!mode.equals("username-only") && !mode.equals("phone")) {
            String hint = mode.equals("signup") ? "newPassword" :
                    unhinted || mode.equals("password-only") ? null : View.AUTOFILL_HINT_PASSWORD;
            password = field(mode.equals("signup") ? "New password" : "Password", hint,
                    InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD, content);
            if (mode.equals("ambiguous")) {
                field("Password", null, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD, content);
            }
        }
        status = new TextView(this);
        status.setTextSize(18);
        content.addView(status);
        if (android.os.Build.VERSION.SDK_INT >= 34) {
            android.widget.Button button = new android.widget.Button(this);
            button.setText("Request a password with Credential Manager");
            button.setOnClickListener(view -> requestPassword());
            content.addView(button);
        }
        TextWatcher watcher = new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            public void onTextChanged(CharSequence s, int start, int before, int count) {}
            public void afterTextChanged(Editable s) { updateStatus(); }
        };
        if (username != null) username.addTextChangedListener(watcher);
        if (password != null) password.addTextChangedListener(watcher);
        setContentView(content);
        content.requestFocus();
        updateStatus();
    }

    // A made-up page inside an app. Nothing is loaded from the internet.
    private void web(String mode, String origin) {
        String user = "<p><label>Email or phone <input id=email name=email type=text autocomplete=username></label>";
        String pass = "<p><label>Password <input id=pass name=pass type=password autocomplete=current-password></label>";
        if (mode.equals("web-plain")) {
            user = "<p><input name=session_key type=text placeholder='Email or phone'>";
            pass = "<p><input name=session_password type=password placeholder=Password>";
        } else if (mode.equals("web-signup")) {
            pass = "<p><label>New password <input name=np type=password autocomplete=new-password></label>";
        } else if (mode.equals("web-otp")) {
            user = "<p><label>Code <input name=otp type=text autocomplete=one-time-code></label>";
            pass = "";
        } else if (mode.equals("web-card")) {
            user = "<p><label>Card number <input name=card type=text autocomplete=cc-number></label>";
        } else if (mode.equals("web-step")) {
            pass = "";
        }
        android.webkit.WebView page = new android.webkit.WebView(this);
        setContentView(page);
        String body = "<meta name=viewport content='width=device-width'><h2>Made-up site</h2><form action=/login>"
                + "<input type=search name=q placeholder=Search>" + user + pass + "<p><button>Log in</button></form>";
        page.setWebViewClient(new android.webkit.WebViewClient() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(android.webkit.WebView view,
                    android.webkit.WebResourceRequest request) {
                return new android.webkit.WebResourceResponse("text/html", "utf-8",
                        new java.io.ByteArrayInputStream(body.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
            }
        });
        page.loadUrl(origin == null ? "https://accounts.example.com/login" : origin);
    }

    @android.annotation.TargetApi(34)
    private void requestPassword() {
        android.credentials.GetCredentialRequest request = new android.credentials.GetCredentialRequest.Builder(new Bundle())
                .addCredentialOption(new android.credentials.CredentialOption.Builder(
                        "android.credentials.TYPE_PASSWORD_CREDENTIAL", new Bundle(), new Bundle()).build())
                .setAlwaysSendAppInfoToProvider(true).build();
        getSystemService(android.credentials.CredentialManager.class).getCredential(this, request, null,
                getMainExecutor(), new android.os.OutcomeReceiver<android.credentials.GetCredentialResponse,
                        android.credentials.GetCredentialException>() {
                    public void onResult(android.credentials.GetCredentialResponse response) {
                        Bundle data = response.getCredential().getData();
                        boolean complete = !android.text.TextUtils.isEmpty(data.getString("androidx.credentials.BUNDLE_KEY_ID"))
                                && !android.text.TextUtils.isEmpty(data.getString("androidx.credentials.BUNDLE_KEY_PASSWORD"));
                        status.setText(complete ? "Credential received" : "Incomplete credential");
                    }
                    public void onError(android.credentials.GetCredentialException error) {
                        status.setText("No credential returned");
                    }
                });
    }

    private EditText field(String label, String hint, int type, LinearLayout content) {
        EditText field = new EditText(this);
        field.setId(View.generateViewId());
        field.setHint(label);
        if (hint != null) field.setAutofillHints(hint);
        field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_YES);
        field.setSingleLine(true);
        field.setInputType(type);
        field.setSaveEnabled(false);
        content.addView(field);
        return field;
    }

    private void updateStatus() {
        boolean userReady = username != null && username.getText().length() > 0;
        boolean passReady = password != null && password.getText().length() > 0;
        status.setText(userReady && passReady ? "Both fields filled" :
                "Username: " + (userReady ? "filled" : "empty") +
                " | Password: " + (passReady ? "filled" : "empty"));
    }
}

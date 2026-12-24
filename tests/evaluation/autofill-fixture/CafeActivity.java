package com.harpoc.autofillfixture;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.autofill.AutofillManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

/** A made-up café that behaves like a normal app: it stays open after signing in. Nothing leaves the phone. */
public class CafeActivity extends Activity {
    private LinearLayout page;

    private int dp(float value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    private GradientDrawable round(int color, float radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(dp(radius));
        return shape;
    }

    private TextView text(String value, float size, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        if (bold) view.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        return view;
    }

    private void add(View view, int height, int top) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT,
                height < 0 ? LinearLayout.LayoutParams.WRAP_CONTENT : dp(height));
        params.topMargin = dp(top);
        page.addView(view, params);
    }

    private EditText box(String hint, String autofill, int type) {
        EditText field = new EditText(this);
        field.setId(View.generateViewId());
        field.setHint(hint);
        field.setAutofillHints(autofill);
        field.setSingleLine(true);
        field.setInputType(type);
        field.setTypeface(Typeface.DEFAULT);
        field.setTextSize(17);
        field.setTextColor(Color.rgb(37, 50, 74));
        field.setPadding(dp(18), 0, dp(18), 0);
        GradientDrawable back = round(Color.WHITE, 16);
        back.setStroke(dp(1.5f), Color.rgb(196, 214, 236));
        field.setBackground(back);
        return field;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(232, 243, 255));
        getWindow().setNavigationBarColor(Color.rgb(232, 243, 255));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(28), dp(54), dp(28), dp(24));
        page.setBackgroundColor(Color.rgb(232, 243, 255));
        page.setFocusableInTouchMode(true);
        int ink = Color.rgb(37, 50, 74);
        TextView logo = text("\u2600", 44, Color.rgb(255, 176, 32), true);
        add(logo, 62, 0);
        add(text("Sunny Caf\u00e9", 30, ink, true), -1, 2);
        add(text("Good to see you!", 16, Color.rgb(96, 113, 140), false), -1, 4);
        EditText user = box("Email", View.AUTOFILL_HINT_USERNAME, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        EditText pass = box("Password", View.AUTOFILL_HINT_PASSWORD, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        add(user, 58, 30);
        add(pass, 58, 14);
        TextView go = text("Log in", 18, Color.WHITE, true);
        go.setBackground(round(Color.rgb(46, 108, 223), 16));
        go.setOnClickListener(view -> {
            if (user.length() == 0 || pass.length() == 0) return;
            getSystemService(android.view.inputmethod.InputMethodManager.class).hideSoftInputFromWindow(page.getWindowToken(), 0);
            getSystemService(AutofillManager.class).commit();
            page.removeAllViews();
            add(text("\u2600", 76, Color.rgb(255, 176, 32), true), 110, 120);
            add(text("You\u2019re in!", 32, ink, true), -1, 6);
            add(text("Your usual, iced?", 18, Color.rgb(96, 113, 140), false), -1, 8);
        });
        add(go, 56, 20);
        setContentView(page);
        page.requestFocus();
    }
}

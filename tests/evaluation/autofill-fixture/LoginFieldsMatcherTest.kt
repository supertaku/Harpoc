package expo.modules.harpocfeedback

import android.text.InputType

// Standalone JVM test of the production matcher with Android's inlined InputType constants.
// Compile with LoginFields.kt and AutofillSession.kt against the Android SDK android.jar.
private val text = InputType.TYPE_CLASS_TEXT
private val email = text or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
private val password = text or InputType.TYPE_TEXT_VARIATION_PASSWORD
private val phone = InputType.TYPE_CLASS_PHONE
private val pin = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD

private fun field(id: String, type: Int, resource: String? = null, label: String? = null,
  vararg hints: String) = LoginFieldMetadata(id, type, hints.toList(), resource, label)

private fun web(id: String, type: String, name: String, label: String?, vararg hints: String) =
  LoginFieldMetadata(id, 0, hints.toList(), name, label, false, type)

fun main() {
  val explicit = field("user", email, null, "Username or email", "username")
  val secret = field("password", password, null, "Password", "password", "passwordAuto")
  val cases = listOf(
    Triple("explicit hints", listOf(explicit, secret), listOf("user" to false, "password" to true)),
    Triple("unhinted native login", listOf(
      field("user", text, "login_username", "Phone number, username or email"),
      field("password", password, "login_password", "Password", "passwordAuto"),
    ), listOf("user" to false, "password" to true)),
    Triple("resource IDs", listOf(
      field("user", email, "m_login_email"), field("password", password, "passwordEditText"),
    ), listOf("user" to false, "password" to true)),
    Triple("username step", listOf(field("user", text, "login_username")), listOf("user" to false)),
    Triple("email step", listOf(field("user", email, null, "Email address")), listOf("user" to false)),
    Triple("phone step", listOf(field("phone", phone, null, "Phone number", "phone")), listOf("phone" to false)),
    Triple("password step", listOf(field("password", password, null, "Password")), listOf("password" to true)),
    Triple("localized labels", listOf(field("user", email, null, "Correo electrónico"),
      field("password", password, null, "Contraseña")), listOf("user" to false, "password" to true)),
    Triple("new password", listOf(explicit, field("new", password, null, "Password", "newPassword", "passwordAuto")), emptyList()),
    Triple("password confirmation", listOf(secret, field("confirm", password, "confirmPassword")), emptyList()),
    Triple("unhinted numeric PIN", listOf(field("pin", pin, null, "Password")), emptyList()),
    Triple("explicit numeric PIN", listOf(field("pin", pin, null, "Password", "password")), emptyList()),
    Triple("verification code", listOf(field("otp", text, "verification_code", "Code", "smsOTPCode")), emptyList()),
    Triple("OTP resource contradicts explicit hint", listOf(field("otp", password, "OTPCode", "Password", "password")), emptyList()),
    Triple("conflicting hints", listOf(field("user", text, null, "Username", "username", "name")), emptyList()),
    Triple("conflicting metadata", listOf(field("wrong", password, "password", "Username")), emptyList()),
    Triple("unmasked password fallback", listOf(field("password", text, "password", "Password")), emptyList()),
    Triple("unknown password hints", listOf(field("password", password, "password", "Password", "unknown")), emptyList()),
    Triple("localized password reset", listOf(field("password", password, "password", "Nouveau mot de passe")), emptyList()),
    Triple("ambiguous usernames", listOf(explicit, field("second", phone, null, "Phone", "phone"), secret), emptyList()),
    Triple("ambiguous passwords", listOf(secret, field("second", password, null, "Password")), emptyList()),
    Triple("reused field ID", listOf(explicit, field("user", password, null, "Password")), emptyList()),
    Triple("additional unrelated field", listOf(field("search", text, "searchInput"), explicit, secret), listOf("user" to false, "password" to true)),
    Triple("unknown text field", listOf(field("user", text, "edit_text")), emptyList()),
    Triple("contact address", listOf(field("user", email, "contact_email", "Email", "emailAddress")), emptyList()),
    Triple("unlabeled unknown password", listOf(field("password", password, null, null, "passwordAuto")), listOf("password" to true)),
    Triple("unlabeled box above the password", listOf(field("search", text, "search"), field("user", text), secret), listOf("user" to false, "password" to true)),
    Triple("unlabeled box below the password", listOf(secret, field("other", text)), listOf("password" to true)),
    Triple("card beside a login", listOf(explicit, secret, field("card", text, null, "Card number")), emptyList()),
    Triple("joining form", listOf(field("name", text, null, "First name"), explicit, secret), emptyList()),
    Triple("web login", listOf(web("q", "search", "q", "Search"), web("user", "text", "session_key", "Email or phone"),
      web("pass", "password", "session_password", "Password")), listOf("user" to false, "pass" to true)),
    Triple("web login with hints", listOf(web("user", "email", "e", null, "username", "webauthn"),
      web("pass", "password", "p", null, "current-password")), listOf("user" to false, "pass" to true)),
    Triple("web username step", listOf(web("user", "email", "identifier", "Email or phone")), listOf("user" to false)),
    Triple("web newsletter", listOf(web("mail", "email", "newsletter_email", "Email")), emptyList()),
    Triple("web joining form", listOf(web("mail", "email", "email", "Email"), web("pass", "password", "p", null, "new-password")), emptyList()),
    Triple("web password change", listOf(web("a", "password", "old", null), web("b", "password", "next", null)), emptyList()),
    Triple("web one-time code", listOf(web("code", "text", "code", "Code", "one-time-code")), emptyList()),
    Triple("web card", listOf(web("card", "text", "n", null, "cc-number"), web("cvc", "password", "c", "CVC")), emptyList()),
    Triple("web number box", listOf(web("user", "text", "user", null), web("amount", "number", "amount", "Amount"),
      web("pass", "password", "pass", null)), listOf("user" to false, "pass" to true)),
  )
  for ((name, fields, expected) in cases) {
    val actual = matchLoginFields(fields, "FixtureActivity")
    check(actual == expected) { "$name: expected $expected, got $actual" }
  }
  val excludedContexts = listOf("SignUpActivity", "RegistrationActivity", "ResetPasswordActivity", "TwoFactorActivity", "EditProfileActivity")
  for (context in excludedContexts) {
    check(matchLoginFields(listOf(explicit, secret), context).isEmpty()) { "Unsafe context: $context" }
  }
  check(matchLoginFields(listOf(field("password", password)), "LoginActivity") == listOf("password" to true))
  check(matchLoginFields(listOf(field("user", email)), "LoginActivity") == listOf("user" to false))
  // One screen that offers both signing in and joining still counts as signing in.
  check(matchLoginFields(listOf(explicit, secret), "LoginActivity register_panel").size == 2)
  println("Passed ${cases.size + excludedContexts.size + 3} native login matcher cases")
}

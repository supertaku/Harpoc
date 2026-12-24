package expo.modules.harpocfeedback

import android.text.InputType
import java.text.Normalizer
import java.util.Locale

// html is the web input type (email, password, search…) and empty for app screens.
internal data class LoginFieldMetadata<T>(
  val id: T,
  val inputType: Int,
  val autofillHints: List<String> = emptyList(),
  val resourceName: String? = null,
  val hint: String? = null,
  val focused: Boolean = false,
  val html: String = "",
)

// STOP means the whole form is something Harpoc must never fill. OTHER is a plain box with
// no useful label, which may still be the username when it sits above the only password.
private enum class FieldRole { IDENTITY, PASSWORD, OTHER, IGNORED, STOP }

private val camelCase = Regex("([a-z0-9])([A-Z])")
private val acronym = Regex("([A-Z]+)([A-Z][a-z])")
private val combiningMarks = Regex("\\p{M}+")
private val separators = Regex("[^\\p{L}\\p{N}]+")

internal fun normalized(value: String?): String = Normalizer.normalize(
  value.orEmpty().replace(acronym, "$1 $2").replace(camelCase, "$1 $2"), Normalizer.Form.NFD
).replace(combiningMarks, "").lowercase(Locale.ROOT).replace(separators, " ").trim()

// Account creation, password changes and authentication challenges are outside the login flow.
// Match complete words or phrases, including when they occur inside a descriptive resource ID.
private val excludedContext = Regex(
  "\\b(sign ?up|register|registration|create account|new account|reset|recover|recovery|forgot|" +
    "change password|create password|choose password|set password|old password|new ?password|new ?username|" +
    "confirm|confirmation|repeat password|" +
    "re ?enter password|verification|verificationcode|verify|otp|otpcode|one ?time|onetimecode|two ?factor|2fa|mfa|pin|pincode|passcode|" +
    "security code|sms code|auth code|activation code|access code|token|" +
    "nueva contrasena|confirmar contrasena|restablecer contrasena|crear cuenta|registro|" +
    "nouveau mot de passe|confirmer|reinitialiser|inscription|nova senha|confirmar senha|" +
    "neues passwort|passwort bestatigen|registrieren)\\b"
)

private val stopField = Regex(
  "\\b(credit card|debit card|card number|card holder|cardholder|cvv|cvc|iban|social security|birth|birthday|first name|last name|" +
    "full name|person name|security answer|security question)\\b"
)

private val ignoredField = Regex(
  "\\b(search|query|street|postal|zip|city|address line|profile email|contact email|billing|delivery|" +
    "message|comment|note|coupon|promo|referral|captcha|domain|server)\\b"
)

private val webIdentityName = Regex("\\b(username|user name|user|userid|user id|login|loginid|login id|identifier|account|session key|email|e mail|phone|mobile)\\b")

private val loginContext = Regex("\\b(log ?in|sign ?in|logon|authentication|authenticate)\\b")
private val unrelatedScreen = Regex("\\b(edit profile|profile settings|account settings|contact info|checkout|payment|shipping)\\b")
private val resourceWrappers = setOf(
  "m", "et", "txt", "edt", "edit", "text", "field", "input", "view", "edittext", "textfield", "textinput",
  "login", "log", "in", "signin", "sign", "account", "current", "entry",
)
private val passwordLabels = setOf(
  "password", "pass word", "passwd", "pwd", "current password", "enter password", "enter your password",
  "your password", "contrasena", "mot de passe", "senha", "passwort",
)
private val identityLabels = setOf(
  "username", "user name", "user id", "userid", "email", "e mail", "email address", "e mail address",
  "phone", "phone number", "mobile", "mobile number", "telephone", "telephone number",
  "email or username", "username or email", "email address or username", "username or email address",
  "phone or email", "email or phone", "phone number or email", "email or phone number",
  "phone number or email address", "email address or phone number", "email phone or username",
  "mobile number or email", "mobile number or email address", "email or mobile number", "email address or mobile number",
  "phone number or username", "username or phone number", "email or username or phone number",
  "phone email or username", "phone number username or email", "phone number email or username",
  "username email or phone number", "email username or phone", "email username or phone number",
  "login id", "login identifier", "nombre de usuario", "correo electronico",
  "nom d utilisateur", "adresse e mail", "nome de usuario", "benutzername", "e mail adresse",
)

private val explicitIdentityHints = setOf(
  "username", "email address", "emailaddress", "email", "phone", "phone number", "phonenumber",
  "telephone number", "telephonenumber",
)

private fun metadataRole(value: String): FieldRole? {
  val label = value.removePrefix("enter your ").removePrefix("enter ").removePrefix("your ")
  return when (label) {
    in passwordLabels -> FieldRole.PASSWORD
    in identityLabels -> FieldRole.IDENTITY
    else -> null
  }
}

private fun resourceRole(value: String): FieldRole? = metadataRole(value) ?: metadataRole(
  value.split(' ').filterNot(resourceWrappers::contains).joinToString(" ")
)

private fun <T> fieldRole(field: LoginFieldMetadata<T>, hasLoginContext: Boolean): FieldRole {
  val hints = field.autofillHints.map(::normalized).filter { it.isNotEmpty() && it != "webauthn" && it != "on" && it != "off" }.toSet()
  val resource = normalized(field.resourceName)
  val label = normalized(field.hint)
  val descriptions = hints + resource + label
  if (descriptions.any { excludedContext.containsMatchIn(it) || stopField.containsMatchIn(it) }) return FieldRole.STOP
  if (hints.any { it.startsWith("cc ") || it.startsWith("sms otp") || it.startsWith("credit card") }) return FieldRole.STOP
  if (descriptions.any { ignoredField.containsMatchIn(it) }) return FieldRole.IGNORED

  val web = field.html.isNotEmpty()
  val inputClass = field.inputType and InputType.TYPE_MASK_CLASS
  val variation = field.inputType and InputType.TYPE_MASK_VARIATION
  val textPassword = if (web) field.html == "password" else inputClass == InputType.TYPE_CLASS_TEXT && variation in setOf(
    InputType.TYPE_TEXT_VARIATION_PASSWORD, InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD,
    InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD,
  )
  val emailInput = if (web) field.html == "email" else inputClass == InputType.TYPE_CLASS_TEXT && variation in setOf(
    InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS, InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS,
  )
  val textIdentity = emailInput || if (web) field.html == "text" else inputClass == InputType.TYPE_CLASS_TEXT &&
    variation in setOf(InputType.TYPE_TEXT_VARIATION_NORMAL, InputType.TYPE_TEXT_VARIATION_WEB_EDIT_TEXT)
  val phoneInput = if (web) field.html == "tel" else inputClass == InputType.TYPE_CLASS_PHONE
  val untyped = !web && inputClass == InputType.TYPE_NULL
  if (!textPassword && !textIdentity && !phoneInput && !untyped) return FieldRole.IGNORED

  val knownRoles = listOfNotNull(resourceRole(resource), metadataRole(label)).distinct()
  if (knownRoles.size > 1) return FieldRole.IGNORED
  val describedRole = knownRoles.singleOrNull()

  // Android can append passwordAuto to masked text fields. Automatic hints are not an explicit role.
  val autoPasswordHints = setOf("password auto", "passwordauto")
  val passwordHints = setOf("password", "current password")
  val currentPassword = hints.any { it in passwordHints } && hints.all { it in passwordHints || it in autoPasswordHints }
  val identity = hints.isNotEmpty() && hints.all { it in explicitIdentityHints }
  if (currentPassword && describedRole != FieldRole.IDENTITY && !phoneInput) return FieldRole.PASSWORD
  if (identity && describedRole != FieldRole.PASSWORD && !textPassword) return FieldRole.IDENTITY

  // Unknown explicit hints are authoritative. Fall back only when hints are absent or automatic.
  if (hints.any { it !in autoPasswordHints }) return FieldRole.IGNORED
  if (textPassword) return if (describedRole == FieldRole.IDENTITY) FieldRole.IGNORED else FieldRole.PASSWORD
  if (describedRole == FieldRole.PASSWORD || untyped) return FieldRole.IGNORED
  if (describedRole == FieldRole.IDENTITY && (label.isEmpty() || web || metadataRole(label) == FieldRole.IDENTITY))
    return FieldRole.IDENTITY
  if (web && (webIdentityName.containsMatchIn(resource) || webIdentityName.containsMatchIn(label))) return FieldRole.IDENTITY
  if (hasLoginContext && label.isEmpty() && describedRole == null && (emailInput || phoneInput)) return FieldRole.IDENTITY
  return FieldRole.OTHER
}

// One form at a time. Unrelated boxes are left alone, but two passwords, two usernames or anything
// that looks like joining, a one-time code or a card means nothing is offered.
internal fun <T> matchLoginFields(fields: List<LoginFieldMetadata<T>>, context: String?): List<Pair<T, Boolean>> {
  val screen = normalized(context)
  val hasLoginContext = loginContext.containsMatchIn(screen)
  if (unrelatedScreen.containsMatchIn(screen) || (excludedContext.containsMatchIn(screen) && !hasLoginContext)) return emptyList()
  if (fields.distinctBy { it.id }.size != fields.size) return emptyList()
  val roles = fields.map { field -> field to fieldRole(field, hasLoginContext ||
    loginContext.containsMatchIn(normalized(field.resourceName))) }
  if (roles.any { it.second == FieldRole.STOP }) return emptyList()
  val passwords = roles.filter { it.second == FieldRole.PASSWORD }
  val identities = roles.filter { it.second == FieldRole.IDENTITY }
  if (passwords.size > 1 || identities.size > 1) return emptyList()
  val password = passwords.singleOrNull()?.first
  if (password == null) {
    val only = identities.singleOrNull()?.first ?: return emptyList()
    // A lone email box on a web page is often a newsletter, so ask for a clearer sign.
    if (only.html.isNotEmpty() && !hasLoginContext && only.autofillHints.none { normalized(it) == "username" } &&
      !Regex("\\b(user|username|userid|login|loginid|identifier|session)\\b").containsMatchIn(normalized(only.resourceName))) return emptyList()
    return listOf(only.id to false)
  }
  val name = identities.singleOrNull()?.first ?: roles.takeWhile { it.first !== password }
    .lastOrNull { it.second == FieldRole.OTHER }?.first
  return fields.filter { it === name || it === password }.map { it.id to (it === password) }
}

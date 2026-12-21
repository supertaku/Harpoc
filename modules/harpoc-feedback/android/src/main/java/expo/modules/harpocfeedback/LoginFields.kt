package expo.modules.harpocfeedback

import android.app.assist.AssistStructure
import android.text.InputType
import android.view.View
import android.view.autofill.AutofillId
import java.text.Normalizer
import java.util.Locale

internal data class LoginFieldMetadata<T>(
  val id: T,
  val inputType: Int,
  val autofillHints: List<String> = emptyList(),
  val resourceName: String? = null,
  val hint: String? = null,
)

private enum class FieldRole { IDENTITY, PASSWORD, UNSUPPORTED }

private val camelCase = Regex("([a-z0-9])([A-Z])")
private val acronym = Regex("([A-Z]+)([A-Z][a-z])")
private val combiningMarks = Regex("\\p{M}+")
private val separators = Regex("[^\\p{L}\\p{N}]+")

private fun normalized(value: String?): String = Normalizer.normalize(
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

private val excludedField = Regex(
  "\\b(search|query|credit card|card number|cvv|cvc|iban|social security|birth|first name|last name|" +
    "full name|street|postal|zip|city|profile email|contact email|billing|delivery|" +
    "security answer|security question|message|comment|note)\\b"
)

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
  val hints = field.autofillHints.map(::normalized).toSet()
  val resource = normalized(field.resourceName)
  val label = normalized(field.hint)
  val descriptions = hints + resource + label
  if (descriptions.any { excludedContext.containsMatchIn(it) || excludedField.containsMatchIn(it) })
    return FieldRole.UNSUPPORTED

  val inputClass = field.inputType and InputType.TYPE_MASK_CLASS
  val variation = field.inputType and InputType.TYPE_MASK_VARIATION
  val textPassword = inputClass == InputType.TYPE_CLASS_TEXT && variation in setOf(
    InputType.TYPE_TEXT_VARIATION_PASSWORD, InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD,
    InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD,
  )
  val textIdentity = inputClass == InputType.TYPE_CLASS_TEXT && variation in setOf(
    InputType.TYPE_TEXT_VARIATION_NORMAL, InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS,
    InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS,
  )
  val emailInput = inputClass == InputType.TYPE_CLASS_TEXT && variation in setOf(
    InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS, InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS,
  )
  val phoneInput = inputClass == InputType.TYPE_CLASS_PHONE
  val knownRoles = listOfNotNull(resourceRole(resource), metadataRole(label)).distinct()
  if (knownRoles.size > 1) return FieldRole.UNSUPPORTED
  val describedRole = knownRoles.singleOrNull()

  // Android can append passwordAuto to masked text fields. Automatic hints are not an explicit role.
  val autoPasswordHints = setOf("password auto", "passwordauto")
  val passwordHints = setOf("password", "current password")
  val currentPassword = hints.any { it in passwordHints } && hints.all { it in passwordHints || it in autoPasswordHints }
  val identity = hints.isNotEmpty() && hints.all { it in explicitIdentityHints }
  if (currentPassword && describedRole != FieldRole.IDENTITY &&
    (textPassword || textIdentity || inputClass == InputType.TYPE_NULL)) return FieldRole.PASSWORD
  if (identity && describedRole != FieldRole.PASSWORD &&
    (textIdentity || phoneInput || inputClass == InputType.TYPE_NULL)) return FieldRole.IDENTITY

  // Unknown explicit hints are authoritative. Fall back only when hints are absent or automatic.
  if (hints.any { it !in autoPasswordHints }) return FieldRole.UNSUPPORTED
  if (textPassword && describedRole == FieldRole.PASSWORD &&
    (label.isEmpty() || metadataRole(label) == FieldRole.PASSWORD)) return FieldRole.PASSWORD
  if (hasLoginContext && textPassword && label.isEmpty() && describedRole == null) return FieldRole.PASSWORD
  if ((textIdentity || phoneInput) && describedRole == FieldRole.IDENTITY &&
    (label.isEmpty() || metadataRole(label) == FieldRole.IDENTITY)) return FieldRole.IDENTITY
  if (hasLoginContext && label.isEmpty() && describedRole == null && (emailInput || phoneInput))
    return FieldRole.IDENTITY
  return FieldRole.UNSUPPORTED
}

// One form per window. Multiple candidates for a role, or an additional unidentified editable
// field, are ambiguous and cannot safely receive a login credential.
internal fun <T> matchLoginFields(fields: List<LoginFieldMetadata<T>>, context: String?): List<Pair<T, Boolean>> {
  val screen = normalized(context)
  if (excludedContext.containsMatchIn(screen) || unrelatedScreen.containsMatchIn(screen)) return emptyList()
  val hasLoginContext = loginContext.containsMatchIn(screen)
  val roles = fields.map { field -> field to fieldRole(field, hasLoginContext ||
    loginContext.containsMatchIn(normalized(field.resourceName))) }
  if (roles.any { it.second == FieldRole.UNSUPPORTED } || fields.distinctBy { it.id }.size != fields.size ||
    roles.map { it.second }.distinct().size != roles.size) return emptyList()
  return roles.map { (field, role) -> field.id to (role == FieldRole.PASSWORD) }
}

internal fun loginFields(structure: AssistStructure): List<FillField> {
  val activity = structure.activityComponent?.className?.substringAfterLast('.')
  val forms = mutableListOf<List<FillField>>()
  for (i in 0 until structure.windowNodeCount) {
    val fields = mutableListOf<LoginFieldMetadata<AutofillId>>()
    var excluded = false
    var login = false
    fun visit(node: AssistStructure.ViewNode) {
      if (node.visibility != View.VISIBLE || !node.isEnabled || node.webDomain != null || node.htmlInfo != null ||
        node.className?.contains("WebView", ignoreCase = true) == true) return
      if (node.importantForAutofill == View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS) return
      if (node.importantForAutofill != View.IMPORTANT_FOR_AUTOFILL_NO &&
        node.autofillType == View.AUTOFILL_TYPE_TEXT && node.width > 0 && node.height > 0) {
        node.autofillId?.let { fields.add(LoginFieldMetadata(it, node.inputType,
          node.autofillHints?.toList().orEmpty(), node.idEntry, node.hint)) }
      } else if (node.childCount > 0) {
        val resource = normalized(node.idEntry)
        if (excludedContext.containsMatchIn(resource) || unrelatedScreen.containsMatchIn(resource)) excluded = true
        if (loginContext.containsMatchIn(resource)) login = true
      }
      if (node.importantForAutofill == View.IMPORTANT_FOR_AUTOFILL_YES_EXCLUDE_DESCENDANTS) return
      for (child in 0 until node.childCount) visit(node.getChildAt(child))
    }
    visit(structure.getWindowNodeAt(i).rootViewNode)
    if (fields.isEmpty()) continue
    // Do not combine a credential form with another window, even if only one looks like a login.
    if (excluded) return emptyList()
    forms.add(matchLoginFields(fields, "$activity ${if (login) "login" else ""}").map { FillField(it.first, it.second) })
  }
  return forms.singleOrNull().orEmpty()
}

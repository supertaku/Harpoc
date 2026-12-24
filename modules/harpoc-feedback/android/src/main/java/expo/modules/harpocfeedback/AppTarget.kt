package expo.modules.harpocfeedback

// An installed app and the certificates it was signed with, so a copycat never counts as the same app.
internal data class AppTarget(val packageName: String, val label: String, val signers: String)

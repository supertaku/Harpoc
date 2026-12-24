package expo.modules.harpocfeedback

import java.io.File

// Standalone JVM test, run by tests/evaluation/kotlin-tests.sh.
fun main(args: Array<String>) {
  val rules = File(args[0]).useLines { SiteRules(it) }
  val sites = listOf(
    "example.com" to "example.com", "www.example.com" to "example.com", "a.b.Example.COM." to "example.com",
    "online.bdo.com.ph" to "bdo.com.ph", "bdo.com.ph" to "bdo.com.ph", "accounts.google.com" to "google.com",
    "sam.github.io" to "sam.github.io", "x.sam.github.io" to "sam.github.io", "www.gov.uk" to "www.gov.uk",
    "a.b.c.kobe.jp" to "b.c.kobe.jp", "city.kobe.jp" to "city.kobe.jp", "x.city.kobe.jp" to "city.kobe.jp",
    "www.ck" to "www.ck", "a.www.ck" to "www.ck", "a.b.ck" to "a.b.ck", "münchen.de" to "xn--mnchen-3ya.de",
    "shop.example.unknownending" to "example.unknownending",
    "com" to null, "com.ph" to null, "github.io" to null, "b.ck" to null, "localhost" to null, "192.168.1.1" to null,
    "" to null, "a..com" to null, "-a.com" to null, "a b.com" to null, "exa_mple.com" to null, "[::1]" to null, null to null,
  )
  for ((host, site) in sites) check(rules.site(host) == site) { "$host gave ${rules.site(host)}, expected $site" }

  val same = listOf("login.example.com" to "example.com", "m.facebook.com" to "www.facebook.com", "EXAMPLE.com" to "example.com")
  val different = listOf(
    "example.com.evil.net" to "example.com", "myexample.com" to "example.com", "example.co" to "example.com",
    "sam.github.io" to "other.github.io", "github.io" to "github.io", "bdo.com.ph" to "bpi.com.ph", "com.ph" to "com.ph",
    "exаmple.com" to "example.com", // the first "а" is Cyrillic
    "paypaI.com" to "paypal.com", "faceb00k.com" to "facebook.com", "" to "", null to null,
  )
  for ((a, b) in same) check(rules.same(a, b)) { "$a should match $b" }
  for ((a, b) in different) check(!rules.same(a, b)) { "$a must not match $b" }

  val typed = listOf(
    "example.com" to "example.com", " https://www.example.com/login?next=1 " to "example.com", "example.com/login" to "example.com",
    "http://example.com" to null, "https://example.com@evil.net/" to null, "https://sam:pw@example.com" to null,
    "javascript:alert(1)" to null, "file:///sdcard/x" to null, "my bank" to null, "example" to null, "" to null,
  )
  for ((text, site) in typed) check(rules.typed(text) == site) { "$text gave ${rules.typed(text)}, expected $site" }
  check(runCatching { SiteRules(sequenceOf("com")) }.isFailure)
  println("SiteRules: ${sites.size + same.size + different.size + typed.size + 1} checks passed")
}

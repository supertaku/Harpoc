#!/usr/bin/env bash
# Runs the standalone Kotlin checks. Usage: bash tests/evaluation/kotlin-tests.sh
# Uses the compiler and Java the APK build already keeps in .tmp. Checks that read JSON need Android's own
# library, so they run on a connected phone or emulator (set HARPOC_SERIAL when there are several).
set -e
export MSYS2_ARG_CONV_EXCL="*"
cd "$(dirname "$0")/../.."
SDK="${HARPOC_ANDROID_HOME:-.tmp/phase3/toolchain/sdk}"
JAVA="${HARPOC_JAVA:-$(ls -d .tmp/phase3/toolchain/java/*/ | tail -1)bin/java}"
ANDROID="$(ls "$SDK"/platforms/*/android.jar | tail -1)"
D8="$(ls "$SDK"/build-tools/*/lib/d8.jar | tail -1)"
ADB="${HARPOC_ADB:-$SDK/platform-tools/adb.exe}"
[ -n "$HARPOC_SERIAL" ] && ADB="$ADB -s $HARPOC_SERIAL"
FILES=.tmp/g/caches/modules-2/files-2.1
jar() { ls $FILES/$1/*/$2-[0-9]*.jar | grep -v sources | sort -V | tail -1; }
STDLIB="$(jar org.jetbrains.kotlin/kotlin-stdlib/2.2.* kotlin-stdlib)"
COMPILER="$(jar org.jetbrains.kotlin/kotlin-compiler-embeddable/2.2.* kotlin-compiler-embeddable);$STDLIB"
for part in org.jetbrains.kotlin/kotlin-script-runtime/2.2.*:kotlin-script-runtime org.jetbrains.kotlin/kotlin-reflect/*:kotlin-reflect \
  org.jetbrains.kotlin/kotlin-daemon-embeddable/2.2.*:kotlin-daemon-embeddable org.jetbrains.kotlinx/kotlinx-coroutines-core-jvm/*:kotlinx-coroutines-core-jvm \
  org.jetbrains/annotations/*:annotations; do COMPILER="$COMPILER;$(jar "${part%%:*}" "${part##*:}" 2>/dev/null)"; done
K=modules/harpoc-feedback/android/src/main/java/expo/modules/harpocfeedback
build() { # name, sources
  rm -rf ".tmp/kotlin-tests/$1"; mkdir -p ".tmp/kotlin-tests/$1"
  "$JAVA" -Xmx600m -cp "$COMPILER" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -nowarn \
    -cp "$STDLIB;$ANDROID" -d ".tmp/kotlin-tests/$1" $2
}
run() { # name, main class, sources, argument
  build "$1" "$3" && "$JAVA" -ea -cp ".tmp/kotlin-tests/$1;$STDLIB" "expo.modules.harpocfeedback.$2" $4
}
phone() { # name, main class, sources, argument
  build "$1" "$3" && "$JAVA" -Xmx600m -cp "$D8" com.android.tools.r8.D8 --min-api 31 --lib "$ANDROID" --output ".tmp/kotlin-tests/$1.zip" \
    "$STDLIB" $(find ".tmp/kotlin-tests/$1" -name "*.class") 2>/dev/null
  local there=/data/local/tmp/harpoc-check-$1
  $ADB push ".tmp/kotlin-tests/$1.zip" "$there.zip" >/dev/null && $ADB push "$4" "$there.json" >/dev/null
  $ADB shell "CLASSPATH=$there.zip app_process / expo.modules.harpocfeedback.$2 $there.json; code=\$?; rm -f $there.zip $there.json; exit \$code"
}
phone format VaultFormatTestKt "$K/VaultFormat.kt $K/AppTarget.kt $K/PasswordTable.kt $K/SameLogin.kt tests/vault-samples/VaultFormatTest.kt" tests/vault-samples/samples.json & A=$!
phone same SameLoginTestKt "$K/SameLogin.kt $K/VaultFormat.kt $K/AppTarget.kt tests/same-login/SameLoginTest.kt" tests/same-login/samples.json & B=$!
run sites SiteRulesTestKt "$K/SiteRules.kt tests/evaluation/SiteRulesTest.kt" modules/harpoc-feedback/android/src/main/res/raw/harpoc_domain_rules.txt & C=$!
wait $A; wait $B; wait $C
run backup BackupCodecTestKt "$K/BackupCodec.kt tests/evaluation/BackupCodecTest.kt" & A=$!
run fields LoginFieldsMatcherTestKt "$K/LoginFields.kt tests/evaluation/autofill-fixture/LoginFieldsMatcherTest.kt" & B=$!
run master MasterPasswordRulesTestKt "$K/MasterPasswordRules.kt tests/evaluation/MasterPasswordRulesTest.kt" & C=$!
wait $A; wait $B; wait $C

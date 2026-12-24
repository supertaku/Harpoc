#!/usr/bin/env bash
# Runs the standalone Kotlin checks on this computer. Usage: bash tests/evaluation/kotlin-tests.sh
set -e
export MSYS2_ARG_CONV_EXCL="*"
cd "$(dirname "$0")/../.."
STUDIO="${HARPOC_STUDIO:-C:/Program Files/Android/Android Studio}"
SDK="${HARPOC_ANDROID_HOME:-$(cygpath -m "$LOCALAPPDATA/Android/Sdk")}"; ANDROID="$SDK/platforms/android-35/android.jar"
JAVA="$STUDIO/jbr/bin/java"; LIB="$STUDIO/plugins/Kotlin/kotlinc/lib"
JSON="$(cygpath -m "$(ls ~/.gradle/caches/modules-2/files-2.1/org.json/json/*/*/json-*.jar | grep -v sources | tail -1)")"
K=modules/harpoc-feedback/android/src/main/java/expo/modules/harpocfeedback
run() { # name, main class, sources, argument
  local out=".tmp/kotlin-tests/$1"; mkdir -p "$out"
  "$JAVA" -Xmx600m -cp "$LIB/kotlin-compiler.jar" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -nowarn \
    -cp "$LIB/kotlin-stdlib.jar;$JSON;$ANDROID" -d "$out" $3 &&
    "$JAVA" -ea -cp "$out;$LIB/kotlin-stdlib.jar;$JSON;$ANDROID" "expo.modules.harpocfeedback.$2" $4
}
run format VaultFormatTestKt "$K/VaultFormat.kt $K/AppTarget.kt $K/PasswordTable.kt tests/vault-samples/VaultFormatTest.kt" tests/vault-samples/samples.json & A=$!
run sites SiteRulesTestKt "$K/SiteRules.kt tests/evaluation/SiteRulesTest.kt" modules/harpoc-feedback/android/src/main/res/raw/harpoc_domain_rules.txt & B=$!
wait $A; wait $B
run backup BackupCodecTestKt "$K/BackupCodec.kt tests/evaluation/BackupCodecTest.kt" & C=$!
run fields LoginFieldsMatcherTestKt "$K/LoginFields.kt tests/evaluation/autofill-fixture/LoginFieldsMatcherTest.kt" & A=$!
run master MasterPasswordRulesTestKt "$K/MasterPasswordRules.kt tests/evaluation/MasterPasswordRulesTest.kt" & B=$!
wait $A; wait $B; wait $C

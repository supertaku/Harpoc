#!/usr/bin/env bash
# Builds the made-up sign-in test app. Usage: bash tests/evaluation/build-fixture.sh
set -e
cd "$(dirname "$0")/../.."
SDK="${HARPOC_ANDROID_HOME:-$(cygpath -m "$LOCALAPPDATA/Android/Sdk")}"; BT="$SDK/build-tools/36.0.0"
J="${HARPOC_JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}/bin"; LIB="$SDK/platforms/android-35/android.jar"
SRC=tests/evaluation/autofill-fixture; O=.tmp/fixture; rm -rf $O/classes $O/dex; mkdir -p $O/classes $O/dex
"$J/javac" -source 11 -target 11 -nowarn -Xlint:none -cp "$LIB" -d $O/classes $SRC/*.java
"$J/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$LIB" --output $O/dex $O/classes/com/harpoc/autofillfixture/*.class
sed "s/targetSdkVersion=\"34\"/targetSdkVersion=\"${FIXTURE_TARGET:-34}\"/" $SRC/AndroidManifest.xml > $O/AndroidManifest.xml
"$BT/aapt.exe" package -f -M $O/AndroidManifest.xml -I "$LIB" -F $O/raw.apk
(cd $O/dex && "$BT/aapt.exe" add ../raw.apk classes.dex >/dev/null)
"$BT/zipalign.exe" -f 4 $O/raw.apk $O/fixture.apk
"$J/java" -jar "$BT/lib/apksigner.jar" sign --ks android/app/debug.keystore --ks-pass pass:android $O/fixture.apk

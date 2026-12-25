import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const androidDirectory = path.join(projectRoot, "android");
const assetPipeline = path.join(projectRoot, "scripts", "assets", "limezu-assets.mjs");
const expoCli = path.join(projectRoot, "node_modules", "expo", "bin", "cli");
const expoHome = path.join(projectRoot, ".tmp", "phase3", "expo-home");
const evaluationConfig = {
  name: "Harpoc",
  scheme: "harpoc-evaluation",
  package: "com.harpoc.app.uievaluation",
};

mkdirSync(expoHome, { recursive: true });

const buildEnv = {
  ...process.env,
  HARPOC_BUILD_PROFILE: "evaluation",
  EXPO_NO_DOTENV: "1",
  EXPO_NO_TELEMETRY: "1",
  __UNSAFE_EXPO_HOME_DIRECTORY: expoHome,
};
if (process.platform === "win32") {
  const bundledJavaHome = process.env.HARPOC_JAVA_HOME || path.join(
    projectRoot,
    ".tmp",
    "phase3",
    "toolchain",
    "java",
    "jdk-17.0.21.1+2",
  );
  const bundledJava = path.join(bundledJavaHome, "bin", "java.exe");
  if (!existsSync(bundledJava)) {
    throw new Error(`Set HARPOC_JAVA_HOME or provision JDK 17 at ${bundledJavaHome}.`);
  }
  // The normal and elevated Windows shells may inherit different system Java versions.
  buildEnv.JAVA_HOME = bundledJavaHome;
  buildEnv.PATH = [
    path.join(bundledJavaHome, "bin"),
    path.dirname(process.execPath),
    buildEnv.PATH ?? "",
  ].join(path.delimiter);

  const bundledAndroidSdk = process.env.HARPOC_ANDROID_HOME || path.join(projectRoot, ".tmp", "phase3", "toolchain", "sdk");
  if (!existsSync(path.join(bundledAndroidSdk, "platform-tools", "adb.exe"))) {
    throw new Error(`Evaluation build requires the provisioned Android SDK at ${bundledAndroidSdk}.`);
  }
  buildEnv.ANDROID_HOME = bundledAndroidSdk;
  buildEnv.ANDROID_SDK_ROOT = bundledAndroidSdk;
}
const shortGradleHome = path.join(projectRoot, ".tmp", "g");
if (process.platform === "win32" && existsSync(shortGradleHome)) {
  // Keep Gradle's transformed Prefab headers below Windows MAX_PATH on this workspace.
  buildEnv.GRADLE_USER_HOME = shortGradleHome;
}

function runNode(args, { captureOutput = false } = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd: projectRoot,
    encoding: captureOutput ? "utf8" : undefined,
    env: buildEnv,
    maxBuffer: 1024 * 1024,
    stdio: captureOutput ? ["ignore", "pipe", "inherit"] : "inherit",
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  return captureOutput ? result.stdout : undefined;
}

function validateEvaluationConfig(config) {
  const failures = [];
  if (config.name !== evaluationConfig.name) failures.push("identifiable app name");
  if (config.scheme !== evaluationConfig.scheme) failures.push("isolated deep-link scheme");
  if (config.android?.package !== evaluationConfig.package) {
    failures.push("isolated Android application ID");
  }
  if (config.android?.allowBackup !== false) failures.push("disabled Android backup");

  const fixture = config.extra?.harpocEvaluation?.fixture;
  if (!["empty", "small", "normal", "dense"].includes(fixture)) {
    failures.push("evaluation-only fixture selection");
  }

  if (failures.length > 0) {
    throw new Error(`Evaluation build config is missing: ${failures.join(", ")}.`);
  }
}

function nativeProjectProblem() {
  const gradlePath = path.join(androidDirectory, "app", "build.gradle");
  const manifestPath = path.join(androidDirectory, "app", "src", "main", "AndroidManifest.xml");
  const stringsPath = path.join(androidDirectory, "app", "src", "main", "res", "values", "strings.xml");
  const settingsPath = path.join(androidDirectory, "settings.gradle");

  for (const filePath of [gradlePath, manifestPath, stringsPath, settingsPath]) {
    if (!existsSync(filePath)) {
      return `existing android/ project is missing ${path.relative(projectRoot, filePath)}`;
    }
  }

  const gradle = readFileSync(gradlePath, "utf8");
  const manifest = readFileSync(manifestPath, "utf8");
  const strings = readFileSync(stringsPath, "utf8");
  const settings = readFileSync(settingsPath, "utf8");

  if (!/namespace\s+['"]com\.harpoc\.app\.uievaluation['"]/.test(gradle)) {
    return "existing android/ namespace does not match the evaluation profile";
  }
  if (!/applicationId\s+['"]com\.harpoc\.app\.uievaluation['"]/.test(gradle)) {
    return "existing android/ application ID does not match the evaluation profile";
  }
  if (!/android:allowBackup="false"/.test(manifest)) {
    return "existing android/ manifest does not disable backup";
  }
  if (!/<string\s+name="app_name">Harpoc(?: Evaluation)?<\/string>/.test(strings)) {
    return "existing android/ app label is unrecognized";
  }
  if (!/android:scheme="harpoc-evaluation"/.test(manifest)) {
    return "existing android/ deep-link scheme does not match the evaluation profile";
  }
  if (!/rootProject\.name\s*=\s*['"]Harpoc(?: Evaluation)?['"]/.test(settings)) {
    return "existing android/ project name is unrecognized";
  }

  return undefined;
}

function ensureEvaluationNativeProject() {
  if (existsSync(androidDirectory)) {
    const problem = nativeProjectProblem();
    if (problem) {
      throw new Error(
        `${problem}. Refusing to prebuild over an existing native project. Use a fresh isolated checkout for the evaluation profile.`,
      );
    }
    return;
  }

  runNode([expoCli, "prebuild", "--platform", "android", "--no-install"]);

  const problem = nativeProjectProblem();
  if (problem) {
    throw new Error(`Expo prebuild did not produce a safe evaluation project: ${problem}.`);
  }
}

function createShortCmakeStagingDrive() {
  const windowsRoot = process.env.SystemRoot || "C:\\Windows";
  const substExecutable = path.join(windowsRoot, "System32", "subst.exe");
  if (!existsSync(substExecutable)) {
    throw new Error("Windows subst.exe is required to keep evaluation CMake paths below MAX_PATH.");
  }

  for (const letter of ["R", "Z", "Y", "X", "V", "U", "T", "S", "Q", "P", "O", "N", "M", "L", "K", "J", "I", "H", "G", "F", "E", "D"]) {
    const drive = `${letter}:`;
    if (existsSync(`${drive}\\`)) continue;

    const mapping = spawnSync(substExecutable, [drive, projectRoot], {
      encoding: "utf8",
      env: buildEnv,
      windowsHide: true,
    });
    if (mapping.error) throw mapping.error;
    if (mapping.status !== 0) {
      const details = (mapping.stderr || mapping.stdout || "").trim();
      throw new Error(`Could not create temporary ${drive} mapping for evaluation CMake output.${details ? ` ${details}` : ""}`);
    }

    // A fresh staging root avoids reusing Ninja metadata from before a Gradle cache move.
    buildEnv.HARPOC_CMAKE_STAGING_ROOT = path.win32.join(`${drive}\\`, ".tmp", "p4");
    if (buildEnv.GRADLE_USER_HOME) {
      const relativeGradleUserHome = path.relative(projectRoot, path.resolve(buildEnv.GRADLE_USER_HOME));
      const isWithinWorkspace = relativeGradleUserHome === "" ||
        (!path.isAbsolute(relativeGradleUserHome) &&
          relativeGradleUserHome !== ".." &&
          !relativeGradleUserHome.startsWith(`..${path.sep}`));
      if (isWithinWorkspace) {
        buildEnv.GRADLE_USER_HOME = path.win32.join(`${drive}\\`, relativeGradleUserHome);
      }
    }

    return () => {
      const unmapping = spawnSync(substExecutable, [drive, "/D"], {
        encoding: "utf8",
        env: buildEnv,
        windowsHide: true,
      });
      if (unmapping.error) throw unmapping.error;
      if (unmapping.status !== 0) {
        const details = (unmapping.stderr || unmapping.stdout || "").trim();
        throw new Error(`Could not remove temporary ${drive} mapping after the evaluation build.${details ? ` ${details}` : ""}`);
      }
    };
  }

  throw new Error("No free Windows drive letter is available for short evaluation CMake paths.");
}

function runGradleReleaseBuild() {
  const initScript = path.join("..", "scripts", "evaluation", "windows-cmake-runtime.init.gradle");
  const gradleArgs = [];
  let releaseShortDrive;
  if (process.platform === "win32") {
    releaseShortDrive = createShortCmakeStagingDrive();
    // Keep Ninja from racing while creating CMake object directories in this Windows toolchain.
    gradleArgs.push("--max-workers=1");
    // The authorized evaluation phone is arm64; avoid compiling unused emulator ABIs.
    // HARPOC_ABI=x86_64 makes a lab build that runs natively on this computer's emulator.
    const abi = process.env.HARPOC_VAULT_TEST === '1' && process.env.HARPOC_ABI === 'x86_64' ? 'x86_64' : 'arm64-v8a';
    gradleArgs.push(`-PreactNativeArchitectures=${abi}`);
    // Extract ARM64 libraries at install time. On translated Android images
    // SoLoader otherwise searches the APK under the host ABI and misses React Native.
    gradleArgs.push("-Pexpo.useLegacyPackaging=true");
    gradleArgs.push("--no-daemon");
    gradleArgs.push("--init-script", initScript);
  }
  gradleArgs.push(":app:assembleRelease");

  const command = process.platform === "win32" ? process.env.ComSpec || "cmd.exe" : "./gradlew";
  const args =
    process.platform === "win32"
      ? ["/d", "/c", `.\\gradlew.bat ${gradleArgs.join(" ")}`]
      : gradleArgs;
  try {
    const result = spawnSync(command, args, {
      cwd: androidDirectory,
      env: buildEnv,
      stdio: "inherit",
    });

    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      throw new Error(`Gradle release build exited with status ${result.status ?? "unknown"}.`);
    }
  } finally {
    releaseShortDrive?.();
  }
}

const configOutput = runNode([expoCli, "config", "--json"], { captureOutput: true });
const evaluationConfigOutput = JSON.parse(configOutput);
validateEvaluationConfig(evaluationConfigOutput);
console.log(`Building evaluation fixture: ${evaluationConfigOutput.extra.harpocEvaluation.fixture}`);
ensureEvaluationNativeProject();
// The package, namespace, backup setting and scheme were checked before touching resources.
const {setIconAsync}=await import('@expo/prebuild-config/build/plugins/icons/withAndroidIcons.js');
const launcher=evaluationConfigOutput.android.adaptiveIcon;
await setIconAsync(projectRoot,{
  icon:evaluationConfigOutput.icon, foregroundImage:launcher.foregroundImage,
  backgroundColor:launcher.backgroundColor,monochromeImage:launcher.monochromeImage,isAdaptive:true,
});

// Override stale prebuild resources only in this isolated release variant.
const res = path.join(androidDirectory, "app/src/release/res");
function resource(folder, file, xml) {
  mkdirSync(path.join(res, folder), { recursive: true });
  writeFileSync(path.join(res, folder, file), xml + "\n");
}
resource("drawable", "harpoc_launch.xml", `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@color/splashscreen_background"/>
  <item android:gravity="center" android:width="192dp" android:height="192dp" android:drawable="@mipmap/ic_launcher_foreground"/>
</layer-list>`);
// The owl has a launcher name of its own. Some phones kept showing the capybara from 0.4 under the old name.
for (const [name, old] of [["harpoc_owl", "ic_launcher"], ["harpoc_owl_round", "ic_launcher_round"]])
  for (const folder of readdirSync(path.join(androidDirectory, "app/src/main/res")).filter((item) => item.startsWith("mipmap-")))
    for (const file of readdirSync(path.join(androidDirectory, "app/src/main/res", folder)).filter((item) => path.parse(item).name === old)) {
      mkdirSync(path.join(res, folder), { recursive: true });
      copyFileSync(path.join(androidDirectory, "app/src/main/res", folder, file), path.join(res, folder, name + path.extname(file)));
    }
resource("values", "harpoc.xml", `<resources>
  <string name="app_name">${process.env.HARPOC_VAULT_TEST === '1' ? 'Harpoc Vault Lab' : 'Harpoc'}</string>
  <color name="splashscreen_background">${launcher.backgroundColor}</color>
  <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
    <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
    <item name="colorPrimary">@color/colorPrimary</item>
    <item name="android:statusBarColor">@android:color/transparent</item>
    <item name="android:navigationBarColor">@android:color/transparent</item>
    <item name="android:windowBackground">@drawable/harpoc_launch</item>
  </style>
  <style name="Theme.App.SplashScreen" parent="AppTheme"/>
</resources>`);
resource("values-v31", "harpoc.xml", `<resources>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
  </style>
</resources>`);

// Home screens remember an icon by the name of the start button. A Xiaomi phone still drew the capybara under
// MainActivity after the picture itself was renamed, so the owl has a start button of its own. Keep its name.
// Both variants are offline. Only the isolated laboratory APK includes a probe activity.
const lab = process.env.HARPOC_VAULT_TEST === '1';
writeFileSync(path.join(androidDirectory, 'app/src/release/AndroidManifest.xml'),
  `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
    <uses-permission android:name="android.permission.INTERNET" tools:node="remove"/>
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" tools:node="remove"/>
    <uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" tools:node="remove"/>
    <application android:icon="@mipmap/harpoc_owl" android:roundIcon="@mipmap/harpoc_owl_round" tools:replace="android:icon,android:roundIcon">
      ${lab ? '<activity android:name="expo.modules.harpocfeedback.VaultCheckActivity" android:exported="true" android:permission="android.permission.DUMP"/>' : ''}
      <activity android:name=".MainActivity" android:icon="@mipmap/harpoc_owl" android:roundIcon="@mipmap/harpoc_owl_round">
        <intent-filter tools:node="removeAll"/>
      </activity>
      <activity-alias android:name=".Owl" android:targetActivity=".MainActivity" android:exported="true" android:label="@string/app_name" android:icon="@mipmap/harpoc_owl" android:roundIcon="@mipmap/harpoc_owl_round">
        <intent-filter>
          <action android:name="android.intent.action.MAIN"/>
          <category android:name="android.intent.category.LAUNCHER"/>
        </intent-filter>
      </activity-alias>
    </application>
  </manifest>`);
// Auto mode reuses a validated prepared pack and safely disables Premium when
// private sources are absent, instead of rewriting this checkout's ignored PNGs.
runNode(["--experimental-strip-types", assetPipeline, "prepare", "--mode=auto"]);
runNode(["--experimental-strip-types", assetPipeline, "validate"]);
// Gradle packs every picture in these folders, also ones the app stopped using. Each build fills them again.
for (const kind of ["res", "assets"])
  rmSync(path.join(androidDirectory, "app", "build", "generated", kind, "react"), { recursive: true, force: true });
runGradleReleaseBuild();

const apkPath = path.join(androidDirectory, "app", "build", "outputs", "apk", "release", "app-release.apk");
if (!existsSync(apkPath)) {
  throw new Error(`Gradle completed without producing ${path.relative(projectRoot, apkPath)}.`);
}

console.log(`Built isolated evaluation APK: ${path.relative(projectRoot, apkPath)}`);

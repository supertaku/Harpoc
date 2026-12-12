import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultProjectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [platform, ...arguments_] = process.argv.slice(2);
let projectRoot = defaultProjectRoot;

for (const argument of arguments_) {
  if (!argument.startsWith('--project-root=')) {
    throw new Error(`Unsupported argument ${JSON.stringify(argument)}.`);
  }
  projectRoot = path.resolve(argument.slice('--project-root='.length));
}

if (platform !== 'android' && platform !== 'ios') {
  throw new Error('Choose a native platform: android or ios.');
}

if (platform === 'ios') {
  if (process.env.HARPOC_BUILD_PROFILE === 'evaluation') {
    throw new Error(
      'Evaluation iOS builds are unsupported: only the Android evaluation profile has an isolated native identity. Use the production iOS profile or run `npm run android:evaluation`.',
    );
  }
  process.exit(0);
}

if (process.env.HARPOC_BUILD_PROFILE === 'evaluation') {
  throw new Error(
    'Use npm run android:evaluation for the evaluation profile; the default Android command is reserved for production identity.',
  );
}

const androidDirectory = path.join(projectRoot, 'android');
if (!existsSync(androidDirectory)) process.exit(0);

const identityFiles = [
  'app/build.gradle',
  'app/build.gradle.kts',
  'app/src/main/AndroidManifest.xml',
  'app/src/main/res/values/strings.xml',
  'settings.gradle',
  'settings.gradle.kts',
].map((relativePath) => path.join(androidDirectory, relativePath));
const identityContent = identityFiles
  .filter(existsSync)
  .map((filePath) => readFileSync(filePath, 'utf8'))
  .join('\n');
const isEvaluationIdentity = /com\.harpoc\.app\.uievaluation|applicationIdSuffix\s+['"]\.uievaluation['"]|harpoc-evaluation|Harpoc Evaluation/.test(identityContent);

if (isEvaluationIdentity) {
  throw new Error(
    'Default Android build blocked: the local android/ project uses the evaluation-only identity. Use npm run android:evaluation for that project. The guard will not regenerate, overwrite, or switch the native project.',
  );
}

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const varsPath = path.join(root, 'android', 'variables.gradle');
const appGradlePath = path.join(root, 'android', 'app', 'build.gradle');
const manifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

if (fs.existsSync(varsPath)) {
  let vars = fs.readFileSync(varsPath, 'utf8');
  vars = vars
    .replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 26')
    .replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36')
    .replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
  fs.writeFileSync(varsPath, vars);
}

if (fs.existsSync(appGradlePath)) {
  const runNum = Number(process.env.GITHUB_RUN_NUMBER || 1);
  const versionName = (process.env.APP_VERSION_NAME || pkg.version || '1.0.0').replace(/^v/, '');
  let gradle = fs.readFileSync(appGradlePath, 'utf8');
  gradle = gradle
    .replace(/versionCode\s+\d+/, `versionCode ${runNum}`)
    .replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);
  fs.writeFileSync(appGradlePath, gradle);
}

if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  manifest = manifest
    .replace(/<uses-permission[^>]*android\.permission\.INTERNET[^>]*>\s*/g, '')
    .replace(/android:allowBackup="true"/g, 'android:allowBackup="false"');
  fs.writeFileSync(manifestPath, manifest);
}

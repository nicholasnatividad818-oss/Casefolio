# Casefolio

Offline-first litigation and matter management workspace packaged for Web and Android (Google Play API 36).

## Features
- 14 structured legal record types (Evidence, Timeline, Issues, Tasks, Calendar, Discovery, People, Finances, Authorities, Preparation, Elements, Statements, Rules, Relationships)
- AES-256-GCM encrypted `.casefolio` backup & restore (PBKDF2 600,000 iterations)
- Discrepancy radar, financial return-path/duplicate tracing, proof map, rule deadline calculator, and source-linked excerpt drafting
- Configurable matter title, practice area, and forums
- Local IndexedDB auto-save + Android native share/save sheet (`@capacitor/filesystem` + `@capacitor/share`)

## Local Development
```bash
npm ci
npm run build
npx cap add android
node scripts/configure-android.mjs
npx cap sync android
```

## CI/CD (GitHub Actions)
- **Every push to `main`:** builds and uploads `Casefolio-debug-apk` (`app-debug.apk`).
- **With signing secrets configured (`ANDROID_KEYSTORE_*`):** builds signed `app-release.apk` and Play Store `app-release.aab`.
- **Tag push (`v*`):** creates a GitHub Release with attached APK and AAB files.

## Disclaimer
Casefolio is an offline organization tool and does not provide legal advice.

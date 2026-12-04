# Android APK Build Guide — Selfie Camera Studio (Capacitor 6)

## Prerequisites
- Node.js 20+
- Java 17 (Temurin JDK 17)
- Android Studio + Android SDK (API 34 recommended) — *or use the included GitHub Actions workflow `.github/workflows/android-apk.yml` without installing Android Studio locally!*

## Local Build Steps
1. Open a terminal inside `student-camera-app/`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Bundle Capacitor ES module plugins into `www/js/capacitor-plugins.bundle.js`:
   ```bash
   npm run build
   ```
4. Generate the Android project & inject required permissions (`CAMERA`, `READ_MEDIA_IMAGES`, legacy external storage up to API 29/32):
   ```bash
   npx cap add android
   node scripts/configure-android-manifest.mjs
   ```
5. Sync web assets and native plugins:
   ```bash
   npx cap sync android
   ```
6. Build Debug APK via Gradle (or open in Android Studio with `npx cap open android`):
   ```bash
   cd android && ./gradlew assembleDebug
   ```
   Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

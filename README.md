# Cyber Shield Lab — Finalized Architecture (Offline + Capacitor Ready)
**Institution:** Ibn-e-Sina Girls Secondary School Yazman  
**Phase:** Offline Testing & Android APK Packaging Preparation (Firebase NOT CONNECTED)

## 1. Two Completely Separate Products
1. **`student-camera-app/` (Student Selfie Camera App)**
   - Standalone Capacitor project (`www/` web bundle + `capacitor.config.json` + Android manifest permissions).
   - Opens directly to a full-screen live selfie camera after a 1-tap first-use privacy notice.
   - Contains **zero** Admin Portal navigation, **zero** Activity Logs, **zero** Data Leakage Simulator, and **zero** Send-to-Admin buttons.
   - Capture Preview displays only two primary buttons: **RETAKE** and **SAVE TO GALLERY**.
   - 100% offline capable via IndexedDB (`SelfieCameraStudioOfflineDB`) + native Capacitor Filesystem/Media bridge when packaged as an Android APK.
2. **`cyber-shield-admin-portal/` (Cyber Shield Admin Portal)**
   - Completely separate administrator-only web interface (`login.html` + `index.html`).
   - Includes all 9 sections: Admin Login, Dashboard, Registered Users, Authorized Devices, Shared Photo Gallery, Upload History, Activity Logs, Reports, and Security Settings.
   - All Firebase-dependent remote features are clearly marked **NOT CONNECTED** with zero simulated remote activity.

## 2. Offline Testing Checklist (Browser & Android WebView)
- [ ] Open `student-camera-app/www/index.html` over `https://` or `http://localhost` (required by browser `getUserMedia`).
- [ ] Confirm 1-tap onboarding notice opens directly into live full-screen camera preview.
- [ ] Test Front/Rear camera toggle, Timer (`Off/3s/5s/10s`), Zoom (`1x–3x`), and Flash/Screen-flash toggle.
- [ ] Test Beauty Effects (`Off`, `Soft Glow`, `Porcelain`, `Peach Tone`, `Smooth Skin`, `Radiant`) and 108 Filters across 12 categories.
- [ ] Capture photo -> verify Capture Preview shows **only** `RETAKE` and `SAVE TO GALLERY`.
- [ ] Tap `RETAKE` -> verify photo is discarded and camera resumes.
- [ ] Capture again and tap `SAVE TO GALLERY` -> open Gallery -> verify actual JPEG image loads offline and opens in Photo Editor.
- [ ] Disconnect Wi-Fi/mobile data -> verify Camera, Filters, Capture, Retake, Save to Gallery, Gallery, Editor, and Settings still work.

## 3. Android APK Build Instructions (Capacitor)
See `student-camera-app/ANDROID_BUILD_GUIDE.md` for step-by-step `npm install`, `npx cap add android`, `AndroidManifest.xml` permissions merge, `npx cap sync android`, and Android Studio APK build steps.

## 4. Known Limitations
- **Android APK Binary Not Built Here:** This offline environment does not include Android SDK/Gradle or internet access to install npm packages, so physical Android APK compilation and hardware testing must be run on a workstation with Android Studio and two Android test phones.
- **Browser `getUserMedia` Context:** Opening `index.html` via `file://` may be blocked by browsers; serve via `localhost` in browser testing or Capacitor's `androidScheme: "https"` inside Android WebView.
- **Hardware Torch & Optical Zoom:** Support depends on individual Android camera hardware and WebView `MediaTrackCapabilities`.
- **Firebase Sync:** Intentionally **NOT CONNECTED** in this phase.

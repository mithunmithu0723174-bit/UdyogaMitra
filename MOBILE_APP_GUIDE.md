# UdyogaMitra Mobile App Guide (Android & iOS-Ready)

This guide explains in simple language how the **UdyogaMitra** Android mobile app works, how to get your debug `.apk`, how to prepare a signed Play Store `.aab`, and how updates work when you change the web app.

- **App Name:** `UdyogaMitra`
- **Package ID / Bundle ID:** `com.udyogamitra.app`
- **Technology:** Capacitor v9 (`@capacitor/core`, `@capacitor/android`, `@capacitor/ios`) wrapping the live HTTPS web application (`https://udyogamitra.vercel.app`) with native plugins and an offline fallback screen.

---

## 1. How the App Works (In Simple Words)

Instead of rewriting UdyogaMitra's database, APIs, or Next.js pages from scratch, the Android app runs your live HTTPS web app inside a native Android shell and adds real phone features:

- **Live Backend & Database:** Uses your exact same Supabase database, authentication, and `/api/*` endpoints over HTTPS (`cleartext` HTTP is blocked).
- **Offline Screen:** If the user loses internet, [capacitor-assets-web/offline.html](capacitor-assets-web/offline.html) and the live connection banner show a friendly **"No Internet Connection"** screen with a **Try Again** button.
- **Native Hardware Features:**
  - **Android Back Button:** Closes open popups/drawers first, goes back through app screens, and prompts `"Press back again to exit UdyogaMitra"` on the home screen.
  - **Persistent Login:** Mirrors Supabase auth tokens securely into native `@capacitor/preferences` storage so users stay logged in after closing the app.
  - **Native Camera & File Picker:** Worker profile photos and Employer KYC document uploads open either the native camera or file picker.
  - **Native Downloads & Share Sheet:** Worker QR profile summaries and Admin CSV reports save natively via `@capacitor/filesystem` and open the Android Share sheet via `@capacitor/share`.
  - **External Links & Google Maps:** Directions and phone/email links open safely in the device's Chrome Custom Tab or Google Maps app via `@capacitor/browser`.
  - **Native Google Sign-In Ready:** `GoogleSignInButton` uses `@capawesome/capacitor-google-sign-in` (`supabase.auth.signInWithIdToken`) so Google login works cleanly without WebView blocks once `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is configured.

---

## 2. What You Need to Install (To Build Locally on Your PC)

If you want to build `.apk` or `.aab` files directly on your Windows computer, install:

1. **Java Development Kit (JDK 21)** — Eclipse Temurin JDK 21 (LTS). Verify with `java -version`.
2. **Android Studio** (latest stable):
   - Open **SDK Manager** → **SDK Platforms** → install **Android API 37** (matching `android/variables.gradle`).
   - Open **SDK Manager** → **SDK Tools** → check **Android SDK Build-Tools**, **Android SDK Platform-Tools** (`adb`), and **Android Emulator**.
   - Set environment variables: `JAVA_HOME` (to your JDK 21 folder) and `ANDROID_HOME` (usually `%LOCALAPPDATA%\Android\Sdk`), and add `%ANDROID_HOME%\platform-tools` to `PATH`.
3. **Node.js 24+** (already installed on this PC — required by `@capacitor/cli@9.2.1`).

> **Don't want to install Android Studio right now?** Use Option A below to download a ready-to-install Debug APK straight from GitHub Actions!

---

## 3. How to Get a Debug `.apk` (For Testing on Your Phone)

### Option A — Easiest: Cloud Build via GitHub Actions (No Java/Android Studio Needed)

This repository includes [.github/workflows/android-apk.yml](.github/workflows/android-apk.yml):

1. Push your branch to GitHub:
   ```bash
   git push -u origin feat/capacitor-android-app
   ```
2. Open your repository on GitHub → click the **Actions** tab → select **Build Android Debug APK**.
3. Wait ~3 minutes for the workflow to finish (or click **Run workflow** manually anytime).
4. Scroll to **Artifacts** at the bottom of the workflow run and download **`UdyogaMitra-debug-apk`** (`app-debug.apk`).
5. Transfer `app-debug.apk` to your Android phone, tap it, allow *"Install unknown apps"* if asked, and open **UdyogaMitra**!

### Option B — Build Locally with Android Studio / Terminal

```powershell
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

Your APK will be created at:
`android/app/build/outputs/apk/debug/app-debug.apk`

To install directly onto a USB-connected phone (with USB Debugging enabled) or an Android Emulator:

```powershell
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

---

## 4. How to Create a Signed `.aab` for Google Play Store

Google Play Store requires a **signed Android App Bundle (`.aab`)**, NEVER commit your keystore password or `.jks`/`.keystore` file to Git!

### Step 1: Create Your Private Upload Keystore (Run Once, Keep Safe Forever!)

Run this in a folder **outside** or protected inside your repo (note `.gitignore` already ignores `*.keystore` and `*.jks`):

```bash
keytool -genkey -v -keystore udyogamitra-upload.jks -alias udyogamitra -keyalg RSA -keysize 2048 -validity 10000
```

> Store `udyogamitra-upload.jks` and its passwords in a password manager. If you lose this file, Google Play cannot accept updates for your app without a Play App Signing reset request!

### Step 2: Configure Local Signing (Already Gitignored)

Create `android/keystore.properties` on your machine (do **NOT** commit it — `.gitignore` blocks `*keystore*.properties`):

```properties
storeFile=../../udyogamitra-upload.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=udyogamitra
keyPassword=YOUR_KEY_PASSWORD
```

And add this `signingConfigs` block inside `android/app/build.gradle` under `android { ... }` (when ready for local release signing):

```groovy
def keystorePropsFile = rootProject.file("keystore.properties")
def keystoreProps = new Properties()
if (keystorePropsFile.exists()) {
    keystoreProps.load(new FileInputStream(keystorePropsFile))
}

signingConfigs {
    release {
        if (keystorePropsFile.exists()) {
            storeFile file(keystoreProps['storeFile'])
            storePassword keystoreProps['storePassword']
            keyAlias keystoreProps['keyAlias']
            keyPassword keystoreProps['keyPassword']
        }
    }
}
```
And inside `buildTypes { release { ... } }` add:
`signingConfig signingConfigs.release`

### Step 3: Update Version & Build `.aab`

1. In `android/app/build.gradle`, increment `versionCode` by `1` (e.g., `1` → `2`) and update `versionName` (e.g., `"1.0.1"`).
2. Run:
   ```powershell
   npx cap sync android
   cd android
   .\gradlew.bat bundleRelease
   ```
3. Upload the generated bundle at:
   `android/app/build/outputs/bundle/release/app-release.aab`
   directly in **Google Play Console → Production / Internal Testing → Create New Release**.

---

## 5. Google Sign-In Setup (Native + Web)

Google blocks OAuth popups inside Android/iOS WebViews. This app already ships with `@capawesome/capacitor-google-sign-in` + `GoogleSignInButton` (`supabase.auth.signInWithIdToken`) so native sign-in works cleanly once you connect your Google Cloud OAuth Client ID:

1. In **Google Cloud Console → APIs & Services → Credentials**, create:
   - A **Web application** OAuth 2.0 Client ID (note the Client ID).
   - An **Android** OAuth 2.0 Client ID with package name `com.udyogamitra.app` and your debug/release SHA-1 fingerprint (`keytool -list -v -keystore ...`).
2. In **Supabase Dashboard → Authentication → Providers → Google**, paste your Web Client ID & Secret, and also paste the Client ID into **Authorized Client IDs** (for native ID token verification).
3. Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-web-client-id>` to Vercel Environment Variables (and `.env.local` locally) and redeploy. The **"Continue with Google"** button will appear automatically on `/login` and `/register`.

---

## 6. How to Update the App After Changing the Web App

### Web UI, Pages, Bug Fixes, API & Database Changes (Zero App Store Rebuild!)
Because the mobile app loads your live HTTPS deployment (`https://udyogamitra.vercel.app`), **any change deployed to production (`main` → Vercel) goes live inside every user's installed Android/iOS app immediately** on next load/refresh!

### Native Changes (App Icon, Splash Screen, `capacitor.config.ts`, Permissions, Plugins)
1. Edit assets under `resources/` or update plugins/config.
2. Run:
   ```bash
   npx @capacitor/assets generate --android --ios --iconBackgroundColor '#FAF7F0' --splashBackgroundColor '#0D4946'
   npx cap sync
   ```
3. Increase `versionCode` in `android/app/build.gradle`.
4. Rebuild `app-debug.apk` (via GitHub Actions or `./gradlew assembleDebug`) or `app-release.aab` (`./gradlew bundleRelease`) and upload to Play Store.

---

## 7. Building for iOS Later (On macOS)

The `ios/` Xcode project and app icons/splash assets (`ios/App/App/Assets.xcassets`) and privacy descriptions (`ios/App/App/Info.plist`) are already generated. On a Mac with Xcode installed:

```bash
npm install
npx cap sync ios
npx cap open ios
```

*(Note: Windows blocks Swift Package Manager symlinks during `cap sync ios` unless Windows Developer Mode is turned on, so run `npx cap sync ios` on macOS before archiving in Xcode.)*

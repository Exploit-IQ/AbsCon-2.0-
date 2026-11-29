# AbsCon 2.0 Android build

This source bundle now includes a Capacitor Android wrapper and a GitHub Actions workflow.

## Build an APK with GitHub Actions
1. Upload this project to a GitHub repository (or replace the contents of the existing AbsCon 2.0 repository).
2. Open **Actions** and select **Build AbsCon 2.0 Android APK**.
3. Select **Run workflow**. A push to `main` or `master` also triggers a build.
4. Open the completed workflow run and download the `AbsCon-2.0-debug-apk` artifact.
5. Extract the artifact and install `app-debug.apk` on an Android device. Android may ask you to allow installs from that source.

## Backend requirement
The mobile app calls the existing AbsCon API hosted at the Cloud Run origin supplied with the source export. The API URL can be overridden at build time with `VITE_API_BASE_URL`. The backend must remain deployed and reachable for AI assistant, network status, and server sync features. The Gemini API key belongs on the backend as `GEMINI_API_KEY`; do not place it in the Android app.

## Important limitation
The supplied source includes an Express backend, but its Wi-Fi sync room state is held in server memory. It is not durable storage and can reset when the server restarts or scales to another instance. This APK workflow packages the existing React application into a native Android WebView using Capacitor; it does not convert the React UI into native Jetpack Compose screens.

# Business Manager Android app

Start the backend first. Launch an emulator from Android Studio's Device Manager, or start the existing `Small_Tablet` emulator from PowerShell.

```powershell
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd Small_Tablet
```

Wait for the Android home screen. In another terminal, run `adb devices` and look for a row like `emulator-5554    device`. An `adb-…_adb-tls-connect._tcp` row identifies a wireless Android device. Once the emulator is ready, use two PowerShell terminals from the repository root.

```powershell
Set-Location BmApp
npm.cmd ci
npm.cmd start
```

```powershell
Set-Location BmApp
adb devices
npm.cmd run android -- --no-packager --device emulator-5554 --active-arch-only
```

Replace `emulator-5554` if `adb devices` reports another emulator serial. The Android debug app reaches the API at `http://10.0.2.2:5000/api` by default. For a physical Android device, run `adb reverse tcp:5000 tcp:5000` and use `http://localhost:5000/api` in `src/config.js`.

1. Select **Create an account**. Enter your name, a new phone number with 10 to 15 digits, and a password of at least 8 characters.
2. Confirm that your signed-in name and phone number appear.
3. Force-stop the app and reopen it. Your account should open automatically.
4. Select **Sign out**, reopen the app, and confirm the sign-in screen appears.
5. Sign in with the same credentials. Try a wrong password first to check error feedback.

Run `npm.cmd run lint` and `npm.cmd test -- --runInBand` from `BmApp`.

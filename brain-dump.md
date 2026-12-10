# Brain Dump — Akhira React Native Migration (`namaz-times`)

## 1. Chat Summary

- **Goal:** Migrate the existing Kotlin Android app (`Namaaz-Time-displayer-and-Tracker-app`) to a cross-platform **React Native (Expo)** codebase targeting both **Android** and **iOS**, stored at `C:\Imaginary E Drive\Vibe Coding Projects\Akhira React Native codebase`.
- **Migration Strategy:** Evaluated via `assess-react-native-migration` and executed as a **Greenfield Expo + Local Expo Modules** rewrite (rather than brownfield), using React Native New Architecture (`newArchEnabled=true`), Hermes (`hermesEnabled=true`), and `react-native-reanimated`.
- **Native Capabilities:** Built two local Expo Modules (`modules/qibla-sensor` and `modules/prayer-alarm`) in Kotlin (Android) and Swift (iOS) to handle magnetometer/accelerometer Qibla compass readings and exact `RTC_WAKEUP` prayer alarms.
- **Windows `MAX_PATH` Workaround:** Resolved CMake/Ninja 260-character path limit issues without enabling Windows Long Paths by using a Gradle init script (`short_cxx.gradle`) that redirects `externalNativeBuild.cmake.buildStagingDirectory` to `C:/cxx/<hash>`.
- **Emulator Parity & Performance Optimization:**
  - Built and launched the Android debug APK on `Medium_Phone_API_37.0` (`x86_64`).
  - Verified runtime parity across `Salat`, `Local Masjid Presets`, `Tasbih` (persisted across `am force-stop`), `Qibla` (Mumbai `280° W` + live magnetometer rotation), and `PrayerAlarm` (`5` exact `RTC_WAKEUP` alarms in `dumpsys alarm`).
  - Optimized `src/components/SunArcHeaderCard.tsx` (isolated 1s countdown into `RemainingCountdownText`, quantized `sunProgress`, value-compared markers, spring threshold `> 0.02`), reducing idle `dumpsys gfxinfo` frames from `150` (`66.00%` janky) to `17` (`88.7%` reduction).
  - Optimized `src/screens/QiblaScreen.tsx` (memoized `CompassRoseSvg` with precomputed tick/cardinal geometry, throttled `setReading` to integer-degree/status changes).
- **Android Build Cleanup:** Cleaned multi-ABI artifacts (`.\gradlew.bat clean --no-daemon`, removed `.cxx` and `C:\cxx`), updated `android/gradle.properties` (`reactNativeArchitectures=x86_64`), and rebuilt the `x86_64` debug APK.
- **Verification Status:**
  - `tsc --noEmit` passed (`exit 0`).
  - `jest --watchAll=false` passed (`8/8` suites, `27/27` tests).
  - `check-native-modules.mjs` passed (`59 files checked, 0 problems`).
  - `check-native-libraries.mjs` passed (`28 direct dependencies checked, 0 problems`).
  - `expo export --platform android` passed (`1622` modules, `4MB` `.hbc`, `25` assets).
  - `expo-doctor` passed (`20/20 checks passed`).
  - iOS native modules are structurally validated via `expo-modules-autolinking`, but uncompiled/unrun on Windows (requires macOS + Xcode or EAS Build).

---

## 2. High-Level Architectural Overview

### Back-End (Data, Domain, Services & Native Expo Modules)
- **Domain Logic (`src/domain/`):** Pure TypeScript business logic including `prayerWindow.ts` (current/next prayer window calculation, countdowns, sun arc progress).
- **Data & Persistence (`src/data/`):** Local persistence backed by `expo-sqlite` and `@react-native-async-storage/async-storage` for masjid presets, prayer tracking, and Tasbih counter state.
- **Services (`src/services/`):** Prayer time fetching/syncing (Aladhan & Islamic Finder APIs) and location resolution via `expo-location`.
- **Native Expo Modules (`modules/`):**
  - `modules/qibla-sensor/`: Native Kotlin (Android) and Swift (iOS) Expo Module exposing magnetometer/accelerometer sensor streams for real-time Qibla bearing.
  - `modules/prayer-alarm/`: Native Kotlin (Android `AlarmReceiver.kt`, `AndroidManifest.xml`) and Swift (iOS) Expo Module scheduling exact `RTC_WAKEUP` prayer notifications/alarms.

### Front-End (UI, Navigation & State)
- **Entry & Navigation (`App.tsx`, `src/navigation/`):** React Navigation (`@react-navigation/native`, `@react-navigation/bottom-tabs`) with a custom `FloatingBottomNavBar`.
- **State Management (`src/store/usePrayerStore.ts`):** Centralized Zustand store managing prayer times, active masjid preset, Tasbih count, and alarm/location state.
- **Screens (`src/screens/`):**
  - `MainPrayerScreen.tsx` (Salat times, sun arc header, prayer tracker)
  - `QiblaScreen.tsx` (live compass rose SVG, bearing & status)
  - `TasbihScreen` / `PresetsScreen` (local masjid presets & persistent dhikr counter)
- **Components & Theme (`src/components/`, `src/theme/`):**
  - `SunArcHeaderCard.tsx` (Reanimated + `react-native-svg` solar arc with isolated `RemainingCountdownText`)
  - Custom typography (`Plus Jakarta Sans`, `Space Grotesk`) and vector icons (`@expo/vector-icons`).

---

## 3. Dependencies (`package.json`)

### Runtime Dependencies
- `@expo-google-fonts/plus-jakarta-sans`: `^0.4.2`
- `@expo-google-fonts/space-grotesk`: `^0.4.1`
- `@expo/vector-icons`: `^15.0.2`
- `@react-native-async-storage/async-storage`: `2.2.0`
- `@react-navigation/bottom-tabs`: `^7.22.1`
- `@react-navigation/native`: `^7.5.3`
- `@shopify/flash-list`: `~2.3.2`
- `expo`: `~58.1.1`
- `expo-dev-client`: `~58.0.22`
- `expo-font`: `~58.0.12`
- `expo-haptics`: `~58.0.8`
- `expo-location`: `~58.0.24`
- `expo-sqlite`: `~58.0.18`
- `expo-status-bar`: `~58.0.5`
- `react`: `19.3.0`
- `react-native`: `0.88.1`
- `react-native-gesture-handler`: `~3.3.0`
- `react-native-reanimated`: `4.7.1`
- `react-native-safe-area-context`: `~5.11.1`
- `react-native-screens`: `~4.30.1`
- `react-native-svg`: `15.16.0`
- `react-native-worklets`: `0.13.0`
- `zustand`: `^5.1.0`

### Dev Dependencies
- `@testing-library/react-native`: `^14.1.1`
- `@types/jest`: `30.0.0`
- `@types/react`: `~19.3.0`
- `jest`: `~30.5.2`
- `jest-expo`: `~58.0.16`
- `source-map-explorer`: `^2.5.3`
- `typescript`: `~6.0.3`

---

## 4. Languages Used
- **TypeScript / TSX:** Primary application, UI, state, domain, and test codebase.
- **Kotlin:** Android native Expo Modules (`modules/qibla-sensor`, `modules/prayer-alarm`).
- **Swift:** iOS native Expo Modules (`modules/qibla-sensor`, `modules/prayer-alarm`).
- **JavaScript:** Metro/Expo config and helper scripts (`index.ts`, `.mjs` checks).
- **Groovy / Gradle:** Android build configuration (`android/build.gradle`, `android/app/build.gradle`).

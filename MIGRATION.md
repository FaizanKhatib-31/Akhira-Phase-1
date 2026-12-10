# Kotlin to React Native Migration — Namaz Times

## Decision Record (`assess-react-native-migration`)
- **Selected Path:** **Path B (Greenfield Expo + Local Expo Modules)**
- **Rationale:**
  - Target goal is **Android + iOS** cross-platform parity.
  - No existing iOS native codebase exists (`confirmed not to exist`).
  - Zero installed-user continuity lock-in (`observed` — single-developer local app with local `namaz_settings` preferences and Room prayer cache).
  - Source behavior across ~12 Kotlin files and `QiblaAndHadithUnitTest.kt` is 100% recoverable.
  - `npx expo prebuild` generates a native Gradle project in `android/` that can be built and opened directly in Android Studio without a separate host wrapper.

## Order of Reach (`native-modules-and-new-architecture`)
| Tier | Capability | Target Implementation |
| :--- | :--- | :--- |
| 0. Pure TS | Theme, palettes, typography, Qibla math, Hadith catalog & selector, Prayer window & Sun-Arc logic, Aladhan API + Islamic Finder HTML parser | `src/theme/`, `src/domain/`, `src/data/` |
| 1. Expo SDK | GPS location, Haptics, Offline SQLite cache, Fonts | `expo-location`, `expo-haptics`, `expo-sqlite`, `expo-font` |
| 2. New-Arch Libraries | Bottom tabs, Safe area, Screens, SVG graphics, Reanimated 60fps animations, FlashList, AsyncStorage, Zustand | `@react-navigation/bottom-tabs`, `react-native-svg`, `react-native-reanimated`, `@shopify/flash-list`, `@react-native-async-storage/async-storage`, `zustand` |
| 3. Config Plugin | Android manifest permissions & receivers + iOS Info.plist location/notification descriptions | `plugins/withNamazPermissions.js` |
| 4. Local Expo Modules | True-north compass (`TYPE_ROTATION_VECTOR` + `GeomagneticField` on Android; `CLHeading.trueHeading` on iOS) & Exact prayer alarms + `BootReceiver` on Android / `UNCalendarNotificationTrigger` on iOS | `modules/qibla-sensor/`, `modules/prayer-alarm/` |

## Excluded Scope
- `firebase-ai`, `firebase-appcheck-recaptcha`, `secrets-gradle-plugin`, and `google-services` from source `build.gradle.kts` — zero Kotlin files reference Firebase or Gemini.
- Duplicate `isCalcMethodOverlayVisible` declaration in `MainPrayerScreen.kt:140-141` — cleaned up in RN port.

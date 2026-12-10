# Parity Checks — Namaz Times Migration

## Automated Unit & Contract Parity
1. **Qibla Bearing & Distance (`QiblaAndHadithUnitTest.kt` parity):**
   - Mumbai `(19.0760, 72.8777)` -> `~280.1°`, cardinal starts with `W`
   - London `(51.5072, -0.1276)` -> `~119.0°`
   - New York `(40.7128, -74.0060)` -> `~58.5°`
   - Jakarta `(-6.2088, 106.8456)` -> `~295.1°`
   - Wrap-safe circular smoothing: `smoothAngle(358, 2, 0.5) === 0`
   - `isAlignedWithQibla(358, 1) === true`, `isAlignedWithQibla(10, 20) === false`
2. **Sahih Hadith Selector (`QiblaAndHadithUnitTest.kt` parity):**
   - All 32 entries strictly `Sahih al-Bukhari` or `Sahih Muslim`.
   - Same-day lookup returns identical hadith.
   - Full catalog exhaustion occurs with zero repeats (`32/32`).
   - Cycle wrap-around never repeats immediately preceding hadith.
   - Manual `selectNextUnseen` visits all 32 without back-to-back repeats.
3. **Prayer Window, Sun-Arc & Islamic Finder Parser:**
   - 6 `DayPhase` transitions (`FAJR`, `DUHA`, `DHUHR`, `ASR`, `MAGHRIB`, `ISHA`).
   - `BETWEEN PRAYERS` badge during post-Sunrise Duha window (`highlightedRowName === null`).
   - Islamic Finder table HTML + fallback tile HTML + 12h/24h parsing.
4. **Local Expo Modules Contract (`native-modules-and-new-architecture`):**
   - `QiblaSensor`: `Name("QiblaSensor")` on Swift & Kotlin, `Events("onCompassReading")`, `hasRequiredSensors`, `updateCoordinates`, `OnStartObserving`/`OnStopObserving`/`OnDestroy` paired.
   - `PrayerAlarm`: `Name("PrayerAlarm")` on Swift & Kotlin, `scheduleAlarmsAsync`, `cancelAllAlarmsAsync`, `getPermissionStatusAsync`, `requestNotificationPermissionAsync`, optional Android-only `openExactAlarmSettingsAsync`.
   - `check-native-modules.mjs` -> `RESULT: PASS`
   - `check-native-libraries.mjs` -> `RESULT: PASS`

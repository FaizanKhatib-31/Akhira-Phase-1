import ExpoModulesCore

public class PrayerAlarmModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PrayerAlarm")

    AsyncFunction("scheduleAlarmsAsync") { (payload: [String: Any], promise: Promise) in
      let today = PrayerDayInput.from(dictionary: payload["today"] as? [String: Any])
      let tomorrow = PrayerDayInput.from(dictionary: payload["tomorrow"] as? [String: Any])
      let leadMinutes = (payload["leadMinutes"] as? NSNumber)?.intValue ?? 20
      let notifyEnabled = (payload["notifyEnabled"] as? Bool) ?? true
      let city = (payload["city"] as? String) ?? ""
      let country = (payload["country"] as? String) ?? ""

      PrayerAlarmSystem.scheduleAlarms(
        today: today,
        tomorrow: tomorrow,
        leadMinutes: leadMinutes,
        notifyEnabled: notifyEnabled,
        city: city,
        country: country
      ) { count in
        promise.resolve(count)
      }
    }

    AsyncFunction("cancelAllAlarmsAsync") { (promise: Promise) in
      PrayerAlarmSystem.cancelAllAlarms {
        promise.resolve(nil)
      }
    }

    AsyncFunction("syncPreferencesAsync") { (payload: [String: Any]) in
      let notifyEnabled = (payload["notifyEnabled"] as? Bool) ?? true
      let leadMinutes = (payload["leadMinutes"] as? NSNumber)?.intValue ?? 20
      let city = (payload["city"] as? String) ?? ""
      let country = (payload["country"] as? String) ?? ""
      PrayerAlarmSystem.syncPreferences(
        notifyEnabled: notifyEnabled,
        leadMinutes: leadMinutes,
        city: city,
        country: country
      )
    }

    AsyncFunction("getPermissionStatusAsync") { (promise: Promise) in
      PrayerAlarmSystem.getPermissionStatus { notificationsGranted, canScheduleExactAlarms in
        promise.resolve([
          "notificationsGranted": notificationsGranted,
          "canScheduleExactAlarms": canScheduleExactAlarms,
        ])
      }
    }

    AsyncFunction("requestNotificationPermissionAsync") { (promise: Promise) in
      PrayerAlarmSystem.requestNotificationPermission { granted in
        promise.resolve(granted)
      }
    }
  }
}

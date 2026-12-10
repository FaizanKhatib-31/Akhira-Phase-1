import Foundation
import UserNotifications

struct PrayerDayInput {
  let dateStr: String
  let fajr: String
  let dhuhr: String
  let asr: String
  let maghrib: String
  let isha: String
  let city: String
  let country: String

  static func from(dictionary: [String: Any]?) -> PrayerDayInput? {
    guard let dict = dictionary,
          let dateStr = dict["dateStr"] as? String,
          let fajr = dict["fajr"] as? String,
          let dhuhr = dict["dhuhr"] as? String,
          let asr = dict["asr"] as? String,
          let maghrib = dict["maghrib"] as? String,
          let isha = dict["isha"] as? String
    else {
      return nil
    }
    let city = (dict["city"] as? String) ?? ""
    let country = (dict["country"] as? String) ?? ""
    return PrayerDayInput(
      dateStr: dateStr,
      fajr: fajr,
      dhuhr: dhuhr,
      asr: asr,
      maghrib: maghrib,
      isha: isha,
      city: city,
      country: country
    )
  }
}

enum PrayerAlarmSystem {
  private static let identifierPrefix = "namaz_prayer_"
  private static let keyNotifyEnabled = "namaz_notify_enabled"
  private static let keyLeadMinutes = "namaz_lead_minutes"
  private static let keyCity = "namaz_city"
  private static let keyCountry = "namaz_country"

  static func syncPreferences(notifyEnabled: Bool, leadMinutes: Int, city: String, country: String) {
    let defaults = UserDefaults.standard
    defaults.set(notifyEnabled, forKey: keyNotifyEnabled)
    defaults.set(max(0, min(180, leadMinutes)), forKey: keyLeadMinutes)
    defaults.set(city, forKey: keyCity)
    defaults.set(country, forKey: keyCountry)
  }

  static func cancelAllAlarms(completion: @escaping () -> Void) {
    let center = UNUserNotificationCenter.current()
    center.getPendingNotificationRequests { requests in
      let ids = requests.map(\.identifier).filter { $0.hasPrefix(identifierPrefix) }
      if !ids.isEmpty {
        center.removePendingNotificationRequests(withIdentifiers: ids)
      }
      completion()
    }
  }

  static func scheduleAlarms(
    today: PrayerDayInput?,
    tomorrow: PrayerDayInput?,
    leadMinutes: Int,
    notifyEnabled: Bool,
    city: String,
    country: String,
    completion: @escaping (Int) -> Void
  ) {
    syncPreferences(notifyEnabled: notifyEnabled, leadMinutes: leadMinutes, city: city, country: country)

    cancelAllAlarms {
      guard notifyEnabled else {
        completion(0)
        return
      }

      let safeLead = max(0, min(180, leadMinutes))
      let now = Date()
      var candidates: [(id: String, title: String, body: String, triggerDate: Date)] = []

      let dayInputs = [("today", today), ("tomorrow", tomorrow)]
      for (dayKey, maybeDay) in dayInputs {
        guard let day = maybeDay else { continue }
        let prayers: [(String, String)] = [
          ("Fajr", day.fajr),
          ("Dhuhr", day.dhuhr),
          ("Asr", day.asr),
          ("Maghrib", day.maghrib),
          ("Isha", day.isha),
        ]
        for (prayerName, rawTime) in prayers {
          guard let prayerDate = parsePrayerDate(dateStr: day.dateStr, rawTime: rawTime) else {
            continue
          }
          let triggerDate = prayerDate.addingTimeInterval(TimeInterval(-safeLead * 60))
          guard triggerDate > now else { continue }

          let displayTime = format12Hour(rawTime: rawTime)
          let leadPhrase = safeLead == 0 ? "is starting now" : "in \(safeLead) min (\(displayTime))"
          let cityLabel = day.city.isEmpty ? city : day.city
          let body = cityLabel.isEmpty
            ? "\(prayerName) prayer \(leadPhrase)."
            : "\(prayerName) prayer \(leadPhrase) in \(cityLabel)."

          candidates.append((
            id: "\(identifierPrefix)\(dayKey)_\(prayerName.lowercased())",
            title: "Upcoming Prayer: \(prayerName)",
            body: body,
            triggerDate: triggerDate
          ))
        }
      }

      if candidates.isEmpty {
        completion(0)
        return
      }

      let center = UNUserNotificationCenter.current()
      let group = DispatchGroup()
      var scheduledCount = 0
      let lock = NSLock()

      for item in candidates {
        group.enter()
        let content = UNMutableNotificationContent()
        content.title = item.title
        content.body = item.body
        content.sound = .default

        let comps = Calendar.current.dateComponents(
          [.year, .month, .day, .hour, .minute, .second],
          from: item.triggerDate
        )
        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
        let request = UNNotificationRequest(identifier: item.id, content: content, trigger: trigger)

        center.add(request) { error in
          if error == nil {
            lock.lock()
            scheduledCount += 1
            lock.unlock()
          }
          group.leave()
        }
      }

      group.notify(queue: .main) {
        completion(scheduledCount)
      }
    }
  }

  static func getPermissionStatus(completion: @escaping (Bool, Bool) -> Void) {
    UNUserNotificationCenter.current().getNotificationSettings { settings in
      let granted = settings.authorizationStatus == .authorized
        || settings.authorizationStatus == .provisional
        || settings.authorizationStatus == .ephemeral
      completion(granted, true)
    }
  }

  static func requestNotificationPermission(completion: @escaping (Bool) -> Void) {
    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
      completion(granted)
    }
  }

  private static func parsePrayerDate(dateStr: String, rawTime: String) -> Date? {
    let dateParts = dateStr.trimmingCharacters(in: .whitespacesAndNewlines).split(separator: "-")
    guard dateParts.count == 3,
          let day = Int(dateParts[0]),
          let month = Int(dateParts[1]),
          let year = Int(dateParts[2])
    else {
      return nil
    }

    let cleanedTime = rawTime.split(separator: " ").first.map(String.init) ?? rawTime
    let timeParts = cleanedTime.split(separator: ":")
    guard timeParts.count == 2,
          let hour = Int(timeParts[0]),
          let minute = Int(timeParts[1])
    else {
      return nil
    }

    var components = DateComponents()
    components.year = year
    components.month = month
    components.day = day
    components.hour = hour
    components.minute = minute
    components.second = 0
    return Calendar.current.date(from: components)
  }

  private static func format12Hour(rawTime: String) -> String {
    let cleaned = rawTime.split(separator: " ").first.map(String.init) ?? rawTime
    let parts = cleaned.split(separator: ":")
    guard parts.count == 2,
          let hour24 = Int(parts[0]),
          let minute = Int(parts[1])
    else {
      return cleaned
    }
    let amPm = hour24 >= 12 ? "PM" : "AM"
    let hour12 = hour24 == 0 ? 12 : (hour24 > 12 ? hour24 - 12 : hour24)
    return String(format: "%d:%02d %@", hour12, minute, amPm)
  }
}

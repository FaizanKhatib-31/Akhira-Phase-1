package expo.modules.prayeralarm

import android.Manifest
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import org.json.JSONObject
import java.util.Calendar

data class PrayerDayPayload(
  val dateStr: String,
  val fajr: String,
  val dhuhr: String,
  val asr: String,
  val maghrib: String,
  val isha: String,
  val city: String,
  val country: String,
) {
  fun toJson(): JSONObject {
    return JSONObject().apply {
      put("dateStr", dateStr)
      put("fajr", fajr)
      put("dhuhr", dhuhr)
      put("asr", asr)
      put("maghrib", maghrib)
      put("isha", isha)
      put("city", city)
      put("country", country)
    }
  }

  companion object {
    fun fromMap(raw: Any?): PrayerDayPayload? {
      val map = raw as? Map<*, *> ?: return null
      val dateStr = map["dateStr"] as? String ?: return null
      val fajr = map["fajr"] as? String ?: return null
      val dhuhr = map["dhuhr"] as? String ?: return null
      val asr = map["asr"] as? String ?: return null
      val maghrib = map["maghrib"] as? String ?: return null
      val isha = map["isha"] as? String ?: return null
      val city = map["city"] as? String ?: ""
      val country = map["country"] as? String ?: ""
      return PrayerDayPayload(dateStr, fajr, dhuhr, asr, maghrib, isha, city, country)
    }

    fun fromJson(obj: JSONObject?): PrayerDayPayload? {
      if (obj == null) return null
      val dateStr = obj.optString("dateStr", "")
      if (dateStr.isEmpty()) return null
      return PrayerDayPayload(
        dateStr = dateStr,
        fajr = obj.optString("fajr", ""),
        dhuhr = obj.optString("dhuhr", ""),
        asr = obj.optString("asr", ""),
        maghrib = obj.optString("maghrib", ""),
        isha = obj.optString("isha", ""),
        city = obj.optString("city", ""),
        country = obj.optString("country", ""),
      )
    }
  }
}

object PrayerAlarmScheduler {
  private const val PREFS_NAME = "namaz_settings"
  private const val KEY_NOTIFY_ENABLED = "notify_enabled"
  private const val KEY_LEAD_MINUTES = "lead_minutes"
  private const val KEY_CITY = "city"
  private const val KEY_COUNTRY = "country"
  private const val KEY_TODAY_JSON = "scheduled_today_json"
  private const val KEY_TOMORROW_JSON = "scheduled_tomorrow_json"

  private val PRAYER_KEYS = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")

  fun syncPreferences(
    context: Context,
    notifyEnabled: Boolean,
    leadMinutes: Int,
    city: String,
    country: String,
  ) {
    val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit()
      .putBoolean(KEY_NOTIFY_ENABLED, notifyEnabled)
      .putInt(KEY_LEAD_MINUTES, leadMinutes.coerceIn(0, 180))
      .putString(KEY_CITY, city)
      .putString(KEY_COUNTRY, country)
      .apply()
  }

  fun scheduleAlarms(
    context: Context,
    today: PrayerDayPayload?,
    tomorrow: PrayerDayPayload?,
    leadMinutes: Int,
    notifyEnabled: Boolean,
    city: String,
    country: String,
  ): Int {
    val appCtx = context.applicationContext
    val safeLead = leadMinutes.coerceIn(0, 180)
    syncPreferences(appCtx, notifyEnabled, safeLead, city, country)

    val prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit()
      .putString(KEY_TODAY_JSON, today?.toJson()?.toString())
      .putString(KEY_TOMORROW_JSON, tomorrow?.toJson()?.toString())
      .apply()

    cancelAllAlarms(appCtx)

    if (!notifyEnabled) {
      return 0
    }

    val alarmManager = appCtx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return 0
    val nowMillis = System.currentTimeMillis()
    var count = 0

    if (today != null) {
      count += scheduleDayAlarms(appCtx, alarmManager, today, 1000, safeLead, city, nowMillis)
    }
    if (tomorrow != null) {
      count += scheduleDayAlarms(appCtx, alarmManager, tomorrow, 2000, safeLead, city, nowMillis)
    }

    return count
  }

  fun rescheduleFromStorage(context: Context): Int {
    val appCtx = context.applicationContext
    val prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val notifyEnabled = prefs.getBoolean(KEY_NOTIFY_ENABLED, true)
    if (!notifyEnabled) return 0

    val leadMinutes = prefs.getInt(KEY_LEAD_MINUTES, 20)
    val city = prefs.getString(KEY_CITY, "Mumbai") ?: "Mumbai"
    val country = prefs.getString(KEY_COUNTRY, "India") ?: "India"
    val todayJson = prefs.getString(KEY_TODAY_JSON, null)?.let { runCatching { JSONObject(it) }.getOrNull() }
    val tomorrowJson = prefs.getString(KEY_TOMORROW_JSON, null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    val today = PrayerDayPayload.fromJson(todayJson)
    val tomorrow = PrayerDayPayload.fromJson(tomorrowJson)
    if (today == null && tomorrow == null) return 0

    return scheduleAlarms(appCtx, today, tomorrow, leadMinutes, true, city, country)
  }

  fun cancelAllAlarms(context: Context) {
    val appCtx = context.applicationContext
    val alarmManager = appCtx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    for (baseCode in listOf(1000, 2000)) {
      for (idx in PRAYER_KEYS.indices) {
        val requestCode = baseCode + idx
        val intent = Intent(appCtx, AlarmReceiver::class.java)
        val pending = PendingIntent.getBroadcast(
          appCtx,
          requestCode,
          intent,
          PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
        )
        if (pending != null) {
          alarmManager.cancel(pending)
          pending.cancel()
        }
      }
    }
  }

  fun hasNotificationPermission(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      return true
    }
    return context.applicationContext.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) ==
      PackageManager.PERMISSION_GRANTED
  }

  fun canScheduleExactAlarms(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
      return true
    }
    val alarmManager = context.applicationContext.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
      ?: return false
    return alarmManager.canScheduleExactAlarms()
  }

  fun openExactAlarmSettings(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
      return false
    }
    val appCtx = context.applicationContext
    val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
      data = Uri.parse("package:${appCtx.packageName}")
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    return runCatching {
      appCtx.startActivity(intent)
      true
    }.getOrDefault(false)
  }

  private fun scheduleDayAlarms(
    context: Context,
    alarmManager: AlarmManager,
    day: PrayerDayPayload,
    baseCode: Int,
    leadMinutes: Int,
    fallbackCity: String,
    nowMillis: Long,
  ): Int {
    val times = listOf(day.fajr, day.dhuhr, day.asr, day.maghrib, day.isha)
    var scheduled = 0
    val useExact = canScheduleExactAlarms(context)
    val cityName = day.city.ifBlank { fallbackCity }

    for (idx in PRAYER_KEYS.indices) {
      val prayerName = PRAYER_KEYS[idx]
      val rawTime = times[idx]
      val prayerMillis = parsePrayerMillis(day.dateStr, rawTime) ?: continue
      val triggerMillis = prayerMillis - leadMinutes * 60_000L
      if (triggerMillis <= nowMillis) continue

      val requestCode = baseCode + idx
      val intent = Intent(context, AlarmReceiver::class.java).apply {
        putExtra(AlarmReceiver.EXTRA_PRAYER_NAME, prayerName)
        putExtra(AlarmReceiver.EXTRA_PRAYER_TIME, format12Hour(rawTime))
        putExtra(AlarmReceiver.EXTRA_LEAD_MINUTES, leadMinutes)
        putExtra(AlarmReceiver.EXTRA_CITY, cityName)
        putExtra(AlarmReceiver.EXTRA_NOTIFICATION_ID, requestCode)
      }

      val pending = PendingIntent.getBroadcast(
        context,
        requestCode,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )

      if (useExact) {
        alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMillis, pending)
      } else {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMillis, pending)
      }
      scheduled += 1
    }

    return scheduled
  }

  private fun parsePrayerMillis(dateStr: String, rawTime: String): Long? {
    val dateParts = dateStr.trim().split("-")
    if (dateParts.size != 3) return null
    val day = dateParts[0].toIntOrNull() ?: return null
    val month = dateParts[1].toIntOrNull() ?: return null
    val year = dateParts[2].toIntOrNull() ?: return null

    val cleanedTime = rawTime.split(" ").firstOrNull()?.trim() ?: return null
    val timeParts = cleanedTime.split(":")
    if (timeParts.size != 2) return null
    val hour = timeParts[0].toIntOrNull() ?: return null
    val minute = timeParts[1].toIntOrNull() ?: return null

    val cal = Calendar.getInstance().apply {
      set(Calendar.YEAR, year)
      set(Calendar.MONTH, month - 1)
      set(Calendar.DAY_OF_MONTH, day)
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    return cal.timeInMillis
  }

  private fun format12Hour(rawTime: String): String {
    val cleaned = rawTime.split(" ").firstOrNull()?.trim() ?: return rawTime
    val parts = cleaned.split(":")
    if (parts.size != 2) return cleaned
    val hour24 = parts[0].toIntOrNull() ?: return cleaned
    val minute = parts[1].toIntOrNull() ?: return cleaned
    val amPm = if (hour24 >= 12) "PM" else "AM"
    val hour12 = when {
      hour24 == 0 -> 12
      hour24 > 12 -> hour24 - 12
      else -> hour24
    }
    return String.format("%d:%02d %s", hour12, minute, amPm)
  }
}

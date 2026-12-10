package expo.modules.prayeralarm

import android.Manifest
import android.os.Build
import expo.modules.interfaces.permissions.PermissionsStatus
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PrayerAlarmModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PrayerAlarm")

    AsyncFunction("scheduleAlarmsAsync") { payload: Map<String, Any?> ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val today = PrayerDayPayload.fromMap(payload["today"])
      val tomorrow = PrayerDayPayload.fromMap(payload["tomorrow"])
      val leadMinutes = (payload["leadMinutes"] as? Number)?.toInt() ?: 20
      val notifyEnabled = (payload["notifyEnabled"] as? Boolean) ?: true
      val city = (payload["city"] as? String) ?: ""
      val country = (payload["country"] as? String) ?: ""
      PrayerAlarmScheduler.scheduleAlarms(
        context = context,
        today = today,
        tomorrow = tomorrow,
        leadMinutes = leadMinutes,
        notifyEnabled = notifyEnabled,
        city = city,
        country = country,
      )
    }

    AsyncFunction("cancelAllAlarmsAsync") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      PrayerAlarmScheduler.cancelAllAlarms(context)
    }

    AsyncFunction("syncPreferencesAsync") { payload: Map<String, Any?> ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val notifyEnabled = (payload["notifyEnabled"] as? Boolean) ?: true
      val leadMinutes = (payload["leadMinutes"] as? Number)?.toInt() ?: 20
      val city = (payload["city"] as? String) ?: ""
      val country = (payload["country"] as? String) ?: ""
      PrayerAlarmScheduler.syncPreferences(context, notifyEnabled, leadMinutes, city, country)
    }

    AsyncFunction("getPermissionStatusAsync") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      mapOf(
        "notificationsGranted" to PrayerAlarmScheduler.hasNotificationPermission(context),
        "canScheduleExactAlarms" to PrayerAlarmScheduler.canScheduleExactAlarms(context),
      )
    }

    AsyncFunction("requestNotificationPermissionAsync") { promise: Promise ->
      val context = appContext.reactContext ?: run {
        promise.reject(Exceptions.ReactContextLost())
        return@AsyncFunction
      }
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
        promise.resolve(true)
        return@AsyncFunction
      }
      if (PrayerAlarmScheduler.hasNotificationPermission(context)) {
        promise.resolve(true)
        return@AsyncFunction
      }
      val permissionsManager = appContext.permissions ?: run {
        promise.resolve(false)
        return@AsyncFunction
      }
      permissionsManager.askForPermissions(
        { result ->
          val granted = result[Manifest.permission.POST_NOTIFICATIONS]?.status == PermissionsStatus.GRANTED
          promise.resolve(granted)
        },
        Manifest.permission.POST_NOTIFICATIONS,
      )
    }

    AsyncFunction("openExactAlarmSettingsAsync") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      PrayerAlarmScheduler.openExactAlarmSettings(context)
    }.runOnQueue(Queues.MAIN)
  }
}

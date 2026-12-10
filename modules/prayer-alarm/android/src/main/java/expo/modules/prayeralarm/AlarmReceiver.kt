package expo.modules.prayeralarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val prayerName = intent.getStringExtra(EXTRA_PRAYER_NAME) ?: "Prayer"
    val prayerTime = intent.getStringExtra(EXTRA_PRAYER_TIME) ?: ""
    val leadMinutes = intent.getIntExtra(EXTRA_LEAD_MINUTES, 20)
    val city = intent.getStringExtra(EXTRA_CITY) ?: ""
    val notificationId = intent.getIntExtra(EXTRA_NOTIFICATION_ID, 1001)

    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "Prayer Reminders",
        NotificationManager.IMPORTANCE_HIGH,
      ).apply {
        description = "Exact silent reminders prior to daily prayer times"
      }
      manager.createNotificationChannel(channel)
    }

    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val contentIntent = launchIntent?.let {
      PendingIntent.getActivity(
        context,
        notificationId,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    val leadText = if (leadMinutes <= 0) "begins now" else "in $leadMinutes min ($prayerTime)"
    val citySuffix = if (city.isNotBlank()) " in $city" else ""
    val body = "$prayerName prayer $leadText$citySuffix."

    val iconRes = context.applicationInfo.icon.takeIf { it != 0 } ?: android.R.drawable.ic_lock_idle_alarm

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
    }

    builder
      .setSmallIcon(iconRes)
      .setContentTitle("Upcoming Prayer: $prayerName")
      .setContentText(body)
      .setAutoCancel(true)

    if (contentIntent != null) {
      builder.setContentIntent(contentIntent)
    }

    manager.notify(notificationId, builder.build())
  }

  companion object {
    const val CHANNEL_ID = "namaz_prayer_reminders"
    const val EXTRA_PRAYER_NAME = "extra_prayer_name"
    const val EXTRA_PRAYER_TIME = "extra_prayer_time"
    const val EXTRA_LEAD_MINUTES = "extra_lead_minutes"
    const val EXTRA_CITY = "extra_city"
    const val EXTRA_NOTIFICATION_ID = "extra_notification_id"
  }
}

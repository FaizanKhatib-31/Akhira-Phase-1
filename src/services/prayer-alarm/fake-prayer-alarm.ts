import { err, ok } from '../../core/result';
import type {
  AlarmPermissionStatus,
  PrayerAlarmFailure,
  PrayerAlarmPort,
  ScheduleAlarmsRequest,
  SyncAlarmPreferencesRequest,
} from './prayer-alarm-port';

export type FakePrayerAlarmOptions = {
  readonly permissionStatus?: AlarmPermissionStatus;
  readonly grantOnRequest?: boolean;
  readonly exactAlarmSettingsResult?: boolean | PrayerAlarmFailure;
};

export type FakePrayerAlarm = PrayerAlarmPort & {
  readonly scheduledRequests: readonly ScheduleAlarmsRequest[];
  readonly lastPreferences: () => SyncAlarmPreferencesRequest | null;
  readonly calls: readonly string[];
};

export function createFakePrayerAlarm(options: FakePrayerAlarmOptions = {}): FakePrayerAlarm {
  let status: AlarmPermissionStatus = options.permissionStatus ?? {
    notificationsGranted: true,
    canScheduleExactAlarms: true,
  };
  const grantOnRequest = options.grantOnRequest ?? true;
  const exactAlarmSettingsResult = options.exactAlarmSettingsResult ?? true;
  const scheduledRequests: ScheduleAlarmsRequest[] = [];
  const calls: string[] = [];
  let lastPrefs: SyncAlarmPreferencesRequest | null = null;

  return {
    scheduleAlarms: async (request) => {
      calls.push('scheduleAlarms');
      scheduledRequests.push(request);
      if (!request.notifyEnabled || request.today === null) {
        return ok(0);
      }
      return ok(request.tomorrow ? 10 : 5);
    },
    cancelAllAlarms: async () => {
      calls.push('cancelAllAlarms');
      return ok(undefined);
    },
    syncPreferences: async (prefs) => {
      calls.push('syncPreferences');
      lastPrefs = prefs;
      return ok(undefined);
    },
    getPermissionStatus: async () => {
      calls.push('getPermissionStatus');
      return ok(status);
    },
    requestNotificationPermission: async () => {
      calls.push('requestNotificationPermission');
      status = { ...status, notificationsGranted: grantOnRequest };
      return ok(grantOnRequest);
    },
    openExactAlarmSettings: async () => {
      calls.push('openExactAlarmSettings');
      if (typeof exactAlarmSettingsResult === 'boolean') {
        return ok(exactAlarmSettingsResult);
      }
      return err(exactAlarmSettingsResult);
    },
    scheduledRequests,
    lastPreferences: () => lastPrefs,
    calls,
  };
}

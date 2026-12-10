import type { Result } from '../../core/result';
import type { PrayerTimeRecord } from '../../domain/prayerWindow';

export type AlarmPermissionStatus = {
  readonly notificationsGranted: boolean;
  readonly canScheduleExactAlarms: boolean;
};

export type ScheduleAlarmsRequest = {
  readonly today: PrayerTimeRecord | null;
  readonly tomorrow: PrayerTimeRecord | null;
  readonly leadMinutes: number;
  readonly notifyEnabled: boolean;
  readonly city: string;
  readonly country: string;
};

export type SyncAlarmPreferencesRequest = {
  readonly notifyEnabled: boolean;
  readonly leadMinutes: number;
  readonly city: string;
  readonly country: string;
};

export type PrayerAlarmFailure =
  | { readonly kind: 'prayer-alarm-unavailable' }
  | { readonly kind: 'prayer-alarm-unsupported' }
  | { readonly kind: 'prayer-alarm-failed'; readonly code: string };

export type PrayerAlarmPort = {
  readonly scheduleAlarms: (
    request: ScheduleAlarmsRequest,
  ) => Promise<Result<number, PrayerAlarmFailure>>;
  readonly cancelAllAlarms: () => Promise<Result<void, PrayerAlarmFailure>>;
  readonly syncPreferences: (
    prefs: SyncAlarmPreferencesRequest,
  ) => Promise<Result<void, PrayerAlarmFailure>>;
  readonly getPermissionStatus: () => Promise<Result<AlarmPermissionStatus, PrayerAlarmFailure>>;
  readonly requestNotificationPermission: () => Promise<Result<boolean, PrayerAlarmFailure>>;
  readonly openExactAlarmSettings: () => Promise<Result<boolean, PrayerAlarmFailure>>;
};

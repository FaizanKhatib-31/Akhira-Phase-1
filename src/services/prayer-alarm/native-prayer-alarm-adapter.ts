import { requireOptionalNativeModule } from 'expo';
import { attemptAsync, err } from '../../core/result';
import type {
  AlarmPermissionStatus,
  PrayerAlarmFailure,
  PrayerAlarmPort,
  ScheduleAlarmsRequest,
  SyncAlarmPreferencesRequest,
} from './prayer-alarm-port';

export type NativePrayerAlarmDayPayload = {
  readonly dateStr: string;
  readonly fajr: string;
  readonly dhuhr: string;
  readonly asr: string;
  readonly maghrib: string;
  readonly isha: string;
  readonly city: string;
  readonly country: string;
};

export type NativeScheduleAlarmsPayload = {
  readonly today: NativePrayerAlarmDayPayload | null;
  readonly tomorrow: NativePrayerAlarmDayPayload | null;
  readonly leadMinutes: number;
  readonly notifyEnabled: boolean;
  readonly city: string;
  readonly country: string;
};

export type NativeSyncPreferencesPayload = {
  readonly notifyEnabled: boolean;
  readonly leadMinutes: number;
  readonly city: string;
  readonly country: string;
};

export type PrayerAlarmBinding = {
  scheduleAlarmsAsync(payload: NativeScheduleAlarmsPayload): Promise<number>;
  cancelAllAlarmsAsync(): Promise<void>;
  syncPreferencesAsync(payload: NativeSyncPreferencesPayload): Promise<void>;
  getPermissionStatusAsync(): Promise<AlarmPermissionStatus>;
  requestNotificationPermissionAsync(): Promise<boolean>;
  /** Android only (API 31+ SCHEDULE_EXACT_ALARM settings screen). */
  openExactAlarmSettingsAsync?(): Promise<boolean>;
};

const UNAVAILABLE: PrayerAlarmFailure = { kind: 'prayer-alarm-unavailable' };

type ExactAlarmSettingsOpener = Required<Pick<PrayerAlarmBinding, 'openExactAlarmSettingsAsync'>>;

function canOpenExactAlarmSettings(
  binding: PrayerAlarmBinding,
): binding is PrayerAlarmBinding & ExactAlarmSettingsOpener {
  return binding.openExactAlarmSettingsAsync !== undefined;
}

function readFailed(thrown: unknown): PrayerAlarmFailure {
  const code =
    typeof thrown === 'object' &&
    thrown !== null &&
    'code' in thrown &&
    typeof thrown.code === 'string'
      ? thrown.code
      : 'ERR_UNKNOWN';
  return { kind: 'prayer-alarm-failed', code };
}

function toDayPayload(record: ScheduleAlarmsRequest['today']): NativePrayerAlarmDayPayload | null {
  if (!record) return null;
  return {
    dateStr: record.dateStr,
    fajr: record.fajr,
    dhuhr: record.dhuhr,
    asr: record.asr,
    maghrib: record.maghrib,
    isha: record.isha,
    city: record.city,
    country: record.country,
  };
}

export function createNativePrayerAlarmAdapter(
  native: PrayerAlarmBinding | null = requireOptionalNativeModule<PrayerAlarmBinding>('PrayerAlarm'),
): PrayerAlarmPort {
  return {
    scheduleAlarms: (request) => {
      if (native === null) return Promise.resolve(err(UNAVAILABLE));
      const payload: NativeScheduleAlarmsPayload = {
        today: toDayPayload(request.today),
        tomorrow: toDayPayload(request.tomorrow),
        leadMinutes: request.leadMinutes,
        notifyEnabled: request.notifyEnabled,
        city: request.city,
        country: request.country,
      };
      return attemptAsync(() => native.scheduleAlarmsAsync(payload), readFailed);
    },
    cancelAllAlarms: () =>
      native === null
        ? Promise.resolve(err(UNAVAILABLE))
        : attemptAsync(() => native.cancelAllAlarmsAsync(), readFailed),
    syncPreferences: (prefs: SyncAlarmPreferencesRequest) =>
      native === null
        ? Promise.resolve(err(UNAVAILABLE))
        : attemptAsync(() => native.syncPreferencesAsync(prefs), readFailed),
    getPermissionStatus: () =>
      native === null
        ? Promise.resolve(err(UNAVAILABLE))
        : attemptAsync(() => native.getPermissionStatusAsync(), readFailed),
    requestNotificationPermission: () =>
      native === null
        ? Promise.resolve(err(UNAVAILABLE))
        : attemptAsync(() => native.requestNotificationPermissionAsync(), readFailed),
    openExactAlarmSettings: () => {
      if (native === null) return Promise.resolve(err(UNAVAILABLE));
      if (!canOpenExactAlarmSettings(native)) {
        return Promise.resolve(err({ kind: 'prayer-alarm-unsupported' }));
      }
      const opener: ExactAlarmSettingsOpener = native;
      return attemptAsync(() => opener.openExactAlarmSettingsAsync(), readFailed);
    },
  };
}

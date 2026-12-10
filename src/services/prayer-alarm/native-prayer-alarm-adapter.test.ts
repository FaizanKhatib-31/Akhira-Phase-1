import {
  createNativePrayerAlarmAdapter,
  type PrayerAlarmBinding,
} from './native-prayer-alarm-adapter';

type StubOptions = {
  readonly openExactAlarmSettingsAsync?: (() => Promise<boolean>) | 'absent';
  readonly scheduleAlarmsAsync?: PrayerAlarmBinding['scheduleAlarmsAsync'];
};

function createNativeStub(options: StubOptions = {}): PrayerAlarmBinding {
  const openExact = options.openExactAlarmSettingsAsync ?? (() => Promise.resolve(true));
  return {
    scheduleAlarmsAsync: options.scheduleAlarmsAsync ?? (() => Promise.resolve(5)),
    cancelAllAlarmsAsync: () => Promise.resolve(),
    syncPreferencesAsync: () => Promise.resolve(),
    getPermissionStatusAsync: () =>
      Promise.resolve({ notificationsGranted: true, canScheduleExactAlarms: true }),
    requestNotificationPermissionAsync: () => Promise.resolve(true),
    ...(openExact === 'absent' ? {} : { openExactAlarmSettingsAsync: openExact }),
  };
}

function codedError(code: string): Error {
  return Object.assign(new Error('alarm failure'), { code });
}

describe('createNativePrayerAlarmAdapter', () => {
  it('answers unavailable when the binary has no PrayerAlarm module', async () => {
    const port = createNativePrayerAlarmAdapter(null);
    await expect(port.cancelAllAlarms()).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-unavailable' },
    });
    await expect(port.getPermissionStatus()).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-unavailable' },
    });
    await expect(port.openExactAlarmSettings()).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-unavailable' },
    });
  });

  it('binds lazily and optionally under Jest', async () => {
    expect(() => createNativePrayerAlarmAdapter()).not.toThrow();
    await expect(createNativePrayerAlarmAdapter().getPermissionStatus()).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-unavailable' },
    });
  });

  it('maps absent openExactAlarmSettingsAsync (iOS) to unsupported', async () => {
    const port = createNativePrayerAlarmAdapter(
      createNativeStub({ openExactAlarmSettingsAsync: 'absent' }),
    );
    await expect(port.openExactAlarmSettings()).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-unsupported' },
    });
  });

  it('maps native rejections to coded failures', async () => {
    const port = createNativePrayerAlarmAdapter(
      createNativeStub({
        scheduleAlarmsAsync: () => Promise.reject(codedError('ERR_ALARM_PERMISSION')),
      }),
    );
    await expect(
      port.scheduleAlarms({
        today: null,
        tomorrow: null,
        leadMinutes: 20,
        notifyEnabled: true,
        city: 'Mumbai',
        country: 'India',
      }),
    ).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-failed', code: 'ERR_ALARM_PERMISSION' },
    });
  });
});

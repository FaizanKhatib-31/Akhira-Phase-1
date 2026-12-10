import { createFakePrayerAlarm } from './fake-prayer-alarm';

describe('createFakePrayerAlarm', () => {
  it('tracks scheduled requests and permission state', async () => {
    const fake = createFakePrayerAlarm({
      permissionStatus: { notificationsGranted: false, canScheduleExactAlarms: true },
      grantOnRequest: true,
    });

    await expect(fake.getPermissionStatus()).resolves.toStrictEqual({
      ok: true,
      value: { notificationsGranted: false, canScheduleExactAlarms: true },
    });

    await expect(fake.requestNotificationPermission()).resolves.toStrictEqual({
      ok: true,
      value: true,
    });

    await expect(fake.getPermissionStatus()).resolves.toStrictEqual({
      ok: true,
      value: { notificationsGranted: true, canScheduleExactAlarms: true },
    });

    await expect(
      fake.syncPreferences({
        notifyEnabled: true,
        leadMinutes: 15,
        city: 'Mumbai',
        country: 'India',
      }),
    ).resolves.toStrictEqual({ ok: true, value: undefined });

    expect(fake.lastPreferences()).toStrictEqual({
      notifyEnabled: true,
      leadMinutes: 15,
      city: 'Mumbai',
      country: 'India',
    });
  });

  it('supports returning unsupported for exact alarm settings on iOS simulation', async () => {
    const fake = createFakePrayerAlarm({
      exactAlarmSettingsResult: { kind: 'prayer-alarm-unsupported' },
    });
    await expect(fake.openExactAlarmSettings()).resolves.toStrictEqual({
      ok: false,
      error: { kind: 'prayer-alarm-unsupported' },
    });
  });
});

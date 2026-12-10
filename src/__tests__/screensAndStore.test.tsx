import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { computeCurrentPrayerAndSunArc, type PrayerTimeRecord } from '../domain/prayerWindow';
import { MainPrayerScreen } from '../screens/MainPrayerScreen';
import { createTestServices } from '../services/create-test-services';
import { createFakePrayerAlarm } from '../services/prayer-alarm/fake-prayer-alarm';
import { ServicesProvider } from '../services/services-context';
import { usePrayerStore } from '../store/usePrayerStore';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
  multiGet: jest.fn(() => Promise.resolve([])),
  multiSet: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() =>
    Promise.resolve({
      execAsync: jest.fn(() => Promise.resolve()),
      getAllAsync: jest.fn(() => Promise.resolve([])),
      getFirstAsync: jest.fn(() => Promise.resolve(null)),
      runAsync: jest.fn(() => Promise.resolve()),
      withTransactionAsync: jest.fn((fn: () => Promise<void>) => fn()),
      prepareAsync: jest.fn(() =>
        Promise.resolve({
          executeAsync: jest.fn(() => Promise.resolve()),
          finalizeAsync: jest.fn(() => Promise.resolve()),
        }),
      ),
    }),
  ),
}));

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
};

const SAMPLE_TODAY: PrayerTimeRecord = {
  dateStr: '08-12-2026',
  dateReadable: '08 Dec 2026',
  dayOfWeek: 'Tuesday',
  hijriDateStr: '28 Jumada al-Akhirah 1448',
  fajr: '05:35',
  sunrise: '06:58',
  dhuhr: '12:25',
  asr: '15:40',
  maghrib: '17:58',
  isha: '19:15',
  timestamp: 1796688000,
  city: 'Mumbai',
  country: 'India',
  methodId: 99,
};

describe('MainPrayerScreen & Store integration', () => {
  it('renders current prayer, Duha BETWEEN PRAYERS state, Hadith overlay, and toggles alarms', async () => {
    const dhuhaComputed = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 13, 0, 0),
    );
    usePrayerStore.setState({
      initialized: true,
      city: 'Mumbai',
      country: 'India',
      methodId: 99,
      leadMinutes: 20,
      notifyEnabled: true,
      yesterdayCache: SAMPLE_TODAY,
      todayCache: SAMPLE_TODAY,
      tomorrowCache: SAMPLE_TODAY,
      currentPrayer: dhuhaComputed.currentPrayer,
      highlightedRowName: dhuhaComputed.currentPrayer.highlightedRowName,
      sunArcState: dhuhaComputed.sunArcState,
      uiState: {
        kind: 'success',
        todayPrayers: SAMPLE_TODAY,
        tomorrowPrayers: SAMPLE_TODAY,
      },
    });

    const fakeAlarm = createFakePrayerAlarm();
    const services = createTestServices({ prayerAlarm: fakeAlarm });

    await render(
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <ServicesProvider services={services}>
          <MainPrayerScreen />
        </ServicesProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('current_prayer_name').props.children).toBe('Dhuhr');
    expect(screen.getByText('CURRENT NAMAAZ')).toBeTruthy();
    expect(screen.getByTestId('prayer_square_Fajr')).toBeTruthy();
    expect(screen.getByTestId('prayer_square_Isha')).toBeTruthy();

    await act(async () => {
      usePrayerStore.getState().tickCountdown(new Date(2026, 11, 8, 9, 0, 0));
    });
    expect(screen.getByText('BETWEEN PRAYERS')).toBeTruthy();
    expect(screen.getByTestId('current_prayer_name').props.children).toBe('Duha');

    await fireEvent.press(screen.getByTestId('hadith_banner_card'));
    expect(screen.getByTestId('hadith_expanded_overlay')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('hadith_close_button'));

    await fireEvent.press(screen.getByTestId('alarms_customizer_toggle'));
    await fireEvent(screen.getByTestId('notification_switch'), 'valueChange', false);
    expect(fakeAlarm.calls).toContain('cancelAllAlarms');
  });
});

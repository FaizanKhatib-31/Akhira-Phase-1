import { act, fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QiblaScreen } from '../screens/QiblaScreen';
import { TasbihScreen } from '../screens/TasbihScreen';
import { createTestServices } from '../services/create-test-services';
import { createFakeQiblaSensor } from '../services/qibla-sensor/fake-qibla-sensor';
import { ServicesProvider } from '../services/services-context';
import { usePrayerStore } from '../store/usePrayerStore';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success' },
}));

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false })),
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false })),
  getCurrentPositionAsync: jest.fn(() => Promise.reject(new Error('no gps in test'))),
  getLastKnownPositionAsync: jest.fn(() => Promise.resolve(null)),
  Accuracy: { Balanced: 3 },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
  multiGet: jest.fn(() => Promise.resolve([])),
  multiSet: jest.fn(() => Promise.resolve()),
}));

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

describe('UI Screen integration with Services fakes', () => {
  it('TasbihScreen increments, decrements, updates rounds of 33, and resets immediately', async () => {
    usePrayerStore.setState({ tasbihCount: 32 });
    const services = createTestServices();
    const { getByTestId } = await render(
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <ServicesProvider services={services}>
          <TasbihScreen />
        </ServicesProvider>
      </SafeAreaProvider>,
    );

    expect(getByTestId('tasbih_count_text').props.children).toBe(32);
    expect(getByTestId('tasbih_rounds_33_count').props.children).toBe(0);

    await fireEvent.press(getByTestId('tasbih_plus_button'));
    expect(getByTestId('tasbih_count_text').props.children).toBe(33);
    expect(getByTestId('tasbih_rounds_33_count').props.children).toBe(1);

    await fireEvent.press(getByTestId('tasbih_minus_button'));
    expect(getByTestId('tasbih_count_text').props.children).toBe(32);

    await fireEvent.press(getByTestId('tasbih_reset_button'));
    expect(getByTestId('tasbih_count_text').props.children).toBe(0);
  });

  it('QiblaScreen subscribes to QiblaSensorPort, aligns at bearing, and cleans up on unmount', async () => {
    const fakeQibla = createFakeQiblaSensor({ hasSensor: true });
    const services = createTestServices({ qiblaSensor: fakeQibla });

    const { getByTestId, getByText, unmount } = await render(
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <ServicesProvider services={services}>
          <QiblaScreen />
        </ServicesProvider>
      </SafeAreaProvider>,
    );

    expect(fakeQibla.listenerCount()).toBe(1);
    expect(getByText('Rotate device to align with Kaaba')).toBeTruthy();

    await act(async () => {
      fakeQibla.emit({
        headingDegrees: 280,
        hasSensor: true,
        needsCalibration: false,
        accuracy: 3,
      });
    });

    expect(getByTestId('qibla_alignment_badge')).toBeTruthy();
    expect(getByText('FACING QIBLA')).toBeTruthy();

    await unmount();
    expect(fakeQibla.listenerCount()).toBe(0);
  });
});

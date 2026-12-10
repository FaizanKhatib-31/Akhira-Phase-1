import { requireOptionalNativeModule } from 'expo';
import { attempt, err } from '../../core/result';
import type {
  CompassReading,
  QiblaSensorFailure,
  QiblaSensorPort,
} from './qibla-sensor-port';

export type NativeCompassReadingPayload = {
  readonly headingDegrees: number;
  readonly hasSensor: boolean;
  readonly needsCalibration: boolean;
  readonly accuracy: number;
};

export type QiblaSensorBinding = {
  hasRequiredSensors(): boolean;
  updateCoordinates(latitude: number, longitude: number, altitudeMeters: number): void;
  addListener(
    eventName: 'onCompassReading',
    listener: (payload: NativeCompassReadingPayload) => void,
  ): { remove(): void };
};

const UNAVAILABLE: QiblaSensorFailure = { kind: 'qibla-sensor-unavailable' };

function readFailed(thrown: unknown): QiblaSensorFailure {
  const code =
    typeof thrown === 'object' &&
    thrown !== null &&
    'code' in thrown &&
    typeof thrown.code === 'string'
      ? thrown.code
      : 'ERR_UNKNOWN';
  return { kind: 'qibla-sensor-failed', code };
}

function toCompassReading(payload: NativeCompassReadingPayload): CompassReading | null {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    typeof payload.headingDegrees !== 'number' ||
    typeof payload.hasSensor !== 'boolean'
  ) {
    return null;
  }
  return {
    headingDegrees: payload.headingDegrees,
    hasSensor: payload.hasSensor,
    needsCalibration: Boolean(payload.needsCalibration),
    accuracy: typeof payload.accuracy === 'number' ? payload.accuracy : 0,
  };
}

export function createNativeQiblaSensorAdapter(
  native: QiblaSensorBinding | null = requireOptionalNativeModule<QiblaSensorBinding>('QiblaSensor'),
): QiblaSensorPort {
  return {
    hasRequiredSensors: () =>
      native === null ? err(UNAVAILABLE) : attempt(() => native.hasRequiredSensors(), readFailed),
    updateCoordinates: (latitude, longitude, altitudeMeters = 0) =>
      native === null
        ? err(UNAVAILABLE)
        : attempt(() => native.updateCoordinates(latitude, longitude, altitudeMeters), readFailed),
    subscribe: (listener) => {
      if (native === null) return () => undefined;
      const subscription = native.addListener('onCompassReading', (payload) => {
        const reading = toCompassReading(payload);
        if (reading !== null) listener(reading);
      });
      return () => {
        subscription.remove();
      };
    },
  };
}

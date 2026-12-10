import { ok } from '../../core/result';
import type { CompassReading, QiblaSensorPort } from './qibla-sensor-port';

export type FakeQiblaSensorOptions = {
  readonly hasSensor?: boolean;
  readonly initialReading?: CompassReading;
};

export type FakeQiblaSensor = QiblaSensorPort & {
  readonly emit: (reading: CompassReading) => void;
  readonly listenerCount: () => number;
  readonly lastCoordinates: () => { latitude: number; longitude: number; altitudeMeters: number } | null;
  readonly calls: readonly string[];
};

export function createFakeQiblaSensor(options: FakeQiblaSensorOptions = {}): FakeQiblaSensor {
  const hasSensor = options.hasSensor ?? true;
  const listeners = new Set<(reading: CompassReading) => void>();
  const calls: string[] = [];
  let coords: { latitude: number; longitude: number; altitudeMeters: number } | null = null;

  return {
    hasRequiredSensors: () => {
      calls.push('hasRequiredSensors');
      return ok(hasSensor);
    },
    updateCoordinates: (latitude, longitude, altitudeMeters = 0) => {
      calls.push('updateCoordinates');
      coords = { latitude, longitude, altitudeMeters };
      return ok(undefined);
    },
    subscribe: (listener) => {
      calls.push('subscribe');
      listeners.add(listener);
      if (options.initialReading) {
        listener(options.initialReading);
      }
      return () => {
        calls.push('unsubscribe');
        listeners.delete(listener);
      };
    },
    emit: (reading) => {
      for (const listener of [...listeners]) {
        listener(reading);
      }
    },
    listenerCount: () => listeners.size,
    lastCoordinates: () => coords,
    calls,
  };
}

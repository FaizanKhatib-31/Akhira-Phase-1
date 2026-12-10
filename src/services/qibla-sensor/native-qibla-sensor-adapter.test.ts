import {
  createNativeQiblaSensorAdapter,
  type NativeCompassReadingPayload,
  type QiblaSensorBinding,
} from './native-qibla-sensor-adapter';
import type { CompassReading } from './qibla-sensor-port';

type NativeStub = QiblaSensorBinding & {
  readonly send: (payload: NativeCompassReadingPayload) => void;
  readonly listenerCount: () => number;
};

function createNativeStub(overrides: Partial<QiblaSensorBinding> = {}): NativeStub {
  const listeners = new Set<(payload: NativeCompassReadingPayload) => void>();
  return {
    hasRequiredSensors: overrides.hasRequiredSensors ?? (() => true),
    updateCoordinates: overrides.updateCoordinates ?? (() => undefined),
    addListener: (_eventName, listener) => {
      listeners.add(listener);
      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
    send: (payload) => {
      for (const l of listeners) l(payload);
    },
    listenerCount: () => listeners.size,
  };
}

function codedError(code: string): Error {
  return Object.assign(new Error('native failure'), { code });
}

describe('createNativeQiblaSensorAdapter', () => {
  it('answers unavailable when the binary lacks QiblaSensor', () => {
    const port = createNativeQiblaSensorAdapter(null);
    expect(port.hasRequiredSensors()).toStrictEqual({
      ok: false,
      error: { kind: 'qibla-sensor-unavailable' },
    });
    expect(port.updateCoordinates(19.076, 72.8777)).toStrictEqual({
      ok: false,
      error: { kind: 'qibla-sensor-unavailable' },
    });
    const unsubscribe = port.subscribe(() => undefined);
    expect(unsubscribe).not.toThrow();
  });

  it('binds lazily and optionally in Jest without throwing', () => {
    expect(() => createNativeQiblaSensorAdapter()).not.toThrow();
    expect(createNativeQiblaSensorAdapter().hasRequiredSensors()).toStrictEqual({
      ok: false,
      error: { kind: 'qibla-sensor-unavailable' },
    });
  });

  it('reads sensor availability and maps native throws to error codes', () => {
    const okPort = createNativeQiblaSensorAdapter(createNativeStub());
    expect(okPort.hasRequiredSensors()).toStrictEqual({ ok: true, value: true });

    const failing = createNativeStub({
      hasRequiredSensors: () => {
        throw codedError('ERR_SENSOR_SERVICE');
      },
    });
    expect(createNativeQiblaSensorAdapter(failing).hasRequiredSensors()).toStrictEqual({
      ok: false,
      error: { kind: 'qibla-sensor-failed', code: 'ERR_SENSOR_SERVICE' },
    });
  });

  it('forwards valid compass readings, drops malformed ones, and removes listener', () => {
    const native = createNativeStub();
    const seen: CompassReading[] = [];
    const unsubscribe = createNativeQiblaSensorAdapter(native).subscribe((r) => seen.push(r));

    native.send({
      headingDegrees: 280.1,
      hasSensor: true,
      needsCalibration: false,
      accuracy: 3,
    });
    // Malformed payload
    native.send({} as NativeCompassReadingPayload);

    expect(seen).toStrictEqual([
      {
        headingDegrees: 280.1,
        hasSensor: true,
        needsCalibration: false,
        accuracy: 3,
      },
    ]);
    expect(native.listenerCount()).toBe(1);
    unsubscribe();
    expect(native.listenerCount()).toBe(0);
  });
});

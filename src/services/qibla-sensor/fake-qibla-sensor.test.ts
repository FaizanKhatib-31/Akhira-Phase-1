import { createFakeQiblaSensor } from './fake-qibla-sensor';
import type { CompassReading } from './qibla-sensor-port';

describe('createFakeQiblaSensor', () => {
  it('reports sensor availability and records coordinates', () => {
    const fake = createFakeQiblaSensor({ hasSensor: true });
    expect(fake.hasRequiredSensors()).toStrictEqual({ ok: true, value: true });
    expect(fake.updateCoordinates(19.076, 72.8777, 10)).toStrictEqual({
      ok: true,
      value: undefined,
    });
    expect(fake.lastCoordinates()).toStrictEqual({
      latitude: 19.076,
      longitude: 72.8777,
      altitudeMeters: 10,
    });
  });

  it('delivers compass readings and removes listeners on unsubscribe', () => {
    const fake = createFakeQiblaSensor();
    const seen: CompassReading[] = [];
    const unsubscribe = fake.subscribe((r) => seen.push(r));
    fake.emit({
      headingDegrees: 280.1,
      hasSensor: true,
      needsCalibration: false,
      accuracy: 3,
    });
    expect(seen).toHaveLength(1);
    expect(fake.listenerCount()).toBe(1);
    unsubscribe();
    fake.emit({
      headingDegrees: 10,
      hasSensor: true,
      needsCalibration: true,
      accuracy: 1,
    });
    expect(seen).toHaveLength(1);
    expect(fake.listenerCount()).toBe(0);
    expect(fake.calls).toStrictEqual(['subscribe', 'unsubscribe']);
  });
});

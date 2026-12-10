import { createFakePrayerAlarm } from './prayer-alarm/fake-prayer-alarm';
import { createFakeQiblaSensor } from './qibla-sensor/fake-qibla-sensor';
import type { Services } from './services-context';

export function createTestServices(overrides: Partial<Services> = {}): Services {
  return {
    qiblaSensor: overrides.qiblaSensor ?? createFakeQiblaSensor(),
    prayerAlarm: overrides.prayerAlarm ?? createFakePrayerAlarm(),
  };
}

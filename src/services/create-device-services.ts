import { createNativePrayerAlarmAdapter } from './prayer-alarm/native-prayer-alarm-adapter';
import { createNativeQiblaSensorAdapter } from './qibla-sensor/native-qibla-sensor-adapter';
import type { Services } from './services-context';

export function createDeviceServices(): Services {
  return {
    qiblaSensor: createNativeQiblaSensorAdapter(),
    prayerAlarm: createNativePrayerAlarmAdapter(),
  };
}

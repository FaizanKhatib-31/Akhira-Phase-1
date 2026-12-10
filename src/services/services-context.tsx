import React, { createContext, useContext } from 'react';
import type { PrayerAlarmPort } from './prayer-alarm/prayer-alarm-port';
import type { QiblaSensorPort } from './qibla-sensor/qibla-sensor-port';

export type Services = {
  readonly qiblaSensor: QiblaSensorPort;
  readonly prayerAlarm: PrayerAlarmPort;
};

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({
  services,
  children,
}: {
  readonly services: Services;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) {
    throw new Error('useServices must be used inside ServicesProvider');
  }
  return services;
}

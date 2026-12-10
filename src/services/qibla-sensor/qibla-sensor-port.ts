import type { Result } from '../../core/result';

export type CompassReading = {
  readonly headingDegrees: number;
  readonly hasSensor: boolean;
  readonly needsCalibration: boolean;
  readonly accuracy: number;
};

export type QiblaSensorFailure =
  | { readonly kind: 'qibla-sensor-unavailable' }
  | { readonly kind: 'qibla-sensor-failed'; readonly code: string };

export type QiblaSensorPort = {
  readonly hasRequiredSensors: () => Result<boolean, QiblaSensorFailure>;
  readonly updateCoordinates: (
    latitude: number,
    longitude: number,
    altitudeMeters?: number,
  ) => Result<void, QiblaSensorFailure>;
  readonly subscribe: (listener: (reading: CompassReading) => void) => () => void;
};

import CoreLocation
import Foundation

struct CompassReadingData {
  let headingDegrees: Double
  let hasSensor: Bool
  let needsCalibration: Bool
  let accuracy: Int
}

final class QiblaSensorSystem: NSObject, CLLocationManagerDelegate {
  private var locationManager: CLLocationManager?
  private var onReading: ((CompassReadingData) -> Void)?
  private var isObserving = false

  private var latitude: Double = 19.076
  private var longitude: Double = 72.8777
  private var altitudeMeters: Double = 0.0

  static func hasRequiredSensors() -> Bool {
    return CLLocationManager.headingAvailable()
  }

  func updateCoordinates(latitude: Double, longitude: Double, altitudeMeters: Double) {
    self.latitude = latitude
    self.longitude = longitude
    self.altitudeMeters = altitudeMeters
  }

  func start(listener: @escaping (CompassReadingData) -> Void) {
    DispatchQueue.main.async { [weak self] in
      guard let self = self else { return }
      self.onReading = listener

      guard CLLocationManager.headingAvailable() else {
        listener(
          CompassReadingData(
            headingDegrees: 0.0,
            hasSensor: false,
            needsCalibration: false,
            accuracy: 0
          )
        )
        return
      }

      if self.locationManager == nil {
        let manager = CLLocationManager()
        manager.delegate = self
        manager.headingFilter = 1.0
        self.locationManager = manager
      }

      self.isObserving = true
      self.locationManager?.startUpdatingHeading()
    }
  }

  func stop() {
    DispatchQueue.main.async { [weak self] in
      guard let self = self else { return }
      self.isObserving = false
      self.locationManager?.stopUpdatingHeading()
      self.onReading = nil
    }
  }

  func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
    guard isObserving, let listener = onReading else { return }

    let rawHeading = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
    let normalized = rawHeading.truncatingRemainder(dividingBy: 360.0)
    let headingDegrees = normalized < 0 ? normalized + 360.0 : normalized

    let headingAcc = newHeading.headingAccuracy
    let needsCalibration = headingAcc < 0 || headingAcc > 25.0
    let accuracyLevel: Int
    if headingAcc < 0 {
      accuracyLevel = 0
    } else if headingAcc <= 15.0 {
      accuracyLevel = 3
    } else if headingAcc <= 30.0 {
      accuracyLevel = 2
    } else {
      accuracyLevel = 1
    }

    listener(
      CompassReadingData(
        headingDegrees: headingDegrees,
        hasSensor: true,
        needsCalibration: needsCalibration,
        accuracy: accuracyLevel
      )
    )
  }

  func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool {
    return false
  }
}

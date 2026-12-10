import ExpoModulesCore

public class QiblaSensorModule: Module {
  private let sensorSystem = QiblaSensorSystem()

  public func definition() -> ModuleDefinition {
    Name("QiblaSensor")

    Events("onCompassReading")

    Function("hasRequiredSensors") { () -> Bool in
      QiblaSensorSystem.hasRequiredSensors()
    }

    Function("updateCoordinates") { (latitude: Double, longitude: Double, altitudeMeters: Double) in
      self.sensorSystem.updateCoordinates(
        latitude: latitude,
        longitude: longitude,
        altitudeMeters: altitudeMeters
      )
    }

    OnStartObserving("onCompassReading") {
      self.sensorSystem.start { [weak self] reading in
        self?.sendEvent("onCompassReading", [
          "headingDegrees": reading.headingDegrees,
          "hasSensor": reading.hasSensor,
          "needsCalibration": reading.needsCalibration,
          "accuracy": reading.accuracy,
        ])
      }
    }

    OnStopObserving("onCompassReading") {
      self.sensorSystem.stop()
    }

    OnDestroy {
      self.sensorSystem.stop()
    }
  }
}

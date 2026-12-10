package expo.modules.qiblasensor

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class QiblaSensorModule : Module() {
  private val sensorSystem = QiblaSensorSystem()

  override fun definition() = ModuleDefinition {
    Name("QiblaSensor")

    Events("onCompassReading")

    Function("hasRequiredSensors") {
      val context = appContext.reactContext ?: return@Function false
      QiblaSensorSystem.hasRequiredSensors(context)
    }

    Function("updateCoordinates") { latitude: Double, longitude: Double, altitudeMeters: Double ->
      sensorSystem.updateCoordinates(latitude, longitude, altitudeMeters)
    }

    OnStartObserving("onCompassReading") {
      val context = appContext.reactContext ?: return@OnStartObserving
      sensorSystem.start(context) { reading ->
        sendEvent(
          "onCompassReading",
          mapOf(
            "headingDegrees" to reading.headingDegrees,
            "hasSensor" to reading.hasSensor,
            "needsCalibration" to reading.needsCalibration,
            "accuracy" to reading.accuracy,
          ),
        )
      }
    }

    OnStopObserving("onCompassReading") {
      sensorSystem.stop()
    }

    OnDestroy {
      sensorSystem.stop()
    }
  }
}

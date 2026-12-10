package expo.modules.qiblasensor

import android.content.Context
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import kotlin.math.PI

data class CompassReadingData(
  val headingDegrees: Double,
  val hasSensor: Boolean,
  val needsCalibration: Boolean,
  val accuracy: Int,
)

class QiblaSensorSystem : SensorEventListener {
  private var sensorManager: SensorManager? = null
  private var listener: ((CompassReadingData) -> Unit)? = null

  private var rotationSensor: Sensor? = null
  private var accelSensor: Sensor? = null
  private var magnetSensor: Sensor? = null

  private val accelReading = FloatArray(3)
  private val magnetReading = FloatArray(3)
  private var hasAccel = false
  private var hasMagnet = false

  private val rotationMatrix = FloatArray(9)
  private val orientationAngles = FloatArray(3)

  private var latitude: Double = 19.076
  private var longitude: Double = 72.8777
  private var altitudeMeters: Double = 0.0
  private var hasCoordinates = false

  private var currentSmoothedAzimuth: Double? = null
  private var lastAccuracy: Int = SensorManager.SENSOR_STATUS_ACCURACY_HIGH

  fun updateCoordinates(latitude: Double, longitude: Double, altitudeMeters: Double) {
    this.latitude = latitude
    this.longitude = longitude
    this.altitudeMeters = altitudeMeters
    this.hasCoordinates = true
  }

  fun start(context: Context, onReading: (CompassReadingData) -> Unit) {
    stop()
    val manager = context.applicationContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    if (manager == null) {
      onReading(CompassReadingData(0.0, false, false, 0))
      return
    }

    val rot = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    val acc = manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    val mag = manager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)

    if (rot == null && (acc == null || mag == null)) {
      onReading(CompassReadingData(0.0, false, false, 0))
      return
    }

    sensorManager = manager
    listener = onReading
    rotationSensor = rot
    accelSensor = acc
    magnetSensor = mag
    hasAccel = false
    hasMagnet = false
    currentSmoothedAzimuth = null

    if (rot != null) {
      manager.registerListener(this, rot, SensorManager.SENSOR_DELAY_UI)
    } else if (acc != null && mag != null) {
      manager.registerListener(this, acc, SensorManager.SENSOR_DELAY_UI)
      manager.registerListener(this, mag, SensorManager.SENSOR_DELAY_UI)
    }
  }

  fun stop() {
    sensorManager?.unregisterListener(this)
    sensorManager = null
    listener = null
    rotationSensor = null
    accelSensor = null
    magnetSensor = null
    hasAccel = false
    hasMagnet = false
  }

  override fun onSensorChanged(event: SensorEvent) {
    val callback = listener ?: return

    var azimuthDeg: Double? = null
    when (event.sensor.type) {
      Sensor.TYPE_ROTATION_VECTOR -> {
        SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)
        SensorManager.getOrientation(rotationMatrix, orientationAngles)
        azimuthDeg = orientationAngles[0] * (180.0 / PI)
      }
      Sensor.TYPE_ACCELEROMETER -> {
        System.arraycopy(event.values, 0, accelReading, 0, 3)
        hasAccel = true
        if (hasMagnet && SensorManager.getRotationMatrix(rotationMatrix, null, accelReading, magnetReading)) {
          SensorManager.getOrientation(rotationMatrix, orientationAngles)
          azimuthDeg = orientationAngles[0] * (180.0 / PI)
        }
      }
      Sensor.TYPE_MAGNETIC_FIELD -> {
        System.arraycopy(event.values, 0, magnetReading, 0, 3)
        hasMagnet = true
        if (hasAccel && SensorManager.getRotationMatrix(rotationMatrix, null, accelReading, magnetReading)) {
          SensorManager.getOrientation(rotationMatrix, orientationAngles)
          azimuthDeg = orientationAngles[0] * (180.0 / PI)
        }
      }
    }

    val rawAzimuth = azimuthDeg ?: return
    val declination = if (hasCoordinates) {
      GeomagneticField(
        latitude.toFloat(),
        longitude.toFloat(),
        altitudeMeters.toFloat(),
        System.currentTimeMillis(),
      ).declination.toDouble()
    } else {
      0.0
    }

    val trueNorth = normalizeAngle(rawAzimuth + declination)
    val prev = currentSmoothedAzimuth
    val smoothed = if (prev == null) {
      trueNorth
    } else {
      val delta = shortestAngleDelta(prev, trueNorth)
      normalizeAngle(prev + delta * 0.18)
    }
    currentSmoothedAzimuth = smoothed

    val needsCalibration =
      lastAccuracy == SensorManager.SENSOR_STATUS_UNRELIABLE ||
        lastAccuracy == SensorManager.SENSOR_STATUS_ACCURACY_LOW

    callback(
      CompassReadingData(
        headingDegrees = smoothed,
        hasSensor = true,
        needsCalibration = needsCalibration,
        accuracy = lastAccuracy,
      ),
    )
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
    lastAccuracy = accuracy
  }

  companion object {
    fun hasRequiredSensors(context: Context): Boolean {
      val manager = context.applicationContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        ?: return false
      val hasRot = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) != null
      val hasAcc = manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null
      val hasMag = manager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) != null
      return hasRot || (hasAcc && hasMag)
    }

    private fun normalizeAngle(angle: Double): Double {
      val mod = angle % 360.0
      return if (mod < 0.0) mod + 360.0 else mod
    }

    private fun shortestAngleDelta(from: Double, to: Double): Double {
      val diff = (((to - from + 540.0) % 360.0 + 360.0) % 360.0) - 180.0
      return if (diff < -180.0) diff + 360.0 else diff
    }
  }
}

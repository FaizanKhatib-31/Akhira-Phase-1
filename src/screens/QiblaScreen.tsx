import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useShallow } from 'zustand/react/shallow';
import {
  cardinalDirection,
  isAlignedWithQibla,
  shortestAngleDelta,
} from '../domain/qiblaCalculator';
import type { CompassReading } from '../services/qibla-sensor/qibla-sensor-port';
import { useServices } from '../services/services-context';
import { usePrayerStore } from '../store/usePrayerStore';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

const DIAL_SIZE = 270;
const CENTER = DIAL_SIZE / 2;
const OUTER_RADIUS = CENTER - 10;

const TICK_LINES = Array.from({ length: 72 }, (_, idx) => {
  const deg = idx * 5;
  const isMajor = deg % 90 === 0;
  const isMid = deg % 30 === 0;
  const tickLength = isMajor ? 14 : isMid ? 9 : 5;
  const rad = ((deg - 90) * Math.PI) / 180;
  const startR = OUTER_RADIUS - 6;
  const endR = startR - tickLength;
  const strokeColor =
    deg === 0
      ? Colors.alertCoral
      : isMajor
        ? Colors.inkPrimary
        : isMid
          ? withAlpha(Colors.inkSecondary, 0.75)
          : withAlpha(Colors.inkSecondary, 0.35);
  return {
    deg,
    sx: CENTER + startR * Math.cos(rad),
    sy: CENTER + startR * Math.sin(rad),
    ex: CENTER + endR * Math.cos(rad),
    ey: CENTER + endR * Math.sin(rad),
    strokeColor,
    strokeWidth: isMajor ? 2.5 : 1.2,
  };
});

const CARDINAL_LABELS: ReadonlyArray<{ label: string; lx: number; ly: number; color: string }> = (
  [
    { label: 'N', deg: 0, color: Colors.alertCoral },
    { label: 'E', deg: 90, color: Colors.inkPrimary },
    { label: 'S', deg: 180, color: Colors.inkPrimary },
    { label: 'W', deg: 270, color: Colors.inkPrimary },
  ] as const
).map((c) => {
  const labelRadius = OUTER_RADIUS - 32;
  const rad = ((c.deg - 90) * Math.PI) / 180;
  return {
    label: c.label,
    lx: CENTER + labelRadius * Math.cos(rad),
    ly: CENTER + labelRadius * Math.sin(rad) + 5,
    color: c.color,
  };
});

const CompassRoseSvg = React.memo(function CompassRoseSvg({
  qiblaBearing,
}: {
  qiblaBearing: number;
}): React.JSX.Element {
  return (
    <Svg width={DIAL_SIZE} height={DIAL_SIZE}>
      {TICK_LINES.map((tick) => (
        <Line
          key={tick.deg}
          x1={tick.sx}
          y1={tick.sy}
          x2={tick.ex}
          y2={tick.ey}
          stroke={tick.strokeColor}
          strokeWidth={tick.strokeWidth}
          strokeLinecap="round"
        />
      ))}

      {CARDINAL_LABELS.map((c) => (
        <SvgText
          key={c.label}
          x={c.lx}
          y={c.ly}
          fill={c.color}
          fontSize={14}
          fontWeight="bold"
          textAnchor="middle"
        >
          {c.label}
        </SvgText>
      ))}

      {/* Qibla Pointer Needle rotated to qiblaBearing relative to True North */}
      <G rotation={qiblaBearing} origin={`${CENTER}, ${CENTER}`}>
        <Line
          x1={CENTER}
          y1={CENTER + 28}
          x2={CENTER}
          y2={CENTER - OUTER_RADIUS + 30}
          stroke={Colors.solarGold}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d={`M ${CENTER} ${CENTER - OUTER_RADIUS + 16} L ${CENTER - 10} ${CENTER - OUTER_RADIUS + 34} L ${CENTER} ${CENTER - OUTER_RADIUS + 29} L ${CENTER + 10} ${CENTER - OUTER_RADIUS + 34} Z`}
          fill={Colors.solarGold}
        />
        <Rect
          x={CENTER - 7}
          y={CENTER - OUTER_RADIUS * 0.52 - 7}
          width={14}
          height={14}
          fill={Colors.kaabaFill}
          stroke={Colors.solarGold}
          strokeWidth={1.6}
        />
        <Line
          x1={CENTER - 7}
          y1={CENTER - OUTER_RADIUS * 0.52 - 7 + 14 * 0.3}
          x2={CENTER + 7}
          y2={CENTER - OUTER_RADIUS * 0.52 - 7 + 14 * 0.3}
          stroke={Colors.solarGold}
          strokeWidth={2}
        />
      </G>
    </Svg>
  );
});

export function QiblaScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { qiblaSensor } = useServices();

  const { qiblaLocation, updateGpsCoordinates } = usePrayerStore(
    useShallow((s) => ({
      qiblaLocation: s.qiblaLocation,
      updateGpsCoordinates: s.updateGpsCoordinates,
    })),
  );

  const [reading, setReading] = useState<CompassReading>(() => {
    const res = qiblaSensor.hasRequiredSensors();
    return {
      headingDegrees: 0,
      hasSensor: res.ok ? res.value : false,
      needsCalibration: false,
      accuracy: 3,
    };
  });

  const wasAlignedRef = useRef(false);
  const continuousHeadingRef = useRef(0);
  const dialRotation = useSharedValue(0);

  const fetchLiveGpsLocation = useCallback(async () => {
    try {
      const currentPerm = await Location.getForegroundPermissionsAsync();
      let granted = currentPerm.granted;
      if (!granted) {
        const requested = await Location.requestForegroundPermissionsAsync();
        granted = requested.granted;
      }
      if (!granted) return;

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      updateGpsCoordinates(position.coords.latitude, position.coords.longitude);
    } catch {
      try {
        const last = await Location.getLastKnownPositionAsync();
        if (last) {
          updateGpsCoordinates(last.coords.latitude, last.coords.longitude);
        }
      } catch {
        // Gracefully remain on selected city fallback
      }
    }
  }, [updateGpsCoordinates]);

  useEffect(() => {
    void fetchLiveGpsLocation();
  }, [fetchLiveGpsLocation]);

  useEffect(() => {
    qiblaSensor.updateCoordinates(qiblaLocation.latitude, qiblaLocation.longitude, 0);
  }, [qiblaSensor, qiblaLocation.latitude, qiblaLocation.longitude]);

  useEffect(() => {
    const unsubscribe = qiblaSensor.subscribe((next) => {
      const currentMod = ((continuousHeadingRef.current % 360) + 360) % 360;
      const delta = shortestAngleDelta(currentMod, next.headingDegrees);
      continuousHeadingRef.current += delta;
      dialRotation.value = withTiming(-continuousHeadingRef.current, { duration: 90 });

      setReading((prev) => {
        if (
          Math.round(prev.headingDegrees) === Math.round(next.headingDegrees) &&
          prev.hasSensor === next.hasSensor &&
          prev.needsCalibration === next.needsCalibration &&
          prev.accuracy === next.accuracy
        ) {
          return prev;
        }
        return next;
      });
    });
    return unsubscribe;
  }, [qiblaSensor, dialRotation]);

  const isAligned =
    reading.hasSensor &&
    isAlignedWithQibla(reading.headingDegrees, qiblaLocation.qiblaBearing, 5);

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  const animatedDialStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${dialRotation.value}deg` }],
  }));

  const bottomPadding = Math.max(insets.bottom, 12) + 104;
  const bearingInt = Math.round(qiblaLocation.qiblaBearing);
  const headingInt = Math.round(reading.headingDegrees);
  const distanceStr = `${Math.round(qiblaLocation.distanceKm).toLocaleString()} km`;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 12) + 12,
            paddingBottom: bottomPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={styles.headerTextCol}>
              <Text style={styles.title}>Qibla</Text>
              <Text style={styles.subtitle}>Direction to the Kaaba in Makkah</Text>
            </View>
            <Pressable
              onPress={() => void fetchLiveGpsLocation()}
              style={styles.gpsRefreshBtn}
              testID="qibla_refresh_gps_button"
              accessibilityRole="button"
              accessibilityLabel="Refresh GPS location"
            >
              <MaterialIcons
                name="my-location"
                size={20}
                color={qiblaLocation.isUsingGps ? Colors.solarGold : Colors.inkPrimary}
              />
            </Pressable>
          </View>

          {/* Active Location Source Chip */}
          <View style={styles.locationCard} testID="qibla_location_source_card">
            <View style={styles.locationLeft}>
              <MaterialIcons
                name={qiblaLocation.isUsingGps ? 'gps-fixed' : 'location-city'}
                size={18}
                color={qiblaLocation.isUsingGps ? Colors.solarGold : Colors.inkSecondary}
              />
              <View style={styles.locationTextCol}>
                <Text style={styles.locationSourceTitle}>
                  {qiblaLocation.isUsingGps
                    ? 'Live GPS'
                    : `City Fallback • ${qiblaLocation.locationLabel}`}
                </Text>
                <Text style={styles.coordsText}>
                  {qiblaLocation.latitude.toFixed(4)}° N, {qiblaLocation.longitude.toFixed(4)}° E
                </Text>
              </View>
            </View>
            {!qiblaLocation.isUsingGps && (
              <Pressable
                onPress={() => void fetchLiveGpsLocation()}
                style={styles.enableGpsBtn}
                testID="qibla_enable_gps_button"
              >
                <Text style={styles.enableGpsText}>Use Live GPS</Text>
              </Pressable>
            )}
          </View>

          {/* Sensor Unavailable or Calibration Warning */}
          {!reading.hasSensor ? (
            <View style={styles.noSensorCard}>
              <View style={styles.warningHeader}>
                <MaterialIcons name="warning-amber" size={20} color={Colors.alertCoral} />
                <Text style={styles.noSensorTitle}>Compass Sensor Unavailable</Text>
              </View>
              <Text style={styles.noSensorBody}>
                This device does not provide a magnetic or rotation sensor. You can still use the calculated Qibla bearing angle shown below.
              </Text>
            </View>
          ) : reading.needsCalibration ? (
            <View style={styles.calibrateCard}>
              <MaterialIcons name="explore" size={20} color={Colors.solarGold} />
              <Text style={styles.calibrateText}>
                Low compass accuracy — move your phone in a figure-8 motion to calibrate.
              </Text>
            </View>
          ) : null}

          {/* Main Qibla Compass Card */}
          <View
            style={[
              styles.compassCard,
              {
                borderWidth: isAligned ? 2 : 1,
                borderColor: isAligned ? Colors.solarGold : Colors.obsidianOutline,
              },
            ]}
            testID="qibla_compass_card"
          >
            <View
              style={[
                styles.alignmentBadge,
                {
                  backgroundColor: isAligned
                    ? Colors.solarGold
                    : Colors.obsidianSurfaceVariant,
                },
              ]}
              testID="qibla_alignment_badge"
            >
              <Text
                style={[
                  styles.alignmentText,
                  {
                    color: isAligned ? Colors.solarGoldDarkInk : Colors.inkSecondary,
                  },
                ]}
              >
                {isAligned ? 'FACING QIBLA' : 'Rotate device to align with Kaaba'}
              </Text>
            </View>

            <View style={styles.dialContainer} testID="qibla_compass_dial">
              {/* Fixed Outer Ring + Top Marker + Center Pivot */}
              <Svg width={DIAL_SIZE} height={DIAL_SIZE} style={StyleSheet.absoluteFill}>
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={OUTER_RADIUS}
                  fill={
                    isAligned
                      ? withAlpha(Colors.solarGold, 0.2)
                      : withAlpha(Colors.obsidianSurfaceVariant, 0.7)
                  }
                  stroke={isAligned ? Colors.solarGold : Colors.obsidianOutline}
                  strokeWidth={isAligned ? 3 : 1.5}
                />
                <Polygon
                  points={`${CENTER},${CENTER - OUTER_RADIUS - 8} ${CENTER - 6},${CENTER - OUTER_RADIUS + 2} ${CENTER + 6},${CENTER - OUTER_RADIUS + 2}`}
                  fill={isAligned ? Colors.solarGold : Colors.inkPrimary}
                />
              </Svg>

              {/* Rotating Compass Rose + Qibla Needle */}
              <Animated.View style={[styles.rotatingLayer, animatedDialStyle]}>
                <CompassRoseSvg qiblaBearing={qiblaLocation.qiblaBearing} />
              </Animated.View>

              {/* Center Pivot Hub */}
              <Svg
                width={DIAL_SIZE}
                height={DIAL_SIZE}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              >
                <Circle cx={CENTER} cy={CENTER} r={9} fill={Colors.obsidianSurface} />
                <Circle cx={CENTER} cy={CENTER} r={5} fill={Colors.solarGold} />
              </Svg>
            </View>
          </View>

          {/* Metric Tiles Row */}
          <View style={styles.metricsRow}>
            <View style={styles.metricTile} testID="qibla_bearing_tile">
              <Text style={styles.metricLabel}>Qibla Bearing</Text>
              <Text style={[styles.metricValue, { color: Colors.solarGold }]}>
                {bearingInt}° {cardinalDirection(qiblaLocation.qiblaBearing)}
              </Text>
            </View>
            <View style={styles.metricTile} testID="qibla_heading_tile">
              <Text style={styles.metricLabel}>Device Heading</Text>
              <Text style={styles.metricValue}>
                {reading.hasSensor
                  ? `${headingInt}° ${cardinalDirection(reading.headingDegrees)}`
                  : '--°'}
              </Text>
            </View>
          </View>

          {/* Distance Tile */}
          <View style={styles.metricTile} testID="qibla_distance_tile">
            <Text style={styles.metricLabel}>Distance to Makkah</Text>
            <Text style={styles.metricValue}>{distanceStr}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.obsidianBackground,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 600,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    color: Colors.inkPrimary,
  },
  subtitle: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  gpsRefreshBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.obsidianSurface,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  locationLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationTextCol: {
    flex: 1,
  },
  locationSourceTitle: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    color: Colors.inkPrimary,
  },
  coordsText: {
    fontFamily: FontFamilies.groteskRegular,
    fontSize: 11,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  enableGpsBtn: {
    backgroundColor: Colors.solarGold,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  enableGpsText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    color: Colors.solarGoldDarkInk,
  },
  noSensorCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: withAlpha(Colors.alertCoral, 0.55),
    padding: 18,
    gap: 8,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noSensorTitle: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    color: Colors.alertCoral,
  },
  noSensorBody: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  calibrateCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: withAlpha(Colors.solarGold, 0.5),
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  calibrateText: {
    flex: 1,
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 12,
    color: Colors.inkPrimary,
  },
  compassCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 30,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 18,
  },
  alignmentBadge: {
    borderRadius: 50,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  alignmentText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  dialContainer: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotatingLayer: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  metricTile: {
    flex: 1,
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
  },
  metricLabel: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  metricValue: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 20,
    color: Colors.inkPrimary,
  },
});

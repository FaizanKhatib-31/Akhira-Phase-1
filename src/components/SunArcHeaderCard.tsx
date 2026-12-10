import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type { SunArcMarker } from '../domain/prayerWindow';
import { usePrayerStore } from '../store/usePrayerStore';
import { Colors, DayPhasePalettes, withAlpha, type DayPhase } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface HeaderMetaSnapshot {
  prayerName: string;
  isBetweenPrayers: boolean;
  startTimeStr: string;
  endTimeStr: string;
  hasCurrentPrayer: boolean;
  phase: DayPhase;
  sunProgressBucket: number;
  markers: readonly SunArcMarker[];
}

function markersMatch(a: readonly SunArcMarker[], b: readonly SunArcMarker[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].label !== b[i].label ||
      a[i].isCurrent !== b[i].isCurrent ||
      a[i].isPassed !== b[i].isPassed ||
      Math.abs(a[i].position - b[i].position) > 0.001
    ) {
      return false;
    }
  }
  return true;
}

function headerMetaEqual(a: HeaderMetaSnapshot, b: HeaderMetaSnapshot): boolean {
  return (
    a.prayerName === b.prayerName &&
    a.isBetweenPrayers === b.isBetweenPrayers &&
    a.startTimeStr === b.startTimeStr &&
    a.endTimeStr === b.endTimeStr &&
    a.hasCurrentPrayer === b.hasCurrentPrayer &&
    a.phase === b.phase &&
    a.sunProgressBucket === b.sunProgressBucket &&
    markersMatch(a.markers, b.markers)
  );
}

const RemainingCountdownText = React.memo(function RemainingCountdownText({
  tintColor,
}: {
  tintColor: string;
}): React.JSX.Element | null {
  const formattedRemaining = usePrayerStore((s) => s.currentPrayer?.formattedRemaining ?? null);
  if (formattedRemaining === null) return null;
  return (
    <Text style={[styles.remainingText, { color: tintColor }]} testID="current_prayer_time_remaining">
      Ends in {formattedRemaining}
    </Text>
  );
});

export const SunArcHeaderCard = React.memo(function SunArcHeaderCard(): React.JSX.Element {
  const prevMetaRef = useRef<HeaderMetaSnapshot | null>(null);
  const meta = usePrayerStore((s) => {
    const next: HeaderMetaSnapshot = {
      prayerName: s.currentPrayer?.name ?? 'Loading...',
      isBetweenPrayers: s.currentPrayer?.isBetweenPrayers ?? false,
      startTimeStr: s.currentPrayer?.startTimeStr ?? '--:--',
      endTimeStr: s.currentPrayer?.endTimeStr ?? '--:--',
      hasCurrentPrayer: s.currentPrayer !== null,
      phase: s.sunArcState.phase,
      sunProgressBucket: Math.round(s.sunArcState.sunProgress * 500) / 500,
      markers: s.sunArcState.markers,
    };
    if (prevMetaRef.current && headerMetaEqual(prevMetaRef.current, next)) {
      return prevMetaRef.current;
    }
    prevMetaRef.current = next;
    return next;
  });

  const palette = DayPhasePalettes[meta.phase];
  const [boxWidth, setBoxWidth] = useState(320);
  const boxHeight = 178;

  const paddingH = 14;
  const availableWidth = Math.max(120, boxWidth - paddingH * 2);
  const maxRadiusByWidth = availableWidth / 2;
  const maxRadiusByHeight = boxHeight - 18;
  const radius = Math.max(48, Math.min(maxRadiusByWidth, maxRadiusByHeight));

  const centerX = boxWidth / 2;
  const horizonY = boxHeight - 10;
  const startX = centerX - radius;
  const endX = centerX + radius;
  const semiCirclePath = `M ${startX} ${horizonY} A ${radius} ${radius} 0 0 1 ${endX} ${horizonY}`;
  const arcLength = Math.PI * radius;

  const clampedTarget = Math.min(0.97, Math.max(0.03, meta.sunProgressBucket));
  const animatedProgress = useSharedValue(clampedTarget);
  const prevTargetRef = useRef(clampedTarget);

  useEffect(() => {
    const delta = Math.abs(clampedTarget - prevTargetRef.current);
    prevTargetRef.current = clampedTarget;
    if (delta > 0.02) {
      animatedProgress.value = withSpring(clampedTarget, {
        damping: 20,
        stiffness: 90,
        mass: 1,
      });
    } else {
      animatedProgress.value = clampedTarget;
    }
  }, [clampedTarget, animatedProgress]);

  const activeArcAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: arcLength * (1 - animatedProgress.value),
  }));

  const glowAnimatedProps = useAnimatedProps(() => {
    const angle = Math.PI * (1 - animatedProgress.value);
    return {
      cx: centerX + radius * Math.cos(angle),
      cy: horizonY - radius * Math.sin(angle),
    };
  });

  const coreAnimatedProps = useAnimatedProps(() => {
    const angle = Math.PI * (1 - animatedProgress.value);
    return {
      cx: centerX + radius * Math.cos(angle),
      cy: horizonY - radius * Math.sin(angle),
    };
  });

  const crescentAnimatedProps = useAnimatedProps(() => {
    const angle = Math.PI * (1 - animatedProgress.value);
    return {
      cx: centerX + radius * Math.cos(angle) + 3,
      cy: horizonY - radius * Math.sin(angle) - 2,
    };
  });

  return (
    <View style={styles.card} testID="current_prayer_card">
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="cardSkyGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={palette.skyGlowTop} stopOpacity="0.55" />
            <Stop offset="50%" stopColor={Colors.obsidianSurface} stopOpacity="0" />
            <Stop offset="100%" stopColor={Colors.obsidianSurface} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#cardSkyGlow)" />
      </Svg>
      <View style={styles.content}>
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: `${palette.badgeTint}29`,
                borderColor: `${palette.badgeTint}73`,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: palette.badgeTint }]}>
              {meta.isBetweenPrayers ? 'BETWEEN PRAYERS' : 'CURRENT NAMAAZ'}
            </Text>
          </View>
        </View>

        <View
          style={styles.arcWrapper}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - boxWidth) > 1) {
              setBoxWidth(w);
            }
          }}
        >
          <Svg
            width={boxWidth}
            height={boxHeight}
            style={StyleSheet.absoluteFill}
            testID="sun_arc_canvas"
          >
            <Defs>
              <LinearGradient id="arcBgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={palette.arcStart} stopOpacity="0.25" />
                <Stop offset="50%" stopColor={palette.arcMid} stopOpacity="0.28" />
                <Stop offset="100%" stopColor={palette.arcEnd} stopOpacity="0.25" />
              </LinearGradient>
              <LinearGradient id="arcActiveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={palette.arcStart} stopOpacity="1" />
                <Stop offset="50%" stopColor={palette.arcMid} stopOpacity="1" />
                <Stop offset="100%" stopColor={palette.arcEnd} stopOpacity="1" />
              </LinearGradient>
              <RadialGradient id="orbGlowGrad" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={palette.orbGlow} stopOpacity="0.65" />
                <Stop offset="55%" stopColor={palette.orbGlow} stopOpacity="0.22" />
                <Stop offset="100%" stopColor={palette.orbGlow} stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Line
              x1={startX - 8}
              y1={horizonY}
              x2={endX + 8}
              y2={horizonY}
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth={1}
              strokeLinecap="round"
            />

            <Path
              d={semiCirclePath}
              stroke="url(#arcBgGrad)"
              strokeWidth={7}
              strokeLinecap="round"
              fill="none"
            />

            <AnimatedPath
              d={semiCirclePath}
              stroke="url(#arcActiveGrad)"
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={[arcLength, arcLength]}
              animatedProps={activeArcAnimatedProps}
              fill="none"
            />

            {meta.markers.map((marker) => {
              const angleRad = Math.PI * (1 - marker.position);
              const mx = centerX + radius * Math.cos(angleRad);
              const my = horizonY - radius * Math.sin(angleRad);
              const dotColor = marker.isCurrent
                ? palette.badgeTint
                : marker.isPassed
                  ? withAlpha(Colors.inkPrimary, 0.9)
                  : withAlpha(Colors.inkSecondary, 0.55);
              return (
                <React.Fragment key={marker.label}>
                  {marker.isCurrent && (
                    <Circle
                      cx={mx}
                      cy={my}
                      r={7}
                      fill={palette.badgeTint}
                      fillOpacity={0.35}
                    />
                  )}
                  <Circle cx={mx} cy={my} r={4.2} fill={Colors.obsidianSurface} />
                  <Circle
                    cx={mx}
                    cy={my}
                    r={marker.isCurrent ? 3 : 2.4}
                    fill={dotColor}
                  />
                </React.Fragment>
              );
            })}

            <AnimatedCircle
              r={22}
              fill="url(#orbGlowGrad)"
              animatedProps={glowAnimatedProps}
            />
            <AnimatedCircle
              r={7.5}
              fill={palette.orbCore}
              animatedProps={coreAnimatedProps}
            />
            {meta.phase === 'ISHA' && (
              <AnimatedCircle
                r={5.5}
                fill={palette.skyGlowTop}
                animatedProps={crescentAnimatedProps}
              />
            )}
          </Svg>

          <View style={styles.centerLabels}>
            <Text style={styles.prayerTitle} testID="current_prayer_name">
              {meta.prayerName}
            </Text>
            {meta.hasCurrentPrayer && (
              <RemainingCountdownText tintColor={palette.badgeTint} />
            )}
          </View>
        </View>

        <View style={styles.timeStrip}>
          <View style={styles.timeCol}>
            <Text style={styles.timeStripLabel}>BEGINS</Text>
            <Text style={styles.timeStripValue} testID="current_prayer_start_time">
              {meta.startTimeStr}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.timeCol}>
            <Text style={styles.timeStripLabel}>ENDS</Text>
            <Text
              style={[styles.timeStripValue, { color: palette.badgeTint }]}
              testID="current_prayer_end_time"
            >
              {meta.endTimeStr}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: withAlpha(Colors.obsidianOutline, 0.65),
    overflow: 'hidden',
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    alignItems: 'center',
  },
  badgeRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  badgePill: {
    borderRadius: 50,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  badgeText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  arcWrapper: {
    width: '100%',
    height: 178,
    marginTop: 6,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  centerLabels: {
    alignItems: 'center',
    paddingBottom: 12,
    gap: 4,
  },
  prayerTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: Colors.inkPrimary,
  },
  remainingText: {
    fontFamily: FontFamilies.groteskMedium,
    fontSize: 14,
  },
  timeStrip: {
    width: '100%',
    marginTop: 14,
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  timeStripLabel: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    letterSpacing: 0.9,
    color: Colors.inkSecondary,
  },
  timeStripValue: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 25,
    letterSpacing: -0.5,
    color: Colors.inkPrimary,
  },
  divider: {
    width: 1,
    height: 42,
    backgroundColor: Colors.obsidianOutline,
  },
});

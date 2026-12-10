import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

function MarqueeMasjidText({
  text,
  testID,
}: {
  readonly text: string;
  readonly testID: string;
}): React.JSX.Element {
  const [containerWidth, setContainerWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const translateX = useSharedValue(0);

  const overflow = Math.max(0, textWidth - containerWidth);

  useEffect(() => {
    translateX.value = 0;
    if (overflow <= 2) return;
    const durationMs = Math.max(2000, Math.round(overflow * 35));
    translateX.value = withDelay(
      1200,
      withRepeat(
        withSequence(
          withTiming(-overflow, { duration: durationMs, easing: Easing.linear }),
          withDelay(1600, withTiming(0, { duration: 400, easing: Easing.out(Easing.quad) })),
          withDelay(800, withTiming(0, { duration: 10 })),
        ),
        -1,
        false,
      ),
    );
  }, [overflow, text, translateX]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      style={styles.marqueeClip}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <Animated.Text
        numberOfLines={1}
        onTextLayout={(e) => {
          const lineWidth = e.nativeEvent.lines[0]?.width ?? 0;
          setTextWidth(lineWidth);
        }}
        style={[styles.jamaatText, animStyle]}
        testID={testID}
      >
        {text}
      </Animated.Text>
    </View>
  );
}

export const PrayerSquareCard = React.memo(function PrayerSquareCard({
  name,
  startTime,
  isCurrentPrayer,
  jamaatTime,
  masjidName,
}: {
  readonly name: string;
  readonly startTime: string;
  readonly isCurrentPrayer: boolean;
  readonly jamaatTime?: string;
  readonly masjidName?: string;
}): React.JSX.Element {
  const cleanedJamaat = (jamaatTime ?? '').trim();
  const cleanedMasjid = (masjidName ?? '').trim();

  return (
    <View
      style={[
        styles.card,
        isCurrentPrayer ? styles.cardActive : styles.cardDefault,
      ]}
      testID={`prayer_square_${name}`}
    >
      <View style={styles.inner}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[
            styles.prayerName,
            { color: isCurrentPrayer ? Colors.solarGold : Colors.inkPrimary },
          ]}
          testID={`prayer_name_${name}`}
        >
          {name}
        </Text>

        <Text
          numberOfLines={1}
          style={styles.prayerTime}
          testID={`prayer_time_${name}`}
        >
          {startTime}
        </Text>

        {cleanedJamaat.length > 0 && (
          <View style={styles.jamaatRow} testID={`prayer_jamaat_${name}`}>
            <Text style={styles.jamaatText} numberOfLines={1}>
              {cleanedMasjid.length > 0 ? `${cleanedJamaat} | ` : cleanedJamaat}
            </Text>
            {cleanedMasjid.length > 0 && (
              <MarqueeMasjidText
                text={`At ${cleanedMasjid}`}
                testID={`prayer_jamaat_masjid_${name}`}
              />
            )}
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
    padding: 14,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardDefault: {
    backgroundColor: Colors.obsidianSurface,
  },
  cardActive: {
    backgroundColor: Colors.activePrayerSurface,
    borderWidth: 2,
    borderColor: Colors.solarGold,
  },
  inner: {
    width: '100%',
    alignItems: 'center',
    gap: 6,
  },
  prayerName: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 32,
    lineHeight: 35,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  prayerTime: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 20,
    color: withAlpha(Colors.inkPrimary, 0.92),
    textAlign: 'center',
  },
  jamaatRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marqueeClip: {
    flexShrink: 1,
    overflow: 'hidden',
  },
  jamaatText: {
    fontFamily: FontFamilies.groteskMedium,
    fontSize: 14,
    color: withAlpha(Colors.inkPrimary, 0.52),
  },
});

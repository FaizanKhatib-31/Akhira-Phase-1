import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useShallow } from 'zustand/react/shallow';
import { usePrayerStore } from '../store/usePrayerStore';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

export function TasbihScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { count, increment, decrement, reset } = usePrayerStore(
    useShallow((s) => ({
      count: s.tasbihCount,
      increment: s.incrementTasbih,
      decrement: s.decrementTasbih,
      reset: s.resetTasbih,
    })),
  );

  const mod = count % 33;
  const ringProgress = count === 0 ? 0 : mod === 0 ? 1 : mod / 33;
  const roundsOf33 = Math.floor(count / 33);

  const ringSize = 210;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringProgress);

  const countFontSize = count >= 10000 ? 44 : count >= 1000 ? 52 : 64;
  const bottomPadding = Math.max(insets.bottom, 12) + 104;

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
          <View style={styles.header}>
            <Text style={styles.title}>Tasbih</Text>
            <Text style={styles.subtitle}>Count your daily duas & dhikr</Text>
          </View>

          <View style={styles.heroCard} testID="tasbih_counter_card">
            <View style={styles.duasBadge}>
              <Text style={styles.duasBadgeText}>DUAS READ</Text>
            </View>

            <View style={styles.ringWrapper}>
              <Svg width={ringSize} height={ringSize}>
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={withAlpha(Colors.obsidianOutline, 0.6)}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {ringProgress > 0 && (
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    stroke={Colors.solarGold}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    rotation={-90}
                    origin={`${ringSize / 2}, ${ringSize / 2}`}
                    fill="none"
                  />
                )}
              </Svg>

              <Text
                style={[styles.countText, { fontSize: countFontSize }]}
                testID="tasbih_count_text"
              >
                {count}
              </Text>
            </View>

            <View style={styles.roundsBadge} testID="tasbih_rounds_33_badge">
              <Text style={styles.roundsLabel}>Rounds of 33</Text>
              <Text style={styles.roundsValue} testID="tasbih_rounds_33_count">
                {roundsOf33}
              </Text>
            </View>
          </View>

          <View style={styles.controlsCard}>
            <View style={styles.plusMinusRow}>
              <Pressable
                disabled={count === 0}
                onPress={() => {
                  if (count > 0) {
                    void Haptics.selectionAsync();
                    decrement();
                  }
                }}
                style={[
                  styles.minusBtn,
                  count === 0 && styles.minusBtnDisabled,
                ]}
                testID="tasbih_minus_button"
                accessibilityRole="button"
                accessibilityLabel="Subtract one dua"
              >
                <MaterialIcons
                  name="remove"
                  size={32}
                  color={count > 0 ? Colors.inkPrimary : withAlpha(Colors.inkSecondary, 0.35)}
                />
              </Pressable>

              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  increment();
                }}
                style={styles.plusBtn}
                testID="tasbih_plus_button"
                accessibilityRole="button"
                accessibilityLabel="Add one dua"
              >
                <MaterialIcons name="add" size={48} color={Colors.solarGoldDarkInk} />
              </Pressable>
            </View>

            <Pressable
              disabled={count === 0}
              onPress={() => {
                if (count > 0) {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  reset();
                }
              }}
              style={[
                styles.resetBtn,
                {
                  borderColor:
                    count > 0 ? withAlpha(Colors.solarGold, 0.55) : Colors.obsidianOutline,
                },
              ]}
              testID="tasbih_reset_button"
              accessibilityRole="button"
              accessibilityLabel="Reset"
            >
              <MaterialIcons
                name="refresh"
                size={18}
                color={count > 0 ? Colors.solarGold : withAlpha(Colors.inkSecondary, 0.4)}
              />
              <Text
                style={[
                  styles.resetText,
                  {
                    color: count > 0 ? Colors.solarGold : withAlpha(Colors.inkSecondary, 0.4),
                  },
                ]}
              >
                Reset
              </Text>
            </Pressable>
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
    gap: 18,
  },
  header: {
    paddingHorizontal: 4,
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
  heroCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: withAlpha(Colors.obsidianOutline, 0.65),
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  duasBadge: {
    backgroundColor: withAlpha(Colors.solarGold, 0.16),
    borderWidth: 1,
    borderColor: withAlpha(Colors.solarGold, 0.45),
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  duasBadgeText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    letterSpacing: 1.1,
    color: Colors.solarGold,
  },
  ringWrapper: {
    width: 210,
    height: 210,
    marginTop: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    position: 'absolute',
    fontFamily: FontFamilies.groteskBold,
    color: Colors.inkPrimary,
  },
  roundsBadge: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderColor: withAlpha(Colors.obsidianOutline, 0.7),
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  roundsLabel: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  roundsValue: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 20,
    color: Colors.solarGold,
  },
  controlsCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 20,
  },
  plusMinusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  minusBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.obsidianSurfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusBtnDisabled: {
    backgroundColor: withAlpha(Colors.obsidianSurfaceVariant, 0.4),
  },
  plusBtn: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: Colors.solarGold,
    borderWidth: 4,
    borderColor: withAlpha(Colors.solarGold, 0.28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 14,
  },
});

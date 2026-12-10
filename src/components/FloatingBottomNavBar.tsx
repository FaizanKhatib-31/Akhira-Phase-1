import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

export type AppTab = 'Salat' | 'Tasbih' | 'Qibla';

type TabMeta = {
  readonly routeName: AppTab;
  readonly label: string;
  readonly iconName: React.ComponentProps<typeof MaterialIcons>['name'];
  readonly testID: string;
};

const TABS: readonly TabMeta[] = [
  { routeName: 'Salat', label: 'Salat', iconName: 'mosque', testID: 'nav_tab_salat' },
  { routeName: 'Tasbih', label: 'Tasbih', iconName: 'touch-app', testID: 'nav_tab_tasbih' },
  { routeName: 'Qibla', label: 'Qibla', iconName: 'explore', testID: 'nav_tab_qibla' },
];

export function FloatingBottomNavBar({
  activeTab,
  onSelectTab,
}: {
  readonly activeTab: AppTab;
  readonly onSelectTab: (tab: AppTab) => void;
}): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const [dockSize, setDockSize] = useState({ width: 0, height: 0 });

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View
        style={styles.dock}
        testID="floating_bottom_nav_bar"
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (Math.abs(width - dockSize.width) > 0.5 || Math.abs(height - dockSize.height) > 0.5) {
            setDockSize({ width, height });
          }
        }}
      >
        {dockSize.width > 2 && dockSize.height > 2 && (
          <Svg
            width={dockSize.width}
            height={dockSize.height}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="navDockBg" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#252834" stopOpacity="0.95" />
                <Stop offset="100%" stopColor={Colors.obsidianNavDock} stopOpacity="0.96" />
              </LinearGradient>
              <LinearGradient id="navDockBorder" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={Colors.solarGold} stopOpacity="0.28" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.16" />
                <Stop offset="100%" stopColor={Colors.compassCyanTint} stopOpacity="0.38" />
              </LinearGradient>
            </Defs>
            <Rect
              x={0}
              y={0}
              width={dockSize.width}
              height={dockSize.height}
              rx={34}
              ry={34}
              fill="url(#navDockBg)"
            />
            <Rect
              x={0.75}
              y={0.75}
              width={dockSize.width - 1.5}
              height={dockSize.height - 1.5}
              rx={33.25}
              ry={33.25}
              fill="none"
              stroke="url(#navDockBorder)"
              strokeWidth={1.25}
            />
          </Svg>
        )}
        <View style={styles.dockInner}>
          {TABS.map((item) => {
            const isSelected = activeTab === item.routeName;
            const color = isSelected ? Colors.solarGold : Colors.inkTertiary;
            return (
              <Pressable
                key={item.routeName}
                onPress={() => onSelectTab(item.routeName)}
                style={styles.tabButton}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={item.label}
                testID={item.testID}
              >
                <MaterialIcons name={item.iconName} size={23} color={color} />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color,
                      fontFamily: isSelected
                        ? FontFamilies.jakartaBold
                        : FontFamilies.jakartaMedium,
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 8,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: withAlpha(Colors.obsidianNavDock, 0.96),
    borderRadius: 34,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.55,
        shadowRadius: 18,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  dockInner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tabButton: {
    flex: 1,
    height: 52,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
  },
});

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CalculationMethodOption } from '../domain/prayerWindow';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

export function CalculationMethodOverlay({
  visible,
  selectedMethodId,
  methods,
  onSelectMethod,
  onDismiss,
}: {
  readonly visible: boolean;
  readonly selectedMethodId: number;
  readonly methods: readonly CalculationMethodOption[];
  readonly onSelectMethod: (id: number) => void;
  readonly onDismiss: () => void;
}): React.JSX.Element {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      <Pressable
        style={styles.scrim}
        onPress={onDismiss}
        testID="calculation_method_overlay"
      >
        <Pressable style={styles.card} onPress={() => undefined}>
          <View style={styles.headerRow}>
            <View style={styles.titleCol}>
              <Text style={styles.title}>Calculation Method</Text>
              <Text style={styles.subtitle}>Choose your preferred timing source</Text>
            </View>
            <Pressable
              onPress={onDismiss}
              style={styles.closeBtn}
              testID="calc_method_close_button"
              accessibilityRole="button"
              accessibilityLabel="Close calculation methods"
            >
              <MaterialIcons name="close" size={20} color={Colors.inkPrimary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {methods.map((method) => {
              const isSelected = method.id === selectedMethodId;
              return (
                <Pressable
                  key={method.id}
                  onPress={() => {
                    onSelectMethod(method.id);
                    onDismiss();
                  }}
                  style={[
                    styles.methodRow,
                    isSelected ? styles.methodRowSelected : styles.methodRowDefault,
                  ]}
                  testID={`calc_method_option_${method.id}`}
                >
                  <View style={styles.methodInfo}>
                    <Text
                      style={[
                        styles.methodName,
                        {
                          color: isSelected ? Colors.solarGold : Colors.inkPrimary,
                          fontFamily: isSelected
                            ? FontFamilies.jakartaBold
                            : FontFamilies.jakartaMedium,
                        },
                      ]}
                    >
                      {method.name}
                    </Text>
                    {method.id === 99 && (
                      <Text
                        style={[
                          styles.methodSub,
                          {
                            color: isSelected
                              ? withAlpha(Colors.solarGold, 0.85)
                              : Colors.inkSecondary,
                          },
                        ]}
                      >
                        islamicfinder.org/world/india/ (Mumbai timings)
                      </Text>
                    )}
                  </View>
                  {isSelected && (
                    <MaterialIcons
                      name="check-circle"
                      size={20}
                      color={Colors.solarGold}
                    />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.74)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    maxHeight: 580,
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    padding: 22,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleCol: {
    flex: 1,
    paddingRight: 10,
  },
  title: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 20,
    color: Colors.inkPrimary,
  },
  subtitle: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.obsidianSurfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listScroll: {
    flexGrow: 0,
  },
  listContent: {
    gap: 10,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  methodRowDefault: {
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderColor: withAlpha(Colors.obsidianOutline, 0.5),
  },
  methodRowSelected: {
    backgroundColor: Colors.activePrayerSurface,
    borderWidth: 1.5,
    borderColor: Colors.solarGold,
  },
  methodInfo: {
    flex: 1,
    paddingRight: 10,
  },
  methodName: {
    fontSize: 15,
  },
  methodSub: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 11,
    marginTop: 2,
  },
});

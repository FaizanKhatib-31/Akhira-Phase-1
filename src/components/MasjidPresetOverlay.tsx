import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { MasjidPreset } from '../data/masjidPresetRepository';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

export const LocalMasjidSquareCard = React.memo(function LocalMasjidSquareCard({
  selectedPreset,
  onPress,
}: {
  readonly selectedPreset: MasjidPreset | null;
  readonly onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={styles.squareCard}
      testID="local_masjid_preset_square"
      accessibilityRole="button"
      accessibilityLabel="Local Masjid Presets"
    >
      <View style={styles.squareTopRow}>
        <MaterialIcons name="mosque" size={16} color={Colors.solarGold} />
        <Text style={styles.squareLabel}>MASJID</Text>
      </View>

      <View style={styles.squareMiddle}>
        <Text
          numberOfLines={2}
          ellipsizeMode="tail"
          style={[
            styles.squareTitle,
            { color: selectedPreset ? Colors.inkPrimary : Colors.solarGold },
          ]}
          testID="local_masjid_preset_name"
        >
          {selectedPreset?.name ?? 'Add Masjid'}
        </Text>
      </View>

      <Text numberOfLines={1} style={styles.squareFooter}>
        {selectedPreset ? 'Tap to switch' : 'Tap to add times'}
      </Text>
    </Pressable>
  );
});

type PickerTarget = {
  readonly prayerName: string;
  readonly initialHour: number;
  readonly initialMinute: number;
  readonly onConfirm: (formatted: string) => void;
};

function parseTimeOrFallback(
  raw: string,
  fallbackHour: number,
  fallbackMinute: number,
): readonly [number, number] {
  const match = /(\d{1,2}):(\d{2})\s*([AP]M)?/i.exec(raw.trim());
  if (!match) return [fallbackHour, fallbackMinute];
  let h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return [fallbackHour, fallbackMinute];
  const ampm = match[3]?.toUpperCase();
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return [Math.min(23, Math.max(0, h)), Math.min(59, Math.max(0, m))];
}

function formatTime12h(hour24: number, minute: number): string {
  const amPm = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
  return `${hour12}:${String(minute).padStart(2, '0')} ${amPm}`;
}

function generatePresetId(): string {
  return `masjid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function MasjidPresetManagerOverlay({
  visible,
  presets,
  selectedPresetId,
  onSelectPreset,
  onSavePreset,
  onDeletePreset,
  onDismiss,
}: {
  readonly visible: boolean;
  readonly presets: readonly MasjidPreset[];
  readonly selectedPresetId: string | null;
  readonly onSelectPreset: (id: string | null) => void;
  readonly onSavePreset: (preset: MasjidPreset) => void;
  readonly onDeletePreset: (id: string) => void;
  readonly onDismiss: () => void;
}): React.JSX.Element {
  const [editingPreset, setEditingPreset] = useState<MasjidPreset | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  useEffect(() => {
    if (!visible) {
      setEditingPreset(null);
      setIsCreatingNew(false);
    }
  }, [visible]);

  const inEditor = isCreatingNew || editingPreset !== null;

  const handleRequestClose = () => {
    if (inEditor) {
      setEditingPreset(null);
      setIsCreatingNew(false);
    } else {
      onDismiss();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleRequestClose}
      statusBarTranslucent
    >
      <Pressable
        style={styles.scrim}
        onPress={() => {
          setEditingPreset(null);
          setIsCreatingNew(false);
          onDismiss();
        }}
        testID="masjid_preset_overlay"
      >
        <Pressable style={styles.overlayCard} onPress={() => undefined}>
          {inEditor ? (
            <PresetEditorContent
              initialPreset={editingPreset}
              onBack={() => {
                setEditingPreset(null);
                setIsCreatingNew(false);
              }}
              onSave={(saved) => {
                onSavePreset(saved);
                setEditingPreset(null);
                setIsCreatingNew(false);
                onDismiss();
              }}
            />
          ) : (
            <PresetListContent
              presets={presets}
              selectedPresetId={selectedPresetId}
              onSelectPreset={(id) => {
                onSelectPreset(id);
                onDismiss();
              }}
              onCreateNew={() => setIsCreatingNew(true)}
              onEditPreset={(preset) => setEditingPreset(preset)}
              onDeletePreset={onDeletePreset}
              onDismiss={onDismiss}
            />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PresetListContent({
  presets,
  selectedPresetId,
  onSelectPreset,
  onCreateNew,
  onEditPreset,
  onDeletePreset,
  onDismiss,
}: {
  readonly presets: readonly MasjidPreset[];
  readonly selectedPresetId: string | null;
  readonly onSelectPreset: (id: string | null) => void;
  readonly onCreateNew: () => void;
  readonly onEditPreset: (preset: MasjidPreset) => void;
  readonly onDeletePreset: (id: string) => void;
  readonly onDismiss: () => void;
}): React.JSX.Element {
  return (
    <View style={styles.overlayInner}>
      <View style={styles.overlayHeader}>
        <View style={styles.headerTextCol}>
          <Text style={styles.overlayTitle}>Local Masjid Presets</Text>
          <Text style={styles.overlaySubtitle}>
            Select or create saved Jama'at timings
          </Text>
        </View>
        <Pressable
          onPress={onDismiss}
          style={styles.roundIconBtn}
          testID="masjid_overlay_close_button"
          accessibilityRole="button"
          accessibilityLabel="Close masjid presets"
        >
          <MaterialIcons name="close" size={20} color={Colors.inkPrimary} />
        </Pressable>
      </View>

      {presets.length === 0 ? (
        <View style={styles.emptyBox}>
          <MaterialIcons name="mosque" size={32} color={Colors.solarGold} />
          <Text style={styles.emptyTitle}>No Masjid Presets Yet</Text>
          <Text style={styles.emptyBody}>
            Create a preset to save your local masjid's Jama'at timings and switch anytime.
          </Text>
        </View>
      ) : (
        <View style={styles.flashListContainer}>
          <FlashList
            data={[...presets]}
            keyExtractor={(item) => item.id}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            renderItem={({ item: preset }) => {
              const isSelected = preset.id === selectedPresetId;
              const summaryParts = [
                preset.fajrJamaat.trim() ? `F ${preset.fajrJamaat.trim()}` : null,
                preset.dhuhrJamaat.trim() ? `D ${preset.dhuhrJamaat.trim()}` : null,
                preset.asrJamaat.trim() ? `A ${preset.asrJamaat.trim()}` : null,
                preset.maghribJamaat.trim() ? `M ${preset.maghribJamaat.trim()}` : null,
                preset.ishaJamaat.trim() ? `I ${preset.ishaJamaat.trim()}` : null,
              ].filter((v): v is string => v !== null);
              const summary = summaryParts.join(' • ');

              return (
                <Pressable
                  onPress={() => onSelectPreset(preset.id)}
                  style={[
                    styles.presetRow,
                    isSelected ? styles.presetRowSelected : styles.presetRowDefault,
                  ]}
                  testID={`masjid_preset_item_${preset.id}`}
                >
                  {isSelected && (
                    <MaterialIcons
                      name="check-circle"
                      size={20}
                      color={Colors.solarGold}
                      style={styles.checkIcon}
                    />
                  )}
                  <View style={styles.presetInfo}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.presetName,
                        { color: isSelected ? Colors.solarGold : Colors.inkPrimary },
                      ]}
                    >
                      {preset.name}
                    </Text>
                    {summary.length > 0 && (
                      <Text numberOfLines={2} style={styles.presetSummary}>
                        {summary}
                      </Text>
                    )}
                  </View>

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onEditPreset(preset);
                    }}
                    style={styles.actionBtn}
                    testID={`edit_masjid_preset_${preset.id}`}
                    accessibilityLabel="Edit preset"
                  >
                    <MaterialIcons name="edit" size={18} color={Colors.inkSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onDeletePreset(preset.id);
                    }}
                    style={styles.actionBtn}
                    testID={`delete_masjid_preset_${preset.id}`}
                    accessibilityLabel="Delete preset"
                  >
                    <MaterialIcons
                      name="delete-outline"
                      size={18}
                      color={withAlpha(Colors.alertCoral, 0.85)}
                    />
                  </Pressable>
                </Pressable>
              );
            }}
          />
        </View>
      )}

      {selectedPresetId !== null && presets.length > 0 && (
        <Pressable
          onPress={() => onSelectPreset(null)}
          style={styles.clearSelectedBtn}
          testID="clear_selected_masjid_button"
        >
          <Text style={styles.clearSelectedText}>None (Hide Jama'at Times)</Text>
        </Pressable>
      )}

      <Pressable
        onPress={onCreateNew}
        style={styles.primaryBtn}
        testID="create_masjid_preset_button"
      >
        <MaterialIcons name="add" size={20} color={Colors.solarGoldDarkInk} />
        <Text style={styles.primaryBtnText}>Create New Preset</Text>
      </Pressable>
    </View>
  );
}

function PresetEditorContent({
  initialPreset,
  onBack,
  onSave,
}: {
  readonly initialPreset: MasjidPreset | null;
  readonly onBack: () => void;
  readonly onSave: (preset: MasjidPreset) => void;
}): React.JSX.Element {
  const [name, setName] = useState(initialPreset?.name ?? '');
  const [fajr, setFajr] = useState(initialPreset?.fajrJamaat ?? '');
  const [dhuhr, setDhuhr] = useState(initialPreset?.dhuhrJamaat ?? '');
  const [asr, setAsr] = useState(initialPreset?.asrJamaat ?? '');
  const [maghrib, setMaghrib] = useState(initialPreset?.maghribJamaat ?? '');
  const [isha, setIsha] = useState(initialPreset?.ishaJamaat ?? '');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);

  const canSave = name.trim().length > 0;

  return (
    <View style={styles.overlayInner}>
      {pickerTarget && (
        <JamaatTimePickerDialog
          prayerName={pickerTarget.prayerName}
          initialHour={pickerTarget.initialHour}
          initialMinute={pickerTarget.initialMinute}
          onDismiss={() => setPickerTarget(null)}
          onConfirm={(formatted) => {
            pickerTarget.onConfirm(formatted);
            setPickerTarget(null);
          }}
        />
      )}

      <View style={styles.editorHeader}>
        <Pressable
          onPress={onBack}
          style={styles.roundIconBtn}
          testID="masjid_editor_back_button"
          accessibilityLabel="Navigate back"
        >
          <MaterialIcons name="arrow-back" size={20} color={Colors.inkPrimary} />
        </Pressable>
        <Text style={styles.overlayTitle}>
          {initialPreset ? 'Edit Masjid Preset' : 'New Masjid Preset'}
        </Text>
      </View>

      <ScrollView
        style={styles.editorScroll}
        contentContainerStyle={styles.editorScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.fieldLabel}>Masjid / Preset Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g., Masjid Al-Noor"
          placeholderTextColor={withAlpha(Colors.inkSecondary, 0.55)}
          style={styles.textInput}
          testID="masjid_name_input"
        />

        <Text style={styles.sectionHint}>Jama'at Timings (tap to set time)</Text>

        <JamaatTimePickerRow
          prayerName="Fajr"
          value={fajr}
          onPick={() => {
            const [h, m] = parseTimeOrFallback(fajr, 5, 30);
            setPickerTarget({ prayerName: 'Fajr', initialHour: h, initialMinute: m, onConfirm: setFajr });
          }}
          onClear={() => setFajr('')}
        />
        <JamaatTimePickerRow
          prayerName="Dhuhr"
          value={dhuhr}
          onPick={() => {
            const [h, m] = parseTimeOrFallback(dhuhr, 13, 15);
            setPickerTarget({ prayerName: 'Dhuhr', initialHour: h, initialMinute: m, onConfirm: setDhuhr });
          }}
          onClear={() => setDhuhr('')}
        />
        <JamaatTimePickerRow
          prayerName="Asr"
          value={asr}
          onPick={() => {
            const [h, m] = parseTimeOrFallback(asr, 17, 0);
            setPickerTarget({ prayerName: 'Asr', initialHour: h, initialMinute: m, onConfirm: setAsr });
          }}
          onClear={() => setAsr('')}
        />
        <JamaatTimePickerRow
          prayerName="Maghrib"
          value={maghrib}
          onPick={() => {
            const [h, m] = parseTimeOrFallback(maghrib, 18, 45);
            setPickerTarget({ prayerName: 'Maghrib', initialHour: h, initialMinute: m, onConfirm: setMaghrib });
          }}
          onClear={() => setMaghrib('')}
        />
        <JamaatTimePickerRow
          prayerName="Isha"
          value={isha}
          onPick={() => {
            const [h, m] = parseTimeOrFallback(isha, 20, 30);
            setPickerTarget({ prayerName: 'Isha', initialHour: h, initialMinute: m, onConfirm: setIsha });
          }}
          onClear={() => setIsha('')}
        />
      </ScrollView>

      <Pressable
        disabled={!canSave}
        onPress={() =>
          onSave({
            id: initialPreset?.id ?? generatePresetId(),
            name: name.trim(),
            fajrJamaat: fajr.trim(),
            dhuhrJamaat: dhuhr.trim(),
            asrJamaat: asr.trim(),
            maghribJamaat: maghrib.trim(),
            ishaJamaat: isha.trim(),
          })
        }
        style={[
          styles.primaryBtn,
          !canSave && styles.primaryBtnDisabled,
        ]}
        testID="save_masjid_preset_button"
      >
        <Text
          style={[
            styles.primaryBtnText,
            !canSave && { color: withAlpha(Colors.inkSecondary, 0.5) },
          ]}
        >
          Save & Select Preset
        </Text>
      </Pressable>
    </View>
  );
}

function JamaatTimePickerRow({
  prayerName,
  value,
  onPick,
  onClear,
}: {
  readonly prayerName: string;
  readonly value: string;
  readonly onPick: () => void;
  readonly onClear: () => void;
}): React.JSX.Element {
  const hasValue = value.trim().length > 0;

  return (
    <Pressable
      onPress={onPick}
      style={[
        styles.jamaatRow,
        {
          borderColor: hasValue
            ? withAlpha(Colors.solarGold, 0.45)
            : Colors.obsidianOutline,
        },
      ]}
      testID={`jamaat_picker_row_${prayerName}`}
    >
      <View style={styles.jamaatRowText}>
        <Text style={styles.jamaatPrayerLabel}>{prayerName} Jama'at</Text>
        <Text
          style={[
            styles.jamaatTimeVal,
            {
              color: hasValue ? Colors.inkPrimary : withAlpha(Colors.inkSecondary, 0.55),
              fontFamily: hasValue
                ? FontFamilies.groteskBold
                : FontFamilies.groteskMedium,
            },
          ]}
        >
          {hasValue ? value : 'Not set'}
        </Text>
      </View>

      <View style={styles.jamaatRowActions}>
        {hasValue && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onClear();
            }}
            style={styles.clearTimeBtn}
            testID={`clear_jamaat_time_${prayerName}`}
            accessibilityLabel="Clear time"
          >
            <MaterialIcons name="close" size={18} color={Colors.inkSecondary} />
          </Pressable>
        )}
        <View style={styles.clockBadge}>
          <MaterialIcons name="access-time" size={20} color={Colors.solarGold} />
        </View>
      </View>
    </Pressable>
  );
}

function JamaatTimePickerDialog({
  prayerName,
  initialHour,
  initialMinute,
  onDismiss,
  onConfirm,
}: {
  readonly prayerName: string;
  readonly initialHour: number;
  readonly initialMinute: number;
  readonly onDismiss: () => void;
  readonly onConfirm: (formatted: string) => void;
}): React.JSX.Element {
  const [useClockDial, setUseClockDial] = useState(false);
  const [isPm, setIsPm] = useState(initialHour >= 12);
  const initialH12 = initialHour === 0 ? 12 : initialHour > 12 ? initialHour - 12 : initialHour;
  const [hour12Text, setHour12Text] = useState(String(initialH12));
  const [minuteText, setMinuteText] = useState(String(initialMinute).padStart(2, '0'));
  const [clockStep, setClockStep] = useState<'hour' | 'minute'>('hour');

  const parsedHour12 = Math.min(12, Math.max(1, Number.parseInt(hour12Text, 10) || initialH12));
  const parsedMinute = Math.min(59, Math.max(0, Number.parseInt(minuteText, 10) || 0));

  const confirm = () => {
    let h24 = parsedHour12 % 12;
    if (isPm) h24 += 12;
    onConfirm(formatTime12h(h24, parsedMinute));
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      <Pressable style={styles.scrim} onPress={onDismiss} testID="jamaat_time_picker_dialog">
        <Pressable style={styles.pickerCard} onPress={() => undefined}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>{prayerName} Jama'at Time</Text>
            <Pressable
              onPress={() => setUseClockDial((v) => !v)}
              style={styles.roundIconBtn}
              testID="time_picker_mode_toggle"
              accessibilityLabel={useClockDial ? 'Switch to numeric input' : 'Switch to clock dial'}
            >
              <MaterialIcons
                name={useClockDial ? 'keyboard' : 'schedule'}
                size={20}
                color={Colors.solarGold}
              />
            </Pressable>
          </View>

          {useClockDial ? (
            <View style={styles.clockPanel}>
              <View style={styles.clockReadoutRow}>
                <Pressable
                  onPress={() => setClockStep('hour')}
                  style={[
                    styles.clockUnitPill,
                    clockStep === 'hour' && styles.clockUnitPillActive,
                  ]}
                >
                  <Text style={styles.clockUnitText}>
                    {String(parsedHour12).padStart(2, '0')}
                  </Text>
                </Pressable>
                <Text style={styles.colon}>:</Text>
                <Pressable
                  onPress={() => setClockStep('minute')}
                  style={[
                    styles.clockUnitPill,
                    clockStep === 'minute' && styles.clockUnitPillActive,
                  ]}
                >
                  <Text style={styles.clockUnitText}>
                    {String(parsedMinute).padStart(2, '0')}
                  </Text>
                </Pressable>
                <View style={styles.ampmCol}>
                  <Pressable
                    onPress={() => setIsPm(false)}
                    style={[styles.ampmBtn, !isPm && styles.ampmBtnActive]}
                  >
                    <Text style={[styles.ampmText, !isPm && styles.ampmTextActive]}>AM</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setIsPm(true)}
                    style={[styles.ampmBtn, isPm && styles.ampmBtnActive]}
                  >
                    <Text style={[styles.ampmText, isPm && styles.ampmTextActive]}>PM</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.dialGrid}>
                {clockStep === 'hour'
                  ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => {
                      const active = parsedHour12 === h;
                      return (
                        <Pressable
                          key={h}
                          onPress={() => {
                            setHour12Text(String(h));
                            setClockStep('minute');
                          }}
                          style={[styles.dialChip, active && styles.dialChipActive]}
                        >
                          <Text style={[styles.dialChipText, active && styles.dialChipTextActive]}>
                            {h}
                          </Text>
                        </Pressable>
                      );
                    })
                  : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => {
                      const active = parsedMinute === m;
                      return (
                        <Pressable
                          key={m}
                          onPress={() => setMinuteText(String(m).padStart(2, '0'))}
                          style={[styles.dialChip, active && styles.dialChipActive]}
                        >
                          <Text style={[styles.dialChipText, active && styles.dialChipTextActive]}>
                            {String(m).padStart(2, '0')}
                          </Text>
                        </Pressable>
                      );
                    })}
              </View>
            </View>
          ) : (
            <View style={styles.numericRow}>
              <TextInput
                value={hour12Text}
                onChangeText={(txt) => setHour12Text(txt.replace(/\D/g, '').slice(0, 2))}
                keyboardType="number-pad"
                maxLength={2}
                style={styles.numericBox}
                testID="time_picker_hour_input"
              />
              <Text style={styles.colon}>:</Text>
              <TextInput
                value={minuteText}
                onChangeText={(txt) => setMinuteText(txt.replace(/\D/g, '').slice(0, 2))}
                keyboardType="number-pad"
                maxLength={2}
                style={styles.numericBox}
                testID="time_picker_minute_input"
              />
              <View style={styles.ampmCol}>
                <Pressable
                  onPress={() => setIsPm(false)}
                  style={[styles.ampmBtn, !isPm && styles.ampmBtnActive]}
                >
                  <Text style={[styles.ampmText, !isPm && styles.ampmTextActive]}>AM</Text>
                </Pressable>
                <Pressable
                  onPress={() => setIsPm(true)}
                  style={[styles.ampmBtn, isPm && styles.ampmBtnActive]}
                >
                  <Text style={[styles.ampmText, isPm && styles.ampmTextActive]}>PM</Text>
                </Pressable>
              </View>
            </View>
          )}

          <View style={styles.pickerFooter}>
            <Pressable
              onPress={onDismiss}
              style={styles.cancelBtn}
              testID="time_picker_cancel_button"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={confirm}
              style={styles.confirmBtn}
              testID="time_picker_confirm_button"
            >
              <Text style={styles.confirmBtnText}>Set Time</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  squareCard: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: withAlpha(Colors.obsidianOutline, 0.7),
    padding: 14,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  squareTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  squareLabel: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: Colors.inkSecondary,
  },
  squareMiddle: {
    flex: 1,
    justifyContent: 'center',
  },
  squareTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 22,
    lineHeight: 26,
  },
  squareFooter: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: withAlpha(Colors.inkSecondary, 0.8),
  },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.74)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 560,
    maxHeight: 620,
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    padding: 22,
  },
  overlayInner: {
    gap: 14,
  },
  overlayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  overlayTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 20,
    color: Colors.inkPrimary,
  },
  overlaySubtitle: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  roundIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.obsidianSurfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    backgroundColor: withAlpha(Colors.obsidianSurfaceVariant, 0.6),
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 16,
    color: Colors.inkPrimary,
  },
  emptyBody: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 12,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
  flashListContainer: {
    height: 280,
    width: '100%',
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 12,
  },
  presetRowDefault: {
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderColor: withAlpha(Colors.obsidianOutline, 0.5),
  },
  presetRowSelected: {
    backgroundColor: Colors.activePrayerSurface,
    borderWidth: 1.5,
    borderColor: Colors.solarGold,
  },
  checkIcon: {
    marginRight: 10,
  },
  presetInfo: {
    flex: 1,
  },
  presetName: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 16,
  },
  presetSummary: {
    fontFamily: FontFamilies.groteskRegular,
    fontSize: 11,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  actionBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSelectedBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSelectedText: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.solarGold,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnDisabled: {
    backgroundColor: Colors.obsidianSurfaceVariant,
  },
  primaryBtnText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 15,
    color: Colors.solarGoldDarkInk,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  editorScroll: {
    maxHeight: 360,
  },
  editorScrollContent: {
    gap: 10,
    paddingBottom: 6,
  },
  fieldLabel: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 15,
    color: Colors.inkPrimary,
    backgroundColor: Colors.obsidianSurfaceVariant,
  },
  sectionHint: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 6,
  },
  jamaatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderRadius: 16,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
  },
  jamaatRowText: {
    flex: 1,
    gap: 2,
  },
  jamaatPrayerLabel: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  jamaatTimeVal: {
    fontSize: 16,
  },
  jamaatRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearTimeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: withAlpha(Colors.solarGold, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    padding: 22,
    gap: 18,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 16,
    color: Colors.inkPrimary,
  },
  numericRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  numericBox: {
    width: 78,
    height: 68,
    borderRadius: 16,
    backgroundColor: withAlpha(Colors.solarGold, 0.18),
    borderWidth: 1,
    borderColor: Colors.solarGold,
    textAlign: 'center',
    fontFamily: FontFamilies.groteskBold,
    fontSize: 28,
    color: Colors.solarGold,
  },
  colon: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 28,
    color: Colors.inkPrimary,
  },
  ampmCol: {
    gap: 6,
    marginLeft: 6,
  },
  ampmBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
  },
  ampmBtnActive: {
    backgroundColor: Colors.solarGold,
    borderColor: Colors.solarGold,
  },
  ampmText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  ampmTextActive: {
    color: Colors.solarGoldDarkInk,
  },
  clockPanel: {
    gap: 14,
  },
  clockReadoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  clockUnitPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Colors.obsidianSurfaceVariant,
  },
  clockUnitPillActive: {
    backgroundColor: withAlpha(Colors.solarGold, 0.22),
  },
  clockUnitText: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 24,
    color: Colors.solarGold,
  },
  dialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  dialChip: {
    width: 56,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.obsidianSurfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialChipActive: {
    backgroundColor: Colors.solarGold,
  },
  dialChipText: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 15,
    color: Colors.inkPrimary,
  },
  dialChipTextActive: {
    color: Colors.solarGoldDarkInk,
  },
  pickerFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  confirmBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: Colors.solarGold,
  },
  confirmBtnText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 14,
    color: Colors.solarGoldDarkInk,
  },
});

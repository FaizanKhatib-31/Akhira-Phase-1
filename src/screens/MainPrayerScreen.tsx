import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import { CalculationMethodOverlay } from '../components/CalculationMethodOverlay';
import {
  SahihHadithBannerCard,
  SahihHadithExpandedOverlay,
} from '../components/HadithCard';
import {
  LocalMasjidSquareCard,
  MasjidPresetManagerOverlay,
} from '../components/MasjidPresetOverlay';
import { PrayerSquareCard } from '../components/PrayerSquareCard';
import { SunArcHeaderCard } from '../components/SunArcHeaderCard';
import { jamaatForPrayer } from '../data/masjidPresetRepository';
import {
  CALCULATION_METHODS,
  cleanTime,
  formatStartTime12Hour,
} from '../domain/prayerWindow';
import { useServices } from '../services/services-context';
import { usePrayerStore } from '../store/usePrayerStore';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

const LEAD_STEPS = [0, 10, 20, 30, 40, 50, 60] as const;

function capitalizeFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatGregorianToday(): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function MainPrayerScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { prayerAlarm } = useServices();

  const {
    city,
    country,
    methodId,
    leadMinutes,
    notifyEnabled,
    uiState,
    highlightedRowName,
    dailyHadith,
    masjidPresets,
    selectedMasjidPresetId,
    fetchPrayerTimesFromNetwork,
    updateCityAndCountry,
    updateMethod,
    updateLeadMinutes,
    toggleNotifyEnabled,
    cycleHadith,
    selectMasjidPreset,
    saveMasjidPreset,
    deleteMasjidPreset,
  } = usePrayerStore(
    useShallow((s) => ({
      city: s.city,
      country: s.country,
      methodId: s.methodId,
      leadMinutes: s.leadMinutes,
      notifyEnabled: s.notifyEnabled,
      uiState: s.uiState,
      highlightedRowName: s.highlightedRowName,
      dailyHadith: s.dailyHadith,
      masjidPresets: s.masjidPresets,
      selectedMasjidPresetId: s.selectedMasjidPresetId,
      fetchPrayerTimesFromNetwork: s.fetchPrayerTimesFromNetwork,
      updateCityAndCountry: s.updateCityAndCountry,
      updateMethod: s.updateMethod,
      updateLeadMinutes: s.updateLeadMinutes,
      toggleNotifyEnabled: s.toggleNotifyEnabled,
      cycleHadith: s.cycleHadith,
      selectMasjidPreset: s.selectMasjidPreset,
      saveMasjidPreset: s.saveMasjidPreset,
      deleteMasjidPreset: s.deleteMasjidPreset,
    })),
  );

  const selectedMasjidPreset = useMemo(
    () => masjidPresets.find((p) => p.id === selectedMasjidPresetId) ?? null,
    [masjidPresets, selectedMasjidPresetId],
  );

  const [cityInput, setCityInput] = useState(city);
  const [countryInput, setCountryInput] = useState(country);
  const [leadMinutesInput, setLeadMinutesInput] = useState(String(leadMinutes));
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);
  const [isHadithExpanded, setIsHadithExpanded] = useState(false);
  const [isMasjidOverlayVisible, setIsMasjidOverlayVisible] = useState(false);
  const [isCalcMethodOverlayVisible, setIsCalcMethodOverlayVisible] = useState(false);
  const [hasNotificationPermission, setHasNotificationPermission] = useState(true);
  const [hasExactAlarmPermission, setHasExactAlarmPermission] = useState(true);
  const [gridWidth, setGridWidth] = useState(0);
  const cardSize = gridWidth > 28 ? Math.floor((gridWidth - 14) / 2) : null;
  const squareCellStyle = cardSize ? { width: cardSize, height: cardSize } : styles.squareCellFallback;

  useEffect(() => {
    setCityInput(city);
    setCountryInput(country);
  }, [city, country]);

  useEffect(() => {
    setLeadMinutesInput(String(leadMinutes));
  }, [leadMinutes]);

  const refreshPermissions = useCallback(async () => {
    const res = await prayerAlarm.getPermissionStatus();
    if (res.ok) {
      setHasNotificationPermission(res.value.notificationsGranted);
      setHasExactAlarmPermission(res.value.canScheduleExactAlarms);
    }
  }, [prayerAlarm]);

  useEffect(() => {
    if (notifyEnabled) {
      void refreshPermissions();
    }
  }, [notifyEnabled, refreshPermissions]);

  useEffect(() => {
    if (!notifyEnabled) return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void refreshPermissions();
      }
    });
    return () => sub.remove();
  }, [notifyEnabled, refreshPermissions]);

  const gregorianDateStr = useMemo(() => formatGregorianToday(), []);
  const activeMethodName =
    CALCULATION_METHODS.find((m) => m.id === methodId)?.name ?? 'Default Method';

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
          {/* Top Identity Bar */}
          <View style={styles.topBar}>
            <View style={styles.topTitleCol}>
              <Text style={styles.cityTitle} testID="salat_city_title">
                {capitalizeFirst(city)}
              </Text>
              <Text style={styles.dateSubtitle} testID="salat_gregorian_date">
                {gregorianDateStr}
              </Text>
            </View>
            <Pressable
              onPress={() => void fetchPrayerTimesFromNetwork(prayerAlarm)}
              style={styles.refreshBtn}
              testID="refresh_button"
              accessibilityRole="button"
              accessibilityLabel="Refresh prayer timings"
            >
              <MaterialIcons name="refresh" size={20} color={Colors.inkPrimary} />
            </Pressable>
          </View>

          {/* Semi-Circle Sun Arc Card (Isolated 1s Selector) */}
          <SunArcHeaderCard />

          {/* Golden-Yellow Sahih Hadith Banner Card */}
          <SahihHadithBannerCard
            hadith={dailyHadith}
            onExpand={() => setIsHadithExpanded(true)}
            onCycleNext={() => void cycleHadith()}
          />

          {/* Permission Alert Box */}
          {notifyEnabled && (!hasNotificationPermission || !hasExactAlarmPermission) && (
            <View style={styles.permissionCard}>
              <View style={styles.permissionHeader}>
                <MaterialIcons name="notifications-off" size={20} color={Colors.alertCoral} />
                <Text style={styles.permissionTitle}>
                  Action Needed for Timely Reminders
                </Text>
              </View>
              <Text style={styles.permissionBody}>
                Grant notification and exact alarm permissions so prayer reminders trigger reliably.
              </Text>
              <View style={styles.permissionBtnRow}>
                {!hasNotificationPermission && (
                  <Pressable
                    onPress={async () => {
                      await prayerAlarm.requestNotificationPermission();
                      await refreshPermissions();
                    }}
                    style={styles.permissionPrimaryBtn}
                    testID="grant_notification_button"
                  >
                    <Text style={styles.permissionPrimaryText}>Allow Notifications</Text>
                  </Pressable>
                )}
                {!hasExactAlarmPermission && Platform.OS === 'android' && (
                  <Pressable
                    onPress={async () => {
                      await prayerAlarm.openExactAlarmSettings();
                      await refreshPermissions();
                    }}
                    style={styles.permissionSecondaryBtn}
                    testID="grant_exact_alarm_button"
                  >
                    <Text style={styles.permissionSecondaryText}>Enable Exact Alarms</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Five Obligatory Prayer Timing Squares + Masjid Preset Square */}
          {uiState.kind === 'loading' && (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Colors.solarGold} />
              <Text style={styles.loadingText}>Loading prayer timings...</Text>
            </View>
          )}

          {uiState.kind === 'error' && (
            <View style={styles.errorCard}>
              <MaterialIcons name="info" size={30} color={Colors.alertCoral} />
              <Text style={styles.errorText}>{uiState.message}</Text>
              <Pressable
                onPress={() => void fetchPrayerTimesFromNetwork(prayerAlarm)}
                style={styles.retryBtn}
                testID="retry_button"
              >
                <Text style={styles.retryBtnText}>Retry</Text>
              </Pressable>
            </View>
          )}

          {uiState.kind === 'success' && uiState.todayPrayers !== null && (
            <View
              style={styles.gridSection}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - gridWidth) > 1) {
                  setGridWidth(w);
                }
              }}
            >
              <Text style={styles.sectionTitle}>Daily Salat</Text>

              <View style={styles.gridRow}>
                <View style={squareCellStyle}>
                  <PrayerSquareCard
                    name="Fajr"
                    startTime={formatStartTime12Hour(cleanTime(uiState.todayPrayers.fajr))}
                    jamaatTime={jamaatForPrayer(selectedMasjidPreset, 'Fajr')}
                    masjidName={selectedMasjidPreset?.name}
                    isCurrentPrayer={highlightedRowName === 'Fajr'}
                  />
                </View>
                <View style={squareCellStyle}>
                  <PrayerSquareCard
                    name="Dhuhr"
                    startTime={formatStartTime12Hour(cleanTime(uiState.todayPrayers.dhuhr))}
                    jamaatTime={jamaatForPrayer(selectedMasjidPreset, 'Dhuhr')}
                    masjidName={selectedMasjidPreset?.name}
                    isCurrentPrayer={highlightedRowName === 'Dhuhr'}
                  />
                </View>
              </View>

              <View style={styles.gridRow}>
                <View style={squareCellStyle}>
                  <PrayerSquareCard
                    name="Asr"
                    startTime={formatStartTime12Hour(cleanTime(uiState.todayPrayers.asr))}
                    jamaatTime={jamaatForPrayer(selectedMasjidPreset, 'Asr')}
                    masjidName={selectedMasjidPreset?.name}
                    isCurrentPrayer={highlightedRowName === 'Asr'}
                  />
                </View>
                <View style={squareCellStyle}>
                  <PrayerSquareCard
                    name="Maghrib"
                    startTime={formatStartTime12Hour(cleanTime(uiState.todayPrayers.maghrib))}
                    jamaatTime={jamaatForPrayer(selectedMasjidPreset, 'Maghrib')}
                    masjidName={selectedMasjidPreset?.name}
                    isCurrentPrayer={highlightedRowName === 'Maghrib'}
                  />
                </View>
              </View>

              <View style={styles.gridRow}>
                <View style={squareCellStyle}>
                  <PrayerSquareCard
                    name="Isha"
                    startTime={formatStartTime12Hour(cleanTime(uiState.todayPrayers.isha))}
                    jamaatTime={jamaatForPrayer(selectedMasjidPreset, 'Isha')}
                    masjidName={selectedMasjidPreset?.name}
                    isCurrentPrayer={highlightedRowName === 'Isha'}
                  />
                </View>
                <View style={squareCellStyle}>
                  <LocalMasjidSquareCard
                    selectedPreset={selectedMasjidPreset}
                    onPress={() => setIsMasjidOverlayVisible(true)}
                  />
                </View>
              </View>
            </View>
          )}

          {/* Expandable Alarms & Customizer Card */}
          <View style={styles.customizerCard} testID="alarms_customizer_card">
            <Pressable
              onPress={() => setIsSettingsExpanded((v) => !v)}
              style={styles.customizerHeader}
              testID="alarms_customizer_toggle"
            >
              <View style={styles.customizerLeft}>
                <View style={styles.bellCircle}>
                  <MaterialIcons name="notifications" size={20} color={Colors.solarGold} />
                </View>
                <View style={styles.customizerTitleCol}>
                  <Text style={styles.customizerTitle}>Alarms & Customizer</Text>
                  <Text style={styles.customizerSubtitle}>
                    City, lead times & calculation method
                  </Text>
                </View>
              </View>
              <MaterialIcons
                name={isSettingsExpanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                size={24}
                color={Colors.solarGold}
              />
            </Pressable>

            {isSettingsExpanded && (
              <View style={styles.customizerBody}>
                {/* Prayer Notifications Switch */}
                <View style={styles.switchRow}>
                  <View style={styles.switchLabelCol}>
                    <Text style={styles.switchTitle}>Prayer Notifications</Text>
                    <Text style={styles.switchSub}>Silent reminders before prayers</Text>
                  </View>
                  <Switch
                    value={notifyEnabled}
                    onValueChange={(val) => void toggleNotifyEnabled(val, prayerAlarm)}
                    trackColor={{
                      false: Colors.obsidianSurfaceVariant,
                      true: Colors.solarGold,
                    }}
                    thumbColor={notifyEnabled ? Colors.solarGoldDarkInk : Colors.inkSecondary}
                    testID="notification_switch"
                  />
                </View>

                {/* Lead-Time Selector */}
                {notifyEnabled && (
                  <View style={styles.leadBlock}>
                    <View style={styles.leadHeaderRow}>
                      <View style={styles.switchLabelCol}>
                        <Text style={styles.leadTitle}>Notification Lead Time</Text>
                        <Text style={styles.leadSub}>
                          Reminders trigger prior to prayer time
                        </Text>
                      </View>
                      <View style={styles.leadInputWrap}>
                        <TextInput
                          value={leadMinutesInput}
                          onChangeText={(txt) => {
                            const clean = txt.replace(/\D/g, '').slice(0, 3);
                            setLeadMinutesInput(clean);
                            if (clean.length > 0) {
                              const num = Number.parseInt(clean, 10);
                              if (!Number.isNaN(num)) {
                                void updateLeadMinutes(Math.min(180, Math.max(0, num)), prayerAlarm);
                              }
                            }
                          }}
                          keyboardType="number-pad"
                          style={styles.leadInput}
                          testID="lead_time_input"
                        />
                        <Text style={styles.leadUnit}>min</Text>
                      </View>
                    </View>

                    <View style={styles.stepChipRow}>
                      {LEAD_STEPS.map((stepMin) => {
                        const active = leadMinutes === stepMin;
                        return (
                          <Pressable
                            key={stepMin}
                            onPress={() => void updateLeadMinutes(stepMin, prayerAlarm)}
                            style={[styles.stepChip, active && styles.stepChipActive]}
                            testID={`lead_step_${stepMin}`}
                          >
                            <Text
                              style={[
                                styles.stepChipText,
                                active && styles.stepChipTextActive,
                              ]}
                            >
                              {stepMin}m
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text style={styles.leadNote}>
                      Reminders will appear {leadMinutes} minutes before the prayer starts.
                    </Text>
                  </View>
                )}

                {/* Location Settings */}
                <View style={styles.locationBlock}>
                  <Text style={styles.blockTitle}>Location Settings</Text>
                  <TextInput
                    value={cityInput}
                    onChangeText={setCityInput}
                    placeholder="City"
                    placeholderTextColor={Colors.inkSecondary}
                    style={styles.textInput}
                    testID="city_input"
                  />
                  <TextInput
                    value={countryInput}
                    onChangeText={setCountryInput}
                    placeholder="Country"
                    placeholderTextColor={Colors.inkSecondary}
                    style={styles.textInput}
                    testID="country_input"
                  />
                  <Pressable
                    onPress={() => void updateCityAndCountry(cityInput, countryInput, prayerAlarm)}
                    style={styles.saveLocationBtn}
                    testID="save_location_button"
                  >
                    <Text style={styles.saveLocationText}>Save & Fetch Prayer Times</Text>
                  </Pressable>
                </View>

                {/* Calculation Method Trigger */}
                <View style={styles.methodBlock}>
                  <Text style={styles.blockTitle}>Calculation Method</Text>
                  <Pressable
                    onPress={() => setIsCalcMethodOverlayVisible(true)}
                    style={styles.methodButton}
                    testID="calculation_method_button"
                  >
                    <View style={styles.methodBtnInfo}>
                      <Text style={styles.methodBtnName}>{activeMethodName}</Text>
                      {methodId === 99 && (
                        <Text style={styles.methodBtnSub}>
                          islamicfinder.org/world/india/ (Mumbai timings)
                        </Text>
                      )}
                    </View>
                    <View style={styles.tuneBadge}>
                      <MaterialIcons name="tune" size={18} color={Colors.solarGold} />
                    </View>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <SahihHadithExpandedOverlay
        visible={isHadithExpanded}
        hadith={dailyHadith}
        onDismiss={() => setIsHadithExpanded(false)}
      />

      <MasjidPresetManagerOverlay
        visible={isMasjidOverlayVisible}
        presets={masjidPresets}
        selectedPresetId={selectedMasjidPresetId}
        onSelectPreset={(id) => void selectMasjidPreset(id)}
        onSavePreset={(preset) => void saveMasjidPreset(preset)}
        onDeletePreset={(id) => void deleteMasjidPreset(id)}
        onDismiss={() => setIsMasjidOverlayVisible(false)}
      />

      <CalculationMethodOverlay
        visible={isCalcMethodOverlayVisible}
        selectedMethodId={methodId}
        methods={CALCULATION_METHODS}
        onSelectMethod={(id) => void updateMethod(id, prayerAlarm)}
        onDismiss={() => setIsCalcMethodOverlayVisible(false)}
      />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  topTitleCol: {
    flex: 1,
  },
  cityTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    color: Colors.inkPrimary,
  },
  dateSubtitle: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  refreshBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.obsidianSurface,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: withAlpha(Colors.alertCoral, 0.55),
    padding: 16,
    gap: 10,
  },
  permissionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  permissionTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 14,
    color: Colors.alertCoral,
  },
  permissionBody: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  permissionBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  permissionPrimaryBtn: {
    backgroundColor: Colors.solarGold,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  permissionPrimaryText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 13,
    color: Colors.solarGoldDarkInk,
  },
  permissionSecondaryBtn: {
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  permissionSecondaryText: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 13,
    color: Colors.inkPrimary,
  },
  loadingBox: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  errorCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: withAlpha(Colors.alertCoral, 0.55),
    padding: 18,
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 14,
    color: Colors.inkPrimary,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.solarGold,
    borderRadius: 14,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  retryBtnText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 14,
    color: Colors.solarGoldDarkInk,
  },
  gridSection: {
    gap: 14,
  },
  sectionTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 20,
    letterSpacing: -0.2,
    color: Colors.inkPrimary,
    paddingHorizontal: 4,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 14,
  },
  squareCellFallback: {
    flex: 1,
    aspectRatio: 1,
  },
  customizerCard: {
    backgroundColor: Colors.obsidianSurface,
    borderRadius: 26,
    padding: 18,
  },
  customizerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  customizerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  bellCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: withAlpha(Colors.solarGold, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  customizerTitleCol: {
    flex: 1,
  },
  customizerTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 16,
    color: Colors.inkPrimary,
  },
  customizerSubtitle: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  customizerBody: {
    marginTop: 18,
    gap: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabelCol: {
    flex: 1,
    paddingRight: 10,
  },
  switchTitle: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 15,
    color: Colors.inkPrimary,
  },
  switchSub: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  leadBlock: {
    gap: 10,
  },
  leadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leadTitle: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    color: Colors.inkPrimary,
  },
  leadSub: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  leadInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    width: 110,
    justifyContent: 'center',
    gap: 4,
  },
  leadInput: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 15,
    color: Colors.inkPrimary,
    minWidth: 36,
    textAlign: 'center',
    padding: 0,
  },
  leadUnit: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 12,
    color: Colors.solarGold,
  },
  stepChipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  stepChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.obsidianSurfaceVariant,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
  },
  stepChipActive: {
    backgroundColor: Colors.solarGold,
    borderColor: Colors.solarGold,
  },
  stepChipText: {
    fontFamily: FontFamilies.groteskMedium,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  stepChipTextActive: {
    fontFamily: FontFamilies.groteskBold,
    color: Colors.solarGoldDarkInk,
  },
  leadNote: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  locationBlock: {
    gap: 10,
  },
  blockTitle: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    color: Colors.inkPrimary,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 15,
    color: Colors.inkPrimary,
    backgroundColor: Colors.obsidianSurfaceVariant,
  },
  saveLocationBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.solarGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveLocationText: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 14,
    color: Colors.solarGoldDarkInk,
  },
  methodBlock: {
    gap: 8,
  },
  methodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.obsidianOutline,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  methodBtnInfo: {
    flex: 1,
    paddingRight: 12,
  },
  methodBtnName: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 15,
    color: Colors.inkPrimary,
  },
  methodBtnSub: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 11,
    color: Colors.solarGold,
    marginTop: 2,
  },
  tuneBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: withAlpha(Colors.solarGold, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

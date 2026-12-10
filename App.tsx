import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { SpaceGrotesk_400Regular } from '@expo-google-fonts/space-grotesk/400Regular';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FloatingBottomNavBar, type AppTab } from './src/components/FloatingBottomNavBar';
import { formatDateStr } from './src/domain/prayerWindow';
import { MainPrayerScreen } from './src/screens/MainPrayerScreen';
import { QiblaScreen } from './src/screens/QiblaScreen';
import { TasbihScreen } from './src/screens/TasbihScreen';
import { createDeviceServices } from './src/services/create-device-services';
import { ServicesProvider, useServices } from './src/services/services-context';
import { usePrayerStore } from './src/store/usePrayerStore';
import { Colors, withAlpha } from './src/theme/colors';
import { FontFamilies } from './src/theme/typography';

type RootTabParamList = {
  Salat: undefined;
  Tasbih: undefined;
  Qibla: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const OBSIDIAN_NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.obsidianBackground,
    card: Colors.obsidianSurface,
    text: Colors.inkPrimary,
    border: Colors.obsidianOutline,
    primary: Colors.solarGold,
  },
};

function ToastBanner(): React.JSX.Element | null {
  const insets = useSafeAreaInsets();
  const toastMessage = usePrayerStore((s) => s.toastMessage);
  const clearToast = usePrayerStore((s) => s.clearToast);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 3000);
    return () => clearTimeout(timer);
  }, [toastMessage, clearToast]);

  if (!toastMessage) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.toastWrap,
        { bottom: Math.max(insets.bottom, 12) + 86 },
      ]}
      testID="app_toast_banner"
    >
      <View style={styles.toastPill}>
        <Text style={styles.toastText} numberOfLines={2}>
          {toastMessage}
        </Text>
      </View>
    </View>
  );
}

function AppShell(): React.JSX.Element {
  const { prayerAlarm } = useServices();
  const lastDateRef = useRef<string>(formatDateStr(new Date()));

  useEffect(() => {
    void usePrayerStore.getState().initialize(prayerAlarm);

    const ticker = setInterval(() => {
      const now = new Date();
      const currentDateStr = formatDateStr(now);
      if (currentDateStr !== lastDateRef.current) {
        lastDateRef.current = currentDateStr;
        void usePrayerStore.getState().refreshFromCacheOrRemote(prayerAlarm);
      } else {
        usePrayerStore.getState().tickCountdown(now);
      }
    }, 1000);

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const now = new Date();
        const currentDateStr = formatDateStr(now);
        if (currentDateStr !== lastDateRef.current) {
          lastDateRef.current = currentDateStr;
          void usePrayerStore.getState().refreshFromCacheOrRemote(prayerAlarm);
        } else {
          usePrayerStore.getState().tickCountdown(now);
        }
      }
    });

    return () => {
      clearInterval(ticker);
      appStateSub.remove();
    };
  }, [prayerAlarm]);

  return (
    <View style={styles.root}>
      <NavigationContainer theme={OBSIDIAN_NAV_THEME}>
        <Tab.Navigator
          initialRouteName="Salat"
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: Colors.obsidianBackground },
          }}
          tabBar={(props) => {
            const currentRoute = props.state.routeNames[props.state.index] as AppTab;
            return (
              <FloatingBottomNavBar
                activeTab={currentRoute}
                onSelectTab={(tab) => props.navigation.navigate(tab)}
              />
            );
          }}
        >
          <Tab.Screen name="Salat" component={MainPrayerScreen} />
          <Tab.Screen name="Tasbih" component={TasbihScreen} />
          <Tab.Screen name="Qibla" component={QiblaScreen} />
        </Tab.Navigator>
      </NavigationContainer>
      <ToastBanner />
    </View>
  );
}

export default function App(): React.JSX.Element {
  const services = useMemo(() => createDeviceServices(), []);

  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.splash}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={Colors.solarGold} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ServicesProvider services={services}>
          <StatusBar style="light" />
          <AppShell />
        </ServicesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.obsidianBackground,
  },
  splash: {
    flex: 1,
    backgroundColor: Colors.obsidianBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  toastPill: {
    backgroundColor: Colors.obsidianSurfaceVariant,
    borderWidth: 1,
    borderColor: withAlpha(Colors.solarGold, 0.5),
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: 480,
  },
  toastText: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 13,
    color: Colors.inkPrimary,
    textAlign: 'center',
  },
});

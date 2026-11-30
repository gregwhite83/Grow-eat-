import { Sansita_700Bold, Sansita_800ExtraBold, useFonts } from '@expo-google-fonts/sansita';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { loadSavedSeedLibrary, syncSeedLibrary } from '@/lib/seed-library';
import { initSentry, Sentry } from '@/lib/sentry';
import { AuthProvider, useAuth } from '@/store/auth';
import { HiddenUndoBar } from '@/components/hidden-undo-bar';
import { GardenProvider } from '@/store/garden';
import { HiddenCropsProvider } from '@/store/hidden';
import { NextYearProvider } from '@/store/next-year';
import { PlaceProvider } from '@/store/place';
import { PlannerProvider } from '@/store/planner';
import { RemindersProvider } from '@/store/reminders';
import { colors } from '@/theme';

initSentry();

// Keep the splash up until we know whether someone is signed in.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default Sentry.wrap(RootLayout);

function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <GardenProvider>
          <NextYearProvider>
            <PlannerProvider>
              <HiddenCropsProvider>
                <PlaceProvider>
                  <RemindersProvider>
                    <AppStack />
                  </RemindersProvider>
                </PlaceProvider>
              </HiddenCropsProvider>
            </PlannerProvider>
          </NextYearProvider>
        </GardenProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function AppStack() {
  // Heading font. Text falls back to the system font until it loads, so this never blocks start-up.
  useFonts({ Sansita_700Bold, Sansita_800ExtraBold });
  // Screens use fixed light colours on Android and web (see src/theme/colors.ts), so keep
  // the tab bar, headers and status bar light there too. Real dark mode on Android is on the backlog.
  const dark = useColorScheme() === 'dark' && process.env.EXPO_OS === 'ios';
  const { ready: authReady, canUseApp } = useAuth();
  const library = useSeedLibrary();
  const ready = authReady && library.ready;

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Always render the navigator: Expo Router needs it mounted on the first render.
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <Stack
        // Remounts once, behind the splash screen, if a saved seed library replaced the built-in one.
        key={library.key}
        screenOptions={{
          headerTintColor: colors.accent as string,
          headerTitleStyle: { color: colors.label as string },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background as string },
          contentStyle: { backgroundColor: colors.background as string },
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Protected guard={!ready || canUseApp}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="seed/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="seed/[id]/variety/[vid]" options={{ title: '' }} />
          <Stack.Screen
            name="seed/[id]/add"
            options={{
              title: 'Add to my garden',
              presentation: 'formSheet',
              sheetAllowedDetents: [0.85, 1],
              sheetGrabberVisible: true,
            }}
          />
          <Stack.Screen name="reminders" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
          <Stack.Screen name="hidden-crops" options={{ headerShown: false }} />
          <Stack.Screen name="plan/add" options={{ headerShown: false }} />
          <Stack.Screen name="plan/pick" options={{ headerShown: false }} />
          <Stack.Screen name="spaces" options={{ headerShown: false }} />
          <Stack.Screen name="space/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="shopping" options={{ headerShown: false }} />
          <Stack.Screen
            name="location"
            options={{
              title: 'Location',
              headerShown: false,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={ready && !canUseApp}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      {ready && canUseApp ? <HiddenUndoBar /> : null}
      <StatusBar style={process.env.EXPO_OS === 'ios' ? 'auto' : 'dark'} />
    </ThemeProvider>
  );
}

/** Use the saved seed library (if any) before the first screen shows, then check for updates in the background. */
function useSeedLibrary() {
  const [state, setState] = useState({ ready: false, key: 'built-in' });
  useEffect(() => {
    let cancelled = false;
    loadSavedSeedLibrary()
      .then((usedSaved) => {
        if (!cancelled) setState({ ready: true, key: usedSaved ? 'saved' : 'built-in' });
      })
      .catch(() => {
        if (!cancelled) setState({ ready: true, key: 'built-in' });
      })
      .finally(() => {
        syncSeedLibrary().catch(() => {});
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

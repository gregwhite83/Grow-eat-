import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initSentry, Sentry } from '@/lib/sentry';
import { AuthProvider, useAuth } from '@/store/auth';
import { GardenProvider } from '@/store/garden';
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
          <AppStack />
        </GardenProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function AppStack() {
  const dark = useColorScheme() === 'dark';
  const { ready, canUseApp } = useAuth();

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Always render the navigator: Expo Router needs it mounted on the first render.
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <Stack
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
              sheetAllowedDetents: [0.65, 1],
              sheetGrabberVisible: true,
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={ready && !canUseApp}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

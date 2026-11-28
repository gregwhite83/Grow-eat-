import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "@/store/auth";
import { GardenProvider } from "@/store/garden";
import { colors } from "@/theme";

export default function RootLayout() {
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
  const dark = useColorScheme() === "dark";
  const { ready, canUseApp } = useAuth();
  if (!ready) return null;
  return (
    <>
      <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
        <Stack
          screenOptions={{
            headerTintColor: colors.accent as string,
            headerTitleStyle: { color: colors.label as string },
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.background as string },
            contentStyle: { backgroundColor: colors.background as string },
            headerBackButtonDisplayMode: "minimal",
          }}
        >
          <Stack.Protected guard={canUseApp}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="seed/[id]/index" options={{ title: "" }} />
            <Stack.Screen
              name="seed/[id]/add"
              options={{
                title: "Add to my garden",
                presentation: "formSheet",
                sheetAllowedDetents: [0.55, 1],
                sheetGrabberVisible: true,
              }}
            />
          </Stack.Protected>
          <Stack.Protected guard={!canUseApp}>
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          </Stack.Protected>
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </>
  );
}

import { Stack } from 'expo-router';

import { largeTitleStack } from '@/lib/navigation';

export default function Layout() {
  return (
    <Stack screenOptions={largeTitleStack}>
      <Stack.Screen name="index" options={{ title: 'My garden', headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: '', headerShown: false }} />
    </Stack>
  );
}

import { Stack } from 'expo-router';

import { largeTitleStack } from '@/lib/navigation';

export default function Layout() {
  return (
    <Stack screenOptions={largeTitleStack}>
      <Stack.Screen name="index" options={{ title: 'Planner', headerShown: false }} />
    </Stack>
  );
}

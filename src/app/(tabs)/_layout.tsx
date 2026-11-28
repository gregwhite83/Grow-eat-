import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/tabs';
import { ComponentProps } from 'react';
import { ColorValue } from 'react-native';

import { usePalette } from '@/lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  }
  return TabIcon;
}

export default function TabLayout() {
  const c = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('sunny-outline') }} />
      <Tabs.Screen name="discover" options={{ title: 'What to grow', tabBarIcon: icon('compass-outline') }} />
      <Tabs.Screen name="library" options={{ title: 'Seeds', tabBarIcon: icon('leaf-outline') }} />
      <Tabs.Screen name="garden" options={{ title: 'My garden', tabBarIcon: icon('flower-outline') }} />
    </Tabs>
  );
}

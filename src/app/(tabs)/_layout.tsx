import { NativeTabs } from 'expo-router/native-tabs';
import { Tabs } from 'expo-router/tabs';
import { SymbolView } from 'expo-symbols';

import { colors } from '@/theme';
import { step } from '@/lib/debug-step';

const TABS = [
  { name: '(today)', label: 'Today', sf: 'sun.max', sfSelected: 'sun.max.fill', md: 'sunny' },
  { name: 'discover', label: 'What to grow', sf: 'safari', sfSelected: 'safari.fill', md: 'explore' },
  { name: 'seeds', label: 'Seeds', sf: 'leaf', sfSelected: 'leaf.fill', md: 'eco' },
  { name: 'garden', label: 'My garden', sf: 'camera.macro', sfSelected: 'camera.macro', md: 'yard' },
] as const;

export default function TabLayout() {
  step('tabs layout');
  // iOS uses the system tab bar. Android and web use the JavaScript tabs with Material icons:
  // the native Android tab bar froze the app at startup in Expo Go.
  if (process.env.EXPO_OS !== 'ios') {
    return (
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.accent as string,
          tabBarInactiveTintColor: colors.secondaryLabel as string,
        }}>
        {TABS.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{
              title: t.label,
              tabBarIcon: ({ color, size }) => (
                <SymbolView name={{ web: t.md, android: t.md }} size={size} tintColor={color as string} />
              ),
            }}
          />
        ))}
      </Tabs>
    );
  }

  return (
    <NativeTabs tintColor={colors.accent}>
      {TABS.map((t) => (
        <NativeTabs.Trigger key={t.name} name={t.name}>
          <NativeTabs.Trigger.Label>{t.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: t.sf, selected: t.sfSelected }} md={t.md} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

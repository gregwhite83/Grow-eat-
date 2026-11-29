import { Stack } from 'expo-router';

import { colors } from '@/theme';
import { step } from '@/lib/debug-step';

export default function AuthLayout() {
  step('auth layout');
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background as string },
      }}
    />
  );
}

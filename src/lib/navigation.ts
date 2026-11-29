import type { ComponentProps } from 'react';
import type { Stack } from 'expo-router';

import { colors } from '@/theme';

type StackOptions = NonNullable<ComponentProps<typeof Stack>['screenOptions']>;

/** Header style for each tab's root: native large title over the grouped background. */
export const largeTitleStack: StackOptions = {
  headerLargeTitle: true,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerStyle: { backgroundColor: colors.background as string },
  contentStyle: { backgroundColor: colors.background as string },
  headerTintColor: colors.accent as string,
  headerTitleStyle: { color: colors.label as string },
};

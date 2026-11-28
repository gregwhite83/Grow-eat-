import { SymbolView } from 'expo-symbols';
import { ColorValue } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { ComponentProps } from 'react';

import { colors } from '@/theme';

type MaterialName = Extract<ComponentProps<typeof SymbolView>['name'], { android?: unknown }>['android'];

/** One icon per meaning: SF Symbol on iOS, Material Symbol on Android and web. */
export const ICONS = {
  water: { ios: 'drop.fill', android: 'water_drop' },
  done: { ios: 'checkmark', android: 'check' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  add: { ios: 'plus', android: 'add' },
  remove: { ios: 'trash', android: 'delete' },
  calendar: { ios: 'calendar', android: 'calendar_today' },
  sun: { ios: 'sun.max', android: 'sunny' },
  leaf: { ios: 'leaf', android: 'eco' },
  show: { ios: 'eye', android: 'visibility' },
  hide: { ios: 'eye.slash', android: 'visibility_off' },
  account: { ios: 'person.crop.circle', android: 'account_circle' },
  signOut: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
} as const satisfies Record<string, { ios: SFSymbol; android: NonNullable<MaterialName> }>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = colors.label }: { name: IconName; size?: number; color?: ColorValue }) {
  const { ios, android } = ICONS[name];
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      size={size}
      tintColor={color as string}
      weight="semibold"
      resizeMode="scaleAspectFit"
    />
  );
}

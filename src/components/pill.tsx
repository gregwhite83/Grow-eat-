import { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fresh, freshRadius, spacing } from '@/theme';

const PILL_TONES = {
  green: { bg: fresh.green, fg: fresh.white, border: fresh.green },
  water: { bg: fresh.water, fg: fresh.white, border: fresh.water },
  white: { bg: fresh.white, fg: fresh.greenDark, border: fresh.white },
  outline: { bg: fresh.card, fg: fresh.ink, border: fresh.line },
} as const;

/** Rounded button in the fresh style. */
export function Pill({
  label,
  tone,
  onPress,
  icon,
  trailingArrow,
}: {
  label: string;
  tone: keyof typeof PILL_TONES;
  onPress: () => void;
  icon?: ReactNode;
  trailingArrow?: boolean;
}) {
  const t = PILL_TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs + spacing.xxs,
        height: 38,
        paddingHorizontal: spacing.lg,
        borderRadius: freshRadius.pill,
        backgroundColor: t.bg,
        borderWidth: 1.5,
        borderColor: t.border,
        opacity: pressed ? 0.75 : 1,
      })}>
      {icon}
      <Text style={{ fontSize: 14.5, fontWeight: '600', color: t.fg }}>{label}</Text>
      {trailingArrow && (
        <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={t.fg} strokeWidth={2.4} strokeLinecap="round">
          <Path d="M7 17 17 7M8 7h9v9" />
        </Svg>
      )}
    </Pressable>
  );
}


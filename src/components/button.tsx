import { ColorValue, Pressable, StyleProp, View, ViewStyle } from 'react-native';

import { Icon, IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { colors, radius, spacing } from '@/theme';

const variants = {
  primary: { background: colors.accent, foreground: colors.onTint },
  tinted: { background: colors.accentSoft, foreground: colors.accent },
  water: { background: colors.water, foreground: colors.onTint },
  waterTinted: { background: colors.waterSoft, foreground: colors.water },
  destructive: { background: colors.warnSoft, foreground: colors.warn },
} satisfies Record<string, { background: ColorValue; foreground: ColorValue }>;

const sizes = {
  sm: { paddingVertical: spacing.xs + spacing.xxs, paddingHorizontal: spacing.md, text: 'subhead', icon: 14 },
  lg: { paddingVertical: spacing.md + spacing.xxs, paddingHorizontal: spacing.lg, text: 'headline', icon: 18 },
} as const;

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = variants[variant];
  const s = sizes[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        {
          backgroundColor: v.background,
          borderRadius: size === 'sm' ? radius.full : radius.md,
          borderCurve: 'continuous',
          paddingVertical: s.paddingVertical,
          paddingHorizontal: s.paddingHorizontal,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        },
        style,
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs + spacing.xxs }}>
        {icon && <Icon name={icon} size={s.icon} color={v.foreground} />}
        <ThemedText variant={s.text} style={{ color: v.foreground, fontWeight: '600' }}>
          {title}
        </ThemedText>
      </View>
    </Pressable>
  );
}

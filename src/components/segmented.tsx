import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { fresh, freshRadius, spacing } from '@/theme';

/** Two or three choices side by side; the chosen one sits on a white pill. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly { value: T; label: string; icon?: (color: string) => ReactNode }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: fresh.line,
        borderRadius: freshRadius.pill,
        padding: spacing.xs,
        gap: spacing.xs,
      }}>
      {options.map((o) => {
        const on = o.value === value;
        const color = on ? fresh.greenDark : fresh.muted;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={{
              flex: 1,
              height: 42,
              borderRadius: freshRadius.pill,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs + spacing.xxs,
              backgroundColor: on ? fresh.card : 'transparent',
              boxShadow: on ? '0 1px 3px rgba(0,0,0,0.08)' : undefined,
            }}>
            {o.icon?.(color)}
            <Text style={{ fontSize: 15, fontWeight: '600', color }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { colors, radius, spacing } from '@/theme';

/**
 * Android version of the picker row: a Material-style choice dialog built from
 * plain React Native views. The @expo/ui (Jetpack Compose) picker is avoided on
 * Android because the app crashed in Expo Go there.
 */
export function PickerRow<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? '';

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}`}
        android_ripple={{ color: colors.fill as string }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          minHeight: 48,
        }}>
        <ThemedText variant="body">{label}</ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 }}>
          <ThemedText variant="body" numberOfLines={1} style={{ color: colors.accent }}>
            {current}
          </ThemedText>
          <Icon name="chevron" size={16} color={colors.accent} />
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: spacing.xl }}>
          <Pressable
            onPress={() => {}}
            style={{ backgroundColor: colors.groupBackground, borderRadius: radius.lg + 14, paddingVertical: spacing.lg }}>
            <ThemedText variant="title" style={{ fontWeight: '400', paddingHorizontal: spacing.xl, paddingBottom: spacing.md }}>
              {label}
            </ThemedText>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={String(o.value)}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  android_ripple={{ color: colors.fill as string }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.lg,
                    paddingHorizontal: spacing.xl,
                    minHeight: 52,
                  }}>
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      borderWidth: 2,
                      borderColor: selected ? colors.accent : colors.secondaryLabel,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />}
                  </View>
                  <ThemedText variant="body">{o.label}</ThemedText>
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

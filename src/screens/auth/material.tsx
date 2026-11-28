import { ReactNode, useState } from 'react';
import { Pressable, TextInput, TextInputProps, View } from 'react-native';

import { Icon, IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { colors, radius, spacing, type } from '@/theme';

/** Material 3 outlined text field with a label that sits in the outline once filled or focused. */
export function OutlinedField({
  label,
  supporting,
  error,
  secure,
  leadingIcon,
  ...props
}: TextInputProps & { label: string; supporting?: string; error?: boolean; secure?: boolean; leadingIcon?: IconName }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const floated = focused || !!props.value;
  const outline = error ? colors.warn : focused ? colors.accent : colors.tertiaryLabel;

  return (
    <View style={{ gap: spacing.xs }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 56,
          borderRadius: radius.sm - 2,
          borderWidth: focused ? 2 : 1,
          borderColor: outline,
          paddingHorizontal: focused ? spacing.lg - 1 : spacing.lg,
          gap: spacing.md,
        }}>
        {leadingIcon && <Icon name={leadingIcon} size={20} color={colors.secondaryLabel} />}
        <TextInput
          {...props}
          placeholder={floated ? undefined : label}
          placeholderTextColor={colors.secondaryLabel}
          selectionColor={colors.accent}
          cursorColor={colors.accent as string}
          secureTextEntry={secure && hidden}
          onFocus={(e) => (setFocused(true), props.onFocus?.(e))}
          onBlur={(e) => (setFocused(false), props.onBlur?.(e))}
          style={[type.body, { flex: 1, fontSize: 16, paddingVertical: spacing.md }]}
        />
        {secure && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={12}>
            <Icon name={hidden ? 'show' : 'hide'} size={22} color={colors.secondaryLabel} />
          </Pressable>
        )}
        {floated && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -9,
              left: spacing.md - (focused ? 1 : 0),
              paddingHorizontal: spacing.xs,
              backgroundColor: colors.background,
            }}>
            <ThemedText variant="caption" style={{ color: error ? colors.warn : focused ? colors.accent : colors.secondaryLabel }}>
              {label}
            </ThemedText>
          </View>
        )}
      </View>
      {supporting && (
        <ThemedText variant="caption" style={{ paddingHorizontal: spacing.lg, color: error ? colors.warn : colors.secondaryLabel, fontWeight: '400' }}>
          {supporting}
        </ThemedText>
      )}
    </View>
  );
}

/** Material 3 filled (pill) button. */
export function FilledButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      android_ripple={{ color: 'rgba(255,255,255,0.25)' }}
      style={({ pressed }) => ({
        height: 48,
        borderRadius: radius.full,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        backgroundColor: disabled ? colors.fill : colors.accent,
        opacity: pressed && process.env.EXPO_OS !== 'android' ? 0.85 : 1,
      })}>
      <ThemedText
        variant="callout"
        style={{ fontWeight: '600', letterSpacing: 0.1, color: disabled ? colors.tertiaryLabel : colors.onTint }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

/** Material 3 text button. */
export function TextButton({ title, onPress, muted }: { title: string; onPress: () => void; muted?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      android_ripple={{ color: colors.accentSoft as string, borderless: false }}
      style={({ pressed }) => ({
        height: 40,
        borderRadius: radius.full,
        overflow: 'hidden',
        paddingHorizontal: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        opacity: pressed && process.env.EXPO_OS !== 'android' ? 0.6 : 1,
      })}>
      <ThemedText variant="subhead" style={{ fontWeight: '600', color: muted ? colors.secondaryLabel : colors.accent }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

/** Page frame for the Android auth screens: headline on the left, content below. */
export function MaterialAuthPage({ headline, body, children }: { headline: string; body: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.md }}>
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radius.lg + 2,
            backgroundColor: colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="leaf" size={28} color={colors.accent} />
        </View>
        <ThemedText variant="title" style={{ fontSize: 32, fontWeight: '400', lineHeight: 40 }}>
          {headline}
        </ThemedText>
        <ThemedText variant="subhead" style={{ fontSize: 16 }}>
          {body}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

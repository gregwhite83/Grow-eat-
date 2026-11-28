import { useState } from 'react';
import { Pressable, TextInput, TextInputProps, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { colors, spacing, type } from '@/theme';

/** iOS settings-style text field row, for use inside a Group. */
export function IOSField({ secure, ...props }: TextInputProps & { secure?: boolean }) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingLeft: spacing.lg }}>
      <TextInput
        placeholderTextColor={colors.tertiaryLabel}
        selectionColor={colors.accent}
        secureTextEntry={secure && hidden}
        style={[type.body, { flex: 1, paddingVertical: spacing.md, paddingRight: secure ? 0 : spacing.lg }]}
        {...props}
      />
      {secure && (
        <Pressable
          onPress={() => setHidden((h) => !h)}
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          hitSlop={8}
          style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
          <Icon name={hidden ? 'show' : 'hide'} size={18} color={colors.secondaryLabel} />
        </Pressable>
      )}
    </View>
  );
}

/** Plain tinted text button, iOS style. */
export function IOSLink({ title, onPress, muted }: { title: string; onPress: () => void; muted?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={6}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, alignSelf: 'center', paddingVertical: spacing.sm })}>
      <ThemedText variant="body" style={{ color: muted ? colors.secondaryLabel : colors.accent }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

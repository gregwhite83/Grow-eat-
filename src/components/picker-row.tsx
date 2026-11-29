import { Host, Picker } from '@expo/ui';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme';

/** A settings-style row with a native menu picker on the right. */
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
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        paddingLeft: spacing.lg,
        paddingRight: spacing.sm,
        minHeight: 48,
      }}>
      <ThemedText variant="body">{label}</ThemedText>
      <Host matchContents>
        <Picker selectedValue={value} onValueChange={onChange} appearance="menu" accessibilityLabel={label}>
          {options.map((o) => (
            <Picker.Item key={String(o.value)} label={o.label} value={o.value} />
          ))}
        </Picker>
      </Host>
    </View>
  );
}

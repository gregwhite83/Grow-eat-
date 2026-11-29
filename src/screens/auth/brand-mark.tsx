import { View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { colors, spacing } from '@/theme';

/** App mark shown above the auth forms. */
export function BrandMark({ subtitle, align = 'center' }: { subtitle: string; align?: 'center' | 'flex-start' }) {
  return (
    <View style={{ alignItems: align, gap: spacing.sm }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 18,
          borderCurve: 'continuous',
          backgroundColor: colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name="leaf" size={32} color={colors.accent} />
      </View>
      <ThemedText variant="title" style={{ fontSize: 28 }}>
        Grow eat
      </ThemedText>
      <ThemedText variant="subhead" style={{ textAlign: align === 'center' ? 'center' : 'left' }}>
        {subtitle}
      </ThemedText>
    </View>
  );
}

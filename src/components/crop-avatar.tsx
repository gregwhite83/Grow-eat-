import { Text, View } from 'react-native';

import { colors, radius } from '@/theme';

/** The crop's picture. The emoji is content art here, not a UI icon. */
export function CropAvatar({ emoji, size = 40 }: { emoji: string; size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        backgroundColor: colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontSize: size * 0.55 }}>{emoji}</Text>
    </View>
  );
}

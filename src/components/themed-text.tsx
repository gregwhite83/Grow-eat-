import { Text, TextProps } from 'react-native';

import { type, TypeVariant } from '@/theme';

export function ThemedText({ variant = 'body', style, ...props }: TextProps & { variant?: TypeVariant }) {
  return <Text style={[type[variant], style]} {...props} />;
}

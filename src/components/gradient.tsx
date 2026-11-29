import { ReactNode, useId } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

/** A rounded box with a gradient behind its children (drawn with SVG, no extra native module). */
export function GradientBox({
  colors,
  radial,
  style,
  children,
}: {
  colors: readonly [string, string, string];
  /** Radial glow from the top right, like the green banners. Otherwise top-left to bottom-right. */
  radial?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          {radial ? (
            <RadialGradient id={id} cx="85%" cy="30%" rx="110%" ry="130%" fx="85%" fy="30%">
              <Stop offset="0" stopColor={colors[0]} />
              <Stop offset="0.45" stopColor={colors[1]} />
              <Stop offset="1" stopColor={colors[2]} />
            </RadialGradient>
          ) : (
            <LinearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
              <Stop offset="0" stopColor={colors[0]} />
              <Stop offset="0.55" stopColor={colors[1]} />
              <Stop offset="1" stopColor={colors[2]} />
            </LinearGradient>
          )}
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

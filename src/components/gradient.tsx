import { ReactNode, useId, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * A rounded box with a gradient behind its children (drawn with SVG, no extra native module).
 * The SVG is sized in pixels from onLayout: percentage sizes did not stretch to the
 * box on Android, which left the gradient short of the card's edges.
 */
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
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      style={[{ overflow: 'hidden', backgroundColor: colors[1] }, style]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== size.width || height !== size.height) setSize({ width, height });
      }}>
      {size.width > 0 && (
        <Svg style={StyleSheet.absoluteFill} width={size.width} height={size.height}>
          <Defs>
            {radial ? (
              <RadialGradient
                id={id}
                cx={size.width * 0.85}
                cy={size.height * 0.3}
                rx={size.width * 1.1}
                ry={size.height * 1.3}
                fx={size.width * 0.85}
                fy={size.height * 0.3}
                gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={colors[0]} />
                <Stop offset="0.45" stopColor={colors[1]} />
                <Stop offset="1" stopColor={colors[2]} />
              </RadialGradient>
            ) : (
              <LinearGradient
                id={id}
                x1={0}
                y1={0}
                x2={size.width * 0.6}
                y2={size.height}
                gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={colors[0]} />
                <Stop offset="0.55" stopColor={colors[1]} />
                <Stop offset="1" stopColor={colors[2]} />
              </LinearGradient>
            )}
          </Defs>
          <Rect x={0} y={0} width={size.width} height={size.height} fill={`url(#${id})`} />
        </Svg>
      )}
      {children}
    </View>
  );
}

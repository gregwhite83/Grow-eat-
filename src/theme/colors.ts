import { ColorValue, DynamicColorIOS, Platform } from 'react-native';
import { Color } from 'expo-router';

/**
 * One palette for the whole app.
 * Surfaces and text use platform semantic colors, so light/dark mode and
 * accessibility settings are handled by the OS. Brand and feature tints are
 * fixed light/dark pairs (DynamicColorIOS on iOS keeps them static-safe).
 */

const ios = process.env.EXPO_OS === 'ios';

/** Light/dark pair that is safe to use in static style objects. */
function pair(light: string, dark: string): ColorValue {
  return ios ? DynamicColorIOS({ light, dark }) : light;
}

export const colors = {
  // Text
  label: Platform.select<ColorValue>({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    default: '#1c1c1e',
  }),
  secondaryLabel: Platform.select<ColorValue>({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: '#6c6c70',
  }),
  tertiaryLabel: Platform.select<ColorValue>({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.outline,
    default: '#aeaeb2',
  }),

  // Surfaces (grouped style: page background + raised groups)
  background: Platform.select<ColorValue>({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surface,
    default: '#f2f3ee',
  }),
  groupBackground: Platform.select<ColorValue>({
    ios: Color.ios.secondarySystemGroupedBackground,
    android: Color.android.dynamic.surfaceContainer,
    default: '#ffffff',
  }),
  fill: Platform.select<ColorValue>({
    ios: Color.ios.tertiarySystemFill,
    android: Color.android.dynamic.surfaceContainerHighest,
    default: '#ebece6',
  }),
  separator: Platform.select<ColorValue>({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: '#d8dad2',
  }),

  // Brand: Grow eat leaf green
  accent: pair('#2E7D32', '#6CC070'),
  accentSoft: pair('#E3F1DF', '#1F3321'),

  // Feature tints
  water: pair('#1D72C9', '#5AA9EC'),
  waterSoft: pair('#E1EEFA', '#16283A'),
  warn: pair('#C2410C', '#F59A6B'),
  warnSoft: pair('#FCE7DA', '#3A2116'),
  indoors: pair('#7451C2', '#B39DF0'),

  /** Text on a filled accent/water button. Fixed in both modes. */
  onTint: '#ffffff',
} as const;

/** Colors for the growing-calendar rows. */
export const calendarColors = {
  indoors: colors.indoors,
  outdoors: colors.accent,
  plant: colors.water,
  harvest: colors.warn,
} as const;

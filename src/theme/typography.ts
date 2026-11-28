import { TextStyle } from 'react-native';

import { colors } from './colors';

/** Mirrors the iOS text-style ramp so sizes feel native. */
export const type = {
  title: { fontSize: 22, fontWeight: '700', color: colors.label },
  headline: { fontSize: 17, fontWeight: '600', color: colors.label },
  body: { fontSize: 17, fontWeight: '400', color: colors.label },
  callout: { fontSize: 16, fontWeight: '400', color: colors.label },
  subhead: { fontSize: 15, fontWeight: '400', color: colors.secondaryLabel },
  footnote: { fontSize: 13, fontWeight: '400', color: colors.secondaryLabel },
  caption: { fontSize: 12, fontWeight: '500', color: colors.secondaryLabel },
  sectionHeader: { fontSize: 13, fontWeight: '400', color: colors.secondaryLabel, textTransform: 'uppercase' },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

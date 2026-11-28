import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1C2A1E',
    textSecondary: '#5B6B5D',
    background: '#F6F8F2',
    card: '#FFFFFF',
    border: '#E2E8DA',
    primary: '#2F7D32',
    primarySoft: '#E3F1DF',
    water: '#1E78C8',
    waterSoft: '#E1EEFA',
    warn: '#B54708',
    warnSoft: '#FDEBDD',
    harvest: '#C2410C',
    harvestSoft: '#FCE7DA',
    indoors: '#7C5CC4',
    indoorsSoft: '#EEE8FA',
  },
  dark: {
    text: '#E8EFE6',
    textSecondary: '#A3B2A4',
    background: '#0F1510',
    card: '#18211A',
    border: '#273228',
    primary: '#6CC070',
    primarySoft: '#1F3321',
    water: '#5AA9EC',
    waterSoft: '#16283A',
    warn: '#F5A35C',
    warnSoft: '#3A2414',
    harvest: '#F59A6B',
    harvestSoft: '#3A2116',
    indoors: '#B39DF0',
    indoorsSoft: '#2A2340',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const Fonts = Platform.select({
  ios: { rounded: 'ui-rounded' },
  default: { rounded: undefined },
});

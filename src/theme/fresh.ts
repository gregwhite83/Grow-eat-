/**
 * The new "fresh" look (mint background, deep green accent, white cards),
 * from the designs Greg shared on 29 Nov 2026. Screens move to it one at a
 * time; Today is first. Fixed light colours for now on every platform.
 */
export const fresh = {
  background: '#edf4ef',
  card: '#ffffff',
  ink: '#15241b',
  muted: '#6a7a70',
  line: '#dde7e0',
  green: '#178a57',
  greenDark: '#0f6b43',
  greenSoft: '#dff0e6',
  heroFrom: '#4fb27b',
  heroMid: '#1f7c4f',
  heroTo: '#135c39',
  water: '#2f80c9',
  waterSoft: '#e3effa',
  warn: '#c96d1a',
  frost: '#5aa7e0',
  frostCard: '#fff6e8',
  skyFrom: '#7fa6c4',
  skyMid: '#b7cbd9',
  skyTo: '#dfe8ee',
  skyInk: '#203747',
  skyMuted: '#304a5c',
  chipOnSky: 'rgba(255,255,255,0.85)',
  scrim: 'rgba(10,30,20,0.45)',
  white: '#ffffff',
} as const;

/** Sansita for headings (loaded in the root layout); body text stays the system font. */
export const freshFont = {
  heading: 'Sansita_700Bold',
  display: 'Sansita_800ExtraBold',
} as const;

export const freshRadius = {
  card: 22,
  hero: 24,
  pill: 9999,
  tile: 16,
} as const;

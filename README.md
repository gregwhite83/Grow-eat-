# Grow eat

A mobile app (iPhone and Android) that helps you choose fruit and veg to grow, shows when to sow and plant them (UK calendar), and tells you when to water.

Built with Expo (SDK 58), Expo Router and TypeScript. Everything is stored on the phone for now; there are no accounts yet.

## Try it on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. On a computer with Node.js installed, in this folder run:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code with your phone's camera (iPhone) or the Expo Go app (Android).

## What's in it

| Tab | What it does |
| --- | --- |
| Today | What needs watering today, and what you can sow or plant this month |
| What to grow | Suggestions filtered by season, space (pots or garden), experience and light |
| Seeds | Searchable library of 34 fruits, veg and herbs |
| My garden | Everything you're growing, with watering schedule and harvest dates |

Tap any seed for its growing calendar, spacing, depth, watering and tips, and to add it to your garden.

## Where things live

- `src/data/seeds.ts` – the seed library and sowing months
- `src/lib/growing.ts` – sowing, watering and harvest rules (pots dry faster, winter needs less water)
- `src/store/garden.tsx` – your plantings, saved on the device
- `src/app/` – screens (each file is a screen)

## Checks

```bash
npx tsc --noEmit
npx expo lint
```

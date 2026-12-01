// Which growing region a garden is in. See src/data/regions.ts for the rules.

import { CLIMATE_CODES, CLIMATE_GRID, CLIMATE_LETTERS, CLIMATE_STEP } from '@/data/climate-grid';
import { getRegion, Region, REGIONS } from '@/data/regions';

const COLS = Math.round(360 / CLIMATE_STEP);
const ROWS = Math.round(180 / CLIMATE_STEP);

let cells: Uint8Array | null = null;

/** Unpack the map the first time it's needed: runs of a letter (the climate) and a count. */
function grid(): Uint8Array {
  if (cells) return cells;
  const out = new Uint8Array(COLS * ROWS);
  let at = 0;
  let i = 0;
  while (i < CLIMATE_GRID.length) {
    const code = Math.max(0, CLIMATE_LETTERS.indexOf(CLIMATE_GRID[i]));
    i++;
    let n = 0;
    while (i < CLIMATE_GRID.length) {
      const d = CLIMATE_GRID.charCodeAt(i) - 48;
      if (d < 0 || d > 9) break;
      n = n * 10 + d;
      i++;
    }
    out.fill(code, at, at + (n || 1));
    at += n || 1;
  }
  cells = out;
  return out;
}

/** Climate map code at a place, e.g. "Cfb", or null out at sea. */
export function climateCodeAt(latitude: number, longitude: number): string | null {
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor((90 - latitude) / CLIMATE_STEP)));
  const lon = ((((longitude + 180) % 360) + 360) % 360);
  const col = Math.min(COLS - 1, Math.floor(lon / CLIMATE_STEP));
  const code = grid()[row * COLS + col];
  return CLIMATE_CODES[code] || null;
}

/** The region for a place from its country and climate, or null if no region covers it yet. */
export function regionAt(latitude: number, longitude: number, countryCode?: string | null): Region | null {
  const country = countryCode?.toUpperCase();
  const byCountry = REGIONS.find((r) => country && r.countries?.includes(country));
  if (byCountry) return byCountry;
  const code = climateCodeAt(latitude, longitude);
  if (!code) return null;
  const half = latitude >= 0 ? 'north' : 'south';
  const matches = REGIONS.filter(
    (r) =>
      r.climates?.includes(code) &&
      (!r.hemisphere || r.hemisphere === half) &&
      (r.maxLatitude == null || Math.abs(latitude) <= r.maxLatitude),
  );
  return matches.sort((a, b) => a.priority - b.priority).at(0) ?? null;
}

export type GardenClimate = {
  /** The region in use, or null when no region covers the garden yet. */
  region: Region | null;
  /** True when the person picked the region themselves. */
  chosen: boolean;
  /** Whether the app's sowing dates fit this garden. Without a location the UK dates are used. */
  datesFit: boolean;
};

export function gardenClimate(
  place: { latitude: number; longitude: number; countryCode?: string; climate?: string } | null,
): GardenClimate {
  if (!place) return { region: getRegion('uk') ?? null, chosen: false, datesFit: true };
  const picked = getRegion(place.climate);
  const region = picked ?? regionAt(place.latitude, place.longitude, place.countryCode);
  return { region, chosen: !!picked, datesFit: !!region?.datesReady };
}

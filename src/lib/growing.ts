import { Seed } from '@/data/seeds';
import { addDays, currentMonth, daysBetween, todayISO } from '@/lib/dates';

export type Location = 'pot' | 'ground';
export type Stage = 'sown' | 'planted';

export type Planting = {
  id: string;
  seedId: string;
  /** Optional variety within the crop, e.g. 'sungold'. */
  varietyId?: string;
  location: Location;
  stage: Stage;
  /** Date sown or planted. */
  startedOn: string;
  lastWateredOn: string | null;
  createdAt: number;
};

export type SowAction = 'indoors' | 'outdoors' | 'plant';

/** What you can do with this seed in the given month. */
export function sowActionsFor(seed: Seed, month: number = currentMonth()): SowAction[] {
  const out: SowAction[] = [];
  if (seed.sowIndoors.includes(month)) out.push('indoors');
  if (seed.sowOutdoors.includes(month)) out.push('outdoors');
  // Crops grown from plants, sets, tubers or canes (no seed sowing) start by planting.
  if (isPlantedNotSown(seed) && seed.plantOut.includes(month)) out.push('plant');
  return out;
}

export function isPlantedNotSown(seed: Seed): boolean {
  return seed.sowIndoors.length === 0 && seed.sowOutdoors.length === 0;
}

export function canStartNow(seed: Seed, month: number = currentMonth()): boolean {
  return sowActionsFor(seed, month).length > 0;
}

export const SOW_ACTION_LABEL: Record<SowAction, string> = {
  indoors: 'Sow indoors',
  outdoors: 'Sow outside',
  plant: 'Plant now',
};

/** Next month (looking forward from `month`) when you can start this seed. */
export function nextStartMonth(seed: Seed, month: number = currentMonth()): number | null {
  for (let i = 1; i <= 12; i++) {
    const m = ((month - 1 + i) % 12) + 1;
    if (canStartNow(seed, m)) return m;
  }
  return null;
}

const isWinter = (month: number) => month === 11 || month === 12 || month === 1 || month === 2;
const isPeakSummer = (month: number) => month === 6 || month === 7 || month === 8;

/**
 * How many days between waterings for this planting right now.
 * Pots dry out about twice as fast; winter halves the need; peak summer
 * shortens it a little. Never more often than daily.
 */
export function wateringIntervalDays(seed: Seed, location: Location, month: number = currentMonth()): number {
  let days = seed.waterEveryDays;
  if (location === 'pot') days = days / 2;
  if (isWinter(month)) days = days * 2;
  else if (isPeakSummer(month)) days = days * 0.75;
  return Math.max(1, Math.round(days));
}

export type WaterStatus = {
  intervalDays: number;
  nextDueOn: string;
  /** Negative = overdue by that many days, 0 = due today. */
  dueInDays: number;
};

export function waterStatus(p: Planting, seed: Seed, today: string = todayISO()): WaterStatus {
  const intervalDays = wateringIntervalDays(seed, p.location);
  // A brand-new planting needs watering in on day one.
  const nextDueOn = p.lastWateredOn ? addDays(p.lastWateredOn, intervalDays) : p.startedOn;
  return { intervalDays, nextDueOn, dueInDays: daysBetween(today, nextDueOn) };
}

export function harvestWindow(p: Planting, seed: Seed): { from: string; to: string } {
  // Bought plants are a few weeks ahead of seed.
  const head = p.stage === 'planted' ? 3 : 0;
  const [min, max] = seed.weeksToHarvest;
  return {
    from: addDays(p.startedOn, Math.max(0, min - head) * 7),
    to: addDays(p.startedOn, Math.max(1, max - head) * 7),
  };
}

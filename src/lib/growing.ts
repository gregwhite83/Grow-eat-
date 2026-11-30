import { Seed } from '@/data/seeds';
import { addDays, currentMonth, daysBetween, formatShort, fromISO, MONTHS, todayISO } from '@/lib/dates';

export type Location = 'pot' | 'ground';
export type Stage = 'sown' | 'planted';
/** Indoors covers windowsills and greenhouses. Missing on older plantings means outside. */
export type Setting = 'indoors' | 'outside';

export type Planting = {
  id: string;
  seedId: string;
  /** Optional variety within the crop, e.g. 'sungold'. */
  varietyId?: string;
  location: Location;
  setting?: Setting;
  stage: Stage;
  /** Growing space from the Planner (bed, greenhouse, pots...). */
  spaceId?: string;
  /** Date sown or planted. */
  startedOn: string;
  lastWateredOn: string | null;
  /** Last day you picked some of it (it keeps growing). */
  lastPickedOn?: string;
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
  /** Outside and due today, but today's rain will do the watering. */
  rainWillWater: boolean;
};

export const isOutside = (p: Planting) => p.setting !== 'indoors';

/**
 * When this planting needs water. For plants outside, a day with enough rain
 * (see `rainyDays` in lib/weather) counts as a watering.
 */
export function waterStatus(
  p: Planting,
  seed: Seed,
  today: string = todayISO(),
  rainDays: readonly string[] = [],
): WaterStatus {
  const intervalDays = wateringIntervalDays(seed, p.location);
  const dueFrom = (watered: string | null) => (watered ? addDays(watered, intervalDays) : p.startedOn);

  const byHand = dueFrom(p.lastWateredOn);
  let last = p.lastWateredOn;
  if (isOutside(p)) {
    for (const d of rainDays) {
      if (d >= p.startedOn && d <= today && (!last || d > last)) last = d;
    }
  }
  const nextDueOn = dueFrom(last);
  const dueInDays = daysBetween(today, nextDueOn);
  const rainWillWater = isOutside(p) && rainDays.includes(today) && daysBetween(today, byHand) <= 0 && dueInDays > 0;
  return { intervalDays, nextDueOn, dueInDays, rainWillWater };
}

/** Whether this planting is due on `day` (today or later), repeating every interval. */
export function dueOnDay(status: WaterStatus, today: string, day: string): boolean {
  if (day < today) return false;
  if (day === today) return status.dueInDays <= 0;
  let next = status.dueInDays <= 0 ? addDays(today, status.intervalDays) : status.nextDueOn;
  while (next <= day) {
    if (next === day) return true;
    next = addDays(next, status.intervalDays);
  }
  return false;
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

/** Ready to pick: on or after the start of its harvest window. */
export function isReadyToPick(p: Planting, seed: Seed, today: string = todayISO()): boolean {
  return today >= harvestWindow(p, seed).from;
}

/** How far from sowing to the first harvest, 0 to 1. */
export function growthProgress(p: Planting, seed: Seed, today: string = todayISO()): number {
  const { from } = harvestWindow(p, seed);
  const total = daysBetween(p.startedOn, from);
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0.04, daysBetween(p.startedOn, today) / total));
}

/** "Ready now", "Ready Jun", or "Ready Jun 2028" when it's over a year away. */
export function readyLabel(p: Planting, seed: Seed, today: string = todayISO()): string {
  if (isReadyToPick(p, seed, today)) return 'Ready now';
  const from = harvestWindow(p, seed).from;
  const d = fromISO(from);
  const far = daysBetween(today, from) > 300;
  return `Ready ${MONTHS[d.getMonth()]}${far ? ` ${d.getFullYear()}` : ''}`;
}

/** "Sown 4 Oct" or "Planted 18 Oct". */
export const startedLabel = (p: Planting) => `${p.stage === 'planted' ? 'Planted' : 'Sown'} ${formatShort(p.startedOn)}`;

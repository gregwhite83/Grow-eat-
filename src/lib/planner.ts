// The Planner's rules: what to sow when, crop rotation, companions in the same bed,
// succession planting and frost dates. Pure functions only; src/store/planner.tsx
// keeps the plans and spaces.

import { RotationGroup, ROTATION_GAP_YEARS, rotationGroupOf, SUCCESSION_WEEKS, groupLabel } from '@/data/rotation';
import { CalendarWindow, getSeed, getVariety, Seed } from '@/data/seeds';
import { addDays, MONTHS, toISO, todayISO, WEEKS_BY_MONTH } from '@/lib/dates';
import { isPlantedNotSown, Location, Setting } from '@/lib/growing';

/** How a plan starts: indoors (windowsill), in a greenhouse, or straight outside. */
export type StartHow = 'indoors' | 'greenhouse' | 'outside';
export type SpaceKind = 'bed' | 'greenhouse' | 'pots' | 'windowsill';
export type SeedStatus = 'have' | 'buy';

export type Space = {
  id: string;
  name: string;
  kind: SpaceKind;
  /** What grew here in past years, added by hand (year → rotation groups). */
  history: Record<string, RotationGroup[]>;
  createdAt: number;
};

export type Plan = {
  id: string;
  seedId: string;
  varietyId?: string;
  /** The growing year (1 Jan to 31 Dec). */
  year: number;
  spaceId?: string;
  start: StartHow;
  /** Succession planting: weeks between sowings, or null to sow once. */
  successionWeeks: number | null;
  seeds: SeedStatus;
  /** Dates sown (more than one with succession planting). */
  sowings: string[];
  /** Nothing left to sow for this plan this year. */
  done: boolean;
  createdAt: number;
};

export const START_LABEL: Record<StartHow, string> = { indoors: 'Indoors', greenhouse: 'Greenhouse', outside: 'Outside' };
export const KINDS: SpaceKind[] = ['bed', 'greenhouse', 'pots', 'windowsill'];
export const KIND_LABEL: Record<SpaceKind, string> = { bed: 'Bed', greenhouse: 'Greenhouse', pots: 'Pots', windowsill: 'Windowsill' };
/** Where each kind of space is, shown next to its name. */
export const KIND_WHERE: Record<SpaceKind, string> = { bed: 'Outside', greenhouse: 'Indoors', pots: 'Outside', windowsill: 'Indoors' };

/** What each kind of growing space means for pot/ground and indoors/outside. */
export const SPACE_SETS: Record<SpaceKind, { location: Location; setting: Setting; text: string }> = {
  bed: { location: 'ground', setting: 'outside', text: 'in the ground, outside' },
  greenhouse: { location: 'pot', setting: 'indoors', text: 'in a pot, indoors (greenhouses count as indoors)' },
  pots: { location: 'pot', setting: 'outside', text: 'in a pot, outside' },
  windowsill: { location: 'pot', setting: 'indoors', text: 'in a pot, indoors' },
};

export const thisYear = (today: string = todayISO()) => Number(today.slice(0, 4));

// ---------- Weeks in a real year ----------

/** Monday of ISO week `week` in `year`. */
export function weekMonday(year: number, week: number): string {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const day = jan4.getUTCDay() || 7;
  const monday = new Date(jan4.getTime() - (day - 1) * 86_400_000 + (week - 1) * 7 * 86_400_000);
  return toISO(new Date(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate()));
}

/** ISO week (1-52) and its year for a date. Week 53 counts as 52. */
export function weekOf(iso: string): { year: number; week: number } {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const year = date.getUTCFullYear();
  const week = Math.ceil(((date.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return { year, week: Math.min(week, 52) };
}

/** "18 Apr" for a week's Thursday. */
export function weekLabel(year: number, week: number): string {
  const thu = addDays(weekMonday(year, week), 3);
  return `${Number(thu.slice(8))} ${MONTHS[Number(thu.slice(5, 7)) - 1]}`;
}

// ---------- Frost ----------

/**
 * Rough average last spring frost for a place in the UK, from how far north it is.
 * Without a location, the UK average (mid April). A guide, not a forecast.
 */
export function lastFrostWeek(latitude?: number | null): number {
  if (latitude == null) return 16;
  if (latitude < 50.8) return 14;
  if (latitude < 51.8) return 15;
  if (latitude < 52.8) return 16;
  if (latitude < 53.8) return 17;
  if (latitude < 55) return 18;
  if (latitude < 57) return 19;
  return 20;
}

/** Weeks to move spring dates for a place: positive is later than the UK average. */
export const frostShift = (latitude?: number | null) => lastFrostWeek(latitude) - 16;

// ---------- Dates for a plan ----------

type Activity = CalendarWindow['activity'];

function weeksFromWindows(windows: CalendarWindow[], activity: Activity): number[] {
  const out = new Set<number>();
  for (const w of windows) {
    if (w.activity !== activity) continue;
    let week = w.fromWeek;
    for (let i = 0; i < 52; i++) {
      out.add(week);
      if (week === w.toWeek) break;
      week = week === 52 ? 1 : week + 1;
    }
  }
  return [...out].sort((a, b) => a - b);
}

function weeksFromMonths(months: number[]): number[] {
  return months.flatMap((m) => WEEKS_BY_MONTH[m - 1] ?? []).sort((a, b) => a - b);
}

/** Spring weeks (Feb to mid June) move with the local last frost; the rest stay put. */
function shiftSpring(weeks: number[], shift: number): number[] {
  if (shift === 0) return weeks;
  const out = new Set<number>();
  for (const w of weeks) out.add(w >= 6 && w <= 24 ? Math.min(52, Math.max(1, w + shift)) : w);
  return [...out].sort((a, b) => a - b);
}

export type PlanWeeks = { sow: number[]; plant: number[]; harvest: number[]; how: 'sow' | 'plant' };

/** The weeks to sow (or plant), plant out and harvest, for how this plan starts. */
export function planWeeks(plan: Pick<Plan, 'seedId' | 'varietyId' | 'start'>, seed: Seed, shift = 0): PlanWeeks {
  const variety = getVariety(seed, plan.varietyId);
  const windows = variety?.windows?.length ? variety.windows : null;
  const get = (a: Activity, months: number[]) => (windows ? weeksFromWindows(windows, a) : weeksFromMonths(months));
  const indoors = get('sowIndoors', seed.sowIndoors);
  const outdoors = get('sowOutdoors', seed.sowOutdoors);
  const plantOut = get('plantOut', seed.plantOut);
  const harvest = get('harvest', variety?.harvest.length ? variety.harvest : seed.harvest);

  if (isPlantedNotSown(seed) || (indoors.length === 0 && outdoors.length === 0)) {
    return { sow: shiftSpring(plantOut, plan.start === 'outside' ? shift : 0), plant: [], harvest, how: 'plant' };
  }
  if (plan.start === 'outside') {
    if (outdoors.length) return { sow: shiftSpring(outdoors, shift), plant: [], harvest, how: 'sow' };
    return { sow: indoors, plant: shiftSpring(plantOut, shift), harvest, how: 'sow' };
  }
  // Under cover: sow indoors, then plant out (a greenhouse crop stays in, so no frost shift).
  const sow = indoors.length ? indoors : outdoors;
  return { sow, plant: plan.start === 'greenhouse' ? plantOut : shiftSpring(plantOut, shift), harvest, how: 'sow' };
}

/** Which ways this crop can start, best first. */
export function startOptions(seed: Seed): StartHow[] {
  if (isPlantedNotSown(seed)) return ['outside', 'greenhouse'];
  const out: StartHow[] = [];
  if (seed.sowOutdoors.length) out.push('outside');
  if (seed.sowIndoors.length) out.push('indoors', 'greenhouse');
  return out.length ? out : ['outside'];
}

export const defaultSuccession = (seed: Seed): number | null =>
  seed.successionWeeks !== undefined ? seed.successionWeeks ?? null : SUCCESSION_WEEKS[seed.id] ?? null;

// ---------- What to do next ----------

export type NextStep = {
  /** now: you can sow this week. soon: within 8 weeks. later. missed: this year's chance has gone. done. */
  when: 'now' | 'soon' | 'later' | 'missed' | 'done';
  /** Monday of the week to sow (or plant). */
  on?: string;
  /** "Sow indoors", "Sow outside", "Plant", "Sow again". */
  verb: string;
  /** "This week", "From 12 Jan", "Missed for 2026". */
  label: string;
};

function verbFor(plan: Plan, w: PlanWeeks, again: boolean): string {
  if (w.how === 'plant') return 'Plant';
  const base = plan.start === 'outside' && w.plant.length === 0 ? 'Sow outside' : plan.start === 'greenhouse' ? 'Sow in the greenhouse' : 'Sow indoors';
  return again ? `${base}, again` : base;
}

/** The next sowing for a plan, counting succession sowings. */
export function nextStep(plan: Plan, seed: Seed, today: string = todayISO(), shift = 0): NextStep {
  const w = planWeeks(plan, seed, shift);
  const now = weekOf(today);
  if (plan.done) return { when: 'done', verb: '', label: plan.sowings.length ? `${w.how === 'plant' ? 'Planted' : 'Sown'}` : 'Done' };

  const last = plan.sowings.at(-1);
  // The first week we could sow from: this week (this year), the start of the plan's year, or after the last sowing.
  let fromYearWeek = plan.year > now.year ? 1 : plan.year === now.year ? now.week : 53;
  if (last && plan.successionWeeks) {
    const after = weekOf(addDays(last, plan.successionWeeks * 7));
    if (after.year > plan.year) fromYearWeek = 53;
    else if (after.year === plan.year) fromYearWeek = Math.max(fromYearWeek, after.week);
  } else if (last) {
    return { when: 'done', verb: '', label: 'Sown' };
  }
  const week = w.sow.find((x) => x >= fromYearWeek);
  if (week === undefined) {
    if (last) return { when: 'done', verb: '', label: 'Last sowing done' };
    return { when: 'missed', verb: verbFor(plan, w, false), label: `Missed for ${plan.year}` };
  }
  const on = weekMonday(plan.year, week);
  const verb = verbFor(plan, w, !!last);
  const days = Math.round((Date.parse(on) - Date.parse(today)) / 86_400_000);
  if (plan.year === now.year && week <= now.week) return { when: 'now', on, verb, label: 'This week' };
  return { when: days <= 56 ? 'soon' : 'later', on, verb, label: `From ${weekLabel(plan.year, week)}` };
}

// ---------- Months on the 12 month view ----------

export type MonthSlot = { year: number; month: number };

/** The 12 months starting with this one. */
export function twelveMonths(today: string = todayISO()): MonthSlot[] {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  return Array.from({ length: 12 }, (_, i) => ({ year: y + Math.floor((m - 1 + i) / 12), month: ((m - 1 + i) % 12) + 1 }));
}

const monthsOfWeeks = (weeks: number[]) => [...new Set(weeks.map((w) => WEEKS_BY_MONTH.findIndex((ws) => ws.includes(w)) + 1))].filter((m) => m > 0);

export type MonthMarks = { sow: boolean; plant: boolean; harvest: boolean };

/** What happens to a plan in each of the 12 months ahead. */
export function planMonths(plan: Plan, seed: Seed, slots: MonthSlot[], shift = 0): MonthMarks[] {
  const w = planWeeks(plan, seed, shift);
  const sow = monthsOfWeeks(w.sow);
  const plant = monthsOfWeeks(w.plant);
  const harvest = monthsOfWeeks(w.harvest);
  // Sown already: harvests follow the real sowing months.
  const sownMonths = plan.sowings.filter((d) => Number(d.slice(0, 4)) === plan.year).map((d) => Number(d.slice(5, 7)));
  const starts = sownMonths.length ? sownMonths : sow;
  return slots.map(({ year, month }) => ({
    sow: year === plan.year && sow.includes(month),
    plant: year === plan.year && plant.includes(month) && starts.some((s) => s <= month),
    // A harvest month counts this year after a spring sowing, and next year after an autumn one.
    harvest:
      harvest.includes(month) &&
      ((year === plan.year && starts.some((s) => s <= month)) || (year === plan.year + 1 && starts.some((s) => s > month))),
  }));
}

// ---------- Rotation and companions ----------

export const planGroup = (seedId: string) => rotationGroupOf(seedId, getSeed(seedId)?.family);

/** Rotation groups in a space for a year: what you planned there plus what you said grew there. */
export function groupsIn(space: Space, year: number, plans: Plan[]): RotationGroup[] {
  const out = new Set<RotationGroup>(space.history[String(year)] ?? []);
  for (const p of plans) {
    if (p.spaceId !== space.id || p.year !== year) continue;
    const g = planGroup(p.seedId);
    if (g) out.add(g);
  }
  return [...out];
}

export type Warning = { kind: 'rotation' | 'companion'; text: string; short: string };

/** Problems with growing this crop in this space in this year. */
export function warningsFor(
  input: { seedId: string; year: number; spaceId?: string; planId?: string },
  spaces: Space[],
  plans: Plan[],
): Warning[] {
  const space = spaces.find((s) => s.id === input.spaceId);
  if (!space) return [];
  const others = plans.filter((p) => p.id !== input.planId);
  const out: Warning[] = [];

  const group = planGroup(input.seedId);
  if (group && space.kind === 'bed') {
    for (let back = 1; back < ROTATION_GAP_YEARS; back++) {
      const y = input.year - back;
      if (groupsIn(space, y, others).includes(group)) {
        out.push({
          kind: 'rotation',
          short: `Rotation: ${groupLabel(group).toLowerCase()} was in ${space.name} in ${y}`,
          text: `${space.name} had ${groupLabel(group).toLowerCase()} in ${y}. Leave ${ROTATION_GAP_YEARS} years between, so pests and diseases don't build up.`,
        });
        break;
      }
    }
  }

  const seed = getSeed(input.seedId);
  const bad = new Set((seed?.companions ?? []).filter((c) => !c.good).map((c) => c.id));
  const clash = others.filter((p) => p.spaceId === space.id && p.year === input.year && bad.has(p.seedId));
  const names = [...new Set(clash.map((p) => getSeed(p.seedId)?.name ?? p.seedId))];
  if (names.length) {
    const reason = seed?.companions?.find((c) => c.id === clash[0].seedId)?.reason;
    out.push({
      kind: 'companion',
      short: `Keep apart: ${names.join(', ').toLowerCase()} in ${space.name}`,
      text: `Keep apart from ${names.join(' and ').toLowerCase()} in ${space.name}.${reason ? ` ${reason}` : ''}`,
    });
  }
  return out;
}

/** Spaces with no warnings for this crop and year. */
export function goodSpaces(input: { seedId: string; year: number; planId?: string }, spaces: Space[], plans: Plan[]): Space[] {
  return spaces.filter((s) => warningsFor({ ...input, spaceId: s.id }, spaces, plans).length === 0);
}

// Works out which phone reminders to send over the next week, from the garden,
// the weather forecast and the reminder settings. Pure functions only, so the
// rules are easy to read and test; src/store/reminders.tsx does the scheduling.

import { getSeed, Seed, SEEDS } from '@/data/seeds';
import { addDays, fromISO, MONTHS_LONG, todayISO } from '@/lib/dates';
import { canStartNow, dueOnDay, isOutside, Planting, waterStatus } from '@/lib/growing';
import { Plan, planWeeks, weekMonday } from '@/lib/planner';
import { FROST_AT_C, Forecast, RAIN_WATERS_MM, rainyDays, showTemp } from '@/lib/weather';

/** Minutes after midnight, e.g. 7:30 am = 450. */
export type TimeOfDay = number;

export type ReminderSettings = {
  water: boolean;
  /** Skip plants outside on days with enough rain forecast. */
  skipRain: boolean;
  waterAt: TimeOfDay;
  frost: boolean;
  frostAt: TimeOfDay;
  sow: boolean;
  /** Set once the person has answered the "Turn on reminders" card on Today. */
  asked: boolean;
};

export const DEFAULT_REMINDERS: ReminderSettings = {
  water: false,
  skipRain: true,
  waterAt: 7 * 60 + 30,
  frost: false,
  frostAt: 18 * 60,
  sow: false,
  asked: false,
};

/**
 * Watering reminders are booked this many days ahead, so they keep coming for a while
 * even if the app isn't opened. Rain is only known for the first week.
 */
export const WATER_DAYS_AHEAD = 21;

/** Sowing reminders go out at 9 am on the 1st of the month. */
export const SOW_AT: TimeOfDay = 9 * 60;

export const WATER_TIMES: TimeOfDay[] = [6 * 60, 6 * 60 + 30, 7 * 60, 7 * 60 + 30, 8 * 60, 8 * 60 + 30, 9 * 60, 10 * 60];
export const FROST_TIMES: TimeOfDay[] = [16 * 60, 17 * 60, 18 * 60, 19 * 60, 20 * 60, 21 * 60];

export const anyOn = (s: ReminderSettings) => s.water || s.frost || s.sow;

/** "7:30 am", "6:00 pm". */
export function formatTime(t: TimeOfDay): string {
  const h = Math.floor(t / 60);
  const m = t % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

export type ReminderKind = 'water' | 'frost' | 'sow';

export type Reminder = {
  kind: ReminderKind;
  at: Date;
  title: string;
  body: string;
  /** Plantings to mark as watered from the notification's button. */
  plantingIds?: string[];
};

function atTime(iso: string, t: TimeOfDay): Date {
  const d = fromISO(iso);
  d.setHours(Math.floor(t / 60), t % 60, 0, 0);
  return d;
}

export function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Up to three names, then "and 2 more". */
function shortList(names: string[]): string {
  const unique = [...new Set(names)];
  if (unique.length <= 3) return listNames(unique);
  return `${unique.slice(0, 3).join(', ')} and ${unique.length - 3} more`;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

type Item = { p: Planting; seed: Seed };

/** Name for a planting in a sentence: "basil", "tomato seedlings". */
const nameOf = (i: Item) => i.seed.name.toLowerCase();

/** "Cover the strawberries and garlic with fleece and bring the basil in." */
export function frostAdvice(outside: Item[]): string {
  const pick = (xs: Item[]) => [...new Set(xs.map(nameOf))].slice(0, 3);
  const pots = pick(outside.filter((i) => i.p.location === 'pot'));
  const ground = pick(outside.filter((i) => i.p.location === 'ground'));
  const parts: string[] = [];
  if (ground.length) parts.push(`cover the ${listNames(ground)} with fleece`);
  if (pots.length) parts.push(`bring the ${listNames(pots)} in`);
  if (parts.length === 0) return 'Protect tender plants outside.';
  const sentence = parts.join(' and ');
  return `${sentence[0].toUpperCase()}${sentence.slice(1)}.`;
}

/**
 * Reminders from now until three weeks ahead (frost: one week). Watering and frost use the forecast
 * as it was when this ran, so the app re-plans every time it opens.
 */
export function planReminders(
  settings: ReminderSettings,
  plantings: Planting[],
  forecast: Forecast | null,
  now: Date = new Date(),
  hidden: ReadonlySet<string> = new Set(),
  /** Crops in the Planner. When there are any, sowing reminders follow the plan. */
  plans: Plan[] = [],
  /** Weeks to move spring dates for the local last frost. */
  shift = 0,
): Reminder[] {
  const today = todayISO(now);
  const out: Reminder[] = [];
  const items: Item[] = plantings
    .map((p) => {
      const seed = getSeed(p.seedId);
      return seed ? { p, seed } : null;
    })
    .filter((x): x is Item => !!x);
  const dayWeather = (d: string) => forecast?.days.find((x) => x.date === d);

  // Watering: each morning, the plants due that day.
  if (settings.water && items.length > 0) {
    const rainDays = settings.skipRain ? rainyDays(forecast, today) : [];
    const withStatus = items.map((i) => ({ ...i, status: waterStatus(i.p, i.seed, today, rainDays) }));
    for (let n = 0; n < WATER_DAYS_AHEAD; n++) {
      const day = addDays(today, n);
      const at = atTime(day, settings.waterAt);
      if (at <= now) continue;
      const due =
        n === 0
          ? withStatus.filter((i) => i.p.lastWateredOn !== today && i.status.dueInDays <= 0)
          : withStatus.filter((i) => dueOnDay(i.status, today, day));
      const wet = settings.skipRain && (dayWeather(day)?.rainMm ?? 0) >= RAIN_WATERS_MM;
      const rain = n === 0 ? withStatus.filter((i) => settings.skipRain && i.status.rainWillWater) : wet ? due.filter((i) => isOutside(i.p)) : [];
      const water = due.filter((i) => !rain.includes(i));
      if (water.length === 0) continue;

      const indoors = water.filter((i) => !isOutside(i.p));
      const names = shortList(water.map(nameOf));
      let body = `${names[0].toUpperCase()}${names.slice(1)}`;
      if (indoors.length === water.length) body += ' (indoors)';
      body += '.';
      if (rain.length > 0) {
        const mm = dayWeather(day)?.rainMm;
        body += ` ${shortList(rain.map((i) => i.seed.name))} skipped: ${mm ? `${mm} mm of ` : ''}rain is on the way.`;
      }
      out.push({
        kind: 'water',
        at,
        title: `Water ${plural(water.length, 'plant', 'plants')} today`,
        body,
        plantingIds: water.map((i) => i.p.id),
      });
    }
  }

  // Frost: the evening before a cold night, naming the plants outside.
  const outside = items.filter((i) => isOutside(i.p));
  if (settings.frost && forecast && outside.length > 0) {
    for (let n = 0; n < 7; n++) {
      const evening = addDays(today, n);
      const at = atTime(evening, settings.frostAt);
      if (at <= now) continue;
      // Tonight uses the hourly low until 9 am tomorrow; later nights use the next day's low.
      const low = n === 0 ? forecast.lowTonight : dayWeather(addDays(evening, 1))?.min;
      if (low === undefined || low > FROST_AT_C) continue;
      out.push({
        kind: 'frost',
        at,
        title: `Frost tonight, down to ${showTemp(low, forecast.unit)}°`,
        body: frostAdvice(outside),
      });
    }
  }

  // Sowing: 9 am on the 1st of the next three months.
  if (settings.sow) {
    for (let n = 0; n < 3; n++) {
      const first = new Date(now.getFullYear(), now.getMonth() + n, 1);
      first.setHours(Math.floor(SOW_AT / 60), SOW_AT % 60, 0, 0);
      if (first <= now) continue;
      const month = first.getMonth() + 1;
      const year = first.getFullYear();
      const planned = plans.filter((p) => !p.done && !hidden.has(p.seedId));
      const fromPlan = planned.length > 0;
      const crops = fromPlan
        ? [
            ...new Set(
              planned
                .filter((p) => {
                  const seed = getSeed(p.seedId);
                  if (!seed || p.year !== year) return false;
                  // Sown already and not sowing again: nothing to remind.
                  if (p.sowings.length > 0 && !p.successionWeeks) return false;
                  return planWeeks(p, seed, shift).sow.some((w) => Number(weekMonday(year, w).slice(5, 7)) === month);
                })
                .map((p) => getSeed(p.seedId)!.name),
            ),
          ]
        : SEEDS.filter((s) => !hidden.has(s.id) && canStartNow(s, month)).map((s) => s.name);
      if (crops.length === 0) continue;
      const named = crops.slice(0, 3).map((c, i) => (i === 0 ? c : c.toLowerCase()));
      const more = crops.length - named.length;
      out.push({
        kind: 'sow',
        at: first,
        title: `Time to sow in ${MONTHS_LONG[month - 1]}`,
        body: fromPlan
          ? `${listNames(named)}${more > 0 ? ` and ${more} more` : ''} from your plan can go in this month.`
          : `${listNames(named)} can go in now.${more > 0 ? ` ${more} more in Seeds.` : ''}`,
      });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

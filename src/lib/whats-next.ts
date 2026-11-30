import { Seed, SEEDS } from '@/data/seeds';
import { currentMonth, describeMonths, MONTHS } from '@/lib/dates';
import { Planting, sowActionsFor, SowAction } from '@/lib/growing';

/** A crop to start next, and how many months until you can (0 = now). */
export type Suggestion = { seed: Seed; action: SowAction; monthsAway: number };

/**
 * Crops to start in the space a finished plant leaves: ones for the same kind of
 * spot (indoors, or outside) that suit a pot if it was a pot. Ones you can start
 * this month come first, quickest to harvest first; if there aren't enough, the
 * next ones you can start fill the list.
 */
export function replacementsFor(
  p: Planting,
  finished: Seed,
  month: number = currentMonth(),
  count = 3,
  hidden: ReadonlySet<string> = new Set(),
): Suggestion[] {
  const indoors = p.setting === 'indoors';
  const out: Suggestion[] = [];
  for (const seed of SEEDS) {
    if (seed.id === finished.id || hidden.has(seed.id)) continue;
    if (p.location === 'pot' && !seed.potFriendly) continue;
    for (let ahead = 0; ahead < 12; ahead++) {
      const m = ((month - 1 + ahead) % 12) + 1;
      const actions = sowActionsFor(seed, m);
      const action = indoors ? actions.find((a) => a === 'indoors') : actions.find((a) => a === 'outdoors' || a === 'plant');
      if (action) {
        out.push({ seed, action, monthsAway: ahead });
        break;
      }
    }
  }
  return out
    .sort((a, b) => a.monthsAway - b.monthsAway || a.seed.weeksToHarvest[0] - b.seed.weeksToHarvest[0])
    .slice(0, count);
}

/** "Sow indoors now" or "Sow indoors from Feb". */
export function suggestionWhen(s: Suggestion, month: number = currentMonth()): string {
  const verb = s.action === 'indoors' ? 'Sow indoors' : s.action === 'outdoors' ? 'Sow outside' : 'Plant';
  if (s.monthsAway === 0) return `${verb} now`;
  return `${verb} from ${MONTHS[(month - 1 + s.monthsAway) % 12]}`;
}

/** "Ready in 3 weeks", "Ready in 2 months" or "Ready next year". */
export function readyInLabel(seed: Seed): string {
  const w = seed.weeksToHarvest[0];
  if (w <= 10) return `ready in ${w} weeks`;
  if (w < 52) return `ready in ${Math.round(w / 4.3)} months`;
  return 'ready next year or later';
}

/** When to start this crop again: "Sep–Oct". */
export function sowAgainMonths(seed: Seed, indoors: boolean): string {
  const months = indoors
    ? seed.sowIndoors.length ? seed.sowIndoors : seed.sowOutdoors.length ? seed.sowOutdoors : seed.plantOut
    : seed.sowOutdoors.length ? seed.sowOutdoors : seed.sowIndoors.length ? seed.sowIndoors : seed.plantOut;
  return describeMonths(months);
}

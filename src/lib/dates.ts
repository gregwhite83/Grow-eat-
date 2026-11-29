export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Today's date as YYYY-MM-DD in the phone's local time. */
export function todayISO(now: Date = new Date()): string {
  return toISO(now);
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = fromISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

export function currentMonth(now: Date = new Date()): number {
  return now.getMonth() + 1;
}

export function formatShort(iso: string): string {
  const d = fromISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function relativeDay(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  if (days < 0) return `${-days} days ago`;
  return `in ${days} days`;
}

/** Turn [3,4,5,9] into "Mar–May, Sep". Handles year wrap (Nov–Feb). */
export function describeMonths(months: number[]): string {
  if (months.length === 0) return '—';
  if (months.length === 12) return 'All year';
  const set = new Set(months);
  // Start a run at a month whose previous month is not included.
  const starts = [...set].filter((m) => !set.has(m === 1 ? 12 : m - 1)).sort((a, b) => a - b);
  return starts
    .map((start) => {
      let end = start;
      while (set.has(end === 12 ? 1 : end + 1)) end = end === 12 ? 1 : end + 1;
      return start === end ? MONTHS[start - 1] : `${MONTHS[start - 1]}–${MONTHS[end - 1]}`;
    })
    .join(', ');
}

// ---------- Weeks of the year ----------
// The seed library stores dates as week numbers (1-52). We read them against a fixed
// reference year (2026, whose week 1 starts on Monday 29 December 2025) so a week
// always means the same dates. Real calendars drift by a day or two a year, which
// doesn't matter for gardening.

const WEEK_ONE_MONDAY = Date.UTC(2025, 11, 29);

function weekStart(week: number): Date {
  return new Date(WEEK_ONE_MONDAY + (week - 1) * 7 * 86_400_000);
}

/** Month (1-12) a week mostly falls in: the month of its Thursday. */
export function monthOfWeek(week: number): number {
  return new Date(weekStart(week).getTime() + 3 * 86_400_000).getUTCMonth() + 1;
}

/** Weeks 1-52 grouped by month, for drawing a week calendar under month labels. */
export const WEEKS_BY_MONTH: number[][] = MONTHS.map((_, i) =>
  Array.from({ length: 52 }, (_, w) => w + 1).filter((w) => monthOfWeek(w) === i + 1),
);

/** ISO week number of a date, capped at 52 so it fits the library's weeks. */
export function currentWeek(now: Date = new Date()): number {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return Math.min(Math.max(week, 1), 52);
}

/** Whether a week falls inside a window that may run over New Year (e.g. 45 to 9). */
export function weekInWindow(week: number, fromWeek: number, toWeek: number): boolean {
  return fromWeek <= toWeek ? week >= fromWeek && week <= toWeek : week >= fromWeek || week <= toWeek;
}

function partOfMonth(d: Date): string {
  const day = d.getUTCDate();
  const part = day <= 10 ? 'early' : day <= 20 ? 'mid' : 'late';
  return `${part} ${MONTHS[d.getUTCMonth()]}`;
}

/** "Early Feb to late Apr" for weeks 6 to 18. Each week is placed by its Thursday, like the month strip. */
export function describeWeeks(fromWeek: number, toWeek: number): string {
  const length = fromWeek <= toWeek ? toWeek - fromWeek + 1 : 52 - fromWeek + 1 + toWeek;
  if (length >= 52) return 'All year';
  const thursday = (week: number) => new Date(weekStart(week).getTime() + 3 * 86_400_000);
  const start = partOfMonth(thursday(fromWeek));
  const end = partOfMonth(thursday(toWeek));
  const text = start === end ? start : `${start} to ${end}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

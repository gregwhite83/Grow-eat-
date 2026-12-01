// Seed library from the online database (Supabase), with a saved copy on the phone.
//
// How it saves money (see the "Grow eat: seed database design" doc):
// - The app ships with a built-in copy (src/data), so a new install works offline.
// - After a download, the library is saved on the phone and used from then on.
// - At most once a day the app asks for one number: the library version.
//   Only when that number is newer does it download, and then only the rows
//   that changed since the last download.
// - A download is used from the next time the app opens, so nothing on screen
//   changes while someone is using it.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { attachCompanions, COMPANION_PAIRS, type CompanionPair } from '@/data/companions';
import {
  replaceSeeds,
  type CalendarWindow,
  type Category,
  type Companion,
  type Difficulty,
  type Seed,
  type Sun,
  type Variety,
} from '@/data/seeds';

const SUPABASE_URL = 'https://vhpeuinoioogoixigloe.supabase.co';
// Publishable key: safe to ship in the app. The database only lets it read published seeds.
const SUPABASE_KEY = 'sb_publishable_lVU5ruPhW46FMD8krEvsNg_vpUQOGH4';
const REGION = 'uk';
const STORAGE_KEY = 'grow-eat/seed-library/v1';
const CHECK_EVERY_MS = 24 * 60 * 60 * 1000;

type Activity = 'sow indoors' | 'sow outdoors' | 'plant out' | 'harvest';

type CropRow = {
  id: string;
  name: string;
  category: Category;
  emoji: string;
  difficulty: Difficulty;
  pot_friendly: boolean;
  sun: Sun;
  sow_depth_cm: number | null;
  summary: string;
  tips: string[];
  family?: string | null;
  succession_weeks?: number | null;
  updated_at: string;
};

type VarietyRow = {
  id: string;
  crop_id: string;
  name: string;
  kind: string | null;
  description: string | null;
  taste: string | null;
  pot_friendly: boolean | null;
  weeks_to_harvest_min: number | null;
  weeks_to_harvest_max: number | null;
  spacing_cm: number | null;
  water_every_days: number | null;
  updated_at: string;
};

type WindowRow = {
  id: number;
  variety_id: string;
  activity: Activity;
  from_week: number;
  to_week: number;
  updated_at: string;
};

type CompanionRow = {
  crop_id: string;
  partner_id: string;
  effect: 'good' | 'bad';
  reason: string;
  updated_at: string;
};

type DeletedRow = { id: number; table_name: string; row_id: string; deleted_at: string };

/** What we keep on the phone: the raw rows, so later downloads can be merged in. */
type SavedLibrary = {
  version: number;
  checkedAt: number;
  /** Newest updated_at / deleted_at seen, used to ask only for newer rows. */
  since: string;
  crops: Record<string, CropRow>;
  varieties: Record<string, VarietyRow>;
  windows: Record<string, WindowRow>;
  /** Keyed "crop|partner", matching how the database records deleted pairs. */
  companions?: Record<string, CompanionRow>;
};

// ---------- Weeks to months ----------

/** Month (1-12) for each week of the year (index 1-52): the month that holds the week's Thursday. */
const MONTH_OF_WEEK: number[] = (() => {
  const out = [0];
  // ISO week 1 of 2026 starts on Monday 29 December 2025, so its Thursday is 1 January.
  const firstThursday = Date.UTC(2026, 0, 1);
  for (let w = 1; w <= 52; w++) {
    out.push(new Date(firstThursday + (w - 1) * 7 * 86400000).getUTCMonth() + 1);
  }
  return out;
})();

/** Months covered by a week window. Windows can run over New Year (e.g. week 45 to week 9). */
export function monthsForWeeks(fromWeek: number, toWeek: number): number[] {
  const months = new Set<number>();
  let w = fromWeek;
  for (let i = 0; i < 52; i++) {
    months.add(MONTH_OF_WEEK.at(w) ?? 1);
    if (w === toWeek) break;
    w = w === 52 ? 1 : w + 1;
  }
  return [...months];
}

/** Sorted in growing-year order, starting from the first month of the window. */
function monthsFor(windows: WindowRow[], activity: Activity): number[] {
  const months: number[] = [];
  for (const win of windows) {
    if (win.activity !== activity) continue;
    for (const m of monthsForWeeks(win.from_week, win.to_week)) if (!months.includes(m)) months.push(m);
  }
  return months;
}

const ACTIVITY_KEY: Record<Activity, CalendarWindow['activity']> = {
  'sow indoors': 'sowIndoors',
  'sow outdoors': 'sowOutdoors',
  'plant out': 'plantOut',
  harvest: 'harvest',
};
const ACTIVITY_ORDER: Activity[] = ['sow indoors', 'sow outdoors', 'plant out', 'harvest'];

function toWindows(rows: WindowRow[]): CalendarWindow[] {
  return [...rows]
    .sort((a, b) => ACTIVITY_ORDER.indexOf(a.activity) - ACTIVITY_ORDER.indexOf(b.activity) || a.from_week - b.from_week)
    .map((w) => ({ activity: ACTIVITY_KEY[w.activity], fromWeek: w.from_week, toWeek: w.to_week }));
}

// ---------- Rows to the app's Seed shape ----------

export function buildSeeds(lib: Pick<SavedLibrary, 'crops' | 'varieties' | 'windows' | 'companions'>): Seed[] {
  const windowsByVariety = new Map<string, WindowRow[]>();
  for (const win of Object.values(lib.windows)) {
    const list = windowsByVariety.get(win.variety_id) ?? [];
    list.push(win);
    windowsByVariety.set(win.variety_id, list);
  }
  const varietiesByCrop = new Map<string, VarietyRow[]>();
  for (const v of Object.values(lib.varieties)) {
    const list = varietiesByCrop.get(v.crop_id) ?? [];
    list.push(v);
    varietiesByCrop.set(v.crop_id, list);
  }

  const seeds: Seed[] = [];
  for (const crop of Object.values(lib.crops)) {
    const rows = (varietiesByCrop.get(crop.id) ?? []).sort((a, b) => a.name.localeCompare(b.name));
    if (rows.length === 0) continue;
    const allWindows = rows.flatMap((v) => windowsByVariety.get(v.id) ?? []);
    const harvest = monthsFor(allWindows, 'harvest');
    if (harvest.length === 0) continue;

    const varieties: Variety[] = rows.map((v) => {
      const own = windowsByVariety.get(v.id) ?? [];
      return {
        id: v.id.startsWith(`${crop.id}-`) ? v.id.slice(crop.id.length + 1) : v.id,
        name: v.name,
        kind: v.kind ?? '',
        description: v.description ?? '',
        taste: v.taste ?? '',
        harvest: monthsFor(own, 'harvest'),
        weeksToHarvest: [v.weeks_to_harvest_min ?? 0, v.weeks_to_harvest_max ?? v.weeks_to_harvest_min ?? 0],
        potFriendly: v.pot_friendly ?? crop.pot_friendly,
        windows: toWindows(own),
      };
    });
    const mins = rows.map((v) => v.weeks_to_harvest_min).filter((n): n is number => n != null);
    const maxes = rows.map((v) => v.weeks_to_harvest_max).filter((n): n is number => n != null);
    const first = rows.at(0);

    seeds.push({
      id: crop.id,
      name: crop.name,
      emoji: crop.emoji,
      category: crop.category,
      difficulty: crop.difficulty,
      potFriendly: crop.pot_friendly,
      sun: crop.sun,
      sowIndoors: monthsFor(allWindows, 'sow indoors'),
      sowOutdoors: monthsFor(allWindows, 'sow outdoors'),
      plantOut: monthsFor(allWindows, 'plant out'),
      harvest,
      waterEveryDays: first?.water_every_days ?? 3,
      weeksToHarvest: [mins.length ? Math.min(...mins) : 0, maxes.length ? Math.max(...maxes) : 0],
      spacingCm: first?.spacing_cm ?? 30,
      sowDepthCm: crop.sow_depth_cm == null ? null : Number(crop.sow_depth_cm),
      summary: crop.summary,
      tips: crop.tips ?? [],
      family: crop.family ?? null,
      successionWeeks: crop.succession_weeks ?? null,
      varieties,
    });
  }

  // Until companions have been downloaded, use the pairs built into the app.
  const saved = Object.values(lib.companions ?? {});
  const pairs: CompanionPair[] = saved.length
    ? saved.map((c) => [c.crop_id, c.partner_id, c.effect, c.reason])
    : COMPANION_PAIRS;
  attachCompanions(seeds, pairs);
  return seeds;
}

/**
 * Companions for a crop, good ones first. Crops you've hidden are left out of the
 * good list (hiddenGood says which), but stay in the bad list as a warning.
 */
export function companionsOf(
  seed: Seed,
  hidden: ReadonlySet<string> = new Set(),
): { good: Companion[]; bad: Companion[]; hiddenGood: Companion[] } {
  const list = seed.companions ?? [];
  const good = list.filter((c) => c.good);
  return {
    good: good.filter((c) => !hidden.has(c.id)),
    hiddenGood: good.filter((c) => hidden.has(c.id)),
    bad: list.filter((c) => !c.good),
  };
}

// ---------- Network ----------

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_KEY, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Seed library ${res.status} for ${path.split('?')[0]}`);
  return (await res.json()) as T;
}

/** The database sends at most this many rows per request, so bigger tables are read in pages. */
const PAGE = 1000;

/** Every row of a query, a page at a time. `order` must give a fixed order (e.g. the primary key). */
async function getAll<T>(path: string, order: string): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await get<T[]>(`${path}&order=${order}&limit=${PAGE}&offset=${offset}`);
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

const newer = (since: string) => (since ? `&updated_at=gt.${encodeURIComponent(since)}` : '');

// ---------- Saved copy ----------

async function readSaved(): Promise<SavedLibrary | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedLibrary) : null;
  } catch {
    return null;
  }
}

/**
 * Start-up step: use the saved copy if there is one, otherwise keep the built-in copy.
 * Resolves quickly (a read from the phone, no network).
 */
export async function loadSavedSeedLibrary(): Promise<boolean> {
  const saved = await readSaved();
  if (!saved) return false;
  try {
    const seeds = buildSeeds(saved);
    if (seeds.length === 0) return false;
    replaceSeeds(seeds);
    return true;
  } catch {
    return false;
  }
}

/**
 * Background step: at most once a day, check the version number and download only what changed.
 * The result is saved and used from the next start-up. Never throws.
 */
export async function syncSeedLibrary(
  now: number = Date.now(),
  { force = false }: { force?: boolean } = {},
): Promise<'skipped' | 'unchanged' | 'updated' | 'failed'> {
  try {
    const saved = await readSaved();
    // A copy saved before companions existed is brought up to date straight away.
    if (!force && saved?.companions && now - saved.checkedAt < CHECK_EVERY_MS) return 'skipped';

    const [{ version }] = await get<{ version: number }[]>('library_version?select=version');
    if (saved?.companions && saved.version === version) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, checkedAt: now }));
      return 'unchanged';
    }

    // A copy saved before companions were added gets a full download once.
    const base = saved?.companions ? saved : null;
    const since = base?.since ?? '';
    const [crops, varieties, windows, companions, deleted] = await Promise.all([
      getAll<CropRow>(
        `crops?select=id,name,category,emoji,difficulty,pot_friendly,sun,sow_depth_cm,summary,tips,family,succession_weeks,updated_at${newer(since)}`,
        'id',
      ),
      getAll<VarietyRow>(
        `varieties?select=id,crop_id,name,kind,description,taste,pot_friendly,weeks_to_harvest_min,weeks_to_harvest_max,spacing_cm,water_every_days,updated_at${newer(since)}`,
        'id',
      ),
      getAll<WindowRow>(
        `calendar_windows?select=id,variety_id,activity,from_week,to_week,updated_at&region_id=eq.${REGION}${newer(since)}`,
        'id',
      ),
      getAll<CompanionRow>(`companions?select=crop_id,partner_id,effect,reason,updated_at${newer(since)}`, 'crop_id,partner_id'),
      since
        ? getAll<DeletedRow>(`deleted_rows?select=id,table_name,row_id,deleted_at&deleted_at=gt.${encodeURIComponent(since)}`, 'id')
        : Promise.resolve([] as DeletedRow[]),
    ]);

    const next: SavedLibrary = {
      version,
      checkedAt: now,
      since,
      crops: { ...(base?.crops ?? {}) },
      varieties: { ...(base?.varieties ?? {}) },
      windows: { ...(base?.windows ?? {}) },
      companions: { ...(base?.companions ?? {}) },
    };
    const pairs = next.companions ?? {};
    for (const d of deleted) {
      if (d.table_name === 'crops') delete next.crops[d.row_id];
      if (d.table_name === 'varieties') delete next.varieties[d.row_id];
      if (d.table_name === 'calendar_windows') delete next.windows[d.row_id];
      if (d.table_name === 'companions') delete pairs[d.row_id];
    }
    for (const c of crops) next.crops[c.id] = c;
    for (const v of varieties) next.varieties[v.id] = v;
    for (const w of windows) next.windows[String(w.id)] = w;
    for (const c of companions) pairs[`${c.crop_id}|${c.partner_id}`] = c;

    const stamps = [...crops, ...varieties, ...windows, ...companions].map((r) => r.updated_at).concat(deleted.map((d) => d.deleted_at));
    next.since = stamps.reduce((a, b) => (b > a ? b : a), since);

    // Only keep a library that would actually work in the app.
    if (buildSeeds(next).length === 0) return 'failed';
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return 'updated';
  } catch {
    return 'failed';
  }
}

// ---------- Update now (Settings) ----------

const listeners = new Set<() => void>();

/** Called when the seed library in use changes while the app is open. Returns an unsubscribe function. */
export function onSeedLibraryChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Settings button: download any changes now instead of waiting for the daily check,
 * and switch the app over to them straight away.
 */
export async function updateSeedLibraryNow(): Promise<'unchanged' | 'updated' | 'failed'> {
  const result = await syncSeedLibrary(Date.now(), { force: true });
  if (result !== 'updated') return result === 'unchanged' ? 'unchanged' : 'failed';
  const used = await loadSavedSeedLibrary();
  if (!used) return 'failed';
  listeners.forEach((l) => l());
  return 'updated';
}

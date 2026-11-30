import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { getSeed } from '@/data/seeds';
import { todayISO } from '@/lib/dates';
import { isPlantedNotSown, Setting } from '@/lib/growing';
import { defaultSuccession, Plan, SeedStatus, Space, SPACE_SETS, StartHow, thisYear } from '@/lib/planner';
import { useAuth } from '@/store/auth';
import { useGarden } from '@/store/garden';

type Saved = { plans: Plan[]; spaces: Space[] };
type Undo = { label: string; restore: Saved } | null;

export type NewPlan = {
  seedId: string;
  varietyId?: string;
  year: number;
  spaceId?: string;
  start: StartHow;
  successionWeeks: number | null;
  seeds: SeedStatus;
};

type PlannerContextValue = {
  ready: boolean;
  plans: Plan[];
  spaces: Space[];
  addPlan: (input: NewPlan) => Plan;
  updatePlan: (id: string, change: Partial<NewPlan>) => void;
  removePlan: (id: string) => void;
  /** "Grow it again next year" from My garden: adds a plan for next year unless there is one already. */
  growNextYear: (input: { seedId: string; varietyId?: string; setting?: Setting }) => void;
  /** Sown it (or planted it): puts it in My garden and records the sowing. */
  markSown: (id: string, on?: string) => void;
  /** Stop succession sowings for this plan. */
  finishPlan: (id: string) => void;
  setSeeds: (id: string, seeds: SeedStatus) => void;
  addSpace: (input: Pick<Space, 'name' | 'kind'>) => Space;
  updateSpace: (id: string, change: Partial<Pick<Space, 'name' | 'kind' | 'history'>>) => void;
  removeSpace: (id: string) => void;
  /** The last removal, for the Undo bar. */
  undo: Undo;
  runUndo: () => void;
  dismissUndo: () => void;
};

const PlannerContext = createContext<PlannerContextValue | null>(null);

const keyFor = (owner: string) => `grow-eat/planner/v1/${owner}`;
/** Before the Planner, "grow it again next year" went on its own list. Read once and moved in. */
const oldNextYearKey = (owner: string) => `grow-eat/next-year/v1/${owner}`;
type OldNextYearItem = { seedId: string; varietyId?: string; setting?: Setting; addedOn: string };
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const makePlan = (input: NewPlan): Plan => ({ ...input, id: newId(), sowings: [], done: false, createdAt: Date.now() });

/** A plan for next year from a crop you grew, unless the same crop and variety is already planned that year. */
function withNextYear(plans: Plan[], input: { seedId: string; varietyId?: string; setting?: Setting }, today: string): Plan[] {
  const year = thisYear(today) + 1;
  if (plans.some((p) => p.seedId === input.seedId && p.varietyId === input.varietyId && p.year === year)) return plans;
  const seed = getSeed(input.seedId);
  const plan = makePlan({
    seedId: input.seedId,
    varietyId: input.varietyId,
    year,
    start: input.setting === 'indoors' ? 'indoors' : 'outside',
    successionWeeks: seed ? defaultSuccession(seed) : null,
    seeds: 'have',
  });
  return [...plans, plan];
}

/** Each account has its own plan and spaces, like the garden. */
export function PlannerProvider({ children }: { children: ReactNode }) {
  const { user, guest } = useAuth();
  const owner = user ? user.email : guest ? 'guest' : null;
  const { addPlanting } = useGarden();
  const [state, setState] = useState<{ owner: string | null; data: Saved; loadedOk: boolean }>({
    owner: null,
    data: { plans: [], spaces: [] },
    loadedOk: false,
  });
  const [undo, setUndo] = useState<Undo>(null);
  const changed = useRef(false);
  const ready = owner !== null && state.owner === owner;
  const data = useMemo(() => (ready ? state.data : { plans: [], spaces: [] }), [ready, state.data]);
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    changed.current = false;
    (async () => {
      let saved: Saved = { plans: [], spaces: [] };
      let loadedOk = false;
      try {
        const raw = await AsyncStorage.getItem(keyFor(owner));
        if (raw) saved = { plans: [], spaces: [], ...(JSON.parse(raw) as Partial<Saved>) };
        const oldRaw = await AsyncStorage.getItem(oldNextYearKey(owner));
        if (oldRaw) {
          const old = JSON.parse(oldRaw) as OldNextYearItem[];
          for (const n of old) saved = { ...saved, plans: withNextYear(saved.plans, n, n.addedOn) };
          // Save the merged plan before the old list goes, so nothing is lost if the app closes.
          await AsyncStorage.setItem(keyFor(owner), JSON.stringify(saved));
          await AsyncStorage.removeItem(oldNextYearKey(owner));
        }
        loadedOk = true;
      } catch {
        // Never save an empty plan over the real one after a storage hiccup.
      }
      if (!cancelled) {
        setState({ owner, data: saved, loadedOk });
        setUndo(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [owner]);

  useEffect(() => {
    if (!state.owner || (!state.loadedOk && !changed.current)) return;
    AsyncStorage.setItem(keyFor(state.owner), JSON.stringify(state.data)).catch(() => {});
  }, [state]);

  const edit = useCallback((fn: (d: Saved) => Saved) => {
    changed.current = true;
    setState((s) => ({ ...s, data: fn(s.data) }));
  }, []);


  const addPlan = useCallback((input: NewPlan) => {
    const p = makePlan(input);
    edit((d) => ({ ...d, plans: [...d.plans, p] }));
    return p;
  }, [edit]);

  const growNextYear = useCallback<PlannerContextValue['growNextYear']>((input) => {
    edit((d) => ({ ...d, plans: withNextYear(d.plans, input, todayISO()) }));
  }, [edit]);

  const updatePlan = useCallback((id: string, change: Partial<NewPlan>) => {
    edit((d) => ({ ...d, plans: d.plans.map((p) => (p.id === id ? { ...p, ...change } : p)) }));
  }, [edit]);

  const removePlan = useCallback((id: string) => {
    const before = dataRef.current;
    const plan = before.plans.find((p) => p.id === id);
    if (!plan) return;
    edit((d) => ({ ...d, plans: d.plans.filter((p) => p.id !== id) }));
    setUndo({ label: `${getSeed(plan.seedId)?.name ?? 'Plan'} removed`, restore: before });
  }, [edit]);

  const markSown = useCallback((id: string, on: string = todayISO()) => {
    const plan = dataRef.current.plans.find((p) => p.id === id);
    const seed = plan ? getSeed(plan.seedId) : undefined;
    if (!plan || !seed) return;
    const space = dataRef.current.spaces.find((s) => s.id === plan.spaceId);
    addPlanting({
      seedId: plan.seedId,
      varietyId: plan.varietyId,
      // The growing space decides, like the add sheet. Without one: how the plan starts, and the crop's usual pot/ground.
      setting: space ? SPACE_SETS[space.kind].setting : plan.start === 'outside' ? 'outside' : 'indoors',
      location: space ? SPACE_SETS[space.kind].location : seed.potFriendly ? 'pot' : 'ground',
      stage: isPlantedNotSown(seed) ? 'planted' : 'sown',
      startedOn: on,
      spaceId: space?.id,
    });
    edit((d) => ({
      ...d,
      plans: d.plans.map((p) => (p.id === id ? { ...p, sowings: [...p.sowings, on], done: !p.successionWeeks } : p)),
    }));
  }, [addPlanting, edit]);

  const finishPlan = useCallback((id: string) => {
    edit((d) => ({ ...d, plans: d.plans.map((p) => (p.id === id ? { ...p, done: true } : p)) }));
  }, [edit]);

  const setSeeds = useCallback((id: string, seeds: SeedStatus) => {
    edit((d) => ({ ...d, plans: d.plans.map((p) => (p.id === id ? { ...p, seeds } : p)) }));
  }, [edit]);

  const addSpace = useCallback((input: Pick<Space, 'name' | 'kind'>) => {
    const s: Space = { ...input, id: newId(), history: {}, createdAt: Date.now() };
    edit((d) => ({ ...d, spaces: [...d.spaces, s] }));
    return s;
  }, [edit]);

  const updateSpace = useCallback((id: string, change: Partial<Pick<Space, 'name' | 'kind' | 'history'>>) => {
    edit((d) => ({ ...d, spaces: d.spaces.map((s) => (s.id === id ? { ...s, ...change } : s)) }));
  }, [edit]);

  const removeSpace = useCallback((id: string) => {
    const before = dataRef.current;
    const space = before.spaces.find((s) => s.id === id);
    if (!space) return;
    edit((d) => ({
      spaces: d.spaces.filter((s) => s.id !== id),
      plans: d.plans.map((p) => (p.spaceId === id ? { ...p, spaceId: undefined } : p)),
    }));
    setUndo({ label: `${space.name} removed`, restore: before });
  }, [edit]);

  const runUndo = useCallback(() => {
    setUndo((u) => {
      if (u) edit(() => u.restore);
      return null;
    });
  }, [edit]);
  const dismissUndo = useCallback(() => setUndo(null), []);

  const value = useMemo(
    () => ({
      ready,
      plans: data.plans,
      spaces: data.spaces,
      addPlan,
      updatePlan,
      removePlan,
      growNextYear,
      markSown,
      finishPlan,
      setSeeds,
      addSpace,
      updateSpace,
      removeSpace,
      undo,
      runUndo,
      dismissUndo,
    }),
    [ready, data, addPlan, updatePlan, removePlan, growNextYear, markSown, finishPlan, setSeeds, addSpace, updateSpace, removeSpace, undo, runUndo, dismissUndo],
  );
  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { Location, Setting } from '@/lib/growing';
import { todayISO } from '@/lib/dates';
import { useAuth } from '@/store/auth';

/**
 * Crops to grow again next year, added when you harvest all of a plant.
 * A simple list for now: it moves into the Planner tab once that's built.
 */
export type NextYearItem = {
  id: string;
  seedId: string;
  varietyId?: string;
  setting: Setting;
  location: Location;
  addedOn: string;
};

type NextYearContextValue = {
  items: NextYearItem[];
  add: (input: Omit<NextYearItem, 'id' | 'addedOn'>) => void;
  remove: (id: string) => void;
};

const NextYearContext = createContext<NextYearContextValue | null>(null);

const keyFor = (owner: string) => `grow-eat/next-year/v1/${owner}`;
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Each account has its own list, like the garden. */
export function NextYearProvider({ children }: { children: ReactNode }) {
  const { user, guest } = useAuth();
  const owner = user ? user.email : guest ? 'guest' : null;
  const [state, setState] = useState<{ owner: string | null; items: NextYearItem[]; loadedOk: boolean }>({
    owner: null,
    items: [],
    loadedOk: false,
  });
  const changed = useRef(false);
  const ready = owner !== null && state.owner === owner;
  const items = useMemo(() => (ready ? state.items : []), [ready, state.items]);

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    changed.current = false;
    (async () => {
      let list: NextYearItem[] = [];
      let loadedOk = false;
      try {
        const raw = await AsyncStorage.getItem(keyFor(owner));
        if (raw) list = JSON.parse(raw) as NextYearItem[];
        loadedOk = true;
      } catch {
        // Never save an empty list over the real one after a storage hiccup.
      }
      if (!cancelled) setState({ owner, items: list, loadedOk });
    })();
    return () => {
      cancelled = true;
    };
  }, [owner]);

  useEffect(() => {
    if (!state.owner || (!state.loadedOk && !changed.current)) return;
    AsyncStorage.setItem(keyFor(state.owner), JSON.stringify(state.items)).catch(() => {});
  }, [state]);

  const add = useCallback<NextYearContextValue['add']>((input) => {
    changed.current = true;
    setState((s) => {
      // One entry per crop and variety is enough.
      const exists = s.items.some((i) => i.seedId === input.seedId && i.varietyId === input.varietyId);
      if (exists) return s;
      return { ...s, items: [...s.items, { ...input, id: newId(), addedOn: todayISO() }] };
    });
  }, []);

  const remove = useCallback((id: string) => {
    changed.current = true;
    setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
  }, []);

  const value = useMemo(() => ({ items, add, remove }), [items, add, remove]);
  return <NextYearContext.Provider value={value}>{children}</NextYearContext.Provider>;
}

export function useNextYear(): NextYearContextValue {
  const ctx = useContext(NextYearContext);
  if (!ctx) throw new Error('useNextYear must be used inside NextYearProvider');
  return ctx;
}

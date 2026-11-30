import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { todayISO } from '@/lib/dates';
import { useAuth } from '@/store/auth';

/** A crop you said "not for me" to. It isn't suggested anywhere until you show it again. */
export type HiddenCrop = { seedId: string; hiddenOn: string };

type HiddenContextValue = {
  ready: boolean;
  items: HiddenCrop[];
  /** Ids of hidden crops, for quick filtering. */
  hiddenIds: ReadonlySet<string>;
  isHidden: (seedId: string) => boolean;
  hide: (seedId: string) => void;
  show: (seedId: string) => void;
  /** The crop hidden most recently in this session, for the Undo bar. Cleared by dismissUndo. */
  justHidden: string | null;
  dismissUndo: () => void;
};

const HiddenContext = createContext<HiddenContextValue | null>(null);

const keyFor = (owner: string) => `grow-eat/hidden-crops/v1/${owner}`;

/** Each account has its own hidden list, like the garden. */
export function HiddenCropsProvider({ children }: { children: ReactNode }) {
  const { user, guest } = useAuth();
  const owner = user ? user.email : guest ? 'guest' : null;
  const [state, setState] = useState<{ owner: string | null; items: HiddenCrop[]; loadedOk: boolean }>({
    owner: null,
    items: [],
    loadedOk: false,
  });
  // Which account hid it too, so the Undo bar never carries over to the next person.
  const [undo, setUndo] = useState<{ owner: string | null; seedId: string } | null>(null);
  const justHidden = undo && undo.owner === owner ? undo.seedId : null;
  const changed = useRef(false);
  const ready = owner !== null && state.owner === owner;
  const items = useMemo(() => (ready ? state.items : []), [ready, state.items]);
  const hiddenIds = useMemo(() => new Set(items.map((i) => i.seedId)), [items]);

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    changed.current = false;
    (async () => {
      let list: HiddenCrop[] = [];
      let loadedOk = false;
      try {
        const raw = await AsyncStorage.getItem(keyFor(owner));
        if (raw) list = JSON.parse(raw) as HiddenCrop[];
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

  const hide = useCallback((seedId: string) => {
    changed.current = true;
    setState((s) =>
      s.items.some((i) => i.seedId === seedId) ? s : { ...s, items: [{ seedId, hiddenOn: todayISO() }, ...s.items] },
    );
    setUndo({ owner, seedId });
  }, [owner]);

  const show = useCallback((seedId: string) => {
    changed.current = true;
    setState((s) => ({ ...s, items: s.items.filter((i) => i.seedId !== seedId) }));
    setUndo((u) => (u?.seedId === seedId ? null : u));
  }, []);

  const isHidden = useCallback((seedId: string) => hiddenIds.has(seedId), [hiddenIds]);
  const dismissUndo = useCallback(() => setUndo(null), []);

  const value = useMemo(
    () => ({ ready, items, hiddenIds, isHidden, hide, show, justHidden, dismissUndo }),
    [ready, items, hiddenIds, isHidden, hide, show, justHidden, dismissUndo],
  );
  return <HiddenContext.Provider value={value}>{children}</HiddenContext.Provider>;
}

export function useHiddenCrops(): HiddenContextValue {
  const ctx = useContext(HiddenContext);
  if (!ctx) throw new Error('useHiddenCrops must be used inside HiddenCropsProvider');
  return ctx;
}

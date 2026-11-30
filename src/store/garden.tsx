import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { Location, Planting, Setting, Stage } from '@/lib/growing';
import { todayISO } from '@/lib/dates';
import { useAuth } from '@/store/auth';

/** Before gardens were kept per account, everyone shared this one. */
const SHARED_KEY = 'grow-eat/garden/v1';
const keyFor = (owner: string) => `grow-eat/garden/v2/${owner}`;

type GardenContextValue = {
  ready: boolean;
  plantings: Planting[];
  addPlanting: (input: {
    seedId: string;
    varietyId?: string;
    location: Location;
    setting: Setting;
    stage: Stage;
    startedOn: string;
    spaceId?: string;
  }) => Planting;
  /** Move a plant into a growing space, or out of one (undefined). */
  setPlantingSpace: (id: string, spaceId: string | undefined) => void;
  markWatered: (id: string, on?: string) => void;
  /** Water several plants at once ("Water all"). */
  markAllWatered: (ids: string[]) => void;
  /** You picked some and it keeps growing. */
  markPicked: (id: string) => void;
  removePlanting: (id: string) => void;
};

const GardenContext = createContext<GardenContextValue | null>(null);

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Each account has its own garden. Without an account the garden belongs to "guest". */
export function GardenProvider({ children }: { children: ReactNode }) {
  const { user, guest } = useAuth();
  const owner = user ? user.email : guest ? 'guest' : null;
  // The garden and whose it is, so switching accounts never shows the last person's plants.
  const [garden, setGarden] = useState<{ owner: string | null; plantings: Planting[]; loadedOk: boolean }>({
    owner: null,
    plantings: [],
    loadedOk: false,
  });
  const ready = owner !== null && garden.owner === owner;
  const plantings = useMemo(() => (ready ? garden.plantings : []), [ready, garden.plantings]);
  const changed = useRef(false);

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    changed.current = false;
    (async () => {
      let list: Planting[] = [];
      let loadedOk = false;
      try {
        const raw = await AsyncStorage.getItem(keyFor(owner));
        if (raw) list = JSON.parse(raw) as Planting[];
        else {
          // First open after the update: the first person to sign in keeps the old shared garden.
          const shared = await AsyncStorage.getItem(SHARED_KEY);
          if (shared) {
            list = JSON.parse(shared) as Planting[];
            await AsyncStorage.setItem(keyFor(owner), shared);
            await AsyncStorage.removeItem(SHARED_KEY);
          }
        }
        loadedOk = true;
      } catch {
        // Keep loadedOk false so a storage hiccup never saves an empty garden over the real one.
      }
      if (!cancelled) setGarden({ owner, plantings: list, loadedOk });
    })();
    return () => {
      cancelled = true;
    };
  }, [owner]);

  useEffect(() => {
    if (!garden.owner || (!garden.loadedOk && !changed.current)) return;
    AsyncStorage.setItem(keyFor(garden.owner), JSON.stringify(garden.plantings)).catch(() => {});
  }, [garden]);

  const setPlantings = useCallback((fn: (prev: Planting[]) => Planting[]) => {
    changed.current = true;
    setGarden((g) => ({ ...g, plantings: fn(g.plantings) }));
  }, []);

  // New plantings count as watered on the day they went in (you always water them in).
  const addPlanting = useCallback<GardenContextValue['addPlanting']>((input) => {
    const p: Planting = { ...input, id: newId(), lastWateredOn: input.startedOn, createdAt: Date.now() };
    setPlantings((prev) => [p, ...prev]);
    return p;
  }, [setPlantings]);

  const markWatered = useCallback((id: string, on: string = todayISO()) => {
    setPlantings((prev) => prev.map((p) => (p.id === id ? { ...p, lastWateredOn: on } : p)));
  }, [setPlantings]);

  const markAllWatered = useCallback((ids: string[]) => {
    const on = todayISO();
    setPlantings((prev) => prev.map((p) => (ids.includes(p.id) ? { ...p, lastWateredOn: on } : p)));
  }, [setPlantings]);

  const markPicked = useCallback((id: string) => {
    const on = todayISO();
    setPlantings((prev) => prev.map((p) => (p.id === id ? { ...p, lastPickedOn: on } : p)));
  }, [setPlantings]);

  const setPlantingSpace = useCallback((id: string, spaceId: string | undefined) => {
    setPlantings((prev) => prev.map((p) => (p.id === id ? { ...p, spaceId } : p)));
  }, [setPlantings]);

  const removePlanting = useCallback((id: string) => {
    setPlantings((prev) => prev.filter((p) => p.id !== id));
  }, [setPlantings]);

  const value = useMemo(
    () => ({ ready, plantings, addPlanting, setPlantingSpace, markWatered, markAllWatered, markPicked, removePlanting }),
    [ready, plantings, addPlanting, setPlantingSpace, markWatered, markAllWatered, markPicked, removePlanting],
  );

  return <GardenContext.Provider value={value}>{children}</GardenContext.Provider>;
}

export function useGarden(): GardenContextValue {
  const ctx = useContext(GardenContext);
  if (!ctx) throw new Error('useGarden must be used inside GardenProvider');
  return ctx;
}

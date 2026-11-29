import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { Location, Planting, Setting, Stage } from '@/lib/growing';
import { todayISO } from '@/lib/dates';

const STORAGE_KEY = 'grow-eat/garden/v1';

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
  }) => Planting;
  markWatered: (id: string, on?: string) => void;
  removePlanting: (id: string) => void;
};

const GardenContext = createContext<GardenContextValue | null>(null);

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function GardenProvider({ children }: { children: ReactNode }) {
  const [plantings, setPlantings] = useState<Planting[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setPlantings(JSON.parse(raw) as Planting[]);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(plantings)).catch(() => {});
  }, [plantings, ready]);

  // New plantings count as watered on the day they went in (you always water them in).
  const addPlanting = useCallback<GardenContextValue['addPlanting']>((input) => {
    const p: Planting = { ...input, id: newId(), lastWateredOn: input.startedOn, createdAt: Date.now() };
    setPlantings((prev) => [p, ...prev]);
    return p;
  }, []);

  const markWatered = useCallback((id: string, on: string = todayISO()) => {
    setPlantings((prev) => prev.map((p) => (p.id === id ? { ...p, lastWateredOn: on } : p)));
  }, []);

  const removePlanting = useCallback((id: string) => {
    setPlantings((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const value = useMemo(
    () => ({ ready, plantings, addPlanting, markWatered, removePlanting }),
    [ready, plantings, addPlanting, markWatered, removePlanting],
  );

  return <GardenContext.Provider value={value}>{children}</GardenContext.Provider>;
}

export function useGarden(): GardenContextValue {
  const ctx = useContext(GardenContext);
  if (!ctx) throw new Error('useGarden must be used inside GardenProvider');
  return ctx;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { fetchForecast, Forecast, Place, rainyDays } from '@/lib/weather';

const PLACE_KEY = 'grow-eat/place/v1';
const FORECAST_KEY = 'grow-eat/forecast/v1';
/** Fetch new weather when the saved forecast is older than this. */
const STALE_MS = 30 * 60 * 1000;

type PlaceContextValue = {
  ready: boolean;
  place: Place | null;
  setPlace: (place: Place) => void;
  forecast: Forecast | null;
  loadingWeather: boolean;
  weatherError: string | null;
  refreshWeather: () => void;
};

const PlaceContext = createContext<PlaceContextValue | null>(null);

type Cached = { place: Place; forecast: Forecast };

const samePlace = (a: Place | null, b: Place | null) =>
  !!a && !!b && a.latitude === b.latitude && a.longitude === b.longitude;

export function PlaceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [place, setPlaceState] = useState<Place | null>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loadingWeather, setLoading] = useState(false);
  const [weatherError, setError] = useState<string | null>(null);
  const inFlight = useRef<string | null>(null);

  // Load the saved place and the last forecast, so the card shows straight away.
  useEffect(() => {
    Promise.all([AsyncStorage.getItem(PLACE_KEY), AsyncStorage.getItem(FORECAST_KEY)])
      .then(([rawPlace, rawCache]) => {
        const saved = rawPlace ? (JSON.parse(rawPlace) as Place) : null;
        setPlaceState(saved);
        const cache = rawCache ? (JSON.parse(rawCache) as Cached) : null;
        if (cache && samePlace(cache.place, saved)) setForecast(cache.forecast);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const load = useCallback(async (p: Place, force: boolean, current: Forecast | null) => {
    if (!force && current && Date.now() - current.fetchedAt < STALE_MS) return;
    const key = `${p.latitude},${p.longitude}`;
    if (inFlight.current === key) return;
    inFlight.current = key;
    setLoading(true);
    try {
      const next = await fetchForecast(p);
      setForecast(next);
      setError(null);
      AsyncStorage.setItem(FORECAST_KEY, JSON.stringify({ place: p, forecast: next } satisfies Cached)).catch(() => {});
    } catch {
      setError("Couldn't get the weather. Check your connection.");
    } finally {
      inFlight.current = null;
      setLoading(false);
    }
  }, []);

  // Fetch when the place is known, and again when the app comes back to the front.
  useEffect(() => {
    if (!ready || !place) return;
    const first = setTimeout(() => load(place, false, forecast), 0);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') load(place, false, forecast);
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, [ready, place, forecast, load]);

  const setPlace = useCallback(
    (p: Place) => {
      setPlaceState(p);
      setForecast(null);
      AsyncStorage.setItem(PLACE_KEY, JSON.stringify(p)).catch(() => {});
      load(p, true, null);
    },
    [load],
  );

  const refreshWeather = useCallback(() => {
    if (place) load(place, true, forecast);
  }, [place, forecast, load]);

  const value = useMemo(
    () => ({ ready, place, setPlace, forecast, loadingWeather, weatherError, refreshWeather }),
    [ready, place, setPlace, forecast, loadingWeather, weatherError, refreshWeather],
  );
  return <PlaceContext.Provider value={value}>{children}</PlaceContext.Provider>;
}

export function usePlace(): PlaceContextValue {
  const ctx = useContext(PlaceContext);
  if (!ctx) throw new Error('usePlace must be used inside PlaceProvider');
  return ctx;
}

/** Days whose rain counts as watering for outdoor plants (empty without weather). */
export function useRainDays(today: string): string[] {
  const { forecast } = usePlace();
  return useMemo(() => rainyDays(forecast, today), [forecast, today]);
}

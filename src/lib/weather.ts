// Weather from Open-Meteo (free, no account or key): https://open-meteo.com
// Used for the Today screen: today's conditions, the week strip, frost
// warnings and skipping watering for outdoor plants on rainy days.

export type WeatherKind = 'sun' | 'part' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';

/** A place chosen by the user. Coordinates are rounded so only the area is kept. */
export type Place = {
  name: string;
  /** e.g. "Redland, Bristol" or "England". */
  detail: string;
  latitude: number;
  longitude: number;
  /** Two-letter country code, e.g. "GB" or "US". Missing on places saved before it was added. */
  countryCode?: string;
  /** Growing region the person picked in Settings (a region id). Missing = worked out from the place. */
  climate?: string;
};

export type TempUnit = 'C' | 'F';

/**
 * Countries (and US territories) that give the weather in Fahrenheit. Everywhere else uses Celsius.
 * Open-Meteo always answers in Celsius unless asked otherwise, so the app picks the unit itself.
 */
const FAHRENHEIT_COUNTRIES = new Set(['US', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM', 'BS', 'BZ', 'KY', 'LR', 'PW', 'FM', 'MH']);

export const unitForCountry = (countryCode?: string | null): TempUnit =>
  countryCode && FAHRENHEIT_COUNTRIES.has(countryCode.toUpperCase()) ? 'F' : 'C';

/** A temperature stored in Celsius, shown in the chosen unit and rounded, e.g. 34. */
export const showTemp = (celsius: number, unit: TempUnit = 'C') =>
  unit === 'F' ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);

export type DayWeather = {
  date: string; // YYYY-MM-DD
  kind: WeatherKind;
  /** e.g. "Light rain". Missing in forecasts saved before this was added. */
  text?: string;
  max: number;
  min: number;
  rainMm: number;
};

export type Forecast = {
  fetchedAt: number;
  /** Unit to show temperatures in. Figures are always kept in Celsius. Set from the place, not the API. */
  unit?: TempUnit;
  now: { temp: number; kind: WeatherKind; text: string };
  /** Lowest temperature from now until 9am tomorrow. */
  lowTonight: number;
  /** Past 7 days, today and the next 7 days. */
  days: DayWeather[];
};

/** Rain (mm in a day) that counts as watering for plants outside. */
export const RAIN_WATERS_MM = 3;
/** Overnight low at or below this gives a frost warning. */
export const FROST_AT_C = 1;

/** Round to 2 decimal places (about 1 km), so we never keep an exact address. */
export const roundCoord = (n: number) => Math.round(n * 100) / 100;

// WMO weather codes: https://open-meteo.com/en/docs#weather_variable_documentation
export function describeCode(code: number): { kind: WeatherKind; text: string } {
  if (code === 0) return { kind: 'sun', text: 'Sunny' };
  if (code === 1) return { kind: 'sun', text: 'Mostly sunny' };
  if (code === 2) return { kind: 'part', text: 'Sunny spells' };
  if (code === 3) return { kind: 'cloud', text: 'Cloudy' };
  if (code === 45 || code === 48) return { kind: 'fog', text: 'Foggy' };
  if (code >= 51 && code <= 57) return { kind: 'rain', text: 'Drizzle' };
  if (code === 61 || code === 80) return { kind: 'rain', text: 'Light rain' };
  if (code === 63 || code === 81) return { kind: 'rain', text: 'Rain' };
  if (code === 65 || code === 82) return { kind: 'rain', text: 'Heavy rain' };
  if (code === 66 || code === 67) return { kind: 'rain', text: 'Freezing rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: 'snow', text: 'Snow' };
  if (code >= 95) return { kind: 'storm', text: 'Thunderstorms' };
  return { kind: 'cloud', text: 'Cloudy' };
}

type ForecastResponse = {
  current: { time: string; temperature_2m: number; weather_code: number };
  hourly: { time: string[]; temperature_2m: number[] };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
  };
};

export function parseForecast(json: ForecastResponse, fetchedAt = Date.now()): Forecast {
  const { current, hourly, daily } = json;
  const now = describeCode(current.weather_code);

  // Lowest temperature from now until 9am tomorrow (local time from the API).
  const nowHour = current.time.slice(0, 13);
  const today = current.time.slice(0, 10);
  const tomorrow = daily.time[daily.time.indexOf(today) + 1];
  const until = tomorrow ? `${tomorrow}T09` : `${today}T23`;
  const tonight = hourly.time
    .map((t, i) => ({ t: t.slice(0, 13), v: hourly.temperature_2m[i] }))
    .filter(({ t, v }) => t >= nowHour && t <= until && typeof v === 'number')
    .map(({ v }) => v);

  return {
    fetchedAt,
    now: { temp: Math.round(current.temperature_2m), ...now },
    // Without hourly figures, today's low. (The daily list starts a week ago, so not index 0.)
    lowTonight: Math.round(tonight.length ? Math.min(...tonight) : daily.temperature_2m_min[Math.max(0, daily.time.indexOf(today))]),
    days: daily.time.map((date, i) => ({
      date,
      ...describeCode(daily.weather_code[i]),
      max: Math.round(daily.temperature_2m_max[i]),
      min: Math.round(daily.temperature_2m_min[i]),
      rainMm: Math.round((daily.precipitation_sum[i] ?? 0) * 10) / 10,
    })),
  };
}

export async function fetchForecast(place: Place): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'temperature_2m,weather_code',
    hourly: 'temperature_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum',
    timezone: 'auto',
    past_days: '7',
    forecast_days: '8',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error(`Weather request failed (${res.status})`);
  return parseForecast((await res.json()) as ForecastResponse);
}

type GeoResult = {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  postcodes?: string[];
  country_code?: string;
  country?: string;
};

/** Search towns, villages and postcode areas by name, anywhere in the world. */
export async function searchPlaces(query: string): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({ name: q, count: '8', language: 'en', format: 'json' });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const json = (await res.json()) as { results?: GeoResult[] };
  return (json.results ?? []).map((r) => ({
    name: r.name,
    // The country is shown so places with the same name (Bristol, England or Bristol, US) can be told apart.
    detail: [r.admin2, r.admin1, r.country].filter((x, i, a) => x && x !== r.name && a.indexOf(x) === i).join(', '),
    latitude: roundCoord(r.latitude),
    longitude: roundCoord(r.longitude),
    countryCode: r.country_code,
  }));
}

/** Days (YYYY-MM-DD) up to and including `today` whose rain counts as watering. */
export function rainyDays(forecast: Forecast | null, today: string): string[] {
  if (!forecast) return [];
  return forecast.days.filter((d) => d.date <= today && d.rainMm >= RAIN_WATERS_MM).map((d) => d.date);
}

// Growing regions. Each region has its own sowing, planting and harvest dates for every variety
// (calendar_windows.region_id in the seed database). This list mirrors the database "regions" table.
//
// A garden gets a region like this:
// 1. A country with its own calendar (the UK and Ireland) uses it.
// 2. Otherwise the climate at the garden (from the world climate map in climate-grid.ts) picks a
//    climate region, using the northern or southern version for the garden's half of the world.
//    When more than one matches, the lowest priority number wins (tropical mountains beat lowland).
// 3. The person can choose a different region in Settings.

export type Region = {
  id: string;
  name: string;
  /** A few words on the climate, with example places. */
  summary: string;
  /** Countries that use this region whatever their climate (country calendars only). */
  countries?: string[];
  /** Climate map codes this region covers. */
  climates?: string[];
  /** Missing = either half of the world (the tropics). */
  hemisphere?: 'north' | 'south';
  /** Only for gardens at most this many degrees from the equator. */
  maxLatitude?: number;
  /** Lower wins when several regions match. */
  priority: number;
  /** True once the region's dates are checked and in the app. */
  datesReady: boolean;
};

export const REGIONS: Region[] = [
  { id: 'uk', name: 'UK and Ireland', summary: 'Mild wet winters, cool summers.', countries: ['GB', 'IE', 'IM', 'JE', 'GG'], priority: 1, datesReady: true },

  { id: 'highland-tropical', name: 'Tropical mountains', summary: 'Mild all year, like a long spring. Nairobi, Bogotá, Mexico City.', climates: ['Cwb', 'Cwc', 'Cfb', 'Csb'], maxLatitude: 30, priority: 5, datesReady: false },
  { id: 'tropical-wet', name: 'Tropical, wet all year', summary: 'Hot and rainy all year. Singapore, Malaysia.', climates: ['Af', 'Am'], priority: 10, datesReady: false },

  { id: 'cool-temperate-n', name: 'Cool temperate', summary: 'Mild winters, cool summers. Netherlands, Belgium, northern France.', climates: ['Cfb', 'Cfc'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'cold-warm-summer-n', name: 'Cold winter, warm summer', summary: 'Snowy winters, hot summers. Chicago, Toronto, Beijing.', climates: ['Dfa', 'Dwa', 'Dsa'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'cold-cool-summer-n', name: 'Cold winter, cool summer', summary: 'Hard winters, short mild summers. Canada, Scandinavia.', climates: ['Dfb', 'Dwb', 'Dsb'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'subarctic-n', name: 'Subarctic', summary: 'A summer of about three months. Alaska, northern Scandinavia.', climates: ['Dfc', 'Dfd', 'Dwc', 'Dwd', 'Dsc', 'Dsd'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'cold-dry-n', name: 'Cold dry plains', summary: 'Dry, cold winters, hot summers. Denver, central Spain.', climates: ['BWk', 'BSk'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'hot-desert-n', name: 'Hot desert', summary: 'Very hot dry summers. Arizona, the Middle East.', climates: ['BWh', 'BSh'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'hot-humid-n', name: 'Hot humid summer', summary: 'Long hot humid summers. Texas, south-east US.', climates: ['Cfa', 'Cwa'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'mediterranean-n', name: 'Mediterranean', summary: 'Hot dry summers, mild wet winters. Spain, Italy, California.', climates: ['Csa', 'Csb', 'Csc'], hemisphere: 'north', priority: 10, datesReady: false },
  { id: 'tropical-wet-dry-n', name: 'Tropical, wet and dry seasons', summary: 'Rainy season about June to October. India, Thailand.', climates: ['Aw', 'As'], hemisphere: 'north', priority: 10, datesReady: false },

  { id: 'cool-temperate-s', name: 'Cool temperate (southern)', summary: 'Mild winters, cool summers. New Zealand, Melbourne.', climates: ['Cfb', 'Cfc'], hemisphere: 'south', priority: 10, datesReady: false },
  { id: 'mediterranean-s', name: 'Mediterranean (southern)', summary: 'Hot dry summers. Perth, Adelaide, Cape Town.', climates: ['Csa', 'Csb', 'Csc'], hemisphere: 'south', priority: 10, datesReady: false },
  { id: 'hot-humid-s', name: 'Hot humid summer (southern)', summary: 'Long hot humid summers. Sydney, Brisbane.', climates: ['Cfa', 'Cwa'], hemisphere: 'south', priority: 10, datesReady: false },
  { id: 'hot-desert-s', name: 'Hot desert (southern)', summary: 'Very hot dry summers. Inland Australia.', climates: ['BWh', 'BSh'], hemisphere: 'south', priority: 10, datesReady: false },
  { id: 'cold-dry-s', name: 'Cold dry plains (southern)', summary: 'Dry, cold winters. Patagonia, the Karoo.', climates: ['BWk', 'BSk'], hemisphere: 'south', priority: 10, datesReady: false },
  { id: 'tropical-wet-dry-s', name: 'Tropical, wet and dry seasons (southern)', summary: 'Rainy season about December to March. Darwin.', climates: ['Aw', 'As'], hemisphere: 'south', priority: 10, datesReady: false },
];

export const getRegion = (id?: string | null) => REGIONS.find((r) => r.id === id);

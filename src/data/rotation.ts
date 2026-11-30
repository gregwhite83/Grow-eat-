// Plant families and succession planting, built into the app so they work before the
// online seed library downloads. Copied from the online library on 30 Nov 2026.

/** Botanical family of each crop. */
export const FAMILY: Record<string, string> = {};
const FAMILIES: Record<string, string[]> = {
  Amaranthaceae: ['beetroot', 'chard', 'perpetual-spinach', 'spinach'],
  Amaryllidaceae: ['chives', 'garlic', 'leek', 'onion', 'shallot', 'spring-onion'],
  Apiaceae: ['carrot', 'celeriac', 'celery', 'chervil', 'coriander', 'dill', 'florence-fennel', 'parsley', 'parsnip'],
  Asparagaceae: ['asparagus'],
  Asteraceae: ['calendula', 'endive', 'globe-artichoke', 'jerusalem-artichoke', 'lettuce', 'tarragon'],
  Boraginaceae: ['borage'],
  Brassicaceae: [
    'broccoli', 'brussels-sprouts', 'cabbage', 'cauliflower', 'horseradish', 'kale', 'kohlrabi', 'mizuna',
    'pak-choi', 'radish', 'rocket', 'romanesco', 'swede', 'turnip',
  ],
  Caprifoliaceae: ['lambs-lettuce'],
  Cucurbitaceae: ['courgette', 'cucumber', 'melon', 'pumpkin', 'squash'],
  Ericaceae: ['blueberry'],
  Fabaceae: ['broad-beans', 'french-beans', 'peas', 'runner-beans'],
  Grossulariaceae: ['blackcurrant', 'gooseberry', 'redcurrant'],
  Lamiaceae: ['basil', 'lemon-balm', 'mint', 'oregano', 'rosemary', 'sage', 'thyme'],
  Poaceae: ['sweetcorn'],
  Polygonaceae: ['rhubarb', 'sorrel'],
  Rosaceae: [
    'alpine-strawberry', 'apple', 'blackberry', 'cherry', 'peach', 'pear', 'plum', 'raspberry', 'strawberry', 'tayberry',
  ],
  Solanaceae: ['aubergine', 'chilli', 'potato', 'sweet-pepper', 'tomato'],
  Tropaeolaceae: ['nasturtium'],
  Vitaceae: ['grape'],
};
for (const [family, ids] of Object.entries(FAMILIES)) for (const id of ids) FAMILY[id] = family;

/** Succession planting: weeks between repeat sowings. Crops not listed are sown once. */
export const SUCCESSION_WEEKS: Record<string, number> = {
  lettuce: 3, radish: 2, rocket: 3, spinach: 3, 'spring-onion': 3, carrot: 4, beetroot: 4, peas: 4,
  'french-beans': 4, coriander: 3, dill: 4, turnip: 4, kohlrabi: 4, 'pak-choi': 3, mizuna: 3,
  'lambs-lettuce': 3, chervil: 4, endive: 4,
};

/**
 * The families that matter for crop rotation, in plain words. Fruit, perennials and
 * herbs stay in one place, so they aren't rotated.
 */
export type RotationGroup = 'cabbage' | 'beans' | 'potato' | 'onion' | 'carrot' | 'beet' | 'squash' | 'lettuce' | 'corn';

export const ROTATION_GROUPS: { key: RotationGroup; label: string; family: string; tint: string }[] = [
  { key: 'cabbage', label: 'Cabbage family', family: 'Brassicaceae', tint: '#dcefd9' },
  { key: 'beans', label: 'Beans and peas', family: 'Fabaceae', tint: '#e4f0cf' },
  { key: 'potato', label: 'Potatoes and tomatoes', family: 'Solanaceae', tint: '#f3e3c4' },
  { key: 'onion', label: 'Onion family', family: 'Amaryllidaceae', tint: '#f6ecd9' },
  { key: 'carrot', label: 'Carrot family', family: 'Apiaceae', tint: '#fde8d4' },
  { key: 'beet', label: 'Beetroot and spinach', family: 'Amaranthaceae', tint: '#f6dde6' },
  { key: 'squash', label: 'Squash family', family: 'Cucurbitaceae', tint: '#fbefc8' },
  { key: 'lettuce', label: 'Lettuce family', family: 'Asteraceae', tint: '#e3f3d6' },
  { key: 'corn', label: 'Sweetcorn', family: 'Poaceae', tint: '#fbf1c4' },
];

/** Perennial crops in these rotation families still stay put. */
const PERENNIAL = new Set(['chives', 'asparagus', 'globe-artichoke', 'jerusalem-artichoke', 'tarragon', 'horseradish', 'rhubarb', 'sorrel']);

/** Years to leave between the same family in the same bed. */
export const ROTATION_GAP_YEARS = 3;

export function rotationGroupOf(seedId: string, family?: string | null): RotationGroup | null {
  if (PERENNIAL.has(seedId)) return null;
  const f = family || FAMILY[seedId];
  return ROTATION_GROUPS.find((g) => g.family === f)?.key ?? null;
}

export const groupLabel = (g: RotationGroup) => ROTATION_GROUPS.find((x) => x.key === g)?.label ?? g;
export const groupTint = (g: RotationGroup) => ROTATION_GROUPS.find((x) => x.key === g)?.tint ?? '#f1f5f2';

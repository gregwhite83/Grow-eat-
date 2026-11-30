import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { CropArt } from '@/components/crop-art';
import { GradientBox } from '@/components/gradient';
import { Pill } from '@/components/pill';
import { CROP_ART, cropTint } from '@/data/crop-art';
import { Category, Seed, SEEDS, Variety } from '@/data/seeds';
import { currentMonth, MONTHS_LONG } from '@/lib/dates';
import { canStartNow, nextStartMonth } from '@/lib/growing';
import { useHiddenCrops } from '@/store/hidden';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

type Tab = 'all' | Category;
type Filter = 'now' | 'pots' | 'easy' | 'shade';

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'veg', label: 'Vegetables' },
  { value: 'fruit', label: 'Fruit' },
  { value: 'herb', label: 'Herbs' },
];

const FILTERS: { value: Filter; label: string; test: (s: Seed, month: number) => boolean }[] = [
  { value: 'now', label: 'Plant now', test: (s, m) => canStartNow(s, m) },
  { value: 'pots', label: 'Good in pots', test: (s) => s.potFriendly },
  { value: 'easy', label: 'Easy', test: (s) => s.difficulty === 'easy' },
  { value: 'shade', label: 'Part shade', test: (s) => s.sun === 'partial' },
];


const openSeed = (id: string) => router.push({ pathname: '/seed/[id]', params: { id } });
/** "Ready in 8–12 weeks", or in years for fruit bushes and trees. */
function readyIn(from: number, to: number): string {
  if (from < 52) return `Ready in ${from}–${to} weeks`;
  const [a, b] = [Math.round(from / 52), Math.round(to / 52)];
  if (a === b) return a === 1 ? 'Ready in about a year' : `Ready in about ${a} years`;
  return `Ready in ${a}–${b} years`;
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The seed library: search, a "ready to plant" banner, category tabs, quick filters and a grid of crops. */
export default function SeedsScreen() {
  const insets = useSafeAreaInsets();
  const month = currentMonth();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const [filters, setFilters] = useState<Filter[]>([]);
  const q = query.trim().toLowerCase();

  // Today's "See them" and "Find something to grow" open this screen with the Plant now filter on.
  const params = useLocalSearchParams<{ filter?: string; at?: string }>();
  const [appliedAt, setAppliedAt] = useState<string | undefined>();
  if (params.at && params.at !== appliedAt) {
    setAppliedAt(params.at);
    setQuery('');
    setTab('all');
    setFilters(params.filter === 'now' ? ['now'] : []);
  }

  // Read SEEDS here, not at module load: the library can be refreshed at start-up
  // (before the app's screens mount), after this file was first evaluated.
  // Crops you've hidden ("Not for me") are left out everywhere here, search included.
  const { hiddenIds } = useHiddenCrops();
  const BY_NAME = useMemo(
    () => SEEDS.filter((s) => !hiddenIds.has(s.id)).sort((a, b) => a.name.localeCompare(b.name)),
    [hiddenIds],
  );
  const VARIETY_COUNT = useMemo(() => BY_NAME.reduce((n, s) => n + s.varieties.length, 0), [BY_NAME]);
  const hiddenCount = SEEDS.length - BY_NAME.length;

  const sowNow = useMemo(() => BY_NAME.filter((s) => canStartNow(s, month)), [BY_NAME, month]);
  const bannerSeeds = useMemo(
    () => [...sowNow.filter((s) => CROP_ART[s.id]), ...sowNow.filter((s) => !CROP_ART[s.id])].slice(0, 3),
    [sowNow],
  );

  const grid = useMemo(
    () =>
      BY_NAME.filter(
        (s) => (tab === 'all' || s.category === tab) && filters.every((f) => FILTERS.find((x) => x.value === f)!.test(s, month)),
      ),
    [BY_NAME, tab, filters, month],
  );

  const results = useMemo(() => {
    if (!q) return null;
    const crops = BY_NAME.filter((s) => s.name.toLowerCase().includes(q));
    const varieties: { seed: Seed; v: Variety }[] = [];
    for (const seed of BY_NAME) {
      for (const v of seed.varieties) {
        if (`${v.name} ${v.kind} ${v.taste}`.toLowerCase().includes(q)) varieties.push({ seed, v });
      }
    }
    return { crops, varieties };
  }, [BY_NAME, q]);

  const toggle = (f: Filter) => setFilters((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]));

  const header = (
    <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg + spacing.xs, gap: spacing.lg }}>
      <View>
        <Text style={{ fontSize: 32, fontFamily: freshFont.heading, color: fresh.ink }}>Seed library</Text>
        <Text style={{ fontSize: 15, color: fresh.muted, marginTop: spacing.xxs }}>
          {plural(BY_NAME.length, 'crop')}, {plural(VARIETY_COUNT, 'variety', 'varieties')}
          {hiddenCount > 0 ? (
            <Text onPress={() => router.push('/hidden-crops')} accessibilityRole="link" style={{ color: fresh.greenDark, fontWeight: '600' }}>
              {` · ${hiddenCount} hidden`}
            </Text>
          ) : null}
        </Text>
      </View>
      <View
        style={{
          height: 52,
          borderRadius: freshRadius.pill,
          backgroundColor: fresh.card,
          borderWidth: 2,
          borderColor: focused ? fresh.green : fresh.card,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
        }}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={fresh.ink} strokeWidth={2} strokeLinecap="round">
          <Circle cx={11} cy={11} r={7} />
          <Path d="m20 20-3.5-3.5" />
        </Svg>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search crops and varieties"
          placeholderTextColor={fresh.muted}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search crops and varieties"
          style={{ flex: 1, fontSize: 16, color: fresh.ink, paddingVertical: 0 }}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={fresh.muted} strokeWidth={2.4} strokeLinecap="round">
              <Path d="M6 6l12 12M18 6 6 18" />
            </Svg>
          </Pressable>
        )}
      </View>
    </View>
  );

  if (results) {
    return (
      <View style={{ flex: 1, backgroundColor: fresh.background }}>
        {header}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: spacing.xxl * 2 }}>
          {results.crops.length === 0 && results.varieties.length === 0 && (
            <Text style={{ marginTop: spacing.xl, fontSize: 15, color: fresh.muted }}>Nothing matches “{query.trim()}”.</Text>
          )}
          {results.crops.length > 0 && (
            <>
              <SectionHead title="Crops" note={plural(results.crops.length, 'match', 'matches')} />
              <View style={{ gap: spacing.sm + spacing.xxs }}>
                {results.crops.map((s) => (
                  <ResultRow
                    key={s.id}
                    seed={s}
                    title={s.name}
                    subtitle={s.varieties.length ? plural(s.varieties.length, 'variety', 'varieties') : s.summary}
                    onPress={() => openSeed(s.id)}
                  />
                ))}
              </View>
            </>
          )}
          {results.varieties.length > 0 && (
            <>
              <SectionHead title="Varieties" note={plural(results.varieties.length, 'match', 'matches')} />
              <View style={{ gap: spacing.sm + spacing.xxs }}>
                {results.varieties.map(({ seed, v }) => (
                  <ResultRow
                    key={`${seed.id}-${v.id}`}
                    seed={seed}
                    title={v.name}
                    subtitle={`${seed.name}, ${v.kind.toLowerCase()}. ${v.taste}`}
                    onPress={() => router.push({ pathname: '/seed/[id]/variety/[vid]', params: { id: seed.id, vid: v.id } })}
                  />
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: fresh.background }}>
      {header}
      <FlatList
        data={grid}
        keyExtractor={(s) => s.id}
        numColumns={2}
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap: spacing.md }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: spacing.xxl * 2, gap: spacing.md }}
        initialNumToRender={8}
        windowSize={7}
        ListHeaderComponent={
          <View style={{ paddingTop: spacing.lg }}>
            {sowNow.length > 0 && (
              <GradientBox
                radial
                colors={[fresh.heroFrom, fresh.heroMid, fresh.heroTo]}
                style={{ borderRadius: freshRadius.hero, minHeight: 150, padding: spacing.lg + spacing.xxs }}>
                <View style={{ position: 'absolute', right: spacing.sm, top: spacing.sm, flexDirection: 'row', alignItems: 'flex-end' }}>
                  {bannerSeeds.slice(1, 2).map((s) => (
                    <View key={s.id} style={{ marginRight: -18, marginBottom: -24 }}>
                      <CropArt seedId={s.id} size={64} />
                    </View>
                  ))}
                  {bannerSeeds[0] && <CropArt seedId={bannerSeeds[0].id} size={100} />}
                </View>
                <Text style={{ fontSize: 23, fontFamily: freshFont.heading, color: fresh.white, maxWidth: 190, lineHeight: 27 }}>
                  Ready to plant in {MONTHS_LONG[month - 1]}
                </Text>
                <Text style={{ fontSize: 14, color: fresh.white, opacity: 0.85, marginTop: spacing.xs, maxWidth: 200 }}>
                  {sowNow.length === 1 ? sowNow[0].name : `${sowNow[0].name} and ${sowNow.length - 1} more`}
                </Text>
                <View style={{ marginTop: spacing.lg, alignSelf: 'flex-start' }}>
                  <Pill
                    label={`See ${plural(sowNow.length, 'crop')}`}
                    tone="white"
                    trailingArrow
                    onPress={() => {
                      setTab('all');
                      setFilters(['now']);
                    }}
                  />
                </View>
              </GradientBox>
            )}

            {/* Category tabs */}
            <View
              accessibilityRole="tablist"
              style={{
                flexDirection: 'row',
                gap: spacing.lg + spacing.xs,
                marginTop: spacing.xl,
                borderBottomWidth: 1,
                borderBottomColor: fresh.line,
              }}>
              {TABS.map((t) => {
                const on = tab === t.value;
                return (
                  <Pressable
                    key={t.value}
                    onPress={() => setTab(t.value)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    style={{ paddingBottom: spacing.sm, borderBottomWidth: 3, borderBottomColor: on ? fresh.green : 'transparent', marginBottom: -1 }}>
                    <Text style={{ fontSize: 16, fontWeight: on ? '700' : '500', color: on ? fresh.ink : fresh.muted }}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Quick filters */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.md }}>
              {FILTERS.map((f) => {
                const on = filters.includes(f.value);
                return (
                  <Pressable
                    key={f.value}
                    onPress={() => toggle(f.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={({ pressed }) => ({
                      height: 34,
                      paddingHorizontal: spacing.md + spacing.xxs,
                      borderRadius: freshRadius.pill,
                      justifyContent: 'center',
                      backgroundColor: on ? fresh.green : fresh.card,
                      opacity: pressed ? 0.75 : 1,
                    })}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: on ? fresh.white : fresh.ink }}>{f.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
            <Text style={{ fontSize: 15, color: fresh.ink }}>No crops match those filters.</Text>
          </View>
        }
        renderItem={({ item }) => <SeedCard seed={item} month={month} />}
      />
    </View>
  );
}

function SeedCard({ seed, month }: { seed: Seed; month: number }) {
  const plantNow = canStartNow(seed, month);
  const next = plantNow ? null : nextStartMonth(seed, month);
  const [from, to] = seed.weeksToHarvest;
  return (
    <Pressable
      onPress={() => openSeed(seed.id)}
      accessibilityRole="button"
      accessibilityLabel={`${seed.name}${plantNow ? ', plant now' : ''}`}
      style={({ pressed }) => ({
        flex: 1,
        maxWidth: '50%',
        backgroundColor: fresh.card,
        borderRadius: freshRadius.card,
        padding: spacing.sm,
        opacity: pressed ? 0.8 : 1,
      })}>
      <View
        style={{
          aspectRatio: 1.35,
          borderRadius: freshRadius.tile,
          backgroundColor: cropTint(seed.id),
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <CropArt seedId={seed.id} size={84} />
        {plantNow && (
          <View
            style={{
              position: 'absolute',
              top: spacing.sm,
              left: spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs,
              backgroundColor: fresh.white,
              borderRadius: freshRadius.pill,
              paddingHorizontal: spacing.sm,
              height: 24,
            }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fresh.green }} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: fresh.greenDark }}>Plant now</Text>
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: spacing.xs, paddingTop: spacing.sm, paddingBottom: spacing.xs }}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>
          {seed.name}
        </Text>
        {!plantNow && (
          <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '600', color: fresh.ink, marginTop: 2 }}>
            {next ? `Start in ${MONTHS_LONG[next - 1]}` : 'Any time'}
          </Text>
        )}
        <Text numberOfLines={1} style={{ fontSize: 13, color: fresh.muted, marginTop: 2 }}>
          {readyIn(from, to)}
          {seed.varieties.length ? ` · ${plural(seed.varieties.length, 'variety', 'varieties')}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

function ResultRow({ seed, title, subtitle, onPress }: { seed: Seed; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        backgroundColor: fresh.card,
        borderRadius: freshRadius.card - 4,
        padding: spacing.sm,
        paddingRight: spacing.md,
        opacity: pressed ? 0.8 : 1,
      })}>
      <View style={{ width: 54, height: 54, borderRadius: 14, backgroundColor: cropTint(seed.id), alignItems: 'center', justifyContent: 'center' }}>
        <CropArt seedId={seed.id} size={46} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontSize: 13.5, color: fresh.muted }}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: spacing.xl, marginBottom: spacing.md }}>
      <Text style={{ fontSize: 22, fontFamily: freshFont.heading, color: fresh.ink }}>{title}</Text>
      {note && <Text style={{ fontSize: 13.5, color: fresh.muted }}>{note}</Text>}
    </View>
  );
}

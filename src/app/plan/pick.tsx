import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CropTile, PlusIcon } from '@/components/garden-ui';
import { Choice, ScreenHeader } from '@/components/planner-ui';
import { Segmented } from '@/components/segmented';
import { Seed, SEEDS } from '@/data/seeds';
import { currentMonth, describeMonths, MONTHS, MONTHS_LONG } from '@/lib/dates';
import { isPlantedNotSown } from '@/lib/growing';
import { useHiddenCrops } from '@/store/hidden';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

type Sort = 'month' | 'az';
type Row = { seed: Seed; note: string };

/** What you can start in a month: "Sow indoors or outside", "Plant". */
function startNote(s: Seed, month: number): string | null {
  if (isPlantedNotSown(s)) return s.plantOut.includes(month) ? 'Plant' : null;
  const ways = [s.sowIndoors.includes(month) && 'indoors', s.sowOutdoors.includes(month) && 'outside'].filter(Boolean);
  return ways.length ? `Sow ${ways.join(' or ')}` : null;
}

const allStartMonths = (s: Seed) => (isPlantedNotSown(s) ? s.plantOut : [...new Set([...s.sowIndoors, ...s.sowOutdoors])]);

/** Choose a crop to add to the plan, grouped by sowing month (January to December) or A to Z. Hidden crops are left out. */
export default function PickCropScreen() {
  const insets = useSafeAreaInsets();
  const { year } = useLocalSearchParams<{ year?: string }>();
  const { hiddenIds } = useHiddenCrops();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('month');
  const [only, setOnly] = useState<number | null>(null);
  const thisMonth = currentMonth();

  const sections = useMemo(() => {
    const term = q.trim().toLowerCase();
    const seeds = SEEDS.filter((s) => !hiddenIds.has(s.id) && (!term || s.name.toLowerCase().includes(term))).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    if (sort === 'az') {
      return [{ month: 0, title: '', data: seeds.map((seed) => ({ seed, note: `${isPlantedNotSown(seed) ? 'Plant' : 'Sow'} ${describeMonths(allStartMonths(seed))}` })) }];
    }
    return MONTHS_LONG.map((title, i) => ({
      month: i + 1,
      title,
      data: seeds.map((seed) => ({ seed, note: startNote(seed, i + 1) })).filter((r): r is Row => !!r.note),
    })).filter((s) => s.data.length > 0 && (only === null || s.month === only));
  }, [q, sort, hiddenIds, only]);

  return (
    <View style={{ flex: 1, backgroundColor: fresh.background, paddingTop: insets.top + spacing.sm }}>
      <View style={{ paddingHorizontal: spacing.lg + spacing.xs, gap: spacing.sm }}>
        <ScreenHeader title="Add to plan" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search crops"
          placeholderTextColor="#8a978f"
          autoCorrect={false}
          accessibilityLabel="Search crops"
          style={{ height: 48, borderRadius: freshRadius.pill, backgroundColor: fresh.card, paddingHorizontal: spacing.lg, fontSize: 15.5, color: fresh.ink }}
        />
        <Segmented
          label="Order"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'month', label: 'By sowing month' },
            { value: 'az', label: 'A to Z' },
          ]}
        />
      </View>
      {sort === 'month' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0, height: 38, marginTop: spacing.sm + spacing.xxs }}
          contentContainerStyle={{ gap: spacing.xs + spacing.xxs, paddingHorizontal: spacing.lg + spacing.xs }}>
          <Choice label="All months" on={only === null} onPress={() => setOnly(null)} />
          {MONTHS.map((m, i) => (
            <Choice key={m} label={i + 1 === thisMonth ? `${m} (now)` : m} on={only === i + 1} onPress={() => setOnly(only === i + 1 ? null : i + 1)} />
          ))}
        </ScrollView>
      )}
      <SectionList
        sections={sections}
        keyExtractor={(r, i) => `${r.seed.id}-${i}`}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xl }}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <View style={{ backgroundColor: fresh.background, paddingTop: spacing.md, paddingBottom: spacing.sm, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: freshFont.heading, fontSize: 21, color: fresh.ink }}>{section.title}</Text>
              <Text style={{ fontSize: 13, color: section.month === thisMonth ? fresh.greenDark : fresh.muted, fontWeight: section.month === thisMonth ? '700' : '400' }}>
                {section.month === thisMonth ? 'This month · ' : ''}
                {section.data.length} {section.data.length === 1 ? 'crop' : 'crops'}
              </Text>
            </View>
          ) : (
            <View style={{ height: spacing.md }} />
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        renderItem={({ item: { seed: s, note } }) => (
          <Pressable
            onPress={() => router.replace({ pathname: '/plan/add', params: { id: s.id, year } })}
            accessibilityRole="button"
            accessibilityLabel={`${s.name}. ${note}. Add to plan`}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              backgroundColor: fresh.card,
              borderRadius: freshRadius.card,
              padding: spacing.sm,
              paddingRight: spacing.md,
              opacity: pressed ? 0.75 : 1,
            })}>
            <CropTile seedId={s.id} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>{s.name}</Text>
              <Text numberOfLines={1} style={{ fontSize: 13, color: fresh.muted }}>{note}</Text>
            </View>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
              <PlusIcon color={fresh.greenDark} size={18} />
            </View>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: fresh.muted, marginTop: spacing.xl }}>No crops match.</Text>}
      />
    </View>
  );
}

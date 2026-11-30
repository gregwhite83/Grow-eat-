import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CropTile, PlusIcon } from '@/components/garden-ui';
import { ScreenHeader } from '@/components/planner-ui';
import { SEEDS } from '@/data/seeds';
import { describeMonths } from '@/lib/dates';
import { isPlantedNotSown } from '@/lib/growing';
import { useHiddenCrops } from '@/store/hidden';
import { fresh, freshRadius, spacing } from '@/theme';

/** Choose a crop to add to the plan. Hidden crops are left out. */
export default function PickCropScreen() {
  const insets = useSafeAreaInsets();
  const { year } = useLocalSearchParams<{ year?: string }>();
  const { hiddenIds } = useHiddenCrops();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return SEEDS.filter((s) => !hiddenIds.has(s.id) && (!term || s.name.toLowerCase().includes(term))).sort((a, b) => a.name.localeCompare(b.name));
  }, [q, hiddenIds]);

  return (
    <View style={{ flex: 1, backgroundColor: fresh.background, paddingTop: insets.top + spacing.sm }}>
      <View style={{ paddingHorizontal: spacing.lg + spacing.xs }}>
        <ScreenHeader title="Add to plan" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search crops"
          placeholderTextColor="#8a978f"
          autoCorrect={false}
          accessibilityLabel="Search crops"
          style={{ height: 48, borderRadius: freshRadius.pill, backgroundColor: fresh.card, paddingHorizontal: spacing.lg, fontSize: 15.5, color: fresh.ink, marginVertical: spacing.sm }}
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(s) => s.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xl, gap: spacing.sm }}
        renderItem={({ item: s }) => {
          const when = isPlantedNotSown(s) ? `Plant ${describeMonths(s.plantOut)}` : `Sow ${describeMonths([...s.sowIndoors, ...s.sowOutdoors])}`;
          return (
            <Pressable
              onPress={() => router.replace({ pathname: '/plan/add', params: { id: s.id, year } })}
              accessibilityRole="button"
              accessibilityLabel={`${s.name}. ${when}`}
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
                <Text numberOfLines={1} style={{ fontSize: 13, color: fresh.muted }}>{when}</Text>
              </View>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                <PlusIcon color={fresh.greenDark} size={18} />
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: fresh.muted, marginTop: spacing.xl }}>No crops match.</Text>}
      />
    </View>
  );
}

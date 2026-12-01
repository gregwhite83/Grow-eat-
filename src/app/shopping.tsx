import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CropTile, TickIcon } from '@/components/garden-ui';
import { ScreenHeader, WARN_INK } from '@/components/planner-ui';
import { getSeed, getVariety } from '@/data/seeds';
import { todayISO } from '@/lib/dates';
import { frostShift, nextStep } from '@/lib/planner';
import { useHiddenCrops } from '@/store/hidden';
import { usePlace } from '@/store/place';
import { usePlanner } from '@/store/planner';
import { fresh, freshRadius, spacing } from '@/theme';

/** Seeds marked "Need to buy", soonest first. Tick one when bought. */
export default function ShoppingScreen() {
  const insets = useSafeAreaInsets();
  const { plans, setSeeds } = usePlanner();
  const { hiddenIds } = useHiddenCrops();
  const { frostLatitude } = usePlace();
  const today = todayISO();
  // Ticked this visit, so they stay on screen (crossed out) until you leave.
  const [bought, setBought] = useState<string[]>([]);

  const items = plans
    .filter((p) => !p.done && !hiddenIds.has(p.seedId) && (p.seeds === 'buy' || bought.includes(p.id)))
    .map((p) => {
      const seed = getSeed(p.seedId);
      return seed ? { p, seed, step: nextStep(p, seed, today, frostShift(frostLatitude)) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => (a.step.on ?? '9').localeCompare(b.step.on ?? '9'));

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl }}>
      <ScreenHeader title="Shopping list" />
      <Text style={{ fontSize: 13.5, color: fresh.muted, marginBottom: spacing.md, marginHorizontal: spacing.xs }}>
        Seeds you marked Need to buy, soonest first.
      </Text>
      {items.length === 0 ? (
        <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
          <Text style={{ fontSize: 14.5, lineHeight: 20, color: fresh.muted }}>Nothing to buy. When you add a crop to the plan, choose Need to buy and it shows here.</Text>
        </View>
      ) : (
        <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, overflow: 'hidden' }}>
          {items.map(({ p, seed, step }, i) => {
            const done = p.seeds === 'have';
            const variety = getVariety(seed, p.varietyId);
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  setSeeds(p.id, done ? 'buy' : 'have');
                  setBought((b) => (b.includes(p.id) ? b : [...b, p.id]));
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                accessibilityLabel={`${seed.name} seeds${variety ? `, ${variety.name}` : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderTopWidth: i ? 1 : 0, borderTopColor: fresh.line }}>
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    borderWidth: 2,
                    borderColor: done ? fresh.green : '#c3cfc7',
                    backgroundColor: done ? fresh.green : fresh.card,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  {done ? <TickIcon color={fresh.white} size={15} /> : null}
                </View>
                <CropTile seedId={seed.id} size={40} />
                <View style={{ flex: 1, opacity: done ? 0.5 : 1 }}>
                  <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink, textDecorationLine: done ? 'line-through' : 'none' }}>
                    {seed.name}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: fresh.muted }}>{variety?.name ?? 'Any variety'}</Text>
                </View>
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: done ? fresh.muted : WARN_INK }}>
                  {done ? 'Bought' : step.on ? `By ${step.label.replace('From ', '').replace('This week', 'now')}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Text style={{ fontSize: 12.5, color: fresh.muted, marginTop: spacing.md, marginHorizontal: spacing.xs }}>
        Tick one when bought and its plan changes to Have seeds.
      </Text>
    </ScrollView>
  );
}

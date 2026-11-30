import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Choice, ScreenHeader } from '@/components/planner-ui';
import { RotationGroup, ROTATION_GROUPS } from '@/data/rotation';
import { getSeed } from '@/data/seeds';
import { todayISO } from '@/lib/dates';
import { KIND_LABEL, KINDS, SPACE_SETS, thisYear } from '@/lib/planner';
import { usePlanner } from '@/store/planner';
import { fresh, freshRadius, spacing } from '@/theme';

/** One space: its name and type, what grew there in past years, and what's planned. */
export default function SpaceScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spaces, plans, updateSpace, removeSpace } = usePlanner();
  const space = spaces.find((s) => s.id === id);
  const [name, setName] = useState(space?.name ?? '');
  const year = thisYear(todayISO());
  if (!space) return null;

  const toggle = (y: number, g: RotationGroup) => {
    const list = space.history[String(y)] ?? [];
    const next = list.includes(g) ? list.filter((x) => x !== g) : [...list, g];
    updateSpace(space.id, { history: { ...space.history, [String(y)]: next } });
  };
  const planned = (y: number) => plans.filter((p) => p.spaceId === space.id && p.year === y).map((p) => getSeed(p.seedId)?.name).filter(Boolean);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl }}>
      <ScreenHeader title={space.name} fallback="/spaces" />

      <Label>Name</Label>
      <TextInput
        value={name}
        onChangeText={setName}
        onEndEditing={() => name.trim() && updateSpace(space.id, { name: name.trim() })}
        onBlur={() => name.trim() && updateSpace(space.id, { name: name.trim() })}
        accessibilityLabel="Space name"
        style={{ height: 48, borderRadius: freshRadius.pill, backgroundColor: fresh.card, paddingHorizontal: spacing.lg, fontSize: 15.5, color: fresh.ink }}
      />

      <Label>Type</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {KINDS.map((k) => (
          <Choice key={k} label={KIND_LABEL[k]} on={space.kind === k} onPress={() => updateSpace(space.id, { kind: k })} />
        ))}
      </View>
      <Text style={{ fontSize: 13, color: fresh.muted, marginTop: spacing.sm, marginHorizontal: spacing.xs }}>
        Plants here count as {SPACE_SETS[space.kind].text}.
      </Text>
      {space.kind !== 'bed' && (
        <Text style={{ fontSize: 13, color: fresh.muted, marginTop: spacing.sm, marginHorizontal: spacing.xs }}>
          Only beds get rotation warnings. Pots and greenhouses get fresh compost each year.
        </Text>
      )}

      {[year + 1, year].map((y) => {
        const names = planned(y);
        return names.length ? (
          <View key={y}>
            <Label>{`Planned for ${y}`}</Label>
            <Text style={{ fontSize: 15, color: fresh.ink, marginHorizontal: spacing.xs }}>{names.join(', ')}</Text>
          </View>
        ) : null;
      })}

      {space.kind === 'bed' &&
        [year - 1, year - 2].map((y) => (
          <View key={y}>
            <Label>{`What grew here in ${y}`}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {ROTATION_GROUPS.map((g) => (
                <Choice key={g.key} label={g.label} on={(space.history[String(y)] ?? []).includes(g.key)} onPress={() => toggle(y, g.key)} />
              ))}
            </View>
          </View>
        ))}

      <Pressable
        onPress={() => {
          removeSpace(space.id);
          router.back();
        }}
        accessibilityRole="button"
        style={{ height: 48, alignItems: 'center', justifyContent: 'center', marginTop: spacing.xl }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: '#c0392b' }}>Remove this space</Text>
      </Pressable>
    </ScrollView>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={{ fontSize: 13.5, fontWeight: '600', color: fresh.muted, marginTop: spacing.lg, marginBottom: spacing.sm }}>{children}</Text>;
}

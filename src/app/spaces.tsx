import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon, PlusIcon, RoundButton } from '@/components/garden-ui';
import { BedIcon, Choice, PlannerUndoBar, ScreenHeader, tagColors, WARN_INK, WarnIcon } from '@/components/planner-ui';
import { groupLabel, groupTint } from '@/data/rotation';
import { getSeed } from '@/data/seeds';
import { todayISO } from '@/lib/dates';
import { groupsIn, KIND_LABEL, KIND_WHERE, KINDS, SPACE_SETS, Space, SpaceKind, thisYear, warningsFor } from '@/lib/planner';
import { usePlanner } from '@/store/planner';
import { fresh, freshRadius, spacing } from '@/theme';

/** Beds, greenhouse, pots: what each grew by plant family, so you can rotate. */
export default function SpacesScreen() {
  const insets = useSafeAreaInsets();
  const { spaces, plans, addSpace } = usePlanner();
  const year = thisYear(todayISO());
  const years = [year - 2, year - 1, year, year + 1];
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<SpaceKind>('bed');

  const save = () => {
    if (!name.trim()) return;
    addSpace({ name: name.trim(), kind });
    setName('');
    setKind('bed');
    setAdding(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: fresh.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl * 2 }}>
        <ScreenHeader
          title="Growing spaces"
          right={
            <RoundButton label="Add a space" onPress={() => setAdding(true)}>
              <PlusIcon />
            </RoundButton>
          }
        />
        <Text style={{ fontSize: 13.5, lineHeight: 19, color: fresh.muted, marginBottom: spacing.md, marginHorizontal: spacing.xs }}>
          What each space grew, by plant family, so you can rotate crops. Tap a space to add what grew there before.
        </Text>

        {(adding || spaces.length === 0) && (
          <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.md + spacing.xxs, marginBottom: spacing.md, gap: spacing.sm + spacing.xxs }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: fresh.ink }}>{spaces.length === 0 ? 'Add your first space' : 'New space'}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              onSubmitEditing={save}
              placeholder="Bed 1, Greenhouse, Patio pots…"
              placeholderTextColor="#8a978f"
              accessibilityLabel="Space name"
              style={{ height: 46, borderRadius: freshRadius.pill, backgroundColor: '#f1f5f2', paddingHorizontal: spacing.lg, fontSize: 15, color: fresh.ink }}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {KINDS.map((k) => (
                <Choice key={k} label={KIND_LABEL[k]} on={kind === k} onPress={() => setKind(k)} />
              ))}
            </View>
            <Text style={{ fontSize: 13, color: fresh.muted, marginHorizontal: spacing.xs }}>
              {KIND_LABEL[kind]}: {SPACE_SETS[kind].text}.
            </Text>
            <Pressable onPress={save} accessibilityRole="button" style={{ height: 46, borderRadius: 23, backgroundColor: name.trim() ? fresh.green : '#b9cfc1', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: fresh.white, fontWeight: '700', fontSize: 15 }}>Add space</Text>
            </Pressable>
          </View>
        )}

        <View style={{ gap: spacing.sm + spacing.xxs }}>
          {spaces.map((s) => (
            <SpaceCard key={s.id} space={s} years={years} />
          ))}
        </View>
        {spaces.length > 0 && plans.some((p) => !p.spaceId) && (
          <Text style={{ fontSize: 13, color: fresh.muted, marginTop: spacing.md, marginHorizontal: spacing.xs }}>
            {`${plans.filter((p) => !p.spaceId).length} planned crops have no space yet. Tap one in the Planner to choose.`}
          </Text>
        )}
      </ScrollView>
      <PlannerUndoBar />
    </View>
  );
}

function SpaceCard({ space, years }: { space: Space; years: number[] }) {
  const { plans, spaces } = usePlanner();
  const year = years[2];
  const crops = (y: number) => [...new Set(plans.filter((p) => p.spaceId === space.id && p.year === y).map((p) => getSeed(p.seedId)?.name).filter(Boolean))];
  const now = crops(year);
  const next = crops(year + 1);
  const warn = plans.filter((p) => p.spaceId === space.id && p.year >= year).flatMap((p) => warningsFor({ ...p, planId: p.id }, spaces, plans));
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/space/[id]', params: { id: space.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${space.name}. Edit`}
      style={({ pressed }) => ({ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.md + spacing.xxs, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: tagColors.space.bg, alignItems: 'center', justifyContent: 'center' }}>
          <BedIcon color={tagColors.space.fg} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{space.name}</Text>
          <Text numberOfLines={1} style={{ fontSize: 12.5, color: fresh.muted }}>
            {KIND_LABEL[space.kind]} · {KIND_WHERE[space.kind]} · {now.length ? `${year}: ${now.join(', ')}` : next.length ? `${year + 1}: ${next.join(', ')}` : 'Nothing planned yet'}
          </Text>
        </View>
        <ChevronIcon />
      </View>
      {space.kind === 'bed' && (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: spacing.sm + spacing.xxs }}>
          {years.map((y) => {
            const groups = groupsIn(space, y, plans);
            return (
              <View
                key={y}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  padding: 6,
                  backgroundColor: groups[0] ? groupTint(groups[0]) : '#f1f5f2',
                  borderWidth: y === year ? 2 : 0,
                  borderColor: fresh.green,
                }}>
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: fresh.muted }}>{y}</Text>
                <Text numberOfLines={3} style={{ fontSize: 11.5, lineHeight: 14, fontWeight: '600', color: fresh.ink }}>
                  {groups.length ? groups.map(groupLabel).join(', ') : y < year ? 'Not set' : 'Free'}
                </Text>
              </View>
            );
          })}
        </View>
      )}
      {warn.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center', marginTop: spacing.sm }}>
          <WarnIcon size={14} />
          <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: WARN_INK }}>{warn[0].short}</Text>
        </View>
      )}
    </Pressable>
  );
}

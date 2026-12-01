import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigButton, CropTile } from '@/components/garden-ui';
import { Choice, ScreenHeader, WarnIcon } from '@/components/planner-ui';
import { Segmented } from '@/components/segmented';
import { groupLabel } from '@/data/rotation';
import { getSeed } from '@/data/seeds';
import { describeWeeks, todayISO } from '@/lib/dates';
import {
  defaultSuccession,
  frostShift,
  goodSpaces,
  nextStep,
  planGroup,
  planWeeks,
  SeedStatus,
  SpaceKind,
  START_LABEL,
  StartHow,
  startOptions,
  thisYear,
  warningsFor,
} from '@/lib/planner';
import { usePlace } from '@/store/place';
import { usePlanner } from '@/store/planner';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

/** "Early Feb to late Mar, mid Sep" from a sorted list of weeks. */
function describeRuns(weeks: number[]): string {
  if (weeks.length === 0) return '';
  const runs: [number, number][] = [];
  for (const w of weeks) {
    const last = runs.at(-1);
    if (last && w === last[1] + 1) last[1] = w;
    else runs.push([w, w]);
  }
  // A window over New Year (e.g. 45 to 52 and 1 to 6) reads as one run.
  if (runs.length > 1 && runs[0][0] === 1 && runs.at(-1)![1] === 52) {
    const first = runs.shift()!;
    runs.at(-1)![1] = first[1];
  }
  return runs.map(([a, b]) => describeWeeks(a, b)).join(', ').replace(/(, )(\w)/g, (_, s, c: string) => s + c.toLowerCase());
}

type Params = { id?: string; variety?: string; year?: string; plan?: string };

/** Add a crop to the plan, or change one: when, where, how it starts, succession and seeds. */
export default function AddToPlanScreen() {
  const params = useLocalSearchParams<Params>();
  const { ready, plans } = usePlanner();
  // Wait for the saved plan, so the form starts with its choices.
  if (params.plan && (!ready || !plans.some((p) => p.id === params.plan))) return null;
  return <PlanForm key={params.plan ?? params.id} params={params} />;
}

function PlanForm({ params }: { params: Params }) {
  const insets = useSafeAreaInsets();
  const planner = usePlanner();
  const { frostLatitude, climate } = usePlace();
  const editing = planner.plans.find((p) => p.id === params.plan);
  const seed = getSeed(editing?.seedId ?? params.id ?? '');
  const year = thisYear(todayISO());

  const [varietyId, setVarietyId] = useState(editing?.varietyId ?? (seed?.varieties.some((v) => v.id === params.variety) ? params.variety : undefined));
  // A new crop goes in this year if there's still time to sow it, otherwise next year.
  const [planYear, setPlanYear] = useState(() => {
    if (editing) return editing.year;
    if (Number(params.year)) return Number(params.year);
    if (!seed) return year;
    const opts = startOptions(seed);
    const probe = { id: '', seedId: seed.id, year, start: opts[0], successionWeeks: null, seeds: 'have' as const, sowings: [], done: false, createdAt: 0 };
    return nextStep(probe, seed, todayISO(), frostShift(frostLatitude)).when === 'missed' ? year + 1 : year;
  });
  const [spaceId, setSpaceId] = useState<string | undefined>(editing?.spaceId);
  const options = seed ? startOptions(seed) : (['outside'] as StartHow[]);
  const [start, setStart] = useState<StartHow>(editing?.start ?? options[0]);
  const suggested = seed ? defaultSuccession(seed) : null;
  const [succession, setSuccession] = useState<number | null>(editing ? editing.successionWeeks : suggested);
  const [seeds, setSeeds] = useState<SeedStatus>(editing?.seeds ?? 'have');
  const [newSpace, setNewSpace] = useState<string | null>(null);

  if (!seed) return null;

  const group = planGroup(seed.id);
  const input = { seedId: seed.id, year: planYear, spaceId, planId: editing?.id };
  const warnings = warningsFor(input, planner.spaces, planner.plans);
  const better = warnings.length ? goodSpaces(input, planner.spaces, planner.plans).filter((s) => s.id !== spaceId) : [];
  const weeks = planWeeks({ seedId: seed.id, varietyId, start }, seed, frostShift(frostLatitude));
  const sowText = describeRuns(weeks.sow);
  const plantText = describeRuns(weeks.plant);
  const dates = [
    sowText && `${weeks.how === 'plant' ? 'Plant' : start === 'outside' && !plantText ? 'Sow outside' : start === 'greenhouse' ? 'Sow in the greenhouse' : 'Sow indoors'} ${sowText.toLowerCase()}`,
    plantText && `plant out ${plantText.toLowerCase()}`,
  ]
    .filter(Boolean)
    .join(', then ');

  const save = () => {
    const data = { seedId: seed.id, varietyId, year: planYear, spaceId, start, successionWeeks: succession, seeds };
    if (editing) planner.updatePlan(editing.id, data);
    else planner.addPlan(data);
    if (editing && router.canGoBack()) router.back();
    // A new crop: go to the Planner, on the list it was added to.
    else router.navigate({ pathname: '/planner', params: { show: planYear > year ? 'next' : 'now', added: String(Date.now()) } });
  };

  const addSpace = () => {
    const name = newSpace?.trim();
    if (!name) return;
    const kind: SpaceKind = /green/i.test(name) ? 'greenhouse' : /pot/i.test(name) ? 'pots' : /window|sill/i.test(name) ? 'windowsill' : 'bed';
    const s = planner.addSpace({ name, kind });
    setSpaceId(s.id);
    setNewSpace(null);
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl }}>
      <ScreenHeader title={editing ? 'Edit plan' : 'Add to plan'} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm }}>
        <CropTile seedId={seed.id} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: freshFont.heading, fontSize: 24, color: fresh.ink }}>{seed.name}</Text>
          <Text style={{ fontSize: 13, color: fresh.muted }}>{group ? groupLabel(group) : 'Stays in one place, no rotation needed'}</Text>
        </View>
      </View>

      {seed.varieties.length > 0 && (
        <>
          <Label>Variety</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }} style={{ marginHorizontal: -(spacing.lg + spacing.xs) }}>
            <View style={{ width: spacing.lg + spacing.xs - spacing.sm }} />
            <Choice label="Not sure" on={!varietyId} onPress={() => setVarietyId(undefined)} />
            {seed.varieties.map((v) => (
              <Choice key={v.id} label={v.name} on={varietyId === v.id} onPress={() => setVarietyId(v.id)} />
            ))}
            <View style={{ width: spacing.lg + spacing.xs - spacing.sm }} />
          </ScrollView>
        </>
      )}

      <Label>When</Label>
      <Segmented
        label="Which year"
        value={String(planYear)}
        onChange={(v) => setPlanYear(Number(v))}
        options={[
          { value: String(year), label: `Grow now (${year})` },
          { value: String(year + 1), label: `Next year (${year + 1})` },
        ]}
      />

      <Label>Where</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Choice label="No space yet" on={!spaceId} onPress={() => setSpaceId(undefined)} />
        {planner.spaces.map((s) => (
          <Choice
            key={s.id}
            label={s.name}
            on={spaceId === s.id}
            warn={warningsFor({ ...input, spaceId: s.id }, planner.spaces, planner.plans).length > 0}
            onPress={() => setSpaceId(s.id)}
          />
        ))}
        {newSpace === null && <Choice label="+ New space" on={false} onPress={() => setNewSpace('')} />}
      </View>
      {newSpace !== null && (
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
          <TextInput
            autoFocus
            value={newSpace}
            onChangeText={setNewSpace}
            onSubmitEditing={addSpace}
            placeholder="Bed 1, Greenhouse, Patio pots…"
            placeholderTextColor="#8a978f"
            accessibilityLabel="New space name"
            style={{ flex: 1, height: 46, borderRadius: freshRadius.pill, backgroundColor: fresh.card, paddingHorizontal: spacing.lg, fontSize: 15, color: fresh.ink }}
          />
          <Pressable onPress={addSpace} accessibilityRole="button" style={{ height: 46, paddingHorizontal: spacing.lg, borderRadius: 23, backgroundColor: fresh.green, justifyContent: 'center' }}>
            <Text style={{ color: fresh.white, fontWeight: '700', fontSize: 14.5 }}>Add</Text>
          </Pressable>
        </View>
      )}
      {warnings.map((w) => (
        <View key={w.kind} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', backgroundColor: '#fdf3e7', borderRadius: 14, padding: spacing.md - spacing.xxs, marginTop: spacing.sm }}>
          <WarnIcon size={17} />
          <Text style={{ flex: 1, fontSize: 13, lineHeight: 18, color: '#7a430c' }}>
            {w.text}
            {w.kind === 'rotation' && better.length > 0 ? ` ${better.slice(0, 2).map((s) => s.name).join(' or ')} ${better.length === 1 ? 'is' : 'are'} clear.` : ''}
          </Text>
        </View>
      ))}

      <Label>Start it</Label>
      {options.length > 1 ? (
        <Segmented label="How it starts" value={start} onChange={setStart} options={options.map((o) => ({ value: o, label: START_LABEL[o] }))} />
      ) : (
        <Text style={{ fontSize: 14.5, color: fresh.ink }}>{START_LABEL[options[0]]}</Text>
      )}
      {dates ? (
        <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted, marginTop: spacing.sm, marginHorizontal: spacing.xs }}>
          {dates.charAt(0).toUpperCase() + dates.slice(1)}.{!climate.datesFit ? ' These are UK dates.' : frostShift(frostLatitude) !== 0 && weeks.how === 'sow' ? ' Spring dates are set for your area.' : ''}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: fresh.ink }}>Succession planting</Text>
          <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted }}>
            {suggested ? `Sow a little every ${suggested} weeks for a steady supply.` : 'Usually sown once. Good for lettuce, radish and carrots.'}
          </Text>
        </View>
        <Switch
          value={!!succession}
          onValueChange={(on) => setSuccession(on ? suggested ?? 3 : null)}
          trackColor={{ true: fresh.green, false: '#cfd8d2' }}
          thumbColor={fresh.white}
          accessibilityLabel="Succession planting"
        />
      </View>
      {succession ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: fresh.card, borderRadius: 18, padding: spacing.xs + spacing.xxs, marginTop: spacing.sm }}>
          <StepButton label="−" a11y="Fewer weeks" onPress={() => setSuccession(Math.max(1, succession - 1))} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: fresh.ink }}>Every {succession} {succession === 1 ? 'week' : 'weeks'}</Text>
          <StepButton label="+" a11y="More weeks" onPress={() => setSuccession(Math.min(12, succession + 1))} />
        </View>
      ) : null}

      <Label>Seeds</Label>
      <Segmented
        label="Seeds"
        value={seeds}
        onChange={setSeeds}
        options={[
          { value: 'have', label: 'Have them' },
          { value: 'buy', label: 'Need to buy' },
        ]}
      />
      <Text style={{ fontSize: 12.5, color: fresh.muted, marginTop: spacing.xs + spacing.xxs, marginHorizontal: spacing.xs }}>
        Need to buy adds them to your shopping list.
      </Text>

      <View style={{ flexDirection: 'row', marginTop: spacing.xl }}>
        <BigButton label={editing ? 'Save' : 'Add to plan'} tone="green" onPress={save} />
      </View>
      {editing && (
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {editing.successionWeeks && !editing.done && editing.sowings.length > 0 ? (
            <View style={{ flexDirection: 'row' }}>
              <BigButton
                label="That was the last sowing"
                tone="outline"
                onPress={() => {
                  planner.finishPlan(editing.id);
                  router.back();
                }}
              />
            </View>
          ) : null}
          <Pressable
            onPress={() => {
              planner.removePlan(editing.id);
              router.back();
            }}
            accessibilityRole="button"
            style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: '#c0392b' }}>Remove from plan</Text>
          </Pressable>
        </View>
      )}
      {editing && editing.sowings.length > 0 && (
        <Text style={{ fontSize: 12.5, color: fresh.muted, textAlign: 'center' }}>
          {`Sown ${editing.sowings.length} ${editing.sowings.length === 1 ? 'time' : 'times'} so far.`}
        </Text>
      )}
    </ScrollView>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={{ fontSize: 13.5, fontWeight: '600', color: fresh.muted, marginTop: spacing.lg, marginBottom: spacing.sm }}>{children}</Text>;
}

function StepButton({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '600', color: fresh.greenDark }}>{label}</Text>
    </Pressable>
  );
}

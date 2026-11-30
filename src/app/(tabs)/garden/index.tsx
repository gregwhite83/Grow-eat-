import { router } from 'expo-router';
import { ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BasketIcon,
  CropTile,
  DropIcon,
  GearIcon,
  PlusIcon,
  RainIcon,
  RoundButton,
  TickIcon,
} from '@/components/garden-ui';
import { GradientBox } from '@/components/gradient';
import { HarvestSheet } from '@/components/harvest-sheet';
import { Pill } from '@/components/pill';
import { getSeed, getVariety, Seed, SEEDS } from '@/data/seeds';
import { addDays, currentMonth, fromISO, MONTHS, todayISO } from '@/lib/dates';
import {
  canStartNow,
  growthProgress,
  harvestWindow,
  isOutside,
  isReadyToPick,
  Planting,
  readyLabel,
  SOW_ACTION_LABEL,
  startedLabel,
  sowActionsFor,
  waterStatus,
  WaterStatus,
} from '@/lib/growing';
import { sowAgainMonths } from '@/lib/whats-next';
import { useGarden } from '@/store/garden';
import { useHiddenCrops } from '@/store/hidden';
import { useNextYear } from '@/store/next-year';
import { useRainDays } from '@/store/place';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

type Filter = 'all' | 'indoors' | 'outside' | 'ready';
type Item = { p: Planting; seed: Seed; status: WaterStatus; due: boolean; wateredToday: boolean; ready: boolean };

const openPlant = (id: string) => router.push({ pathname: '/garden/[id]', params: { id } });

/** Everything you're growing: who needs water, what's ready, and quick Water and Pick buttons. */
export default function GardenScreen() {
  const insets = useSafeAreaInsets();
  const { plantings, ready: loaded, markWatered, markAllWatered } = useGarden();
  const nextYear = useNextYear();
  const today = todayISO();
  const rainDays = useRainDays(today);
  const [filter, setFilter] = useState<Filter>('all');
  const [harvesting, setHarvesting] = useState<Planting | null>(null);

  const items = useMemo(
    () =>
      plantings
        .map((p): Item | null => {
          const seed = getSeed(p.seedId);
          if (!seed) return null;
          const status = waterStatus(p, seed, today, rainDays);
          const wateredToday = p.lastWateredOn === today;
          return { p, seed, status, wateredToday, due: !wateredToday && status.dueInDays <= 0, ready: isReadyToPick(p, seed, today) };
        })
        .filter((x): x is Item => !!x)
        // Needs water first, then ready to pick, then by name.
        .sort((a, b) => Number(b.due) - Number(a.due) || Number(b.ready) - Number(a.ready) || a.seed.name.localeCompare(b.seed.name)),
    [plantings, today, rainDays],
  );

  const due = items.filter((i) => i.due);
  const outside = items.filter((i) => isOutside(i.p));
  const indoors = items.filter((i) => !isOutside(i.p));
  const readyNow = items.filter((i) => i.ready);
  const nextHarvest = items
    .filter((i) => !i.ready)
    .map((i) => harvestWindow(i.p, i.seed).from)
    .sort()[0];

  const rainSoon = rainDays.includes(today) ? 'today' : rainDays.includes(addDays(today, 1)) ? 'tomorrow' : null;
  const heroTitle =
    due.length > 0 ? `${due.length} ${due.length === 1 ? 'plant needs' : 'plants need'} water` : 'All watered';
  const heroNote =
    rainSoon && outside.length > 0
      ? `Rain ${rainSoon} will water the ${outside.length === 1 ? 'one' : outside.length} outside.`
      : due.length > 0
        ? 'Pots dry out first, so check those.'
        : 'Nothing needs water right now.';

  const shown = items.filter((i) =>
    filter === 'all' ? true : filter === 'indoors' ? !isOutside(i.p) : filter === 'outside' ? isOutside(i.p) : i.ready,
  );

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md + spacing.xxs }}>
      <Text accessibilityRole="header" style={{ fontSize: 34, lineHeight: 42, fontFamily: freshFont.heading, color: fresh.ink }}>
        My garden
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {items.length > 0 && (
          <RoundButton label="Add a plant" onPress={() => router.navigate('/seeds')}>
            <PlusIcon />
          </RoundButton>
        )}
        <RoundButton label="Settings" onPress={() => router.push('/settings')}>
          <GearIcon />
        </RoundButton>
      </View>
    </View>
  );

  return (
    <>
      <ScrollView
        style={{ backgroundColor: fresh.background }}
        contentContainerStyle={{
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: spacing.lg + spacing.xs,
          paddingBottom: spacing.xxl * 2,
        }}>
        {header}

        {loaded && items.length === 0 ? (
          <EmptyGarden />
        ) : (
          <>
            <GradientBox
              radial
              colors={[fresh.heroFrom, fresh.heroMid, fresh.heroTo]}
              style={{ borderRadius: freshRadius.hero, padding: spacing.lg + spacing.xxs, marginBottom: spacing.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: freshFont.heading, fontSize: 22, lineHeight: 27, color: fresh.white }}>{heroTitle}</Text>
                  <Text style={{ fontSize: 13.5, lineHeight: 19, color: fresh.white, opacity: 0.88, marginTop: spacing.xs }}>{heroNote}</Text>
                </View>
                {due.length > 0 && (
                  <Pill
                    label="Water all"
                    tone="white"
                    icon={<DropIcon color={fresh.greenDark} />}
                    onPress={() => markAllWatered(due.map((i) => i.p.id))}
                  />
                )}
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md + spacing.xxs }}>
                <Stat value={String(items.length)} label="growing" />
                <Stat value={String(readyNow.length)} label="ready to pick" />
                <Stat value={nextHarvest ? MONTHS[fromISO(nextHarvest).getMonth()] : '–'} label="next to pick" />
              </View>
            </GradientBox>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }} style={{ marginBottom: spacing.md + spacing.xxs, marginHorizontal: -(spacing.lg + spacing.xs) }}>
              <View style={{ width: spacing.lg + spacing.xs - spacing.sm }} />
              <Chip label={`All ${items.length}`} on={filter === 'all'} onPress={() => setFilter('all')} />
              {indoors.length > 0 && <Chip label={`Indoors ${indoors.length}`} on={filter === 'indoors'} onPress={() => setFilter('indoors')} />}
              {outside.length > 0 && <Chip label={`Outside ${outside.length}`} on={filter === 'outside'} onPress={() => setFilter('outside')} />}
              <Chip label={`Ready ${readyNow.length}`} on={filter === 'ready'} onPress={() => setFilter('ready')} />
              <View style={{ width: spacing.lg + spacing.xs - spacing.sm }} />
            </ScrollView>

            <View style={{ gap: spacing.md - spacing.xxs }}>
              {shown.map((i) => (
                <PlantCard key={i.p.id} item={i} today={today} onWater={() => markWatered(i.p.id)} onPick={() => setHarvesting(i.p)} />
              ))}
              {shown.length === 0 && (
                <Text style={{ fontSize: 14.5, color: fresh.muted, textAlign: 'center', paddingVertical: spacing.xl }}>
                  {filter === 'ready' ? 'Nothing is ready to pick yet.' : 'Nothing here.'}
                </Text>
              )}
            </View>
          </>
        )}

        {nextYear.items.length > 0 && (
          <>
            <SectionHead title="Next year" note="Grow these again" />
            <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, paddingHorizontal: spacing.md + spacing.xxs }}>
              {nextYear.items.map((n, idx) => {
                const seed = getSeed(n.seedId);
                if (!seed) return null;
                const variety = getVariety(seed, n.varietyId);
                return (
                  <View
                    key={n.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      paddingVertical: spacing.sm + spacing.xxs,
                      borderTopWidth: idx === 0 ? 0 : 1,
                      borderTopColor: fresh.line,
                    }}>
                    <Pressable
                      onPress={() => router.push({ pathname: '/seed/[id]', params: { id: seed.id } })}
                      accessibilityRole="button"
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                      <CropTile seedId={seed.id} size={44} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>{seed.name}</Text>
                        <Text style={{ fontSize: 13, color: fresh.muted }}>
                          {[variety?.name, `Sow ${sowAgainMonths(seed, n.setting === 'indoors')}`].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => nextYear.remove(n.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Take ${seed.name} off next year's list`}
                      hitSlop={8}
                      style={{ padding: spacing.xs }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: fresh.muted }}>Remove</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      <HarvestSheet planting={harvesting} onClose={() => setHarvesting(null)} />
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm + spacing.xxs }}>
      <Text style={{ fontSize: 18, fontWeight: '700', color: fresh.white }}>{value}</Text>
      <Text numberOfLines={1} style={{ fontSize: 11.5, color: fresh.white, opacity: 0.85 }}>{label}</Text>
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{
        height: 34,
        paddingHorizontal: spacing.md + spacing.xxs,
        borderRadius: freshRadius.pill,
        justifyContent: 'center',
        backgroundColor: on ? fresh.green : fresh.card,
      }}>
      <Text style={{ fontSize: 13.5, fontWeight: '500', color: on ? fresh.white : fresh.ink }}>{label}</Text>
    </Pressable>
  );
}

function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: spacing.xl, marginBottom: spacing.md }}>
      <Text style={{ fontSize: 21, fontFamily: freshFont.heading, color: fresh.ink }}>{title}</Text>
      {note ? <Text style={{ fontSize: 13.5, color: fresh.muted }}>{note}</Text> : null}
    </View>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View style={{ height: 21, paddingHorizontal: spacing.sm - 1, borderRadius: 11, backgroundColor: '#f1f5f2', justifyContent: 'center' }}>
      <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#4d5d53' }}>{label}</Text>
    </View>
  );
}

/** A small stacked action button on a plant card. */
function SideButton({
  label,
  icon,
  bg,
  fg,
  onPress,
  a11y,
}: {
  label: string;
  icon: ReactNode;
  bg: string;
  fg: string;
  onPress?: () => void;
  a11y: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 42,
        borderRadius: 16,
        backgroundColor: bg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        opacity: pressed ? 0.75 : 1,
      })}>
      {icon}
      <Text style={{ fontSize: 12, fontWeight: '600', color: fg }}>{label}</Text>
    </Pressable>
  );
}

function PlantCard({
  item,
  today,
  onWater,
  onPick,
}: {
  item: Item;
  today: string;
  onWater: () => void;
  onPick: () => void;
}) {
  const { p, seed, status, due, wateredToday, ready } = item;
  const variety = getVariety(seed, p.varietyId);
  const water = wateredToday ? (
    <SideButton label="Done" a11y={`${seed.name} watered today`} bg={fresh.waterSoft} fg={fresh.water} icon={<TickIcon color={fresh.water} size={14} />} />
  ) : due ? (
    <SideButton label="Water" a11y={`Water ${seed.name}`} bg={fresh.water} fg={fresh.white} icon={<DropIcon color={fresh.white} size={14} />} onPress={onWater} />
  ) : status.rainWillWater ? (
    <SideButton label="Rain" a11y={`Rain will water ${seed.name} today`} bg="#eef2f4" fg="#5c6b74" icon={<RainIcon color="#5c6b74" size={14} />} />
  ) : (
    <SideButton label="Water" a11y={`Water ${seed.name} anyway`} bg={fresh.waterSoft} fg={fresh.water} icon={<DropIcon color={fresh.water} size={14} />} onPress={onWater} />
  );

  return (
    <View style={{ flexDirection: 'row', gap: spacing.md, backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.sm + spacing.xxs }}>
      <Pressable
        onPress={() => openPlant(p.id)}
        accessibilityRole="button"
        accessibilityLabel={`${seed.name}${variety ? `, ${variety.name}` : ''}. ${readyLabel(p, seed, today)}`}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', gap: spacing.md, opacity: pressed ? 0.75 : 1 })}>
        <CropTile seedId={seed.id} size={72} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{seed.name}</Text>
          {variety ? <Text numberOfLines={1} style={{ fontSize: 13, color: fresh.muted }}>{variety.name}</Text> : null}
          <View style={{ flexDirection: 'row', gap: spacing.xs + 1, marginTop: spacing.xs + spacing.xxs }}>
            <Tag label={isOutside(p) ? 'Outside' : 'Indoors'} />
            <Tag label={p.location === 'pot' ? 'Pot' : 'Ground'} />
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: '#e7eee9', marginTop: spacing.sm, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(growthProgress(p, seed, today) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: fresh.green }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs, gap: spacing.xs }}>
            <Text numberOfLines={1} style={{ fontSize: 11.5, color: fresh.muted, flexShrink: 1 }}>{startedLabel(p)}</Text>
            <Text numberOfLines={1} style={{ fontSize: 11.5, color: ready ? fresh.greenDark : fresh.muted, fontWeight: ready ? '600' : '400' }}>
              {readyLabel(p, seed, today)}
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={{ width: 66, gap: spacing.xs + spacing.xxs }}>
        {water}
        <SideButton
          label="Pick"
          a11y={`Harvest ${seed.name}`}
          bg={ready ? fresh.green : fresh.greenSoft}
          fg={ready ? fresh.white : fresh.greenDark}
          icon={<BasketIcon color={ready ? fresh.white : fresh.greenDark} size={14} />}
          onPress={onPick}
        />
      </View>
    </View>
  );
}

/** Nothing growing yet: a nudge to the seed library and three things to start now. */
function EmptyGarden() {
  const month = currentMonth();
  const { hiddenIds } = useHiddenCrops();
  const startNow = SEEDS.filter((s) => !hiddenIds.has(s.id) && canStartNow(s, month))
    .sort((a, b) => Number(b.difficulty === 'easy') - Number(a.difficulty === 'easy') || a.weeksToHarvest[0] - b.weeksToHarvest[0])
    .slice(0, 3);
  return (
    <>
      <GradientBox radial colors={[fresh.heroFrom, fresh.heroMid, fresh.heroTo]} style={{ borderRadius: freshRadius.hero, padding: spacing.xl - spacing.xxs }}>
        <Text style={{ fontFamily: freshFont.heading, fontSize: 24, color: fresh.white }}>Nothing growing yet</Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: fresh.white, opacity: 0.88, marginTop: spacing.xs, maxWidth: 270 }}>
          {"Add what you sow or plant and we'll tell you when to water it and when it's ready."}
        </Text>
        <View style={{ flexDirection: 'row', marginTop: spacing.lg }}>
          <Pill label="Pick some seeds" tone="white" onPress={() => router.navigate('/seeds')} />
        </View>
      </GradientBox>
      {startNow.length > 0 && (
        <>
          <SectionHead title="Good to start now" note={MONTHS[month - 1]} />
          <View style={{ gap: spacing.md - spacing.xxs }}>
            {startNow.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => router.push({ pathname: '/seed/[id]/add', params: { id: s.id } })}
                accessibilityRole="button"
                accessibilityLabel={`Add ${s.name}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  backgroundColor: fresh.card,
                  borderRadius: freshRadius.card,
                  padding: spacing.sm + spacing.xxs,
                  paddingRight: spacing.md,
                  opacity: pressed ? 0.75 : 1,
                })}>
                <CropTile seedId={s.id} size={54} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{s.name}</Text>
                  <Text style={{ fontSize: 13, color: fresh.muted }}>{sowActionsFor(s, month).map((a) => SOW_ACTION_LABEL[a]).join(' or ')}</Text>
                </View>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <PlusIcon color={fresh.greenDark} size={20} />
                </View>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </>
  );
}

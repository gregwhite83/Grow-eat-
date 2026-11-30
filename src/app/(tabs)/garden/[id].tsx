import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CropArt } from '@/components/crop-art';
import { BackIcon, BasketIcon, BigButton, ChevronIcon, CropTile, DropIcon, RoundButton } from '@/components/garden-ui';
import { HarvestSheet } from '@/components/harvest-sheet';
import { cropTint } from '@/data/crop-art';
import { Companion, getSeed, getVariety, Seed } from '@/data/seeds';
import { addDays, formatShort, fromISO, MONTHS, relativeDay, todayISO } from '@/lib/dates';
import { harvestWindow, isOutside, Planting, startedLabel, waterStatus } from '@/lib/growing';
import { companionsOf } from '@/lib/seed-library';
import { useGarden } from '@/store/garden';
import { useHiddenCrops } from '@/store/hidden';
import { useRainDays } from '@/store/place';
import { usePlanner } from '@/store/planner';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/garden'));

/** One plant in your garden: where it's up to, Water and Harvest, and its companions. */
export default function PlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { plantings, markWatered, removePlanting, setPlantingSpace } = useGarden();
  const { spaces } = usePlanner();
  const { hiddenIds } = useHiddenCrops();
  const today = todayISO();
  const rainDays = useRainDays(today);
  const [harvesting, setHarvesting] = useState<Planting | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [showAllGood, setShowAllGood] = useState(false);

  const p = plantings.find((x) => x.id === id);
  const seed = p ? getSeed(p.seedId) : undefined;

  if (!p || !seed) {
    return (
      <View style={{ flex: 1, backgroundColor: fresh.background, paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs }}>
        <RoundButton label="Back" onPress={goBack}>
          <BackIcon />
        </RoundButton>
        <Text style={{ fontSize: 15, color: fresh.muted, marginTop: spacing.xl }}>This plant is no longer in your garden.</Text>
      </View>
    );
  }

  const variety = getVariety(seed, p.varietyId);
  const status = waterStatus(p, seed, today, rainDays);
  const wateredToday = p.lastWateredOn === today;
  const companions = companionsOf(seed, hiddenIds);
  const inGarden = new Set(plantings.map((x) => x.seedId));
  const good = [...companions.good].sort((a, b) => Number(inGarden.has(b.id)) - Number(inGarden.has(a.id)));
  const goodShown = showAllGood ? good : good.slice(0, 4);

  const waterNote = wateredToday
    ? `Watered today · next ${relativeDay(status.intervalDays)}`
    : status.rainWillWater
      ? "Rain will water it today"
      : status.dueInDays <= 0
        ? status.dueInDays < 0
          ? `Needs water · ${-status.dueInDays} ${status.dueInDays === -1 ? 'day' : 'days'} overdue`
          : 'Needs water today'
        : `Next water ${relativeDay(status.dueInDays)} · every ${status.intervalDays === 1 ? 'day' : `${status.intervalDays} days`}`;

  return (
    <>
      <ScrollView style={{ backgroundColor: fresh.background }} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl * 2 }}>
        {/* Picture */}
        <View style={{ height: 250 + insets.top / 2, backgroundColor: cropTint(seed.id), alignItems: 'center', justifyContent: 'center', paddingTop: insets.top / 2 }}>
          <CropArt seedId={seed.id} size={150} />
          <View style={{ position: 'absolute', top: insets.top + spacing.sm, left: spacing.lg }}>
            <RoundButton label="Back" onPress={goBack}>
              <BackIcon />
            </RoundButton>
          </View>
        </View>

        <View
          style={{
            marginTop: -28,
            backgroundColor: fresh.background,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingTop: spacing.lg + spacing.xs,
            paddingHorizontal: spacing.lg + spacing.xs,
            gap: spacing.md,
          }}>
          <View>
            <Text accessibilityRole="header" style={{ fontFamily: freshFont.heading, fontSize: 30, lineHeight: 36, color: fresh.ink }}>
              {seed.name}
            </Text>
            <Text style={{ fontSize: 14, lineHeight: 20, color: fresh.muted, marginTop: spacing.xxs }}>
              {[variety?.name, `${isOutside(p) ? 'Outside' : 'Indoors'}, ${p.location === 'pot' ? 'in a pot' : 'in the ground'}`, startedLabel(p).replace(/^./, (c) => c.toLowerCase())]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>

          <Stages p={p} seed={seed} today={today} />

          <View style={{ flexDirection: 'row', gap: spacing.sm + spacing.xxs }}>
            <BigButton
              tone="water"
              label={wateredToday ? 'Watered' : 'Water'}
              icon={<DropIcon color={fresh.white} size={17} />}
              onPress={() => markWatered(p.id)}
            />
            <BigButton tone="green" label="Harvest" icon={<BasketIcon color={fresh.white} size={18} />} onPress={() => setHarvesting(p)} />
          </View>
          <Text style={{ fontSize: 13, color: fresh.muted, textAlign: 'center', marginTop: -spacing.xs }}>{waterNote}</Text>

          <Card>
            <CardHead title="Growing space" action={spaces.length === 0 ? 'Add one' : 'Edit'} onAction={() => router.push('/spaces')} />
            {spaces.length === 0 ? (
              <Text style={{ fontSize: 13.5, lineHeight: 19, color: fresh.muted }}>Add your beds, greenhouse and pots to group your garden by space.</Text>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingTop: spacing.xs }}>
                {[...spaces.map((s) => ({ id: s.id as string | undefined, name: s.name })), { id: undefined, name: 'None' }].map((s) => {
                  const on = s.id ? p.spaceId === s.id : !spaces.some((x) => x.id === p.spaceId);
                  return (
                    <Pressable
                      key={s.id ?? 'none'}
                      onPress={() => setPlantingSpace(p.id, s.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={{ height: 34, paddingHorizontal: spacing.md, borderRadius: freshRadius.pill, justifyContent: 'center', backgroundColor: on ? fresh.green : fresh.background }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '500', color: on ? fresh.white : fresh.ink }}>{s.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </Card>

          {good.length > 0 && (
            <Card>
              <CardHead
                title="Good companions"
                action={good.length > 4 ? (showAllGood ? 'Show fewer' : `See all ${good.length}`) : undefined}
                onAction={() => setShowAllGood((v) => !v)}
              />
              {goodShown.map((c, i) => (
                <CompanionRow key={c.id} companion={c} first={i === 0} mine={inGarden.has(c.id)} />
              ))}
              {companions.hiddenGood.length > 0 && (
                <Text style={{ fontSize: 12.5, color: fresh.muted, paddingTop: spacing.xs, paddingBottom: spacing.xs }}>
                  {`${companions.hiddenGood.map((c) => getSeed(c.id)?.name).filter(Boolean).join(', ')} not shown because you hid ${companions.hiddenGood.length === 1 ? 'it' : 'them'}.`}
                </Text>
              )}
            </Card>
          )}

          {(good.length > 0 || companions.bad.length > 0) && (
            <Card>
              <CardHead title="Keep apart" />
              {companions.bad.length === 0 ? (
                <Text style={{ fontSize: 14, color: fresh.muted, paddingBottom: spacing.sm }}>{`Nothing to avoid near ${seed.name.toLowerCase()}.`}</Text>
              ) : (
                companions.bad.map((c, i) => <CompanionRow key={c.id} companion={c} first={i === 0} mine={inGarden.has(c.id)} warn />)
              )}
            </Card>
          )}

          <Card>
            <LinkRow label={`How to grow ${seed.name.toLowerCase()}`} onPress={() => router.push({ pathname: '/seed/[id]', params: { id: seed.id } })} first />
            <LinkRow
              label={confirmRemove ? 'Tap again to remove it' : 'Remove from my garden'}
              danger
              onPress={() => {
                if (!confirmRemove) return setConfirmRemove(true);
                removePlanting(p.id);
                goBack();
              }}
            />
          </Card>
        </View>
      </ScrollView>
      <HarvestSheet planting={harvesting} onClose={() => setHarvesting(null)} onRemoved={goBack} />
    </>
  );
}

/** Sown → Growing → Ready → Finished, with today's stage ringed. */
function Stages({ p, seed, today }: { p: Planting; seed: Seed; today: string }) {
  const { from, to } = harvestWindow(p, seed);
  const growingFrom = p.stage === 'sown' ? addDays(p.startedOn, 14) : p.startedOn;
  const now = today < growingFrom ? 0 : today < from ? 1 : today <= to ? 2 : 3;
  const month = (iso: string) => `${MONTHS[fromISO(iso).getMonth()]}${fromISO(iso).getFullYear() !== fromISO(today).getFullYear() ? ` ${String(fromISO(iso).getFullYear()).slice(2)}` : ''}`;
  const steps = [
    { label: p.stage === 'planted' ? 'Planted' : 'Sown', when: formatShort(p.startedOn) },
    { label: 'Growing', when: now === 1 ? 'now' : `from ${formatShort(growingFrom)}` },
    { label: 'Ready', when: now === 2 ? 'now' : `from ${month(from)}` },
    { label: 'Finished', when: `about ${month(to)}` },
  ];
  return (
    <Card>
      <View style={{ paddingVertical: spacing.xs }}>
        <View style={{ position: 'absolute', left: '12.5%', right: '12.5%', top: spacing.xs + 9, height: 3, backgroundColor: '#e2eae4' }} />
        <View style={{ position: 'absolute', left: '12.5%', width: `${(now / 3) * 75}%`, top: spacing.xs + 9, height: 3, backgroundColor: fresh.green }} />
        <View style={{ flexDirection: 'row' }}>
          {steps.map((s, i) => (
            <View key={s.label} style={{ flex: 1, alignItems: 'center' }}>
              <View
                style={{
                  width: 21,
                  height: 21,
                  borderRadius: 11,
                  borderWidth: 3,
                  borderColor: i <= now ? fresh.green : '#d5dfd8',
                  backgroundColor: i < now ? fresh.green : fresh.card,
                }}
              />
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: fresh.ink, marginTop: spacing.xs + spacing.xxs }}>{s.label}</Text>
              <Text style={{ fontSize: 11.5, color: i === now ? fresh.greenDark : fresh.muted, fontWeight: i === now ? '600' : '400' }}>{s.when}</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.md + spacing.xxs }}>{children}</View>;
}

function CardHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.xs }}>
      <Text style={{ fontFamily: freshFont.heading, fontSize: 20, color: fresh.ink }}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={{ fontSize: 13.5, fontWeight: '600', color: fresh.greenDark }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CompanionRow({ companion, first, mine, warn }: { companion: Companion; first: boolean; mine: boolean; warn?: boolean }) {
  const partner = getSeed(companion.id);
  if (!partner) return null;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/seed/[id]', params: { id: partner.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${partner.name}${mine ? ', in your garden' : ''}. ${companion.reason}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm + spacing.xxs,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: fresh.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      <CropTile seedId={partner.id} size={46} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm }}>
          <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>{partner.name}</Text>
          {mine ? (
            <View style={{ backgroundColor: warn ? fresh.frostCard : fresh.greenSoft, borderRadius: 8, paddingHorizontal: spacing.xs + spacing.xxs, paddingVertical: 2 }}>
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: warn ? fresh.warn : fresh.greenDark }}>IN YOUR GARDEN</Text>
            </View>
          ) : null}
        </View>
        <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted, marginTop: 1 }}>{companion.reason}</Text>
      </View>
      <ChevronIcon />
    </Pressable>
  );
}

function LinkRow({ label, onPress, first, danger }: { label: string; onPress: () => void; first?: boolean; danger?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm + spacing.xxs,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: fresh.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: danger ? '#c0392b' : fresh.greenDark }}>{label}</Text>
      {!danger && <ChevronIcon />}
    </Pressable>
  );
}

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CropAvatar } from '@/components/crop-avatar';
import { HiddenIcon, HideCropSheet, MoreIcon } from '@/components/hide-crop-sheet';
import { Group, GroupNote, Row, ValueRow } from '@/components/grouped';
import { MonthCalendar } from '@/components/month-calendar';
import { waterLabel } from '@/components/planting-row';
import { ThemedText } from '@/components/themed-text';
import { getSeed, getVariety, type Companion } from '@/data/seeds';
import { describeMonths, formatShort, todayISO } from '@/lib/dates';
import { isPlantedNotSown, SOW_ACTION_LABEL, sowActionsFor, waterStatus, wateringIntervalDays } from '@/lib/growing';
import { companionsOf } from '@/lib/seed-library';
import { colors, fresh, spacing } from '@/theme';
import { useGarden } from '@/store/garden';
import { useHiddenCrops } from '@/store/hidden';
import { useRainDays } from '@/store/place';

const DIFFICULTY = { easy: 'Easy', medium: 'Needs some care', tricky: 'Tricky' } as const;

export default function SeedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const seed = getSeed(id);
  const { plantings, markWatered, removePlanting } = useGarden();
  const today = todayISO();
  const rainDays = useRainDays(today);
  const { hiddenIds, show } = useHiddenCrops();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!seed) {
    return (
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Group>
          <GroupNote>Seed not found.</GroupNote>
        </Group>
      </ScrollView>
    );
  }

  const mine = plantings.filter((p) => p.seedId === seed.id);
  const actions = sowActionsFor(seed);
  const plantsOnly = isPlantedNotSown(seed);
  const companions = companionsOf(seed, hiddenIds);
  const isHidden = hiddenIds.has(seed.id);

  return (
    <>
      <Stack.Screen
        options={{
          title: seed.name,
          headerRight: isHidden
            ? undefined
            : () => (
                <Pressable onPress={() => setMenuOpen(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="More" style={{ padding: spacing.xs }}>
                  <MoreIcon color={colors.accent as string} />
                </Pressable>
              ),
        }}
      />
      <HideCropSheet
        seed={seed}
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onAdd={() => {
          setMenuOpen(false);
          router.push(`/seed/${seed.id}/add`);
        }}
        onHidden={() => {
          setMenuOpen(false);
          if (router.canGoBack()) router.back();
          else router.navigate('/seeds');
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
        <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'center' }}>
          <CropAvatar emoji={seed.emoji} size={72} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <ThemedText variant="callout">{seed.summary}</ThemedText>
            <ThemedText variant="footnote" style={{ color: actions.length ? colors.accent : colors.secondaryLabel }}>
              {actions.length
                ? `${actions.map((a) => SOW_ACTION_LABEL[a]).join(' or ')} this month`
                : 'Not the season to start this one'}
              {' · '}
              {DIFFICULTY[seed.difficulty]}
            </ThemedText>
          </View>
        </View>

        {isHidden && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: fresh.card, borderRadius: 16, padding: spacing.md }}>
            <HiddenIcon />
            <ThemedText variant="callout" style={{ flex: 1 }}>{"You've hidden this crop, so it isn't suggested."}</ThemedText>
            <Pressable onPress={() => show(seed.id)} accessibilityRole="button" hitSlop={8} style={{ paddingHorizontal: spacing.md, height: 34, borderRadius: 17, backgroundColor: fresh.greenSoft, justifyContent: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: fresh.greenDark }}>Show again</Text>
            </Pressable>
          </View>
        )}

        <Button title="Add to my garden" icon="add" onPress={() => router.push(`/seed/${seed.id}/add`)} />
        <Button title="Add to plan" icon="calendar" variant="tinted" onPress={() => router.push({ pathname: '/plan/add', params: { id: seed.id } })} />

        {mine.length > 0 && (
          <Group title="In your garden">
            {mine.map((p) => {
              const s = waterStatus(p, seed, today, rainDays);
              const wateredToday = p.lastWateredOn === today;
              return (
                <Row
                  key={p.id}
                  title={[getVariety(seed, p.varietyId)?.name, formatShort(p.startedOn), p.location === 'pot' ? 'Pot' : 'Ground']
                    .filter(Boolean)
                    .join(' · ')}
                  subtitle={waterLabel(s.dueInDays, wateredToday)}
                  trailing={
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      {!wateredToday && (
                        <Button
                          size="sm"
                          variant={s.dueInDays <= 0 ? 'water' : 'waterTinted'}
                          icon="water"
                          title="Water"
                          onPress={() => markWatered(p.id)}
                        />
                      )}
                      <Button size="sm" variant="destructive" title="Remove" onPress={() => removePlanting(p.id)} />
                    </View>
                  }
                />
              );
            })}
          </Group>
        )}

        {seed.varieties.length > 0 && (
          <Group title="Varieties" footer="Tap a variety for its growing calendar, taste and harvest.">
            {seed.varieties.map((v) => (
              <Row
                key={v.id}
                title={v.name}
                subtitle={`${v.kind} · ${v.taste}`}
                badge={
                  <ThemedText variant="footnote" style={{ color: colors.accent }}>
                    {describeMonths(v.harvest)}
                  </ThemedText>
                }
                onPress={() => router.push({ pathname: '/seed/[id]/variety/[vid]', params: { id: seed.id, vid: v.id } })}
              />
            ))}
          </Group>
        )}

        {seed.varieties.length === 0 && (
          <Group title="Growing calendar">
            <MonthCalendar seed={seed} />
          </Group>
        )}

        {companions.good.length > 0 && (
          <Group title="Grows well with" footer={`Traditional companion planting. Tap a plant to see it.${hiddenNote(companions.hiddenGood.length)}`}>
            {companions.good.map((c) => (
              <CompanionRow key={c.id} companion={c} />
            ))}
          </Group>
        )}

        {companions.bad.length > 0 && (
          <Group title="Keep apart from">
            {companions.bad.map((c) => (
              <CompanionRow key={c.id} companion={c} />
            ))}
          </Group>
        )}

        <Group title="How to grow">
          {/* Dates differ by variety, so they live on each variety's page. */}
          {seed.varieties.length === 0 && (
            <>
              {seed.sowIndoors.length > 0 && <ValueRow label="Sow indoors" value={describeMonths(seed.sowIndoors)} />}
              {seed.sowOutdoors.length > 0 && <ValueRow label="Sow outside" value={describeMonths(seed.sowOutdoors)} />}
              {seed.plantOut.length > 0 && (
                <ValueRow label={plantsOnly ? 'Plant' : 'Plant out'} value={describeMonths(seed.plantOut)} />
              )}
              <ValueRow label="Harvest" value={describeMonths(seed.harvest)} />
              <ValueRow label="Time to harvest" value={`${seed.weeksToHarvest[0]}–${seed.weeksToHarvest[1]} weeks`} />
            </>
          )}
          <ValueRow label="Sun" value={seed.sun === 'full' ? 'Full sun' : 'Sun or part shade'} />
          <ValueRow label="Spacing" value={`${seed.spacingCm} cm`} />
          {seed.sowDepthCm !== null && <ValueRow label="Sowing depth" value={`${seed.sowDepthCm} cm`} />}
          <ValueRow label="In pots" value={seed.potFriendly ? 'Grows well' : 'Better in the ground'} />
        </Group>

        <Group
          title="Watering"
          footer="For this month. Water less in winter (Nov–Feb) and a little more in July and August.">
          <ValueRow label="In the ground" value={every(wateringIntervalDays(seed, 'ground'))} />
          <ValueRow label="In a pot" value={every(wateringIntervalDays(seed, 'pot'))} />
        </Group>

        <Group title="Tips">
          {seed.tips.map((tip) => (
            <GroupNote key={tip}>
              <ThemedText variant="body">{tip}</ThemedText>
            </GroupNote>
          ))}
        </Group>
      </ScrollView>
    </>
  );
}

/** " 2 crops you've hidden aren't shown." */
function hiddenNote(n: number): string {
  if (n === 0) return '';
  return n === 1 ? " 1 crop you've hidden isn't shown." : ` ${n} crops you've hidden aren't shown.`;
}

/** "Every day" or "Every 3 days". */
function every(days: number): string {
  return days === 1 ? 'Every day' : `Every ${days} days`;
}

function CompanionRow({ companion }: { companion: Companion }) {
  const partner = getSeed(companion.id);
  if (!partner) return null;
  return (
    <Row
      leading={<CropAvatar emoji={partner.emoji} size={36} />}
      title={partner.name}
      subtitle={companion.reason}
      subtitleLines={4}
      onPress={() => router.push(`/seed/${partner.id}`)}
    />
  );
}

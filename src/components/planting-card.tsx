import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { getSeed } from '@/data/seeds';
import { daysBetween, formatShort, relativeDay, todayISO } from '@/lib/dates';
import { harvestWindow, Planting, waterStatus } from '@/lib/growing';
import { usePalette } from '@/lib/theme';
import { useGarden } from '@/store/garden';

export function PlantingCard({ planting, compact }: { planting: Planting; compact?: boolean }) {
  const c = usePalette();
  const { markWatered, removePlanting } = useGarden();
  const seed = getSeed(planting.seedId);
  if (!seed) return null;

  const today = todayISO();
  const water = waterStatus(planting, seed, today);
  const harvest = harvestWindow(planting, seed);
  const daysToHarvest = daysBetween(today, harvest.from);
  const wateredToday = planting.lastWateredOn === today;

  const waterLabel = wateredToday
    ? 'Watered today'
    : water.dueInDays < 0
      ? `Water now (${-water.dueInDays}d overdue)`
      : water.dueInDays === 0
        ? 'Water today'
        : `Water ${relativeDay(water.dueInDays)}`;
  const due = !wateredToday && water.dueInDays <= 0;

  return (
    <Card>
      <View style={styles.top}>
        <View style={[styles.emoji, { backgroundColor: c.primarySoft }]}>
          <Text style={{ fontSize: 24 }}>{seed.emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Link href={{ pathname: '/seed/[id]', params: { id: seed.id } }}>
            <T style={{ fontWeight: '700' }}>{seed.name}</T>
          </Link>
          <T variant="small" muted>
            {planting.stage === 'sown' ? 'Sown' : 'Planted'} {formatShort(planting.startedOn)} ·{' '}
            {planting.location === 'pot' ? 'In a pot' : 'In the ground'}
          </T>
          <Badge
            label={waterLabel}
            color={due ? c.warn : c.water}
            background={due ? c.warnSoft : c.waterSoft}
          />
        </View>
      </View>

      {!compact && (
        <T variant="small" muted>
          Water about every {water.intervalDays} day{water.intervalDays === 1 ? '' : 's'} right now.{' '}
          {daysToHarvest > 0
            ? `First harvest around ${formatShort(harvest.from)} (${relativeDay(daysToHarvest)}).`
            : daysBetween(today, harvest.to) >= 0
              ? 'Ready to harvest now.'
              : 'Harvest window has passed.'}
        </T>
      )}

      <View style={styles.actions}>
        <View style={{ flex: 1 }}>
          <Button
            small
            kind={due ? 'water' : 'secondary'}
            label={wateredToday ? '✓ Watered' : '💧 I watered it'}
            disabled={wateredToday}
            onPress={() => markWatered(planting.id)}
          />
        </View>
        {!compact && <Button small kind="danger" label="Remove" onPress={() => removePlanting(planting.id)} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  emoji: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
});

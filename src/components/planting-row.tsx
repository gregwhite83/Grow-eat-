import { router } from 'expo-router';

import { Button } from '@/components/button';
import { CropAvatar } from '@/components/crop-avatar';
import { Row } from '@/components/grouped';
import { getSeed, getVariety } from '@/data/seeds';
import { formatShort, relativeDay, todayISO } from '@/lib/dates';
import { Planting, waterStatus } from '@/lib/growing';
import { useGarden } from '@/store/garden';
import { useRainDays } from '@/store/place';

export function waterLabel(dueInDays: number, wateredToday: boolean): string {
  if (wateredToday) return 'Watered today';
  if (dueInDays < 0) return `Water now · ${-dueInDays}d overdue`;
  if (dueInDays === 0) return 'Water today';
  return `Water ${relativeDay(dueInDays)}`;
}

/** One thing you're growing, with its watering status and a quick "watered" action. */
export function PlantingRow({ planting }: { planting: Planting }) {
  const { markWatered } = useGarden();
  const today = todayISO();
  const rainDays = useRainDays(today);
  const seed = getSeed(planting.seedId);
  if (!seed) return null;
  const variety = getVariety(seed, planting.varietyId);

  const status = waterStatus(planting, seed, today, rainDays);
  const wateredToday = planting.lastWateredOn === today;
  const due = !wateredToday && status.dueInDays <= 0;

  return (
    <Row
      leading={<CropAvatar emoji={seed.emoji} />}
      title={variety ? `${seed.name} · ${variety.name}` : seed.name}
      subtitle={`${waterLabel(status.dueInDays, wateredToday)} · ${
        planting.location === 'pot' ? 'Pot' : 'Ground'
      } since ${formatShort(planting.startedOn)}`}
      onPress={() => router.push({ pathname: '/seed/[id]', params: { id: seed.id } })}
      chevron={!due}
      trailing={
        due ? (
          <Button size="sm" variant="water" icon="water" title="Water" onPress={() => markWatered(planting.id)} />
        ) : undefined
      }
    />
  );
}

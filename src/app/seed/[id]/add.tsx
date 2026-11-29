import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Button } from '@/components/button';
import { Group } from '@/components/grouped';
import { PickerRow } from '@/components/picker-row';
import { getSeed } from '@/data/seeds';
import { addDays, formatShort, todayISO } from '@/lib/dates';
import { isPlantedNotSown, Location, Stage } from '@/lib/growing';
import { spacing } from '@/theme';
import { useGarden } from '@/store/garden';

const WHEN = [
  { value: 0, label: 'Today' },
  { value: 1, label: 'Yesterday' },
  { value: 7, label: 'A week ago' },
  { value: 14, label: 'Two weeks ago' },
] as const;

/** Sheet: record that you sowed or planted this seed. */
export default function AddPlantingSheet() {
  const { id, variety: varietyParam } = useLocalSearchParams<{ id: string; variety?: string }>();
  const seed = getSeed(id);
  const { addPlanting } = useGarden();

  const plantsOnly = seed ? isPlantedNotSown(seed) : false;
  const [stage, setStage] = useState<Stage>(plantsOnly ? 'planted' : 'sown');
  const [location, setLocation] = useState<Location>(seed?.potFriendly ? 'pot' : 'ground');
  const [daysAgo, setDaysAgo] = useState<number>(0);
  const [varietyId, setVarietyId] = useState<string>(
    seed?.varieties.some((v) => v.id === varietyParam) ? varietyParam! : '',
  );

  if (!seed) return null;
  const startedOn = addDays(todayISO(), -daysAgo);

  const stageOptions = plantsOnly
    ? [{ value: 'planted' as Stage, label: 'Planted it' }]
    : [
        { value: 'sown' as Stage, label: 'Sowed seeds' },
        { value: 'planted' as Stage, label: 'Planted a young plant' },
      ];

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
      <Group title={seed.name} footer="Grow eat counts this as watered on the day it went in.">
        {seed.varieties.length > 0 && (
          <PickerRow
            label="Variety"
            value={varietyId}
            onChange={setVarietyId}
            options={[{ value: '', label: 'Not sure' }, ...seed.varieties.map((v) => ({ value: v.id, label: v.name }))]}
          />
        )}
        <PickerRow label="What" value={stage} onChange={setStage} options={stageOptions} />
        <PickerRow
          label="Where"
          value={location}
          onChange={setLocation}
          options={[
            { value: 'pot', label: 'In a pot' },
            { value: 'ground', label: 'In the ground' },
          ]}
        />
        <PickerRow label="When" value={daysAgo} onChange={setDaysAgo} options={WHEN} />
      </Group>
      <Button
        title={`Add · ${formatShort(startedOn)}`}
        icon="add"
        onPress={() => {
          addPlanting({ seedId: seed.id, varietyId: varietyId || undefined, location, stage, startedOn });
          if (router.canGoBack()) router.back();
          else router.replace({ pathname: '/seed/[id]', params: { id: seed.id } });
        }}
      />
    </ScrollView>
  );
}

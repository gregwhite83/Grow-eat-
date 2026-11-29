import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { Group, GroupNote, Row } from '@/components/grouped';
import { PlantingRow } from '@/components/planting-row';
import { SeedRow } from '@/components/seed-row';
import { getSeed, SEEDS } from '@/data/seeds';
import { currentMonth, MONTHS_LONG, todayISO } from '@/lib/dates';
import { canStartNow, waterStatus } from '@/lib/growing';
import { spacing } from '@/theme';
import { useGarden } from '@/store/garden';
import { step } from '@/lib/debug-step';

const SOW_PREVIEW = 4;

export default function TodayScreen() {
  step('today screen');
  const { plantings, ready } = useGarden();
  const today = todayISO();
  const month = currentMonth();
  const monthName = MONTHS_LONG[month - 1];

  const needsWater = plantings
    .map((p) => {
      const seed = getSeed(p.seedId);
      return seed ? { p, status: waterStatus(p, seed, today) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x && x.p.lastWateredOn !== today && x.status.dueInDays <= 0)
    .sort((a, b) => a.status.dueInDays - b.status.dueInDays);

  const sowNow = SEEDS.filter((s) => canStartNow(s, month));

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
      {ready && plantings.length === 0 ? (
        <Group title="Get started" footer="Grow eat reminds you when each plant needs water.">
          <GroupNote>Nothing planted yet. Pick something that suits your space and the season.</GroupNote>
          <View style={{ padding: spacing.lg, paddingTop: 0 }}>
            <Button title="Find something to grow" onPress={() => router.navigate('/discover')} />
          </View>
        </Group>
      ) : (
        <Group title="Needs water today">
          {needsWater.length === 0 ? (
            <GroupNote>Everything is watered. Check back tomorrow.</GroupNote>
          ) : (
            needsWater.map(({ p }) => <PlantingRow key={p.id} planting={p} />)
          )}
        </Group>
      )}

      <Group title={`Sow and plant in ${monthName}`}>
        {sowNow.length === 0 ? (
          <GroupNote>A quiet month. Plan next season in the seed library.</GroupNote>
        ) : (
          sowNow
            .slice(0, SOW_PREVIEW)
            .map((s) => (
              <SeedRow key={s.id} seed={s} />
            ))
        )}
        {sowNow.length > SOW_PREVIEW && (
          <Row title={`See all ${sowNow.length}`} onPress={() => router.navigate('/discover')} />
        )}
      </Group>

      {plantings.length > 0 && (
        <Group>
          <Row
            title="My garden"
            subtitle={`${plantings.length} ${plantings.length === 1 ? 'plant' : 'plants'} growing`}
            onPress={() => router.navigate('/garden')}
          />
        </Group>
      )}
    </ScrollView>
  );
}

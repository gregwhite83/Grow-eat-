import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlantingCard } from '@/components/planting-card';
import { Button, Card, Screen, Section, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { getSeed, SEEDS } from '@/data/seeds';
import { currentMonth, MONTHS_LONG, todayISO } from '@/lib/dates';
import { canStartNow, waterStatus } from '@/lib/growing';
import { usePalette } from '@/lib/theme';
import { useGarden } from '@/store/garden';

function greeting(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function TodayScreen() {
  const c = usePalette();
  const { plantings } = useGarden();
  const today = todayISO();
  const month = currentMonth();

  const toWater = plantings
    .map((p) => {
      const seed = getSeed(p.seedId);
      return seed ? { p, status: waterStatus(p, seed, today) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x && x.p.lastWateredOn !== today && x.status.dueInDays <= 0)
    .sort((a, b) => a.status.dueInDays - b.status.dueInDays);

  const sowNow = SEEDS.filter((s) => canStartNow(s, month));

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="label" muted>
          {MONTHS_LONG[month - 1]}
        </T>
        <T variant="title">{greeting(new Date().getHours())} 🌱</T>
      </View>

      <Section title="Water today">
        {plantings.length === 0 ? (
          <Card>
            <T>Nothing planted yet.</T>
            <T variant="small" muted>
              Add what you&apos;re growing and Grow eat will tell you when to water it.
            </T>
            <Button label="Find something to grow" onPress={() => router.navigate('/discover')} />
          </Card>
        ) : toWater.length === 0 ? (
          <Card style={{ backgroundColor: c.waterSoft, borderColor: c.waterSoft }}>
            <T style={{ fontWeight: '700', color: c.water }}>All watered 💧</T>
            <T variant="small" muted>
              Nothing needs water today. Check back tomorrow.
            </T>
          </Card>
        ) : (
          toWater.map(({ p }) => <PlantingCard key={p.id} planting={p} compact />)
        )}
      </Section>

      <Section
        title={`Sow & plant in ${MONTHS_LONG[month - 1]}`}
        action={
          <Link href="/discover">
            <T variant="small" style={{ color: c.primary, fontWeight: '700' }}>
              See all
            </T>
          </Link>
        }>
        {sowNow.length === 0 ? (
          <T muted>A quiet month. Plan next season in the seed library.</T>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
            {sowNow.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => router.push({ pathname: '/seed/[id]', params: { id: s.id } })}
                style={[styles.tile, { backgroundColor: c.card, borderColor: c.border }]}>
                  <Text style={{ fontSize: 30 }}>{s.emoji}</Text>
                  <T variant="small" style={{ fontWeight: '600', textAlign: 'center' }} numberOfLines={2}>
                    {s.name}
                  </T>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </Section>

      {plantings.length > 0 && (
        <Card>
          <T style={{ fontWeight: '700' }}>
            {plantings.length} thing{plantings.length === 1 ? '' : 's'} growing
          </T>
          <Link href="/garden">
            <T variant="small" style={{ color: c.primary, fontWeight: '700' }}>
              Open my garden →
            </T>
          </Link>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 112,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 6,
  },
});

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MonthCalendar } from '@/components/month-calendar';
import { Badge, Button, Card, Chip, Screen, Section, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { getSeed } from '@/data/seeds';
import { addDays, describeMonths, formatShort, todayISO } from '@/lib/dates';
import { isPlantedNotSown, Location, SOW_ACTION_LABEL, sowActionsFor, Stage, wateringIntervalDays } from '@/lib/growing';
import { usePalette } from '@/lib/theme';
import { useGarden } from '@/store/garden';

function Fact({ label, value }: { label: string; value: string }) {
  const c = usePalette();
  return (
    <View style={[styles.fact, { backgroundColor: c.background }]}>
      <T variant="label" muted>
        {label}
      </T>
      <T style={{ fontWeight: '700' }}>{value}</T>
    </View>
  );
}

export default function SeedScreen() {
  const c = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const seed = getSeed(id);
  const { addPlanting } = useGarden();

  const plantsOnly = seed ? isPlantedNotSown(seed) : false;
  const [location, setLocation] = useState<Location>(seed?.potFriendly ? 'pot' : 'ground');
  const [stage, setStage] = useState<Stage>(plantsOnly ? 'planted' : 'sown');
  const [daysAgo, setDaysAgo] = useState(0);

  if (!seed) {
    return (
      <Screen>
        <T>Seed not found.</T>
      </Screen>
    );
  }

  const actions = sowActionsFor(seed);
  const startedOn = addDays(todayISO(), -daysAgo);

  const add = () => {
    addPlanting({ seedId: seed.id, location, stage, startedOn });
    router.navigate('/garden');
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: '' }} />

      <View style={styles.hero}>
        <View style={[styles.heroEmoji, { backgroundColor: c.primarySoft }]}>
          <Text style={{ fontSize: 48 }}>{seed.emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <T variant="title" style={{ fontSize: 26 }}>
            {seed.name}
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {actions.map((a) => (
              <Badge key={a} label={`${SOW_ACTION_LABEL[a]} this month`} color={c.primary} background={c.primarySoft} />
            ))}
            <Badge
              label={seed.difficulty === 'easy' ? 'Easy' : seed.difficulty === 'medium' ? 'Some care' : 'Tricky'}
              color={c.water}
              background={c.waterSoft}
            />
          </View>
        </View>
      </View>

      <T>{seed.summary}</T>

      <Card>
        <T variant="heading">Growing calendar</T>
        <MonthCalendar seed={seed} />
      </Card>

      <View style={styles.facts}>
        {seed.sowIndoors.length > 0 && <Fact label="Sow indoors" value={describeMonths(seed.sowIndoors)} />}
        {seed.sowOutdoors.length > 0 && <Fact label="Sow outside" value={describeMonths(seed.sowOutdoors)} />}
        {seed.plantOut.length > 0 && (
          <Fact label={plantsOnly ? 'Plant' : 'Plant out'} value={describeMonths(seed.plantOut)} />
        )}
        <Fact label="Harvest" value={describeMonths(seed.harvest)} />
        <Fact
          label="Water"
          value={`Every ${wateringIntervalDays(seed, 'ground')}d in ground · ${wateringIntervalDays(seed, 'pot')}d in pots`}
        />
        <Fact label="Sun" value={seed.sun === 'full' ? 'Full sun' : 'Sun or part shade'} />
        <Fact label="Spacing" value={`${seed.spacingCm} cm`} />
        {seed.sowDepthCm !== null && <Fact label="Depth" value={`${seed.sowDepthCm} cm`} />}
        <Fact label="Time to harvest" value={`${seed.weeksToHarvest[0]}–${seed.weeksToHarvest[1]} weeks`} />
        <Fact label="Pots" value={seed.potFriendly ? 'Grows well in pots' : 'Better in the ground'} />
      </View>

      <Section title="Tips">
        <Card>
          {seed.tips.map((tip) => (
            <View key={tip} style={{ flexDirection: 'row', gap: 8 }}>
              <T style={{ color: c.primary }}>•</T>
              <T style={{ flex: 1 }}>{tip}</T>
            </View>
          ))}
        </Card>
      </Section>

      <Section title="Add to my garden">
        <Card>
          <T variant="label" muted>
            What did you do?
          </T>
          <View style={styles.chips}>
            {!plantsOnly && <Chip label="Sowed seeds" selected={stage === 'sown'} onPress={() => setStage('sown')} />}
            <Chip
              label={plantsOnly ? 'Planted it' : 'Planted a young plant'}
              selected={stage === 'planted'}
              onPress={() => setStage('planted')}
            />
          </View>

          <T variant="label" muted style={{ marginTop: Spacing.sm }}>
            Where?
          </T>
          <View style={styles.chips}>
            <Chip label="In a pot" selected={location === 'pot'} onPress={() => setLocation('pot')} />
            <Chip label="In the ground" selected={location === 'ground'} onPress={() => setLocation('ground')} />
          </View>

          <T variant="label" muted style={{ marginTop: Spacing.sm }}>
            When?
          </T>
          <View style={styles.chips}>
            {[
              { d: 0, label: 'Today' },
              { d: 1, label: 'Yesterday' },
              { d: 7, label: 'A week ago' },
              { d: 14, label: '2 weeks ago' },
            ].map((o) => (
              <Chip key={o.d} label={o.label} selected={daysAgo === o.d} onPress={() => setDaysAgo(o.d)} />
            ))}
          </View>

          <View style={{ marginTop: Spacing.md }}>
            <Button label={`Add ${seed.name.toLowerCase()} (${formatShort(startedOn)})`} onPress={add} />
          </View>
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'center' },
  heroEmoji: { width: 88, height: 88, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  fact: { flexGrow: 1, flexBasis: '45%', padding: Spacing.md, borderRadius: Radius.md, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

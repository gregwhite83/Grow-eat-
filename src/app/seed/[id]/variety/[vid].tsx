import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { CropAvatar } from '@/components/crop-avatar';
import { Group, GroupNote, ValueRow } from '@/components/grouped';
import { ThemedText } from '@/components/themed-text';
import { CalendarMonths, MonthCalendar } from '@/components/month-calendar';
import { getSeed, getVariety, type CalendarWindow } from '@/data/seeds';
import { describeMonths } from '@/lib/dates';
import { isPlantedNotSown } from '@/lib/growing';
import { monthsForWeeks } from '@/lib/seed-library';
import { colors, spacing } from '@/theme';

type CalendarWindowActivity = CalendarWindow['activity'];

/** One variety of a crop: what it is, how it tastes and when it crops. */
export default function VarietyScreen() {
  const { id, vid } = useLocalSearchParams<{ id: string; vid: string }>();
  const seed = getSeed(id);
  const variety = getVariety(seed, vid);

  if (!seed || !variety) {
    return (
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Group>
          <GroupNote>Variety not found.</GroupNote>
        </Group>
      </ScrollView>
    );
  }

  const windows = variety.windows ?? [];
  const ownDates = windows.length > 0;
  const monthsOf = (activity: CalendarWindowActivity) => {
    const months: number[] = [];
    for (const w of windows) {
      if (w.activity !== activity) continue;
      for (const m of monthsForWeeks(w.fromWeek, w.toWeek)) if (!months.includes(m)) months.push(m);
    }
    return months;
  };
  // This variety's own dates, or the crop's typical dates until the library has them.
  const months: CalendarMonths = ownDates
    ? { sowIndoors: monthsOf('sowIndoors'), sowOutdoors: monthsOf('sowOutdoors'), plantOut: monthsOf('plantOut'), harvest: monthsOf('harvest') }
    : seed;
  const plantLabel = isPlantedNotSown(seed) ? 'Plant' : 'Plant out';

  return (
    <>
      <Stack.Screen options={{ title: variety.name }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
        <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'center' }}>
          <CropAvatar emoji={seed.emoji} size={72} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <ThemedText variant="title">{variety.name}</ThemedText>
            <ThemedText variant="footnote" style={{ color: colors.accent }}>
              {seed.name} · {variety.kind}
            </ThemedText>
          </View>
        </View>

        <Button
          title="Add to my garden"
          icon="add"
          onPress={() => router.push({ pathname: '/seed/[id]/add', params: { id: seed.id, variety: variety.id } })}
        />
        <Button
          title="Add to plan"
          icon="calendar"
          variant="tinted"
          onPress={() => router.push({ pathname: '/plan/add', params: { id: seed.id, variety: variety.id } })}
        />

        <Group title="How it tastes">
          <GroupNote>
            <ThemedText variant="body">{variety.taste}</ThemedText>
          </GroupNote>
        </Group>

        <Group title="About">
          <GroupNote>
            <ThemedText variant="body">{variety.description}</ThemedText>
          </GroupNote>
        </Group>

        <Group
          title="When to grow it"
          footer={
            ownDates
              ? 'Typical UK dates. Check your seed packet too.'
              : `Typical UK dates for ${seed.name.toLowerCase()}. This variety's own dates aren't in the library yet.`
          }>
          <MonthCalendar seed={months} />
          {months.sowIndoors.length > 0 && <ValueRow label="Sow indoors" value={describeMonths(months.sowIndoors)} />}
          {months.sowOutdoors.length > 0 && <ValueRow label="Sow outside" value={describeMonths(months.sowOutdoors)} />}
          {months.plantOut.length > 0 && <ValueRow label={plantLabel} value={describeMonths(months.plantOut)} />}
          <ValueRow label="Harvest" value={describeMonths(ownDates ? months.harvest : variety.harvest)} />
          <ValueRow
            label="Time to harvest"
            value={`${variety.weeksToHarvest[0]}–${variety.weeksToHarvest[1]} weeks`}
          />
          <ValueRow label="In pots" value={variety.potFriendly ? 'Grows well' : 'Better in the ground'} />
        </Group>
      </ScrollView>
    </>
  );
}

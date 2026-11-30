import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { CropAvatar } from '@/components/crop-avatar';
import { Group, GroupNote, ValueRow } from '@/components/grouped';
import { ThemedText } from '@/components/themed-text';
import { MonthCalendar } from '@/components/month-calendar';
import { ACTIVITY_LABEL, WeekCalendar } from '@/components/week-calendar';
import { getSeed, getVariety } from '@/data/seeds';
import { describeMonths, describeWeeks } from '@/lib/dates';
import { isPlantedNotSown } from '@/lib/growing';
import { colors, spacing } from '@/theme';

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
  const plantLabel = isPlantedNotSown(seed) ? 'Plant' : 'Plant out';
  const when = (['sowIndoors', 'sowOutdoors', 'plantOut', 'harvest'] as const)
    .map((activity) => ({
      activity,
      label: activity === 'plantOut' ? plantLabel : ACTIVITY_LABEL[activity],
      text: windows
        .filter((w) => w.activity === activity)
        .map((w) => describeWeeks(w.fromWeek, w.toWeek))
        .join(', '),
    }))
    .filter((r) => r.text);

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

        {windows.length > 0 ? (
          <Group title="When to grow it" footer="Typical UK dates, week by week. Check your seed packet too.">
            <WeekCalendar windows={windows} plantLabel={plantLabel} />
            {when.map((r) => (
              <ValueRow key={r.activity} label={r.label} value={r.text} />
            ))}
          </Group>
        ) : (
          <Group
            title="When to grow it"
            footer={`Typical UK dates for ${seed.name.toLowerCase()}. This variety's own dates aren't in the library yet.`}>
            <MonthCalendar seed={seed} />
          </Group>
        )}

        <Group title="Harvest">
          {windows.length === 0 && <ValueRow label="Harvest" value={describeMonths(variety.harvest)} />}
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

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { CropAvatar } from '@/components/crop-avatar';
import { Group, GroupNote, ValueRow } from '@/components/grouped';
import { ThemedText } from '@/components/themed-text';
import { getSeed, getVariety } from '@/data/seeds';
import { describeMonths } from '@/lib/dates';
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

        <Group title="Harvest" footer={`Sowing and planting times are on the ${seed.name} page.`}>
          <ValueRow label="Harvest" value={describeMonths(variety.harvest)} />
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

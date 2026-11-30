import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/button';
import { Group } from '@/components/grouped';
import { PickerRow } from '@/components/picker-row';
import { Segmented } from '@/components/segmented';
import { ThemedText } from '@/components/themed-text';
import { getSeed } from '@/data/seeds';
import { addDays, formatShort, todayISO } from '@/lib/dates';
import { isPlantedNotSown, Location, Setting, Stage } from '@/lib/growing';
import { SpaceKind } from '@/lib/planner';
import { colors, fresh, freshRadius, spacing } from '@/theme';
import { useGarden } from '@/store/garden';
import { usePlanner } from '@/store/planner';

const WHEN = [
  { value: 0, label: 'Today' },
  { value: 1, label: 'Yesterday' },
  { value: 7, label: 'A week ago' },
  { value: 14, label: 'Two weeks ago' },
] as const;

/** What each kind of growing space means for pot/ground and indoors/outside. */
const SPACE_SETS: Record<SpaceKind, { location: Location; setting: Setting; text: string }> = {
  bed: {
    location: 'ground',
    setting: 'outside',
    text: 'in the ground, outside',
  },
  greenhouse: {
    location: 'pot',
    setting: 'indoors',
    text: 'in a pot, indoors (greenhouses count as indoors)',
  },
  pots: { location: 'pot', setting: 'outside', text: 'in a pot, outside' },
  windowsill: {
    location: 'pot',
    setting: 'indoors',
    text: 'in a pot, indoors',
  },
};

/** Sheet: record that you sowed or planted this seed. */
export default function AddPlantingSheet() {
  const params = useLocalSearchParams<{
    id: string;
    variety?: string;
    setting?: string;
    location?: string;
  }>();
  const { id, variety: varietyParam } = params;
  const seed = getSeed(id);
  const { addPlanting } = useGarden();
  const { spaces } = usePlanner();
  const [spaceId, setSpaceId] = useState<string>('');

  const plantsOnly = seed ? isPlantedNotSown(seed) : false;
  const [stage, setStage] = useState<Stage>(plantsOnly ? 'planted' : 'sown');
  const [location, setLocation] = useState<Location>(
    params.location === 'pot' || params.location === 'ground' ? params.location : seed?.potFriendly ? 'pot' : 'ground',
  );
  const [setting, setSetting] = useState<Setting>(params.setting === 'indoors' ? 'indoors' : 'outside');
  const [daysAgo, setDaysAgo] = useState<number>(0);
  const [varietyId, setVarietyId] = useState<string>(
    seed?.varieties.some((v) => v.id === varietyParam) ? varietyParam! : '',
  );

  if (!seed) return null;
  const space = spaces.find((s) => s.id === spaceId);
  const fromSpace = space ? SPACE_SETS[space.kind] : undefined;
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
        <PickerRow label="When" value={daysAgo} onChange={setDaysAgo} options={WHEN} />
      </Group>
      <View style={{ gap: spacing.sm + spacing.xxs }}>
        <ThemedText variant="sectionHeader" style={{ paddingHorizontal: spacing.lg }}>
          Where is it growing?
        </ThemedText>
        {spaces.length > 0 && (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.sm,
              paddingHorizontal: spacing.xs,
            }}>
            {[...spaces.map((sp) => ({ id: sp.id, name: sp.name })), { id: '', name: 'None' }].map((sp) => {
              const on = spaceId === sp.id;
              return (
                <Pressable
                  key={sp.id || 'none'}
                  onPress={() => setSpaceId(sp.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={{
                    height: 38,
                    paddingHorizontal: spacing.md + spacing.xxs,
                    borderRadius: freshRadius.pill,
                    justifyContent: 'center',
                    backgroundColor: on ? fresh.green : fresh.card,
                    borderWidth: 1,
                    borderColor: on ? fresh.green : fresh.line,
                  }}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '500',
                      color: on ? fresh.white : fresh.ink,
                    }}>
                    {sp.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {fromSpace ? (
          <ThemedText
            variant="footnote"
            style={{
              paddingHorizontal: spacing.lg,
              color: colors.secondaryLabel,
            }}>
            Plants in {space!.name} count as {fromSpace.text}. Plants outside skip watering when rain is due, and get
            frost warnings.
          </ThemedText>
        ) : (
          <>
            <Segmented
              label="Pot or ground"
              value={location}
              onChange={setLocation}
              options={[
                { value: 'pot', label: 'In a pot' },
                { value: 'ground', label: 'In the ground' },
              ]}
            />
            <Segmented
              label="Indoors or outside"
              value={setting}
              onChange={setSetting}
              options={[
                {
                  value: 'indoors',
                  label: 'Indoors',
                  icon: (c) => (
                    <Svg
                      width={16}
                      height={16}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={c}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round">
                      <Path d="M3 11 12 4l9 7v9H3z" />
                    </Svg>
                  ),
                },
                {
                  value: 'outside',
                  label: 'Outside',
                  icon: (c) => (
                    <Svg
                      width={16}
                      height={16}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={c}
                      strokeWidth={2}
                      strokeLinecap="round">
                      <Circle cx={12} cy={12} r={4} />
                      <Path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
                    </Svg>
                  ),
                },
              ]}
            />
            <ThemedText
              variant="footnote"
              style={{
                paddingHorizontal: spacing.lg,
                color: colors.secondaryLabel,
              }}>
              Indoors includes windowsills and greenhouses. Plants outside skip watering when rain is due, and get frost
              warnings.
            </ThemedText>
          </>
        )}
      </View>
      <Button
        title={`Add · ${formatShort(startedOn)}`}
        icon="add"
        onPress={() => {
          addPlanting({
            seedId: seed.id,
            varietyId: varietyId || undefined,
            location: fromSpace?.location ?? location,
            setting: fromSpace?.setting ?? setting,
            stage,
            startedOn,
            spaceId: spaceId || undefined,
          });
          if (router.canGoBack()) router.back();
          else router.replace({ pathname: '/seed/[id]', params: { id: seed.id } });
        }}
      />
    </ScrollView>
  );
}

import { useMemo, useState } from 'react';
import { ScrollView } from 'react-native';

import { Group, GroupNote } from '@/components/grouped';
import { PickerRow } from '@/components/picker-row';
import { SeedRow } from '@/components/seed-row';
import { Seed, SEEDS } from '@/data/seeds';
import { currentMonth, MONTHS_LONG } from '@/lib/dates';
import { canStartNow, nextStartMonth } from '@/lib/growing';
import { spacing } from '@/theme';

type When = 'now' | 'any';
type Space = 'any' | 'pots';
type Level = 'any' | 'beginner';
type Light = 'sun' | 'shade';

function score(seed: Seed, month: number): number {
  let s = 0;
  if (canStartNow(seed, month)) s += 100;
  if (seed.difficulty === 'easy') s += 20;
  if (seed.difficulty === 'tricky') s -= 20;
  return s - seed.weeksToHarvest[0] / 4; // quicker crops first
}

export default function DiscoverScreen() {
  const month = currentMonth();
  const [when, setWhen] = useState<When>('now');
  const [space, setSpace] = useState<Space>('any');
  const [level, setLevel] = useState<Level>('any');
  const [light, setLight] = useState<Light>('sun');

  const results = useMemo(
    () =>
      SEEDS.filter((s) => {
        if (when === 'now' && !canStartNow(s, month)) return false;
        if (space === 'pots' && !s.potFriendly) return false;
        if (level === 'beginner' && s.difficulty !== 'easy') return false;
        if (light === 'shade' && s.sun !== 'partial') return false;
        return true;
      }).sort((a, b) => score(b, month) - score(a, month)),
    [when, space, level, light, month],
  );

  const reason = (s: Seed) => {
    const bits: string[] = [];
    if (!canStartNow(s, month)) {
      const next = nextStartMonth(s, month);
      if (next) bits.push(`Start in ${MONTHS_LONG[next - 1]}`);
    }
    bits.push(`Ready in ${s.weeksToHarvest[0]}–${s.weeksToHarvest[1]} weeks`);
    return bits.join(' · ');
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
      <Group title="Your space" footer="Suggestions use a typical UK growing calendar.">
        <PickerRow
          label="When"
          value={when}
          onChange={setWhen}
          options={[
            { value: 'now', label: `Start in ${MONTHS_LONG[month - 1]}` },
            { value: 'any', label: 'Any time' },
          ]}
        />
        <PickerRow
          label="Space"
          value={space}
          onChange={setSpace}
          options={[
            { value: 'any', label: 'Garden or allotment' },
            { value: 'pots', label: 'Pots or balcony' },
          ]}
        />
        <PickerRow
          label="Experience"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'any', label: 'Any' },
            { value: 'beginner', label: 'Beginner' },
          ]}
        />
        <PickerRow
          label="Light"
          value={light}
          onChange={setLight}
          options={[
            { value: 'sun', label: 'Full sun' },
            { value: 'shade', label: 'Part shade' },
          ]}
        />
      </Group>

      <Group title={`${results.length} ${results.length === 1 ? 'suggestion' : 'suggestions'}`}>
        {results.length === 0 ? (
          <GroupNote>Nothing matches. Try “Any time” to plan ahead for spring.</GroupNote>
        ) : (
          results.map((s) => <SeedRow key={s.id} seed={s} subtitle={reason(s)} />)
        )}
      </Group>
    </ScrollView>
  );
}

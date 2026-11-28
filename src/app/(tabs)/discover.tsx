import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { SeedRow } from '@/components/seed-row';
import { Chip, Screen, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { Seed, SEEDS } from '@/data/seeds';
import { currentMonth, MONTHS_LONG } from '@/lib/dates';
import { canStartNow, nextStartMonth } from '@/lib/growing';

type Space = 'any' | 'pots' | 'garden';
type Level = 'any' | 'beginner';
type Light = 'any' | 'shady';
type When = 'now' | 'any';

function Filter<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <T variant="label" muted>
        {label}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={value === o.value} onPress={() => onChange(o.value)} />
        ))}
      </View>
    </View>
  );
}

function score(seed: Seed, month: number): number {
  let s = 0;
  if (canStartNow(seed, month)) s += 100;
  if (seed.difficulty === 'easy') s += 20;
  if (seed.difficulty === 'tricky') s -= 20;
  // Quicker crops first.
  s -= seed.weeksToHarvest[0] / 4;
  return s;
}

export default function DiscoverScreen() {
  const month = currentMonth();
  const [space, setSpace] = useState<Space>('any');
  const [level, setLevel] = useState<Level>('any');
  const [light, setLight] = useState<Light>('any');
  const [when, setWhen] = useState<When>('now');

  const results = useMemo(() => {
    return SEEDS.filter((s) => {
      if (space === 'pots' && !s.potFriendly) return false;
      if (level === 'beginner' && s.difficulty !== 'easy') return false;
      if (light === 'shady' && s.sun !== 'partial') return false;
      if (when === 'now' && !canStartNow(s, month)) return false;
      return true;
    }).sort((a, b) => score(b, month) - score(a, month));
  }, [space, level, light, when, month]);

  const reasonFor = (s: Seed) => {
    const bits: string[] = [];
    if (!canStartNow(s, month)) {
      const next = nextStartMonth(s, month);
      if (next) bits.push(`Start in ${MONTHS_LONG[next - 1]}`);
    }
    bits.push(`Ready in ${s.weeksToHarvest[0]}–${s.weeksToHarvest[1]} weeks`);
    if (s.sun === 'partial') bits.push('copes with some shade');
    return bits.join(' · ');
  };

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="title">What to grow</T>
        <T muted>Tell us about your space and we&apos;ll suggest what to grow.</T>
      </View>

      <View style={{ gap: Spacing.md }}>
        <Filter
          label="When"
          value={when}
          onChange={setWhen}
          options={[
            { value: 'now', label: `Start in ${MONTHS_LONG[month - 1]}` },
            { value: 'any', label: 'Any time' },
          ]}
        />
        <Filter
          label="Space"
          value={space}
          onChange={setSpace}
          options={[
            { value: 'any', label: 'Any' },
            { value: 'pots', label: 'Pots / balcony' },
            { value: 'garden', label: 'Garden or allotment' },
          ]}
        />
        <Filter
          label="Experience"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'any', label: 'Any' },
            { value: 'beginner', label: 'Beginner friendly' },
          ]}
        />
        <Filter
          label="Light"
          value={light}
          onChange={setLight}
          options={[
            { value: 'any', label: 'Sunny' },
            { value: 'shady', label: 'Part shade' },
          ]}
        />
      </View>

      <View style={{ gap: Spacing.sm }}>
        <T variant="heading">
          {results.length} suggestion{results.length === 1 ? '' : 's'}
        </T>
        {results.length === 0 ? (
          <T muted>
            Nothing matches right now. Try &quot;Any time&quot; to plan ahead for spring.
          </T>
        ) : (
          results.map((s) => <SeedRow key={s.id} seed={s} reason={reasonFor(s)} />)
        )}
      </View>
    </Screen>
  );
}

import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView } from 'react-native';

import { Group, GroupNote } from '@/components/grouped';
import { SeedRow } from '@/components/seed-row';
import { Category, SEEDS } from '@/data/seeds';
import { spacing } from '@/theme';

const SECTIONS: { category: Category; title: string }[] = [
  { category: 'veg', title: 'Vegetables' },
  { category: 'fruit', title: 'Fruit' },
  { category: 'herb', title: 'Herbs' },
];

export default function SeedsScreen() {
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SEEDS.filter((s) => !q || s.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  }, [query]);

  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: 'Search seeds',
            onChangeText: (e) => setQuery(e.nativeEvent.text),
          },
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
        {matches.length === 0 && (
          <Group>
            <GroupNote>No seeds match “{query}”.</GroupNote>
          </Group>
        )}
        {SECTIONS.map(({ category, title }) => {
          const seeds = matches.filter((s) => s.category === category);
          if (seeds.length === 0) return null;
          return (
            <Group key={category} title={title}>
              {seeds.map((s) => (
                <SeedRow key={s.id} seed={s} />
              ))}
            </Group>
          );
        })}
      </ScrollView>
    </>
  );
}

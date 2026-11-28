import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { SeedRow } from '@/components/seed-row';
import { Chip, Screen, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { Category, SEEDS } from '@/data/seeds';
import { usePalette } from '@/lib/theme';

const CATEGORIES: { value: Category | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'veg', label: 'Veg' },
  { value: 'fruit', label: 'Fruit' },
  { value: 'herb', label: 'Herbs' },
];

export default function LibraryScreen() {
  const c = usePalette();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');

  const seeds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SEEDS.filter((s) => category === 'all' || s.category === category)
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [query, category]);

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="title">Seed library</T>
        <T muted>{SEEDS.length} fruits, veg and herbs with UK sowing times.</T>
      </View>

      <View style={{ gap: Spacing.md }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search seeds"
          placeholderTextColor={c.textSecondary}
          style={[styles.search, { backgroundColor: c.card, borderColor: c.border, color: c.text }]}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat.value}
              label={cat.label}
              selected={category === cat.value}
              onPress={() => setCategory(cat.value)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: Spacing.sm }}>
        {seeds.length === 0 ? (
          <T muted>No seeds match &quot;{query}&quot;.</T>
        ) : (
          seeds.map((s) => <SeedRow key={s.id} seed={s} />)
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: 16,
  },
});

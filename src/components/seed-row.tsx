import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { Seed } from '@/data/seeds';
import { MONTHS } from '@/lib/dates';
import { nextStartMonth, SOW_ACTION_LABEL, sowActionsFor } from '@/lib/growing';
import { usePalette } from '@/lib/theme';

export function SeedRow({ seed, reason }: { seed: Seed; reason?: string }) {
  const c = usePalette();
  const actions = sowActionsFor(seed);
  const next = actions.length ? null : nextStartMonth(seed);

  return (
    <Pressable
        onPress={() => router.push({ pathname: '/seed/[id]', params: { id: seed.id } })}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.85 : 1 },
        ]}>
        <View style={[styles.emoji, { backgroundColor: c.primarySoft }]}>
          <Text style={{ fontSize: 26 }}>{seed.emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T style={{ fontWeight: '700' }}>{seed.name}</T>
          <T variant="small" muted numberOfLines={2}>
            {reason ?? seed.summary}
          </T>
          <View style={styles.badges}>
            {actions.map((a) => (
              <Badge key={a} label={SOW_ACTION_LABEL[a]} color={c.primary} background={c.primarySoft} />
            ))}
            {next !== null && (
              <Badge label={`From ${MONTHS[next - 1]}`} color={c.textSecondary} background={c.border} />
            )}
            {seed.difficulty === 'easy' && <Badge label="Easy" color={c.water} background={c.waterSoft} />}
            {seed.potFriendly && <Badge label="Pots OK" color={c.indoors} background={c.indoorsSoft} />}
          </View>
        </View>
      </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  emoji: { width: 52, height: 52, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
});

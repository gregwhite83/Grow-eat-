import { router } from 'expo-router';

import { CropAvatar } from '@/components/crop-avatar';
import { Row } from '@/components/grouped';
import { ThemedText } from '@/components/themed-text';
import { Seed } from '@/data/seeds';
import { MONTHS } from '@/lib/dates';
import { nextStartMonth, SOW_ACTION_LABEL, sowActionsFor } from '@/lib/growing';
import { colors } from '@/theme';

/** A seed in a list: picture, name, a one-line reason, and whether you can start it now. */
export function SeedRow({ seed, subtitle }: { seed: Seed; subtitle?: string }) {
  const actions = sowActionsFor(seed);
  const next = actions.length ? null : nextStartMonth(seed);
  return (
    <Row
      leading={<CropAvatar emoji={seed.emoji} />}
      title={seed.name}
      subtitle={subtitle ?? seed.summary}
      onPress={() => router.push({ pathname: '/seed/[id]', params: { id: seed.id } })}
      badge={
        <ThemedText
          variant="footnote"
          style={{ color: actions.length ? colors.accent : colors.tertiaryLabel, fontWeight: '600' }}>
          {actions.length ? SOW_ACTION_LABEL[actions[0]] : next ? MONTHS[next - 1] : ''}
        </ThemedText>
      }
    />
  );
}

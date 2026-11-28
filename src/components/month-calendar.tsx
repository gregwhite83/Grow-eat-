import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Seed } from '@/data/seeds';
import { currentMonth, MONTHS } from '@/lib/dates';
import { isPlantedNotSown } from '@/lib/growing';
import { calendarColors, colors, radius, spacing } from '@/theme';

/** A 12-month strip per activity (sow indoors, sow outside, plant, harvest). */
export function MonthCalendar({ seed }: { seed: Seed }) {
  const now = currentMonth();
  const rows = [
    { label: 'Sow indoors', months: seed.sowIndoors, color: calendarColors.indoors },
    { label: 'Sow outside', months: seed.sowOutdoors, color: calendarColors.outdoors },
    { label: isPlantedNotSown(seed) ? 'Plant' : 'Plant out', months: seed.plantOut, color: calendarColors.plant },
    { label: 'Harvest', months: seed.harvest, color: calendarColors.harvest },
  ].filter((r) => r.months.length > 0);

  return (
    <View style={{ gap: spacing.sm, padding: spacing.lg }}>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        <View style={{ width: 84 }} />
        {MONTHS.map((m, i) => (
          <ThemedText
            key={m}
            variant="caption"
            style={{
              flex: 1,
              textAlign: 'center',
              color: i + 1 === now ? colors.accent : colors.secondaryLabel,
              fontWeight: i + 1 === now ? '700' : '500',
            }}>
            {m[0]}
          </ThemedText>
        ))}
      </View>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <ThemedText variant="footnote" numberOfLines={1} style={{ width: 84, color: colors.label }}>
            {r.label}
          </ThemedText>
          {MONTHS.map((m, i) => (
            <View
              key={m}
              style={{
                flex: 1,
                height: 14,
                borderRadius: radius.sm / 2,
                backgroundColor: r.months.includes(i + 1) ? r.color : colors.fill,
                opacity: i + 1 === now || !r.months.includes(i + 1) ? 1 : 0.8,
                borderWidth: i + 1 === now ? 1.5 : 0,
                borderColor: colors.label,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

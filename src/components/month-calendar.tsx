import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Seed } from '@/data/seeds';
import { currentMonth, MONTHS } from '@/lib/dates';
import { calendarColors, colors, radius, spacing } from '@/theme';

/** Months (1-12) for each activity. A crop (Seed) fits this shape too. */
export type CalendarMonths = Pick<Seed, 'sowIndoors' | 'sowOutdoors' | 'plantOut' | 'harvest'>;

/** A 12-month strip per activity (sow indoors, sow outside, plant, harvest). */
export function MonthCalendar({ seed }: { seed: CalendarMonths }) {
  const now = currentMonth();
  const plantsOnly = seed.sowIndoors.length === 0 && seed.sowOutdoors.length === 0;
  const rows = [
    { label: 'Sow indoors', months: seed.sowIndoors, color: calendarColors.indoors },
    { label: 'Sow outside', months: seed.sowOutdoors, color: calendarColors.outdoors },
    { label: plantsOnly ? 'Plant' : 'Plant out', months: seed.plantOut, color: calendarColors.plant },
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

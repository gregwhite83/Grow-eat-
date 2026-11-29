import { type ColorValue, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { CalendarWindow } from '@/data/seeds';
import { currentWeek, MONTHS, WEEKS_BY_MONTH, weekInWindow } from '@/lib/dates';
import { calendarColors, colors, spacing } from '@/theme';

export const ACTIVITY_LABEL: Record<CalendarWindow['activity'], string> = {
  sowIndoors: 'Sow indoors',
  sowOutdoors: 'Sow outside',
  plantOut: 'Plant out',
  harvest: 'Harvest',
};

const ACTIVITY_COLOR: Record<CalendarWindow['activity'], ColorValue> = {
  sowIndoors: calendarColors.indoors,
  sowOutdoors: calendarColors.outdoors,
  plantOut: calendarColors.plant,
  harvest: calendarColors.harvest,
};

const ORDER: CalendarWindow['activity'][] = ['sowIndoors', 'sowOutdoors', 'plantOut', 'harvest'];

/** A week-by-week strip per activity, with month letters above. This week is outlined. */
export function WeekCalendar({ windows, plantLabel = 'Plant out' }: { windows: CalendarWindow[]; plantLabel?: string }) {
  const now = currentWeek();
  const rows = ORDER.map((activity) => ({
    activity,
    label: activity === 'plantOut' ? plantLabel : ACTIVITY_LABEL[activity],
    windows: windows.filter((w) => w.activity === activity),
  })).filter((r) => r.windows.length > 0);

  return (
    <View style={{ gap: spacing.sm, padding: spacing.lg }}>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        <View style={{ width: 84 }} />
        {WEEKS_BY_MONTH.map((weeks, i) => (
          <ThemedText
            key={MONTHS[i]}
            variant="caption"
            style={{
              flex: weeks.length,
              textAlign: 'center',
              color: weeks.includes(now) ? colors.accent : colors.secondaryLabel,
              fontWeight: weeks.includes(now) ? '700' : '500',
            }}>
            {MONTHS[i][0]}
          </ThemedText>
        ))}
      </View>
      {rows.map((r) => (
        <View key={r.activity} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <ThemedText variant="footnote" numberOfLines={1} style={{ width: 84, color: colors.label }}>
            {r.label}
          </ThemedText>
          {WEEKS_BY_MONTH.map((weeks, i) => (
            <View key={MONTHS[i]} style={{ flex: weeks.length, flexDirection: 'row', gap: 1 }}>
              {weeks.map((w) => {
                const on = r.windows.some((win) => weekInWindow(w, win.fromWeek, win.toWeek));
                return (
                  <View
                    key={w}
                    style={{
                      flex: 1,
                      height: 14,
                      borderRadius: 1.5,
                      backgroundColor: on ? ACTIVITY_COLOR[r.activity] : colors.fill,
                      borderWidth: w === now ? 1 : 0,
                      borderColor: colors.label,
                    }}
                  />
                );
              })}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

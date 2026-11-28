import { StyleSheet, Text, View } from 'react-native';

import { T } from '@/components/ui';
import { Seed } from '@/data/seeds';
import { currentMonth, MONTHS } from '@/lib/dates';
import { isPlantedNotSown } from '@/lib/growing';
import { usePalette } from '@/lib/theme';

/** A 12-month grid showing sowing, planting and harvest windows. */
export function MonthCalendar({ seed }: { seed: Seed }) {
  const c = usePalette();
  const now = currentMonth();
  const rows = [
    { label: 'Sow indoors', months: seed.sowIndoors, color: c.indoors },
    { label: 'Sow outside', months: seed.sowOutdoors, color: c.primary },
    { label: isPlantedNotSown(seed) ? 'Plant' : 'Plant out', months: seed.plantOut, color: c.water },
    { label: 'Harvest', months: seed.harvest, color: c.harvest },
  ].filter((r) => r.months.length > 0);

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.row}>
        <View style={styles.labelCell} />
        {MONTHS.map((m, i) => (
          <Text
            key={m}
            style={[
              styles.monthLabel,
              { color: i + 1 === now ? c.primary : c.textSecondary, fontWeight: i + 1 === now ? '800' : '500' },
            ]}>
            {m[0]}
          </Text>
        ))}
      </View>
      {rows.map((r) => (
        <View key={r.label} style={styles.row}>
          <View style={styles.labelCell}>
            <T variant="small" numberOfLines={1}>
              {r.label}
            </T>
          </View>
          {MONTHS.map((m, i) => (
            <View
              key={m}
              style={[
                styles.cell,
                { backgroundColor: r.months.includes(i + 1) ? r.color : c.border },
                i + 1 === now && { borderWidth: 2, borderColor: c.text },
              ]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  labelCell: { width: 84 },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 12 },
  cell: { flex: 1, height: 18, borderRadius: 4 },
});

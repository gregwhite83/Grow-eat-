import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { FROST_TIMES, formatTime, TimeOfDay, WATER_TIMES } from '@/lib/reminders';
import { RAIN_WATERS_MM } from '@/lib/weather';
import { usePlace } from '@/store/place';
import { useReminders } from '@/store/reminders';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

const Drop = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path fill={fresh.water} d="M12 2.5S5 10.2 5 14.8a7 7 0 0 0 14 0C19 10.2 12 2.5 12 2.5z" />
  </Svg>
);
const Snow = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={fresh.frost} strokeWidth={2} strokeLinecap="round">
    <Path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" />
    <Path d="m9 4 3 2 3-2M9 20l3-2 3 2" />
  </Svg>
);
const Sprout = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={fresh.green} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 21v-9" />
    <Path d="M12 12C12 7 8.5 5 4 5c0 4.5 3 7 8 7z" fill={fresh.green} />
    <Path d="M12 13c0-4 3-6.5 8-6.5 0 4-3 6.5-8 6.5z" fill={fresh.green} />
  </Svg>
);

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ false: '#c9d4cd', true: fresh.green }}
      thumbColor={fresh.white}
      ios_backgroundColor="#c9d4cd"
    />
  );
}

function Group({ children }: { children: ReactNode }) {
  return (
    <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, marginBottom: spacing.md + spacing.xxs, overflow: 'hidden' }}>
      {children}
    </View>
  );
}

function Row({
  icon,
  tint,
  title,
  detail,
  right,
  first,
}: {
  icon?: ReactNode;
  tint?: string;
  title: string;
  detail?: string;
  right: ReactNode;
  first?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md + spacing.xxs,
        paddingVertical: spacing.md + spacing.xs,
        paddingRight: spacing.lg,
        paddingLeft: icon ? spacing.lg : 70,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: fresh.line,
      }}>
      {icon ? (
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: icon ? 16 : 15, fontWeight: icon ? '600' : '500', color: fresh.ink }}>{title}</Text>
        {detail ? <Text style={{ fontSize: 13, color: fresh.muted, marginTop: 2, lineHeight: 18 }}>{detail}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** "Time 7:30 am >" row that opens a row of times to pick from. */
function TimeRow({ value, options, onPick }: { value: TimeOfDay; options: TimeOfDay[]; onPick: (t: TimeOfDay) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: fresh.line }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`Time, ${formatTime(value)}. Change`}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: spacing.md + spacing.xs,
          paddingRight: spacing.lg,
          paddingLeft: 70,
          opacity: pressed ? 0.7 : 1,
        })}>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: fresh.ink }}>Time</Text>
        <Text style={{ fontSize: 15, fontWeight: '600', color: fresh.greenDark }}>{formatTime(value)}</Text>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2.4} strokeLinecap="round">
          <Path d={open ? 'm6 15 6-6 6 6' : 'm9 6 6 6-6 6'} />
        </Svg>
      </Pressable>
      {open ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingLeft: 70, paddingRight: spacing.lg, paddingBottom: spacing.lg }}>
          {options.map((t) => {
            const on = t === value;
            return (
              <Pressable
                key={t}
                onPress={() => {
                  onPick(t);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={{
                  height: 34,
                  paddingHorizontal: spacing.md,
                  borderRadius: freshRadius.pill,
                  justifyContent: 'center',
                  backgroundColor: on ? fresh.green : fresh.greenSoft,
                }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: on ? fresh.white : fresh.greenDark }}>{formatTime(t)}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export default function RemindersScreen() {
  const insets = useSafeAreaInsets();
  const { settings, permission, update, openPhoneSettings } = useReminders();
  const { place } = usePlace();
  const blocked = permission === 'denied';
  const unavailable = permission === 'unavailable';

  const set = (change: Parameters<typeof update>[0]) => {
    update({ ...change, asked: true });
  };

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingHorizontal: spacing.xl,
        paddingBottom: insets.bottom + spacing.xxl,
      }}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: fresh.card, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={fresh.ink} strokeWidth={2.4} strokeLinecap="round">
          <Path d="M15 6l-6 6 6 6" />
        </Svg>
      </Pressable>

      <Text accessibilityRole="header" style={{ fontFamily: freshFont.display, fontSize: 32, lineHeight: 40, color: fresh.ink, marginTop: spacing.lg }}>
        Reminders
      </Text>
      <Text style={{ fontSize: 14.5, lineHeight: 21, color: fresh.muted, marginTop: spacing.xs, marginBottom: spacing.lg }}>
        {`Grow Eat checks the ${place ? `${place.name} ` : ''}weather and only nudges you when there's a job to do.`}
      </Text>

      {blocked || unavailable ? (
        <View style={{ backgroundColor: fresh.frostCard, borderRadius: freshRadius.card, padding: spacing.lg, marginBottom: spacing.md + spacing.xxs, gap: spacing.sm }}>
          <Text style={{ fontSize: 15, lineHeight: 21, color: fresh.ink }}>
            {unavailable
              ? "Reminders can't be sent on this phone yet."
              : 'Notifications are turned off for Grow Eat in your phone settings.'}
          </Text>
          {blocked ? (
            <Pressable onPress={openPhoneSettings} accessibilityRole="button">
              <Text style={{ fontSize: 15, fontWeight: '600', color: fresh.greenDark }}>Open phone settings</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Group>
        <Row
          first
          icon={<Drop />}
          tint={fresh.waterSoft}
          title="Watering"
          detail="Which plants need water today"
          right={<Toggle label="Watering reminders" value={settings.water} onChange={(v) => set({ water: v })} />}
        />
        {settings.water ? (
          <>
            <Row
              title="Skip when it rains"
              detail={`Plants outside are skipped if ${RAIN_WATERS_MM} mm or more is forecast`}
              right={<Toggle label="Skip when it rains" value={settings.skipRain} onChange={(v) => set({ skipRain: v })} />}
            />
            <TimeRow value={settings.waterAt} options={WATER_TIMES} onPick={(t) => set({ waterAt: t })} />
          </>
        ) : null}
      </Group>

      <Group>
        <Row
          first
          icon={<Snow />}
          tint={fresh.frostCard}
          title="Frost warnings"
          detail="The evening before, naming the plants to cover"
          right={<Toggle label="Frost warnings" value={settings.frost} onChange={(v) => set({ frost: v })} />}
        />
        {settings.frost ? <TimeRow value={settings.frostAt} options={FROST_TIMES} onPick={(t) => set({ frostAt: t })} /> : null}
      </Group>

      <Group>
        <Row
          first
          icon={<Sprout />}
          tint={fresh.greenSoft}
          title="Time to sow"
          detail="On the 1st of each month, what you can sow or plant"
          right={<Toggle label="Sowing reminders" value={settings.sow} onChange={(v) => set({ sow: v })} />}
        />
      </Group>

      <Text style={{ fontSize: 12.5, lineHeight: 18, color: fresh.muted, paddingHorizontal: spacing.sm }}>
        Reminders come from your phone, so they work without signal. Open Grow Eat now and then so they use the latest
        weather. You can turn them off here at any time.
      </Text>
    </ScrollView>
  );
}

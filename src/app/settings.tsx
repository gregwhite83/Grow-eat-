import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { BackIcon, ChevronIcon, RoundButton } from '@/components/garden-ui';
import { HiddenIcon } from '@/components/hide-crop-sheet';
import { BedIcon } from '@/components/planner-ui';
import { getSeed, SEEDS } from '@/data/seeds';
import { BackupError, pickBackup, restoreBackup, shareBackup } from '@/lib/backup';
import { anyOn, formatTime } from '@/lib/reminders';
import { updateSeedLibraryNow } from '@/lib/seed-library';
import { useHiddenCrops } from '@/store/hidden';
import { useOwner, useReloadSavedData } from '@/store/owner';
import { usePlace } from '@/store/place';
import { usePlanner } from '@/store/planner';
import { useReminders } from '@/store/reminders';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

/** Location, growing spaces, reminders, hidden crops and backup, opened from the gear on My garden. */
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { place, climate } = usePlace();
  const { settings } = useReminders();
  const remindersOn = anyOn(settings);
  const { spaces } = usePlanner();
  const owner = useOwner();
  const reload = useReloadSavedData();
  const [busy, setBusy] = useState<'backup' | 'restore' | 'library' | null>(null);
  const varietyCount = SEEDS.reduce((n, s) => n + s.varieties.length, 0);
  const hidden = useHiddenCrops().items.map((i) => getSeed(i.seedId)?.name).filter((n): n is string => !!n);

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm }}>
        <RoundButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/garden'))}>
          <BackIcon />
        </RoundButton>
        <Text accessibilityRole="header" style={{ fontFamily: freshFont.heading, fontSize: 30, lineHeight: 38, color: fresh.ink }}>
          Settings
        </Text>
      </View>

      <Title>Garden</Title>
      <Group>
        <Row
          first
          icon={<PinIcon />}
          title="Location"
          detail={place ? `${place.name}, for weather and frost` : 'Set your area for weather and frost'}
          onPress={() => router.push('/location')}
          chevron
        />
        <Row
          icon={<SunIcon />}
          title="Your climate"
          detail={
            !place
              ? 'Set your location first'
              : climate.region
                ? `${climate.region.name}${climate.chosen ? '' : ', from your location'}${climate.datesFit ? '' : '. Dates coming'}`
                : 'Not covered yet. UK dates are shown'
          }
          onPress={() => router.push('/climate')}
          chevron
        />
        <Row
          icon={<BedIcon color={fresh.greenDark} size={19} />}
          title="Growing spaces"
          detail={spaces.length === 0 ? 'Beds, greenhouse, pots and windowsills' : spaces.slice(0, 3).map((s) => s.name).join(', ') + (spaces.length > 3 ? ` and ${spaces.length - 3} more` : '')}
          count={spaces.length || undefined}
          onPress={() => router.push('/spaces')}
          chevron
        />
        <Row
          icon={<BellIcon />}
          title="Reminders"
          detail={!remindersOn ? 'Off' : settings.water ? `On · watering at ${formatTime(settings.waterAt)}` : 'On'}
          onPress={() => router.push('/reminders')}
          chevron
        />
      </Group>

      <Title>Seeds</Title>
      <Group>
        <Row
          first
          icon={<HiddenIcon />}
          title="Hidden crops"
          detail={hidden.length === 0 ? 'None. Hide a crop from its page with ⋯' : hidden.slice(0, 3).join(', ') + (hidden.length > 3 ? ` and ${hidden.length - 3} more` : '')}
          count={hidden.length || undefined}
          onPress={() => router.push('/hidden-crops')}
          chevron
        />
        <Row
          icon={busy === 'library' ? <ActivityIndicator color={fresh.greenDark} /> : <RestoreIcon />}
          title="Update seed library now"
          detail={`${SEEDS.length} crops, ${varietyCount} varieties. Also checks once a day`}
          onPress={busy ? undefined : () => updateLibrary(setBusy)}
        />
      </Group>
      <Text style={{ fontSize: 13, color: fresh.muted, marginHorizontal: spacing.sm, marginTop: spacing.xs }}>{"Crops you've hidden aren't suggested anywhere in the app."}</Text>

      <Title>Backup</Title>
      <Group>
        <Row
          first
          icon={busy === 'backup' ? <ActivityIndicator color={fresh.greenDark} /> : <SaveIcon />}
          title="Back up"
          detail="Save a file to Drive, iCloud or email"
          onPress={busy || !owner ? undefined : () => backUp(owner, setBusy)}
          chevron
        />
        <Row
          icon={busy === 'restore' ? <ActivityIndicator color={fresh.greenDark} /> : <RestoreIcon />}
          title="Restore from a backup"
          detail="For a new phone. Replaces what's here"
          onPress={busy || !owner ? undefined : () => restore(owner, setBusy, reload)}
          chevron
        />
      </Group>
      <Text style={{ fontSize: 13, color: fresh.muted, marginHorizontal: spacing.sm, marginTop: spacing.xs }}>
        Your garden, plans and settings are saved on this phone only. Back up before you change phones.
      </Text>
    </ScrollView>
  );
}

const say = (e: unknown, fallback: string) => Alert.alert(e instanceof BackupError ? e.message : fallback);

async function backUp(owner: string, setBusy: (b: 'backup' | null) => void) {
  setBusy('backup');
  try {
    await shareBackup(owner);
  } catch (e) {
    say(e, "Couldn't make the backup. Please try again.");
  } finally {
    setBusy(null);
  }
}

async function updateLibrary(setBusy: (b: 'library' | null) => void) {
  setBusy('library');
  try {
    const result = await updateSeedLibraryNow();
    if (result === 'failed') Alert.alert("Couldn't update the seed library", 'Check your internet connection and try again.');
    else if (result === 'unchanged') Alert.alert('Seed library is up to date');
    else {
      const varieties = SEEDS.reduce((n, s) => n + s.varieties.length, 0);
      Alert.alert('Seed library updated', `${SEEDS.length} crops and ${varieties} varieties.`);
    }
  } finally {
    setBusy(null);
  }
}

async function restore(owner: string, setBusy: (b: 'restore' | null) => void, reload: () => void) {
  setBusy('restore');
  try {
    const picked = await pickBackup();
    if (!picked) return;
    const what = `${picked.plants} ${picked.plants === 1 ? 'plant' : 'plants'} and ${picked.plans} ${picked.plans === 1 ? 'plan' : 'plans'}`;
    Alert.alert('Restore this backup?', `Backup from ${picked.file.createdOn} with ${what}. It replaces the garden, plans and settings on this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Restore',
        style: 'destructive',
        onPress: () => {
          restoreBackup(owner, picked.file)
            .then(() => {
              reload();
              Alert.alert('Restored', 'Your garden is back.');
            })
            .catch((e) => say(e, "Couldn't restore the backup. Please try again."));
        },
      },
    ]);
  } catch (e) {
    say(e, "Couldn't open the backup. Please try again.");
  } finally {
    setBusy(null);
  }
}

function Title({ children }: { children: string }) {
  return (
    <Text style={{ fontSize: 13, fontWeight: '600', color: fresh.muted, letterSpacing: 0.5, textTransform: 'uppercase', marginTop: spacing.lg, marginBottom: spacing.sm, marginHorizontal: spacing.xs }}>
      {children}
    </Text>
  );
}

function Group({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, overflow: 'hidden' }}>{children}</View>;
}

function Row({
  icon,
  tint = fresh.greenSoft,
  title,
  titleColor = fresh.ink,
  detail,
  onPress,
  first,
  chevron,
  count,
}: {
  icon: ReactNode;
  tint?: string;
  title: string;
  titleColor?: string;
  detail?: string;
  onPress?: () => void;
  first?: boolean;
  chevron?: boolean;
  count?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md + spacing.xxs,
        paddingHorizontal: spacing.lg,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: fresh.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15.5, fontWeight: '600', color: titleColor }}>{title}</Text>
        {detail ? <Text style={{ fontSize: 13, color: fresh.muted, marginTop: 1 }}>{detail}</Text> : null}
      </View>
      {count ? <Text style={{ fontSize: 14, fontWeight: '600', color: fresh.muted }}>{count}</Text> : null}
      {chevron ? <ChevronIcon /> : null}
    </Pressable>
  );
}

const PinIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
    <Circle cx={12} cy={9.5} r={2.5} />
  </Svg>
);
const SunIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={4} />
    <Path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </Svg>
);
const BellIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
    <Path d="M10 20.5a2 2 0 0 0 4 0" />
  </Svg>
);
const SaveIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
  </Svg>
);
const RestoreIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
  </Svg>
);

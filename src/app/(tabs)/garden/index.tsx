import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { Group, GroupNote, Row } from '@/components/grouped';
import { Icon } from '@/components/icon';
import { PlantingRow } from '@/components/planting-row';
import { getSeed } from '@/data/seeds';
import { todayISO } from '@/lib/dates';
import { waterStatus } from '@/lib/growing';
import { colors, spacing } from '@/theme';
import { useAuth } from '@/store/auth';
import { useGarden } from '@/store/garden';
import { useRainDays } from '@/store/place';

export default function GardenScreen() {
  const { plantings, ready } = useGarden();
  const { user, signOut } = useAuth();
  const today = todayISO();
  const rainDays = useRainDays(today);

  const withStatus = plantings
    .map((p) => {
      const seed = getSeed(p.seedId);
      if (!seed) return null;
      const { dueInDays } = waterStatus(p, seed, today, rainDays);
      return { p, seed, dueInDays, due: p.lastWateredOn !== today && dueInDays <= 0 };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  // Most overdue first.
  const due = withStatus.filter((x) => x.due).sort((a, b) => a.dueInDays - b.dueInDays);
  const fine = withStatus.filter((x) => !x.due).sort((a, b) => a.seed.name.localeCompare(b.seed.name));

  if (ready && plantings.length === 0) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
        <Group footer="Open any seed and tap “Add to my garden”.">
          <GroupNote>Your garden is empty.</GroupNote>
          <View style={{ padding: spacing.lg, paddingTop: 0 }}>
            <Button title="Browse seeds" onPress={() => router.navigate('/seeds')} />
          </View>
        </Group>
        <AccountGroup user={user} onSignOut={signOut} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}>
      {due.length > 0 && (
        <Group title="Needs water">
          {due.map(({ p }) => (
            <PlantingRow key={p.id} planting={p} />
          ))}
        </Group>
      )}
      {fine.length > 0 && (
        <Group title="Growing" footer="Pots dry out faster, and everything needs less water in winter.">
          {fine.map(({ p }) => (
            <PlantingRow key={p.id} planting={p} />
          ))}
        </Group>
      )}
      <AccountGroup user={user} onSignOut={signOut} />
    </ScrollView>
  );
}

function AccountGroup({ user, onSignOut }: { user: { name: string; email: string } | null; onSignOut: () => void }) {
  return (
    <Group title="Account" footer={user ? undefined : 'Your garden is saved on this phone.'}>
      {user && <Row leading={<Icon name="account" color={colors.secondaryLabel} />} title={user.name} subtitle={user.email} />}
      <Row
        leading={<Icon name={user ? 'signOut' : 'account'} color={colors.accent} />}
        title={user ? 'Sign out' : 'Sign in or create account'}
        onPress={onSignOut}
        chevron={false}
      />
    </Group>
  );
}

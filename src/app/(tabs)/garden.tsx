import { router } from 'expo-router';
import { View } from 'react-native';

import { PlantingCard } from '@/components/planting-card';
import { Button, Card, Screen, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { getSeed } from '@/data/seeds';
import { todayISO } from '@/lib/dates';
import { waterStatus } from '@/lib/growing';
import { useGarden } from '@/store/garden';

export default function GardenScreen() {
  const { plantings, ready } = useGarden();
  const today = todayISO();

  // Thirstiest first.
  const sorted = [...plantings].sort((a, b) => {
    const sa = getSeed(a.seedId);
    const sb = getSeed(b.seedId);
    const da = sa ? waterStatus(a, sa, today).dueInDays : 99;
    const db = sb ? waterStatus(b, sb, today).dueInDays : 99;
    return da - db;
  });

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="title">My garden</T>
        <T muted>Everything you&apos;re growing, and when it next needs water.</T>
      </View>

      {ready && plantings.length === 0 ? (
        <Card>
          <T style={{ fontWeight: '700' }}>Your garden is empty</T>
          <T variant="small" muted>
            Pick a seed from the library and tap &quot;Add to my garden&quot;.
          </T>
          <Button label="Browse seeds" onPress={() => router.navigate('/library')} />
        </Card>
      ) : (
        <View style={{ gap: Spacing.md }}>
          {sorted.map((p) => (
            <PlantingCard key={p.id} planting={p} />
          ))}
        </View>
      )}
    </Screen>
  );
}

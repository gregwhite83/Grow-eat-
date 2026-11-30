import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackIcon, CropTile, RoundButton } from '@/components/garden-ui';
import { getSeed } from '@/data/seeds';
import { formatShort } from '@/lib/dates';
import { useHiddenCrops } from '@/store/hidden';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

/** Crops you said "Not for me" to, from Settings. "Show again" brings one straight back. */
export default function HiddenCropsScreen() {
  const insets = useSafeAreaInsets();
  const { items, show } = useHiddenCrops();
  const rows = items.map((i) => ({ ...i, seed: getSeed(i.seedId) })).filter((r) => r.seed);

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md }}>
        <RoundButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/settings'))}>
          <BackIcon />
        </RoundButton>
        <Text accessibilityRole="header" style={{ fontFamily: freshFont.heading, fontSize: 30, lineHeight: 38, color: fresh.ink }}>
          Hidden crops
        </Text>
      </View>

      {rows.length === 0 ? (
        <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
          <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>No hidden crops</Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: fresh.muted, marginTop: spacing.xs }}>
            {"To hide a crop you don't want to grow, open it in Seeds and tap the ⋯ button."}
          </Text>
        </View>
      ) : (
        <>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#3e4d44', marginHorizontal: spacing.xs, marginBottom: spacing.md }}>
            {"These won't show in the seed library, in suggestions, in sowing reminders or as good companions."}
          </Text>
          <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, overflow: 'hidden' }}>
            {rows.map(({ seed, hiddenOn }, i) => (
              <View
                key={seed!.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  paddingVertical: spacing.md,
                  paddingHorizontal: spacing.lg,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: fresh.line,
                }}>
                <CropTile seedId={seed!.id} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>{seed!.name}</Text>
                  <Text style={{ fontSize: 13, color: fresh.muted, marginTop: 1 }}>{`Hidden ${formatShort(hiddenOn)}`}</Text>
                </View>
                <Pressable
                  onPress={() => show(seed!.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Show ${seed!.name} again`}
                  style={({ pressed }) => ({
                    height: 36,
                    paddingHorizontal: spacing.md + spacing.xxs,
                    borderRadius: 18,
                    backgroundColor: fresh.greenSoft,
                    justifyContent: 'center',
                    opacity: pressed ? 0.7 : 1,
                  })}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: fresh.greenDark }}>Show again</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <Text style={{ fontSize: 13, color: fresh.muted, marginHorizontal: spacing.sm, marginTop: spacing.xs }}>Tap Show again and the crop comes straight back.</Text>
        </>
      )}
    </ScrollView>
  );
}

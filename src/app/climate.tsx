import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BackIcon, RoundButton } from '@/components/garden-ui';
import { Region, REGIONS } from '@/data/regions';
import { regionAt } from '@/lib/climate';
import { usePlace } from '@/store/place';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

/** Your climate, from Settings: the growing region worked out from your location, or one you pick. */
export default function ClimateScreen() {
  const insets = useSafeAreaInsets();
  const { place, climate, chooseClimate } = usePlace();
  const auto = place ? regionAt(place.latitude, place.longitude, place.countryCode) : null;
  const current = climate.region?.id;

  const pick = (id: string | null) => {
    chooseClimate(id);
    if (router.canGoBack()) router.back();
  };

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: insets.bottom + spacing.xxl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md }}>
        <RoundButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/settings'))}>
          <BackIcon />
        </RoundButton>
        <Text accessibilityRole="header" style={{ fontFamily: freshFont.heading, fontSize: 30, lineHeight: 38, color: fresh.ink }}>
          Your climate
        </Text>
      </View>

      {!place ? (
        <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
          <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>Set your location first</Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: fresh.muted, marginTop: spacing.xs }}>
            Your climate is worked out from where your garden is.
          </Text>
          <Pressable onPress={() => router.push('/location')} accessibilityRole="button" style={{ marginTop: spacing.md }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: fresh.greenDark }}>Set location</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#3e4d44', marginHorizontal: spacing.xs, marginBottom: spacing.md }}>
            {"Sowing and harvest dates depend on your climate. We work it out from your garden's location. If it looks wrong, for example on a coast or a hill, pick the one that fits better."}
          </Text>

          <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, overflow: 'hidden' }}>
            <Option
              first
              title={auto ? `From my location: ${auto.name}` : 'From my location'}
              detail={auto ? auto.summary : `No climate covers ${place.name} yet.`}
              selected={!climate.chosen}
              note={auto && !auto.datesReady ? 'Dates coming' : undefined}
              onPress={() => pick(null)}
            />
          </View>

          <Text style={{ fontSize: 13, fontWeight: '600', color: fresh.muted, letterSpacing: 0.5, textTransform: 'uppercase', marginTop: spacing.lg, marginBottom: spacing.sm, marginHorizontal: spacing.xs }}>
            Or choose
          </Text>
          <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, overflow: 'hidden' }}>
            {REGIONS.map((r: Region, i) => (
              <Option
                key={r.id}
                first={i === 0}
                title={r.name}
                detail={r.summary}
                selected={climate.chosen && current === r.id}
                note={r.datesReady ? undefined : 'Dates coming'}
                onPress={() => pick(r.id)}
              />
            ))}
          </View>
          <Text style={{ fontSize: 13, color: fresh.muted, marginHorizontal: spacing.sm, marginTop: spacing.xs }}>
            Dates are ready for the UK and Ireland. Other climates are on the way.
          </Text>
        </>
      )}
    </ScrollView>
  );
}

function Option({
  title,
  detail,
  selected,
  note,
  first,
  onPress,
}: {
  title: string;
  detail: string;
  selected: boolean;
  note?: string;
  first?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: fresh.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>{title}</Text>
        <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted, marginTop: 1 }}>{detail}</Text>
        {note ? <Text style={{ fontSize: 12, fontWeight: '600', color: fresh.muted, marginTop: 3 }}>{note}</Text> : null}
      </View>
      <View style={{ width: 24, alignItems: 'center' }}>{selected ? <Tick /> : null}</View>
    </Pressable>
  );
}

const Tick = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

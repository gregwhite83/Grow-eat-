import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Place, roundCoord, searchPlaces } from '@/lib/weather';
import { usePlace } from '@/store/place';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

function Pin({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={fresh.green}
        d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
      />
    </Svg>
  );
}

/** Uses the phone's location, keeping only the rough area. */
async function placeFromPhone(): Promise<Place> {
  // Loaded on demand so a missing native module can never stop the app opening.
  const Location = await import('expo-location');
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission was not given.');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  const latitude = roundCoord(pos.coords.latitude);
  const longitude = roundCoord(pos.coords.longitude);
  let name = 'Your area';
  let detail = '';
  let countryCode: string | undefined;
  try {
    const [r] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (r) {
      countryCode = r.isoCountryCode ?? undefined;
      name = r.city || r.district || r.subregion || name;
      detail = [r.district !== name ? r.district : null, r.region].filter(Boolean).join(', ');
    }
  } catch {
    // The name is only for display; the weather works without it.
  }
  return { name, detail, latitude, longitude, countryCode };
}

/** Sheet: choose where your garden is, for the weather. */
export default function LocationSheet() {
  const { place, setPlace } = usePlace();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const t = setTimeout(() => {
      setSearching(true);
      searchPlaces(q)
        .then((r) => {
          if (cancelled) return;
          setResults(r);
          setError(null);
        })
        .catch(() => !cancelled && setError("Couldn't search right now. Check your connection."))
        .finally(() => !cancelled && setSearching(false));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  const choose = (p: Place) => {
    setPlace(p);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const usePhone = async () => {
    setLocating(true);
    setError(null);
    try {
      choose(await placeFromPhone());
    } catch (e) {
      setError(e instanceof Error && e.message.includes('permission')
        ? 'Location is turned off for Grow eat. Search for your town instead.'
        : "Couldn't find your location. Search for your town instead.");
    } finally {
      setLocating(false);
    }
  };

  const typed = query.trim().length >= 2;
  const shown = typed ? results : [];
  const list = shown.length > 0 ? shown : place && !typed ? [place] : [];

  return (
    <ScrollView
      style={{ backgroundColor: fresh.card }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: spacing.xl - spacing.xs, paddingTop: spacing.lg, gap: spacing.lg }}>
      <View style={{ gap: spacing.sm }}>
        <Text style={{ fontSize: 25, fontFamily: freshFont.heading, color: fresh.ink }}>Your garden&apos;s location</Text>
        <Text style={{ fontSize: 15, lineHeight: 21, color: fresh.muted }}>
          Used for the weather, frost warnings and skipping watering on rainy days. We only keep the area, never your
          exact address.
        </Text>
      </View>

      <Pressable
        onPress={usePhone}
        disabled={locating}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 50,
          borderRadius: freshRadius.pill,
          backgroundColor: fresh.green,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          opacity: pressed || locating ? 0.75 : 1,
        })}>
        {locating ? (
          <ActivityIndicator color={fresh.white} />
        ) : (
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={fresh.white} strokeWidth={2.2} strokeLinecap="round">
            <Circle cx={12} cy={12} r={4} />
            <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </Svg>
        )}
        <Text style={{ color: fresh.white, fontSize: 16, fontWeight: '600' }}>Use my phone&apos;s location</Text>
      </Pressable>

      <Text style={{ textAlign: 'center', color: fresh.muted, fontSize: 13 }}>or</Text>

      <View
        style={{
          height: 50,
          borderRadius: freshRadius.pill,
          backgroundColor: fresh.background,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.lg + spacing.xxs,
          gap: spacing.sm,
        }}>
        <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={fresh.ink} strokeWidth={2} strokeLinecap="round">
          <Circle cx={11} cy={11} r={7} />
          <Path d="m20 20-3.5-3.5" />
        </Svg>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Town or postcode"
          placeholderTextColor={fresh.muted}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="search"
          style={{ flex: 1, fontSize: 16, color: fresh.ink, paddingVertical: 0 }}
        />
        {searching && typed && <ActivityIndicator color={fresh.green} />}
      </View>

      {error && <Text style={{ color: fresh.warn, fontSize: 14 }}>{error}</Text>}

      <View>
        {list.map((p) => {
          const current = place && p.latitude === place.latitude && p.longitude === place.longitude;
          return (
            <Pressable
              key={`${p.name}-${p.latitude}-${p.longitude}`}
              onPress={() => choose(p)}
              accessibilityRole="button"
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingVertical: spacing.md + spacing.xxs,
                paddingHorizontal: spacing.xs,
                borderBottomWidth: 1,
                borderBottomColor: fresh.line,
                opacity: pressed ? 0.6 : 1,
              })}>
              <Pin />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{p.name}</Text>
                {!!p.detail && <Text style={{ fontSize: 14, color: fresh.muted }}>{p.detail}</Text>}
              </View>
              {current && (
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={fresh.green} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="m5 12 5 5 9-10" />
                </Svg>
              )}
            </Pressable>
          );
        })}
        {!searching && typed && results.length === 0 && !error && (
          <Text style={{ color: fresh.muted, fontSize: 14, paddingVertical: spacing.md }}>
            No UK places match “{query.trim()}”.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

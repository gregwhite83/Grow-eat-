import { router } from 'expo-router';
import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { CropArt } from '@/components/crop-art';
import { GradientBox } from '@/components/gradient';
import { WeatherIcon } from '@/components/weather-icon';
import { CROP_ART, cropTint } from '@/data/crop-art';
import { getSeed, Seed, SEEDS } from '@/data/seeds';
import { addDays, currentMonth, fromISO, MONTHS_LONG, todayISO } from '@/lib/dates';
import { canStartNow, dueOnDay, isOutside, Planting, waterStatus, WaterStatus } from '@/lib/growing';
import { FROST_AT_C, Forecast } from '@/lib/weather';
import { useAuth } from '@/store/auth';
import { useGarden } from '@/store/garden';
import { usePlace, useRainDays } from '@/store/place';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type Item = { p: Planting; seed: Seed; status: WaterStatus };

/** Monday to Sunday of the week that contains `today`. */
function weekOf(today: string): string[] {
  const dow = (fromISO(today).getDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -dow);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** "Bring the basil in and cover the strawberries with fleece." */
function frostAdvice(items: Item[]): string {
  const outside = items.filter((i) => isOutside(i.p));
  const unique = (xs: Item[]) => [...new Set(xs.map((i) => i.seed.name.toLowerCase()))].slice(0, 3);
  const pots = unique(outside.filter((i) => i.p.location === 'pot'));
  const ground = unique(outside.filter((i) => i.p.location === 'ground'));
  const parts: string[] = [];
  if (pots.length) parts.push(`bring the ${listNames(pots)} in`);
  if (ground.length) parts.push(`cover the ${listNames(ground)} with fleece`);
  if (parts.length === 0) return 'Protect tender plants outside.';
  const sentence = parts.join(' and ');
  return `${sentence[0].toUpperCase()}${sentence.slice(1)}.`;
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { plantings, ready: gardenReady, markWatered } = useGarden();
  const { user } = useAuth();
  const { place, ready: placeReady, forecast, loadingWeather, weatherError, refreshWeather } = usePlace();
  const today = todayISO();
  const rainDays = useRainDays(today);
  const month = currentMonth();

  const items: Item[] = plantings
    .map((p) => {
      const seed = getSeed(p.seedId);
      return seed ? { p, seed, status: waterStatus(p, seed, today, rainDays) } : null;
    })
    .filter((x): x is Item => !!x);

  const needsWater = items
    .filter((i) => i.p.lastWateredOn !== today && i.status.dueInDays <= 0)
    .sort((a, b) => a.status.dueInDays - b.status.dueInDays);
  const skipped = items.filter((i) => i.status.rainWillWater);

  const week = weekOf(today);
  const weather = (d: string) => forecast?.days.find((x) => x.date === d);
  const frost = forecast && forecast.lowTonight <= FROST_AT_C;

  const sowNow = SEEDS.filter((s) => canStartNow(s, month));
  const bannerSeed = sowNow.find((s) => CROP_ART[s.id]) ?? sowNow[0];

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingHorizontal: spacing.lg + spacing.xs,
        paddingBottom: spacing.xxl * 2,
      }}>
      {/* Header: month, location and account */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ gap: spacing.sm }}>
          <Text style={{ fontSize: 32, fontFamily: freshFont.heading, color: fresh.ink }}>
            {MONTHS_LONG[month - 1]}
          </Text>
          <Pressable
            onPress={() => router.push('/location')}
            accessibilityRole="button"
            accessibilityLabel={place ? `Location: ${place.name}. Change` : 'Set your location'}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs + spacing.xxs,
              alignSelf: 'flex-start',
              backgroundColor: fresh.card,
              borderRadius: freshRadius.pill,
              height: 34,
              paddingHorizontal: spacing.md,
              opacity: pressed ? 0.7 : 1,
            })}>
            <Svg width={14} height={14} viewBox="0 0 24 24">
              <Path
                fill={fresh.green}
                d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
              />
            </Svg>
            <Text style={{ fontSize: 14, fontWeight: '600', color: fresh.ink }}>
              {place ? place.name : 'Set your location'}
            </Text>
            <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={fresh.ink} strokeWidth={2.4} strokeLinecap="round">
              <Path d="m6 9 6 6 6-6" />
            </Svg>
          </Pressable>
        </View>
        <Pressable
          onPress={() => router.navigate('/garden')}
          accessibilityRole="button"
          accessibilityLabel="My garden and account"
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: fresh.green,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: spacing.sm,
          }}>
          <Text style={{ color: fresh.white, fontWeight: '700', fontSize: 17 }}>
            {(user?.name.trim()[0] ?? '🌱').toUpperCase()}
          </Text>
        </Pressable>
      </View>

      {/* Weather */}
      <View style={{ marginTop: spacing.lg }}>
        {placeReady && !place ? (
          <SetLocationCard />
        ) : forecast && place ? (
          <WeatherCard forecast={forecast} placeName={place.name} today={today} />
        ) : (
          <View
            style={{
              height: 120,
              borderRadius: freshRadius.hero,
              backgroundColor: fresh.card,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.sm,
              padding: spacing.lg,
            }}>
            {weatherError && !loadingWeather ? (
              <>
                <Text style={{ color: fresh.muted, fontSize: 14, textAlign: 'center' }}>{weatherError}</Text>
                <Pill label="Try again" tone="outline" onPress={refreshWeather} />
              </>
            ) : (
              <ActivityIndicator color={fresh.green} />
            )}
          </View>
        )}
      </View>

      {frost && (
        <View
          style={{
            marginTop: spacing.md,
            flexDirection: 'row',
            gap: spacing.md,
            alignItems: 'center',
            backgroundColor: fresh.frostCard,
            borderRadius: freshRadius.card,
            padding: spacing.md + spacing.xxs,
          }}>
          <WeatherIcon kind="frost" size={26} />
          <Text style={{ flex: 1, fontSize: 14, lineHeight: 19, color: fresh.ink }}>
            <Text style={{ fontWeight: '700' }}>Frost tonight. </Text>
            {frostAdvice(items)}
          </Text>
        </View>
      )}

      {/* This week */}
      <SectionHead title="This week" note={items.length > 0 ? 'Blue dots are watering days' : undefined} />
      <View style={{ flexDirection: 'row', gap: spacing.xs + spacing.xxs }}>
        {week.map((d) => {
          const on = d === today;
          const w = weather(d);
          const dot = d >= today && items.some((i) => dueOnDay(i.status, today, d));
          const date = fromISO(d);
          return (
            <View
              key={d}
              accessibilityLabel={`${DAY_NAMES_LONG[date.getDay()]} ${date.getDate()}${w ? `, ${w.max} degrees` : ''}${dot ? ', watering day' : ''}`}
              style={{
                flex: 1,
                minWidth: 0,
                paddingVertical: spacing.sm + spacing.xxs,
                borderRadius: 22,
                backgroundColor: on ? fresh.green : fresh.card,
                alignItems: 'center',
                gap: 3,
              }}>
              <Text style={{ fontSize: 12, color: on ? fresh.greenSoft : fresh.muted }}>{DAY_NAMES[date.getDay()]}</Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: on ? fresh.white : fresh.ink }}>{date.getDate()}</Text>
              {w ? (
                <>
                  <WeatherIcon kind={w.kind} size={22} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: on ? fresh.white : fresh.ink }}>{w.max}°</Text>
                </>
              ) : null}
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: dot ? (on ? fresh.white : fresh.water) : 'transparent',
                }}
              />
            </View>
          );
        })}
      </View>

      {/* Today's watering */}
      {gardenReady && plantings.length === 0 ? (
        <>
          <SectionHead title="Get started" />
          <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg, gap: spacing.md }}>
            <Text style={{ fontSize: 15, lineHeight: 21, color: fresh.ink }}>
              Nothing planted yet. Pick something that suits your space and the season, and Grow eat will remind you
              when it needs water.
            </Text>
            <Pill label="Find something to grow" tone="green" onPress={() => router.navigate('/discover')} />
          </View>
        </>
      ) : gardenReady ? (
        <>
          <SectionHead
            title={`${DAY_NAMES_LONG[fromISO(today).getDay()]}'s watering`}
            note={needsWater.length === 0 ? undefined : `${needsWater.length} ${needsWater.length === 1 ? 'plant' : 'plants'}`}
          />
          {needsWater.length === 0 && skipped.length === 0 && (
            <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
              <Text style={{ fontSize: 15, color: fresh.ink }}>Everything is watered. Check back tomorrow.</Text>
            </View>
          )}
          <View style={{ gap: spacing.sm + spacing.xxs }}>
            {needsWater.map((i) => (
              <PlantCard
                key={i.p.id}
                item={i}
                note={`${isOutside(i.p) ? 'Outside' : 'Indoors'}. ${
                  i.status.dueInDays < 0
                    ? `Overdue by ${-i.status.dueInDays} ${i.status.dueInDays === -1 ? 'day' : 'days'}`
                    : 'Due today'
                }`}
                late={i.status.dueInDays < 0}
                action={<Pill label="Water" tone="water" icon={<Drop color={fresh.white} />} onPress={() => markWatered(i.p.id)} />}
              />
            ))}
            {skipped.map((i) => (
              <PlantCard
                key={i.p.id}
                item={i}
                note="Outside. Rain will water these"
                action={
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.xs,
                      backgroundColor: fresh.waterSoft,
                      borderRadius: freshRadius.pill,
                      height: 32,
                      paddingHorizontal: spacing.md,
                    }}>
                    <WeatherIcon kind="rain" size={16} />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: fresh.water }}>Skipped</Text>
                  </View>
                }
              />
            ))}
          </View>
        </>
      ) : null}

      {/* Ready to plant this month */}
      {bannerSeed && (
        <View style={{ marginTop: spacing.xl }}>
          <GradientBox
            radial
            colors={[fresh.heroFrom, fresh.heroMid, fresh.heroTo]}
            style={{ borderRadius: freshRadius.hero, minHeight: 150, padding: spacing.lg + spacing.xxs }}>
            <View style={{ position: 'absolute', right: spacing.sm, top: spacing.sm }}>
              <CropArt seedId={bannerSeed.id} size={118} />
            </View>
            <Text style={{ fontSize: 23, fontFamily: freshFont.heading, color: fresh.white, maxWidth: 200, lineHeight: 27 }}>
              Ready to plant in {MONTHS_LONG[month - 1]}
            </Text>
            <Text style={{ fontSize: 14, color: fresh.white, opacity: 0.85, marginTop: spacing.xs }}>
              {sowNow.length === 1 ? bannerSeed.name : `${bannerSeed.name} and ${sowNow.length - 1} more`}
            </Text>
            <View style={{ marginTop: spacing.lg, alignSelf: 'flex-start' }}>
              <Pill label="See them" tone="white" onPress={() => router.navigate('/discover')} trailingArrow />
            </View>
          </GradientBox>
        </View>
      )}
    </ScrollView>
  );
}

function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginTop: spacing.xl,
        marginBottom: spacing.md,
      }}>
      <Text style={{ fontSize: 22, fontFamily: freshFont.heading, color: fresh.ink }}>{title}</Text>
      {note && (
        <Text style={{ flexShrink: 1, marginLeft: spacing.md, textAlign: 'right', fontSize: 13.5, color: fresh.muted }}>{note}</Text>
      )}
    </View>
  );
}

function Drop({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M12 2.5S5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-7-12.5-7-12.5z" />
    </Svg>
  );
}

const PILL_TONES = {
  green: { bg: fresh.green, fg: fresh.white, border: fresh.green },
  water: { bg: fresh.water, fg: fresh.white, border: fresh.water },
  white: { bg: fresh.white, fg: fresh.greenDark, border: fresh.white },
  outline: { bg: fresh.card, fg: fresh.ink, border: fresh.line },
} as const;

function Pill({
  label,
  tone,
  onPress,
  icon,
  trailingArrow,
}: {
  label: string;
  tone: keyof typeof PILL_TONES;
  onPress: () => void;
  icon?: ReactNode;
  trailingArrow?: boolean;
}) {
  const t = PILL_TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs + spacing.xxs,
        height: 38,
        paddingHorizontal: spacing.lg,
        borderRadius: freshRadius.pill,
        backgroundColor: t.bg,
        borderWidth: 1.5,
        borderColor: t.border,
        opacity: pressed ? 0.75 : 1,
      })}>
      {icon}
      <Text style={{ fontSize: 14.5, fontWeight: '600', color: t.fg }}>{label}</Text>
      {trailingArrow && (
        <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={t.fg} strokeWidth={2.4} strokeLinecap="round">
          <Path d="M7 17 17 7M8 7h9v9" />
        </Svg>
      )}
    </Pressable>
  );
}

function PlantCard({ item, note, late, action }: { item: Item; note: string; late?: boolean; action: ReactNode }) {
  const { seed } = item;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: fresh.card,
        borderRadius: freshRadius.card - 4,
        padding: spacing.sm,
        paddingRight: spacing.md,
      }}>
      <Pressable
        onPress={() => router.push({ pathname: '/seed/[id]', params: { id: seed.id } })}
        accessibilityRole="button"
        accessibilityLabel={`${seed.name}. ${note}`}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, opacity: pressed ? 0.7 : 1 })}>
        <View
          style={{
            width: 54,
            height: 54,
            borderRadius: 14,
            backgroundColor: cropTint(seed.id),
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <CropArt seedId={seed.id} size={48} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{seed.name}</Text>
          <Text style={{ fontSize: 13.5, color: late ? fresh.warn : fresh.muted, fontWeight: late ? '600' : '400' }}>{note}</Text>
        </View>
      </Pressable>
      {action}
    </View>
  );
}

function SetLocationCard() {
  return (
    <GradientBox
      colors={[fresh.skyFrom, fresh.skyMid, fresh.skyTo]}
      style={{ borderRadius: freshRadius.hero, padding: spacing.lg + spacing.xs, gap: spacing.md }}>
      <View style={{ position: 'absolute', right: spacing.md, top: spacing.sm }}>
        <WeatherIcon kind="part" size={86} />
      </View>
      <Text style={{ fontSize: 21, fontFamily: freshFont.heading, color: fresh.ink, maxWidth: 220 }}>See the weather for your garden</Text>
      <Text style={{ fontSize: 14, color: fresh.skyMuted, maxWidth: 230, lineHeight: 19 }}>
        Get frost warnings, and skip watering outdoor plants when it rains.
      </Text>
      <View style={{ alignSelf: 'flex-start' }}>
        <Pill label="Set your location" tone="white" onPress={() => router.push('/location')} />
      </View>
    </GradientBox>
  );
}

function WeatherCard({ forecast, placeName, today }: { forecast: Forecast; placeName: string; today: string }) {
  const day = forecast.days.find((d) => d.date === today);
  const date = fromISO(today);
  const frost = forecast.lowTonight <= FROST_AT_C;
  return (
    <GradientBox
      colors={[fresh.skyFrom, fresh.skyMid, fresh.skyTo]}
      style={{ borderRadius: freshRadius.hero, paddingVertical: spacing.lg + spacing.xxs, paddingHorizontal: spacing.lg + spacing.xs }}>
      <View style={{ position: 'absolute', right: spacing.sm, top: spacing.xs }}>
        <WeatherIcon kind={forecast.now.kind} size={112} />
      </View>
      <Text style={{ fontSize: 12.5, fontWeight: '600', color: fresh.skyMuted, letterSpacing: 0.3 }}>
        {`${DAY_NAMES_LONG[date.getDay()]} ${date.getDate()} · ${placeName}`.toUpperCase()}
      </Text>
      <Text style={{ fontSize: 15, fontWeight: '600', color: fresh.skyInk, marginTop: spacing.xxs }}>{forecast.now.text}</Text>
      <Text style={{ fontSize: 58, fontFamily: freshFont.display, color: fresh.ink, lineHeight: 66 }}>
        {forecast.now.temp}°
      </Text>
      <Text style={{ fontSize: 13.5, color: fresh.skyMuted }}>
        {day ? `High ${day.max}°, low ${forecast.lowTonight}° tonight` : `Low ${forecast.lowTonight}° tonight`}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
        {day && (
          <WeatherChip
            icon={<Drop color={fresh.water} />}
            label={day.rainMm > 0 ? `${day.rainMm} mm rain` : 'No rain'}
            color={fresh.water}
          />
        )}
        {frost && <WeatherChip icon={<WeatherIcon kind="frost" size={14} />} label="Frost tonight" color={fresh.water} />}
      </View>
    </GradientBox>
  );
}

function WeatherChip({ icon, label, color }: { icon: ReactNode; label: string; color: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs + spacing.xxs,
        backgroundColor: fresh.chipOnSky,
        borderRadius: freshRadius.pill,
        height: 28,
        paddingHorizontal: spacing.md - 1,
      }}>
      {icon}
      <Text style={{ fontSize: 12.5, fontWeight: '600', color }}>{label}</Text>
    </View>
  );
}

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { CropArt } from '@/components/crop-art';
import { GradientBox } from '@/components/gradient';
import { Pill } from '@/components/pill';
import { WeatherIcon } from '@/components/weather-icon';
import { CROP_ART, cropTint } from '@/data/crop-art';
import { getSeed, getVariety, Seed, SEEDS } from '@/data/seeds';
import { addDays, currentMonth, fromISO, MONTHS_LONG, todayISO } from '@/lib/dates';
import { canStartNow, dueOnDay, isOutside, Planting, waterStatus, WaterStatus } from '@/lib/growing';
import { DayWeather, FROST_AT_C, Forecast, RAIN_WATERS_MM, showTemp } from '@/lib/weather';
import { anyOn } from '@/lib/reminders';
import { useGarden } from '@/store/garden';
import { useHiddenCrops } from '@/store/hidden';
import { usePlace, useRainDays } from '@/store/place';
import { useReminders } from '@/store/reminders';
import { usePlanner } from '@/store/planner';
import { CartIcon } from '@/components/planner-ui';
import { frostShift, nextStep } from '@/lib/planner';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type Item = { p: Planting; seed: Seed; status: WaterStatus };

/** Today and the six days after it. */
function weekAhead(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i));
}

/** Plants to water on a day, and outdoor plants the rain will water instead. */
type DayPlan = { water: Item[]; rain: Item[] };

/** "Water 2 plants", "Rain will water your outdoor plants" and so on. */
function planSummary(plan: DayPlan, isToday: boolean): string {
  const n = plan.water.length;
  if (n > 0) return `Water ${n} ${n === 1 ? 'plant' : 'plants'}${plan.rain.length ? ', rain does the rest' : ''}`;
  if (plan.rain.length > 0) return 'No watering, the rain will do it';
  return isToday ? 'Nothing left to water today' : 'No watering needed';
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

/** Opens Seeds with the Plant now filter on. */
const showPlantNow = () => router.navigate({ pathname: '/seeds', params: { filter: 'now', at: String(Date.now()) } });

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { plantings, ready: gardenReady, markWatered } = useGarden();
  const { hiddenIds } = useHiddenCrops();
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

  const week = weekAhead(today);
  const weather = (d: string) => forecast?.days.find((x) => x.date === d);
  const frost = forecast && forecast.lowTonight <= FROST_AT_C;

  // The day picked in the week strip. Falls back to today when the date moves on.
  const [picked, setPicked] = useState(today);
  const selected = week.includes(picked) ? picked : today;
  const isToday = selected === today;

  const planFor = (d: string): DayPlan => {
    if (d === today) return { water: needsWater, rain: skipped };
    const due = items.filter((i) => dueOnDay(i.status, today, d));
    const wet = (weather(d)?.rainMm ?? 0) >= RAIN_WATERS_MM;
    const rain = wet ? due.filter((i) => isOutside(i.p)) : [];
    return { water: due.filter((i) => !rain.includes(i)), rain };
  };
  const plan = planFor(selected);
  const selectedName = isToday ? 'Today' : DAY_NAMES_LONG[fromISO(selected).getDay()];

  const sowNow = SEEDS.filter((s) => !hiddenIds.has(s.id) && canStartNow(s, month));
  const bannerSeed = sowNow.find((s) => CROP_ART[s.id]) ?? sowNow[0];

  return (
    <ScrollView
      style={{ backgroundColor: fresh.background }}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingHorizontal: spacing.lg + spacing.xs,
        paddingBottom: spacing.xxl * 2,
      }}>
      {/* Header: app name, location and account */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md }}>
        {/* Fixed width from the row (flex: 1), so Android can't clip "Eat" when the font loads after the first layout. */}
        <View style={{ flex: 1, gap: spacing.sm }}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={{ alignSelf: 'stretch', fontSize: 40, lineHeight: 46, fontFamily: freshFont.display, color: fresh.greenDark }}>
            Grow Eat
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
        <View style={{ flexDirection: 'row', gap: spacing.sm + spacing.xxs, marginTop: spacing.sm }}>
        <Pressable
          onPress={() => router.push('/reminders')}
          accessibilityRole="button"
          accessibilityLabel="Reminders"
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: fresh.card,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          })}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={fresh.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </Svg>
        </Pressable>
        <Pressable
          onPress={() => router.navigate('/garden')}
          accessibilityRole="button"
          accessibilityLabel="My garden"
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: fresh.green,
            overflow: 'hidden',
          }}>
          <Image source={require('@/assets/images/brand-icon.png')} style={{ width: 44, height: 44 }} contentFit="cover" />
        </Pressable>
        </View>
      </View>

      {/* Weather */}
      <View style={{ marginTop: spacing.lg }}>
        {placeReady && !place ? (
          <SetLocationCard />
        ) : forecast && place ? (
          <WeatherCard
            forecast={forecast}
            placeName={place.name}
            day={selected}
            today={today}
            summary={gardenReady && plantings.length > 0 ? planSummary(plan, isToday) : undefined}
          />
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

      {frost && isToday && (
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

      <RemindersCard />

      <PlanTasks />

      {/* This week */}
      <SectionHead title="The week ahead" note={items.length > 0 ? 'Blue dots are watering days' : undefined} />
      <View style={{ flexDirection: 'row', gap: spacing.xs + spacing.xxs }}>
        {week.map((d) => {
          const on = d === selected;
          const w = weather(d);
          const dot = planFor(d).water.length > 0;
          const date = fromISO(d);
          return (
            <Pressable
              key={d}
              onPress={() => setPicked(d)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${d === today ? 'Today' : DAY_NAMES_LONG[date.getDay()]} ${date.getDate()}${w ? `, ${showTemp(w.max, forecast?.unit)} degrees` : ''}${dot ? ', watering day' : ''}`}
              style={({ pressed }) => ({
                flex: 1,
                minWidth: 0,
                paddingVertical: spacing.sm + spacing.xxs,
                borderRadius: 22,
                backgroundColor: on ? fresh.green : fresh.card,
                borderWidth: 1.5,
                borderColor: on ? fresh.green : d === today ? fresh.green : fresh.card,
                alignItems: 'center',
                gap: 3,
                opacity: pressed ? 0.75 : 1,
              })}>
              <Text numberOfLines={1} style={{ fontSize: 12, color: on ? fresh.greenSoft : d === today ? fresh.green : fresh.muted, fontWeight: d === today ? '600' : '400' }}>
                {d === today ? 'Today' : DAY_NAMES[date.getDay()]}
              </Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: on ? fresh.white : fresh.ink }}>{date.getDate()}</Text>
              {w ? (
                <>
                  <WeatherIcon kind={w.kind} size={22} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: on ? fresh.white : fresh.ink }}>{showTemp(w.max, forecast?.unit)}°</Text>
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
            </Pressable>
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
            <Pill label="Find something to grow" tone="green" onPress={() => showPlantNow()} />
          </View>
        </>
      ) : gardenReady ? (
        <>
          <SectionHead
            title={`${selectedName}'s watering`}
            note={
              plan.water.length === 0
                ? isToday
                  ? undefined
                  : 'Forecast'
                : `${plan.water.length} ${plan.water.length === 1 ? 'plant' : 'plants'}${isToday ? '' : ', forecast'}`
            }
          />
          {plan.water.length === 0 && plan.rain.length === 0 && (
            <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
              <Text style={{ fontSize: 15, color: fresh.ink }}>
                {isToday ? 'Everything is watered. Check back tomorrow.' : `Nothing needs water on ${selectedName}.`}
              </Text>
            </View>
          )}
          <View style={{ gap: spacing.sm + spacing.xxs }}>
            {!isToday &&
              plan.water.map((i) => (
                <PlantCard
                  key={i.p.id}
                  item={i}
                  note={`${isOutside(i.p) ? 'Outside' : 'Indoors'}. Due ${selectedName}`}
                  action={<Tag label="Due" icon={<Drop color={fresh.water} />} />}
                />
              ))}
            {isToday && needsWater.map((i) => (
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
            {plan.rain.map((i) => (
              <PlantCard
                key={i.p.id}
                item={i}
                note={isToday ? 'Outside. Rain will water these' : `Outside. Rain is due ${selectedName}`}
                action={<Tag label="Skip" icon={<WeatherIcon kind="rain" size={16} />} />}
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
              <Pill label="See them" tone="white" onPress={() => showPlantNow()} trailingArrow />
            </View>
          </GradientBox>
        </View>
      )}
    </ScrollView>
  );
}

/** Sowing jobs from the Planner for this week, and seeds to buy before they're due. */
function PlanTasks() {
  const { plans, spaces, markSown } = usePlanner();
  const { hiddenIds } = useHiddenCrops();
  const { frostLatitude } = usePlace();
  const today = todayISO();
  const shift = frostShift(frostLatitude);
  const tasks = plans
    .filter((p) => !hiddenIds.has(p.seedId))
    .map((p) => {
      const seed = getSeed(p.seedId);
      return seed ? { p, seed, step: nextStep(p, seed, today, shift) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x && (x.step.when === 'now' || (x.step.when === 'soon' && x.p.seeds === 'buy')))
    .sort((a, b) => Number(a.step.when !== 'now') - Number(b.step.when !== 'now'))
    .slice(0, 4);
  if (tasks.length === 0) return null;
  return (
    <>
      <SectionHead title="From your plan" note="this week" />
      <View style={{ gap: spacing.sm + spacing.xxs }}>
        {tasks.map(({ p, seed, step }) => {
          const space = spaces.find((s) => s.id === p.spaceId);
          const variety = getVariety(seed, p.varietyId);
          const buyFirst = p.seeds === 'buy';
          const title = buyFirst ? `Buy ${seed.name.toLowerCase()} seeds` : `${step.verb.replace(', again', '')} ${seed.name.toLowerCase()}${step.verb.endsWith('again') ? ' again' : ''}`;
          const note = buyFirst
            ? `${step.verb} ${step.label.charAt(0).toLowerCase()}${step.label.slice(1)}`
            : [space?.name, variety?.name].filter(Boolean).join(' · ') || 'In your plan';
          return (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.sm + spacing.xxs }}>
              <View style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: cropTint(seed.id), alignItems: 'center', justifyContent: 'center' }}>
                <CropArt seedId={seed.id} size={48} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{title}</Text>
                <Text numberOfLines={1} style={{ fontSize: 13, color: fresh.muted }}>{note}</Text>
              </View>
              <Pressable
                onPress={() => (buyFirst ? router.push('/shopping') : markSown(p.id))}
                accessibilityRole="button"
                accessibilityLabel={buyFirst ? 'Open shopping list' : `Done: ${title}. Adds it to My garden`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, height: 38, paddingHorizontal: spacing.md, borderRadius: 19, backgroundColor: fresh.greenSoft, opacity: pressed ? 0.7 : 1 })}>
                {buyFirst ? (
                  <CartIcon color={fresh.greenDark} size={15} />
                ) : (
                  <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={fresh.greenDark} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="m5 12.5 4.5 4.5L19 7.5" />
                  </Svg>
                )}
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: fresh.greenDark }}>{buyFirst ? 'List' : 'Done'}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </>
  );
}

/** Asks once whether to turn on reminders. */
function RemindersCard() {
  const { ready, settings, permission, update } = useReminders();
  if (!ready || settings.asked || anyOn(settings) || permission === 'unavailable') return null;
  const turnOn = async () => {
    const ok = await update({ water: true, frost: true, sow: true, asked: true });
    if (ok) router.push('/reminders');
  };
  return (
    <GradientBox
      radial
      colors={[fresh.heroFrom, fresh.heroMid, fresh.heroTo]}
      style={{ marginTop: spacing.md, borderRadius: freshRadius.card, padding: spacing.lg + spacing.xxs }}>
      <View style={{ position: 'absolute', right: -6, top: 4, opacity: 0.25 }}>
        <Svg width={96} height={96} viewBox="0 0 24 24" fill="none" stroke={fresh.white} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </Svg>
      </View>
      <Text style={{ fontSize: 22, lineHeight: 26, fontFamily: freshFont.heading, color: fresh.white, maxWidth: 240 }}>
        Never miss a watering
      </Text>
      <Text style={{ fontSize: 13.5, lineHeight: 19, color: fresh.white, opacity: 0.9, marginTop: spacing.xs + spacing.xxs, maxWidth: 260 }}>
        {"Get a nudge when plants need water, when frost is on the way, and when it's time to sow. Rainy days are skipped for you."}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm + spacing.xxs, marginTop: spacing.md + spacing.xxs }}>
        <Pill label="Turn on reminders" tone="white" onPress={turnOn} />
        <Pressable
          onPress={() => update({ asked: true })}
          accessibilityRole="button"
          accessibilityLabel="Not now"
          style={{
            height: 38,
            paddingHorizontal: spacing.lg,
            borderRadius: freshRadius.pill,
            borderWidth: 1.5,
            borderColor: 'rgba(255,255,255,0.6)',
            justifyContent: 'center',
          }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: fresh.white }}>Not now</Text>
        </Pressable>
      </View>
    </GradientBox>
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

function Tag({ label, icon }: { label: string; icon: ReactNode }) {
  return (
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
      {icon}
      <Text style={{ fontSize: 13, fontWeight: '600', color: fresh.water }}>{label}</Text>
    </View>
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

const KIND_TEXT: Record<DayWeather['kind'], string> = {
  sun: 'Sunny',
  part: 'Sunny spells',
  cloud: 'Cloudy',
  fog: 'Foggy',
  rain: 'Rain',
  snow: 'Snow',
  storm: 'Thunderstorms',
};

/** The weather for the day picked in the week strip, and whether to water. */
function WeatherCard({
  forecast,
  placeName,
  day,
  today,
  summary,
}: {
  forecast: Forecast;
  placeName: string;
  day: string;
  today: string;
  summary?: string;
}) {
  const w = forecast.days.find((d) => d.date === day);
  const date = fromISO(day);
  const isToday = day === today;
  const kind = isToday ? forecast.now.kind : (w?.kind ?? 'cloud');
  const text = isToday ? forecast.now.text : w ? (w.text ?? KIND_TEXT[w.kind]) : 'No forecast yet';
  const low = isToday ? forecast.lowTonight : w?.min;
  const frost = low !== undefined && low <= FROST_AT_C;
  const label = isToday ? 'Today' : DAY_NAMES_LONG[date.getDay()];
  const t = (c: number) => showTemp(c, forecast.unit);
  return (
    <GradientBox
      colors={[fresh.skyFrom, fresh.skyMid, fresh.skyTo]}
      style={{ borderRadius: freshRadius.hero, paddingVertical: spacing.lg + spacing.xxs, paddingHorizontal: spacing.lg + spacing.xs }}>
      <View style={{ position: 'absolute', right: spacing.sm, top: spacing.xs }}>
        <WeatherIcon kind={kind} size={112} />
      </View>
      <Text style={{ fontSize: 12.5, fontWeight: '600', color: fresh.skyMuted, letterSpacing: 0.3, marginRight: 100 }}>
        {`${label} ${date.getDate()} ${MONTHS_LONG[date.getMonth()]} · ${placeName}`.toUpperCase()}
      </Text>
      <Text style={{ fontSize: 15, fontWeight: '600', color: fresh.skyInk, marginTop: spacing.xxs }}>{text}</Text>
      <Text style={{ fontSize: 58, fontFamily: freshFont.display, color: fresh.ink, lineHeight: 66 }}>
        {isToday ? t(forecast.now.temp) : w ? t(w.max) : '–'}°
      </Text>
      <Text style={{ fontSize: 13.5, color: fresh.skyMuted }}>
        {isToday
          ? w
            ? `High ${t(w.max)}°, low ${t(forecast.lowTonight)}° tonight`
            : `Low ${t(forecast.lowTonight)}° tonight`
          : w
            ? `High ${t(w.max)}°, low ${t(w.min)}°`
            : ''}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
        {w && (
          <WeatherChip
            icon={<Drop color={fresh.water} />}
            label={w.rainMm > 0 ? `${w.rainMm} mm rain` : 'No rain'}
            color={fresh.water}
          />
        )}
        {frost && (
          <WeatherChip
            icon={<WeatherIcon kind="frost" size={14} />}
            label={isToday ? 'Frost tonight' : 'Frost likely'}
            color={fresh.water}
          />
        )}
      </View>
      {summary && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            marginTop: spacing.md,
            backgroundColor: fresh.white,
            borderRadius: freshRadius.tile,
            paddingVertical: spacing.sm + spacing.xxs,
            paddingHorizontal: spacing.md,
          }}>
          <Drop color={fresh.water} size={16} />
          <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: fresh.ink }}>{summary}</Text>
        </View>
      )}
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

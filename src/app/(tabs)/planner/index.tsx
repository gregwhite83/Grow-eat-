import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlusIcon, RoundButton } from '@/components/garden-ui';
import { GradientBox } from '@/components/gradient';
import { Pill } from '@/components/pill';
import {
  barColors,
  BedIcon,
  CartIcon,
  FrostIcon,
  PlanCard,
  PlannerUndoBar,
  RepeatIcon,
  SectionHead,
  tagColors,
} from '@/components/planner-ui';
import { getSeed } from '@/data/seeds';
import { MONTHS, todayISO } from '@/lib/dates';
import {
  frostShift,
  lastFrostWeek,
  nextStep,
  NextStep,
  Plan,
  planMonths,
  thisYear,
  twelveMonths,
  warningsFor,
  weekLabel,
} from '@/lib/planner';
import { useHiddenCrops } from '@/store/hidden';
import { usePlace } from '@/store/place';
import { usePlanner } from '@/store/planner';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

type View_ = 'now' | 'next' | 'year';
const ORDER: Record<NextStep['when'], number> = { now: 0, soon: 1, later: 2, missed: 3, done: 4 };

/** Plan what to grow: this year, next year and the 12 months ahead. */
export default function PlannerScreen() {
  const insets = useSafeAreaInsets();
  const { plans, spaces, markSown, ready } = usePlanner();
  const { hiddenIds } = useHiddenCrops();
  const { place, frostLatitude, climate } = usePlace();
  const { show, added } = useLocalSearchParams<{ show?: string; added?: string }>();
  const [view, setView] = useState<View_>(show === 'next' ? 'next' : 'now');
  // After adding a crop, open the list it went on.
  const [lastAdded, setLastAdded] = useState(added);
  if (added !== lastAdded) {
    setLastAdded(added);
    if (show === 'next' || show === 'now') setView(show);
  }
  const today = todayISO();
  const year = thisYear(today);
  const shift = frostShift(frostLatitude);

  // Hidden crops stay out of the planner.
  const shown = plans.filter((p) => !hiddenIds.has(p.seedId) && getSeed(p.seedId));
  const withSteps = shown
    .map((p) => ({ p, step: nextStep(p, getSeed(p.seedId)!, today, shift) }))
    .sort((a, b) => ORDER[a.step.when] - ORDER[b.step.when] || (a.step.on ?? '').localeCompare(b.step.on ?? ''));
  const nowList = withSteps.filter((x) => x.p.year <= year);
  const nextList = withSteps.filter((x) => x.p.year === year + 1);
  const comingUp = withSteps.filter((x) => x.step.when === 'now' || x.step.when === 'soon').slice(0, 5);

  const spaceOf = (p: Plan) => spaces.find((s) => s.id === p.spaceId);
  const frostYear = Number(today.slice(5, 7)) > 5 ? year + 1 : year;

  const card = ({ p, step }: { p: Plan; step: NextStep }) => (
    <PlanCard key={p.id} plan={p} space={spaceOf(p)} step={step} warnings={warningsFor({ ...p, planId: p.id }, spaces, plans)} onSown={() => markSown(p.id)} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: fresh.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg + spacing.xs, paddingBottom: spacing.xxl * 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md + spacing.xxs }}>
          <Text accessibilityRole="header" style={{ fontSize: 34, lineHeight: 42, fontFamily: freshFont.heading, color: fresh.ink }}>
            Planner
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <RoundButton label="Shopping list" onPress={() => router.push('/shopping')}>
              <CartIcon />
            </RoundButton>
            <RoundButton label="Growing spaces" onPress={() => router.push('/spaces')}>
              <BedIcon />
            </RoundButton>
            <RoundButton label="Add a crop to the plan" onPress={() => router.push({ pathname: '/plan/pick', params: { year: String(view === 'next' ? year + 1 : year) } })}>
              <PlusIcon />
            </RoundButton>
          </View>
        </View>

        <Tabs value={view} onChange={setView} />

        {view === 'now' && (
          <>
            <GradientBox radial colors={[fresh.heroFrom, fresh.heroMid, fresh.heroTo]} style={{ borderRadius: freshRadius.hero, padding: spacing.lg, marginTop: spacing.md + spacing.xxs }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
                <Text style={{ fontFamily: freshFont.heading, fontSize: 21, color: fresh.white }}>Coming up</Text>
                {climate.datesFit && (
                <Pressable
                  onPress={() => router.push('/location')}
                  accessibilityRole="button"
                  accessibilityLabel={`Last frost around ${weekLabel(frostYear, lastFrostWeek(frostLatitude))}${place ? ` near ${place.name}` : ''}. Change location`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 11, paddingHorizontal: spacing.sm, paddingVertical: 4 }}>
                  <FrostIcon />
                  <Text style={{ fontSize: 12, color: fresh.white, fontWeight: '600' }}>
                    Last frost ~{weekLabel(frostYear, lastFrostWeek(frostLatitude))}
                  </Text>
                </Pressable>
                )}
              </View>
              {!climate.datesFit && (
                <Pressable onPress={() => router.push('/climate')} accessibilityRole="button" accessibilityHint="Opens your climate">
                  <Text style={{ fontSize: 13.5, lineHeight: 19, color: fresh.white, opacity: 0.92, marginTop: spacing.xs }}>
                    {`Sowing dates are for the UK and Ireland for now, so they may not suit ${climate.region ? `a ${climate.region.name.toLowerCase().replace(' (southern)', '')} climate` : 'your area'}. Dates for more climates are coming.`}
                  </Text>
                </Pressable>
              )}
              {comingUp.length === 0 ? (
                <Text style={{ fontSize: 14, lineHeight: 20, color: fresh.white, opacity: 0.88, marginTop: spacing.sm }}>
                  {ready && shown.length === 0
                    ? 'Add what you want to grow and your sowing jobs show up here.'
                    : 'Nothing to sow in the next 8 weeks.'}
                </Text>
              ) : (
                comingUp.map(({ p, step }) => {
                  const seed = getSeed(p.seedId)!;
                  const space = spaceOf(p);
                  return (
                    <View key={p.id} style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm + spacing.xxs, alignItems: 'baseline' }}>
                      <Text style={{ width: 82, fontSize: 12, fontWeight: '700', color: fresh.white, opacity: 0.82 }}>{step.label}</Text>
                      <Text style={{ flex: 1, fontSize: 14.5, lineHeight: 20, color: fresh.white }}>
                        {`${step.verb.replace(', again', '')} ${seed.name.toLowerCase()}${step.verb.endsWith('again') ? ' again' : ''}${space ? ` in ${space.name}` : ''}${p.seeds === 'buy' ? ' (buy seeds)' : ''}`}
                      </Text>
                    </View>
                  );
                })
              )}
              {ready && shown.length === 0 && (
                <View style={{ flexDirection: 'row', marginTop: spacing.md }}>
                  <Pill label="Add a crop" tone="white" onPress={() => router.push({ pathname: '/plan/pick', params: { year: String(year) } })} />
                </View>
              )}
            </GradientBox>
            <SectionHead title={`Grow now, ${year}`} note={nowList.length ? `${nowList.length} ${nowList.length === 1 ? 'crop' : 'crops'}` : undefined} />
            {nowList.length === 0 ? (
              <Empty text={`Nothing planned for the rest of ${year}. Tap + to add a crop, or plan ahead in Next year.`} />
            ) : (
              <View style={{ gap: spacing.md - spacing.xxs }}>{nowList.map(card)}</View>
            )}
          </>
        )}

        {view === 'next' && (
          <>
            <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center', backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.md + spacing.xxs, marginTop: spacing.md + spacing.xxs }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                <RepeatIcon color={fresh.greenDark} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: fresh.ink }}>{year + 1} growing year</Text>
                <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted }}>
                  On 1 January this becomes Grow now. Crops you grow again from My garden land here.
                </Text>
              </View>
            </View>
            <SectionHead title={`Next year, ${year + 1}`} note={nextList.length ? `${nextList.length} ${nextList.length === 1 ? 'crop' : 'crops'}` : undefined} />
            {nextList.length === 0 ? (
              <Empty text="Nothing planned for next year yet. Tap + to add a crop." />
            ) : (
              <View style={{ gap: spacing.md - spacing.xxs }}>{nextList.map(card)}</View>
            )}
          </>
        )}

        {view === 'year' && <YearView plans={shown} shift={shift} today={today} />}
      </ScrollView>
      <PlannerUndoBar />
    </View>
  );
}

function Tabs({ value, onChange }: { value: View_; onChange: (v: View_) => void }) {
  const opts: { v: View_; label: string }[] = [
    { v: 'now', label: 'Grow now' },
    { v: 'next', label: 'Next year' },
    { v: 'year', label: '12 months' },
  ];
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: fresh.card, borderRadius: freshRadius.pill, padding: spacing.xs, gap: spacing.xs }}>
      {opts.map((o) => {
        const on = o.v === value;
        return (
          <Pressable
            key={o.v}
            onPress={() => onChange(o.v)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 40, borderRadius: freshRadius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? fresh.green : 'transparent' }}>
            <Text style={{ fontSize: 14.5, fontWeight: '600', color: on ? fresh.white : fresh.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <View style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.lg }}>
      <Text style={{ fontSize: 14.5, lineHeight: 20, color: fresh.muted }}>{text}</Text>
    </View>
  );
}

const LABEL_W = 96;

/** The next 12 months for every plan, grouped by space, with a line at each new year. */
function YearView({ plans, shift, today }: { plans: Plan[]; shift: number; today: string }) {
  const { spaces } = usePlanner();
  const slots = twelveMonths(today);
  const visible = plans.filter((p) => planMonths(p, getSeed(p.seedId)!, slots, shift).some((m) => m.sow || m.plant || m.harvest));
  const groups = [
    ...spaces.map((s) => ({ key: s.id, name: s.name, plans: visible.filter((p) => p.spaceId === s.id) })),
    { key: 'none', name: 'No space yet', plans: visible.filter((p) => !spaces.some((s) => s.id === p.spaceId)) },
  ].filter((g) => g.plans.length > 0);

  if (visible.length === 0) {
    return (
      <View style={{ marginTop: spacing.md + spacing.xxs }}>
        <Empty text="Add crops to Grow now or Next year to see the months ahead mapped out here." />
      </View>
    );
  }

  return (
    <View style={{ marginTop: spacing.md + spacing.xxs }}>
      <View style={{ flexDirection: 'row', marginLeft: LABEL_W + spacing.md, marginBottom: spacing.xs }}>
        {slots.map((s, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', borderLeftWidth: s.month === 1 && i > 0 ? 2 : 0, borderLeftColor: fresh.ink }}>
            <Text style={{ fontSize: 9.5, fontWeight: '700', color: s.month === 1 || i === 0 ? fresh.ink : 'transparent' }}>{String(s.year)}</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: fresh.muted }}>{MONTHS[s.month - 1][0]}</Text>
          </View>
        ))}
      </View>
      {groups.map((g) => (
        <View key={g.key} style={{ backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.md, marginBottom: spacing.sm + spacing.xxs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xs }}>
            <BedIcon color={tagColors.space.fg} size={15} />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: tagColors.space.fg }}>{g.name}</Text>
          </View>
          {g.plans.map((p) => {
            const seed = getSeed(p.seedId)!;
            const marks = planMonths(p, seed, slots, shift);
            const sowColor = p.start === 'outside' ? barColors.outside : p.start === 'greenhouse' ? barColors.greenhouse : barColors.indoors;
            return (
              <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 4 }}>
                <View style={{ width: LABEL_W, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 12.5, fontWeight: '600', color: fresh.ink }}>
                    {seed.emoji} {seed.name}
                  </Text>
                  {p.successionWeeks ? <RepeatIcon size={11} /> : null}
                </View>
                <View style={{ flex: 1, flexDirection: 'row', marginLeft: spacing.md }}>
                  {marks.map((m, i) => (
                    <View
                      key={i}
                      style={{ flex: 1, height: 24, gap: 2, paddingHorizontal: 1, borderLeftWidth: slots[i].month === 1 && i > 0 ? 2 : 0, borderLeftColor: fresh.ink }}>
                      <View style={{ flex: 1, borderRadius: 4, backgroundColor: m.sow ? sowColor : m.plant ? barColors.plant : 'transparent' }} />
                      <View style={{ flex: 1, borderRadius: 4, backgroundColor: m.harvest ? barColors.harvest : 'transparent' }} />
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, columnGap: spacing.md, marginTop: spacing.xs, marginHorizontal: spacing.xs }}>
        {(
          [
            [barColors.indoors, 'Sow indoors'],
            [barColors.greenhouse, 'Sow in greenhouse'],
            [barColors.outside, 'Sow outside'],
            [barColors.plant, 'Plant out'],
            [barColors.harvest, 'Harvest'],
          ] as const
        ).map(([c, t]) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 12, height: 8, borderRadius: 3, backgroundColor: c }} />
            <Text style={{ fontSize: 12, color: fresh.muted }}>{t}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <RepeatIcon />
          <Text style={{ fontSize: 12, color: fresh.muted }}>Succession planting</Text>
        </View>
      </View>
    </View>
  );
}

import { router } from 'expo-router';
import { ReactNode, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { BackIcon, CropTile, RoundButton, TickIcon } from '@/components/garden-ui';
import { getSeed, getVariety } from '@/data/seeds';
import { NextStep, Plan, Space, START_LABEL, Warning } from '@/lib/planner';
import { usePlanner } from '@/store/planner';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

// Colours for the planner's tags, matching the mockups.
export const tagColors = {
  space: { bg: '#eef1ff', fg: '#4651a3' },
  indoors: { bg: '#e3effa', fg: '#2f6fa8' },
  greenhouse: { bg: '#f3ecdf', fg: '#8a5a1c' },
  outside: { bg: '#e6f3ea', fg: '#1d7a4c' },
  repeat: { bg: '#f3eafc', fg: '#7445a6' },
  buy: { bg: '#fdeedd', fg: '#a8560c' },
  plain: { bg: '#f1f5f2', fg: '#4d5d53' },
} as const;

/** Month bar colours on the 12 month view. */
export const barColors = { indoors: '#2f80c9', greenhouse: '#c08a3e', outside: '#5fb37f', plant: '#178a57', harvest: '#e0a21b' } as const;

export const WARN_INK = '#a8560c';

export function BedIcon({ color = fresh.ink, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={7} width={18} height={10} rx={2} />
      <Path d="M8 7v10M16 7v10" />
    </Svg>
  );
}

export function CartIcon({ color = fresh.ink, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 4h2l2.5 11h10L20 8H6.5" />
      <Circle cx={9} cy={19} r={1.5} />
      <Circle cx={17} cy={19} r={1.5} />
    </Svg>
  );
}

export function RepeatIcon({ color = tagColors.repeat.fg, size = 12 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M17 2l3 3-3 3" />
      <Path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3" />
      <Path d="M20 13v2a4 4 0 0 1-4 4H4" />
    </Svg>
  );
}

export function WarnIcon({ color = WARN_INK, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3 2 20h20z" />
      <Path d="M12 10v4M12 17v.5" />
    </Svg>
  );
}

export function FrostIcon({ color = fresh.white, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10" />
    </Svg>
  );
}

export function Tag({ label, tone, icon }: { label: string; tone: keyof typeof tagColors; icon?: ReactNode }) {
  const c = tagColors[tone];
  return (
    <View style={{ height: 22, paddingHorizontal: spacing.sm - 1, borderRadius: 11, backgroundColor: c.bg, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon}
      <Text style={{ fontSize: 11.5, fontWeight: '600', color: c.fg }}>{label}</Text>
    </View>
  );
}

/** Round back button and a big heading, as on Settings. */
export function ScreenHeader({ title, right, fallback = '/planner' }: { title: string; right?: ReactNode; fallback?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm }}>
      <RoundButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.navigate(fallback as never))}>
        <BackIcon />
      </RoundButton>
      <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, fontFamily: freshFont.heading, fontSize: 30, lineHeight: 38, color: fresh.ink }}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: spacing.lg, marginBottom: spacing.md, gap: spacing.md }}>
      <Text style={{ fontSize: 20, fontFamily: freshFont.heading, color: fresh.ink }}>{title}</Text>
      {note ? <Text style={{ fontSize: 13, color: fresh.muted }}>{note}</Text> : null}
    </View>
  );
}

export const openPlan = (plan: Plan) => router.push({ pathname: '/plan/add', params: { plan: plan.id } });

/** One crop in the plan: where, how it starts, succession, seeds, warnings and a Sown it button. */
export function PlanCard({
  plan,
  space,
  step,
  warnings,
  onSown,
}: {
  plan: Plan;
  space?: Space;
  step: NextStep;
  warnings: Warning[];
  onSown?: () => void;
}) {
  const seed = getSeed(plan.seedId);
  if (!seed) return null;
  const variety = getVariety(seed, plan.varietyId);
  const sownCount = plan.sowings.length;
  const when =
    step.when === 'done'
      ? sownCount > 1
        ? `Sown ${sownCount} times`
        : step.label
      : step.when === 'missed'
        ? step.label
        : `${step.verb} · ${step.label.charAt(0).toLowerCase()}${step.label.slice(1)}`;
  const canSow = !!onSown && (step.when === 'now' || step.when === 'soon');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: fresh.card, borderRadius: freshRadius.card, padding: spacing.sm + spacing.xxs, opacity: step.when === 'done' ? 0.65 : 1 }}>
      <Pressable
        onPress={() => openPlan(plan)}
        accessibilityRole="button"
        accessibilityLabel={`${seed.name}${variety ? `, ${variety.name}` : ''}. ${when}. Edit`}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, opacity: pressed ? 0.75 : 1 })}>
        <CropTile seedId={seed.id} size={62} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{seed.name}</Text>
          <Text numberOfLines={1} style={{ fontSize: 13, color: step.when === 'missed' ? WARN_INK : fresh.muted }}>
            {[variety?.name, when].filter(Boolean).join(' · ')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: spacing.xs + spacing.xxs }}>
            {space ? <Tag tone="space" label={space.name} icon={<BedIcon color={tagColors.space.fg} size={12} />} /> : null}
            <Tag tone={plan.start} label={START_LABEL[plan.start]} />
            {plan.successionWeeks ? <Tag tone="repeat" label={`Every ${plan.successionWeeks} wks`} icon={<RepeatIcon />} /> : null}
            {step.when !== 'done' ? (
              plan.seeds === 'buy' ? (
                <Tag tone="buy" label="Buy seeds" icon={<CartIcon color={tagColors.buy.fg} size={12} />} />
              ) : (
                <Tag tone="plain" label="Have seeds" />
              )
            ) : null}
          </View>
          {warnings.map((w) => (
            <View key={w.kind} style={{ flexDirection: 'row', gap: 5, alignItems: 'flex-start', marginTop: spacing.xs + 1 }}>
              <WarnIcon size={14} />
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: WARN_INK }}>{w.short}</Text>
            </View>
          ))}
        </View>
      </Pressable>
      {canSow ? (
        <Pressable
          onPress={onSown}
          accessibilityRole="button"
          accessibilityLabel={`${seed.name}: ${step.verb.startsWith('Plant') ? 'planted' : 'sown'} it. Adds it to My garden`}
          style={({ pressed }) => ({
            width: 62,
            height: 62,
            borderRadius: 16,
            backgroundColor: step.when === 'now' ? fresh.green : fresh.greenSoft,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            opacity: pressed ? 0.75 : 1,
          })}>
          <TickIcon color={step.when === 'now' ? fresh.white : fresh.greenDark} size={17} />
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: step.when === 'now' ? fresh.white : fresh.greenDark }}>
            {step.verb.startsWith('Plant') ? 'Planted' : 'Sown it'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const SHOW_FOR_MS = 6000;

/** "Kale removed · Undo", for a few seconds after removing a plan or a space. */
export function PlannerUndoBar({ bottom }: { bottom?: number }) {
  const insets = useSafeAreaInsets();
  const { undo, runUndo, dismissUndo } = usePlanner();
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(dismissUndo, SHOW_FOR_MS);
    return () => clearTimeout(t);
  }, [undo, dismissUndo]);
  if (!undo) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: spacing.md + spacing.xxs, right: spacing.md + spacing.xxs, bottom: bottom ?? insets.bottom + spacing.lg }}>
      <View
        accessibilityLiveRegion="polite"
        style={{
          height: 52,
          borderRadius: 16,
          backgroundColor: '#1d2e24',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: spacing.lg + spacing.xxs,
          paddingRight: spacing.xs,
          elevation: 6,
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
        }}>
        <Text style={{ fontSize: 14.5, color: '#fff', flex: 1 }} numberOfLines={1}>{undo.label}</Text>
        <Pressable onPress={runUndo} accessibilityRole="button" accessibilityLabel="Undo" hitSlop={8} style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xxs }}>
          <Text style={{ fontSize: 14.5, fontWeight: '700', color: '#9be3b9' }}>Undo</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** A choice chip, used for spaces and seasons. */
export function Choice({ label, on, warn, onPress }: { label: string; on: boolean; warn?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={warn ? `${label}, has a warning` : label}
      style={({ pressed }) => ({
        height: 38,
        paddingHorizontal: spacing.md + spacing.xxs,
        borderRadius: freshRadius.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: on ? fresh.green : warn ? tagColors.buy.bg : '#f1f5f2',
        opacity: pressed ? 0.75 : 1,
      })}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: on ? fresh.white : warn ? WARN_INK : fresh.ink }}>{label}</Text>
      {warn ? <WarnIcon color={on ? fresh.white : WARN_INK} size={13} /> : null}
    </Pressable>
  );
}

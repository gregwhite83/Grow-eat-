import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BasketIcon, ChevronIcon, CropTile, PlusIcon } from '@/components/garden-ui';
import { getSeed, getVariety } from '@/data/seeds';
import { Planting } from '@/lib/growing';
import { readyInLabel, replacementsFor, sowAgainMonths, suggestionWhen } from '@/lib/whats-next';
import { useGarden } from '@/store/garden';
import { useHiddenCrops } from '@/store/hidden';
import { useNextYear } from '@/store/next-year';
import { fresh, freshFont, freshRadius, spacing } from '@/theme';

/**
 * Bottom sheet from a plant's Pick or Harvest button.
 * First: harvest some (it keeps growing) or harvest all.
 * Harvest all: sow something in its place, grow it again next year, remove it.
 */
export function HarvestSheet({
  planting,
  onClose,
  onRemoved,
}: {
  /** The plant to harvest. Null hides the sheet. */
  planting: Planting | null;
  onClose: () => void;
  /** Called after the plant leaves the garden (the plant page goes back). */
  onRemoved?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { markPicked, removePlanting } = useGarden();
  const nextYear = useNextYear();
  const { hiddenIds } = useHiddenCrops();
  const [step, setStep] = useState<'choose' | 'all'>('choose');
  const [again, setAgain] = useState(true);

  // Start at the first step each time the sheet opens.
  const openId = planting?.id ?? null;
  const [lastOpenId, setLastOpenId] = useState<string | null>(null);
  if (openId !== lastOpenId) {
    setLastOpenId(openId);
    setStep('choose');
    setAgain(true);
  }

  const seed = planting ? getSeed(planting.seedId) : undefined;
  const variety = planting && seed ? getVariety(seed, planting.varietyId) : undefined;
  const indoors = planting?.setting === 'indoors';
  const suggestions = planting && seed ? replacementsFor(planting, seed, undefined, undefined, hiddenIds) : [];
  const spot = planting ? `${planting.location === 'pot' ? 'pot' : 'bed'}` : '';

  const finish = (then?: () => void) => {
    if (!planting || !seed) return;
    if (again) {
      nextYear.add({
        seedId: seed.id,
        varietyId: planting.varietyId,
        setting: planting.setting ?? 'outside',
        location: planting.location,
      });
    }
    removePlanting(planting.id);
    onClose();
    onRemoved?.();
    then?.();
  };

  return (
    <Modal visible={!!planting} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: fresh.scrim }}
        />
        {planting && seed ? (
          <View
            style={{
              backgroundColor: fresh.card,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingTop: spacing.sm + spacing.xxs,
              paddingHorizontal: spacing.lg + spacing.xs,
              paddingBottom: insets.bottom + spacing.lg,
              maxHeight: '90%',
            }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#cfd8d2', alignSelf: 'center', marginBottom: spacing.md }} />
            {step === 'choose' ? (
              <>
                <Text style={{ fontFamily: freshFont.heading, fontSize: 24, color: fresh.ink }}>Harvest {seed.name.toLowerCase()}</Text>
                <Text style={{ fontSize: 14, color: fresh.muted, marginTop: spacing.xxs }}>
                  {[variety?.name, indoors ? 'indoors' : 'outside', planting.location === 'pot' ? 'in a pot' : 'in the ground']
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <Option
                  icon={<CropTile seedId={seed.id} size={48} />}
                  title="Harvest some"
                  detail="Pick what you need. It keeps growing and stays in your garden."
                  onPress={() => {
                    markPicked(planting.id);
                    onClose();
                  }}
                />
                <Option
                  highlight
                  icon={
                    <View style={{ width: 48, height: 48, borderRadius: 13, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                      <BasketIcon color={fresh.greenDark} size={26} />
                    </View>
                  }
                  title="Harvest all"
                  detail={`It's finished. Clear the ${spot} and choose what's next.`}
                  onPress={() => setStep('all')}
                />
                <TextButton label="Cancel" onPress={onClose} />
              </>
            ) : (
              <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                <Text style={{ fontFamily: freshFont.heading, fontSize: 24, color: fresh.ink }}>All harvested</Text>
                <Text style={{ fontSize: 14, color: fresh.muted, marginTop: spacing.xxs }}>{`Your ${spot} is free. What's next?`}</Text>

                <Label>{`Sow in its place · good for ${indoors ? 'indoors' : 'outside'}${suggestions[0]?.monthsAway === 0 ? ' now' : ' next'}`}</Label>
                {suggestions.map((sug, i) => {
                  const { seed: s, action } = sug;
                  return (
                  <View
                    key={s.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      paddingVertical: spacing.sm + spacing.xxs,
                      borderTopWidth: i === 0 ? 0 : 1,
                      borderTopColor: fresh.line,
                    }}>
                    <CropTile seedId={s.id} size={46} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>{s.name}</Text>
                      <Text style={{ fontSize: 13, color: fresh.muted }}>{`${suggestionWhen(sug)} · ${readyInLabel(s)}`}</Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        // Not the season yet: just show the crop, and leave the plant where it is.
                        if (sug.monthsAway > 0) {
                          onClose();
                          router.push({ pathname: '/seed/[id]', params: { id: s.id } });
                          return;
                        }
                        finish(() =>
                          router.push({
                            pathname: '/seed/[id]/add',
                            params: { id: s.id, setting: planting.setting ?? 'outside', location: planting.location },
                          }),
                        );
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={sug.monthsAway > 0 ? `See ${s.name}` : `Sow ${s.name} in its place`}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: spacing.xs,
                        height: 36,
                        paddingHorizontal: spacing.md,
                        borderRadius: freshRadius.pill,
                        backgroundColor: fresh.greenSoft,
                        opacity: pressed ? 0.7 : 1,
                      })}>
                      {sug.monthsAway === 0 && <PlusIcon color={fresh.greenDark} size={15} />}
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: fresh.greenDark }}>
                        {sug.monthsAway > 0 ? 'See' : action === 'plant' ? 'Plant' : 'Sow'}
                      </Text>
                    </Pressable>
                  </View>
                  );
                })}

                <Label>Next year</Label>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    borderWidth: 1.5,
                    borderColor: fresh.line,
                    borderRadius: 20,
                    padding: spacing.md + spacing.xxs,
                  }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.ink }}>Grow it again next year</Text>
                    <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted, marginTop: 2 }}>
                      {`Adds ${variety ? variety.name : seed.name} to next year in the Planner. Sow ${sowAgainMonths(seed, indoors)}.`}
                    </Text>
                  </View>
                  <Switch
                    value={again}
                    onValueChange={setAgain}
                    accessibilityLabel="Grow it again next year"
                    trackColor={{ false: '#c9d4cd', true: fresh.green }}
                    thumbColor={fresh.white}
                    ios_backgroundColor="#c9d4cd"
                  />
                </View>

                <Pressable
                  onPress={() => finish()}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    height: 52,
                    borderRadius: 26,
                    backgroundColor: fresh.green,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: spacing.lg + spacing.xxs,
                    opacity: pressed ? 0.8 : 1,
                  })}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.white }}>Remove from my garden</Text>
                </Pressable>
                <TextButton
                  label="Keep it for now"
                  onPress={() => {
                    markPicked(planting.id);
                    onClose();
                  }}
                />
              </ScrollView>
            )}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={{ fontSize: 13.5, fontWeight: '600', color: fresh.muted, marginTop: spacing.lg, marginBottom: spacing.sm }}>{children}</Text>;
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', marginTop: spacing.lg, padding: spacing.xs }}>
      <Text style={{ fontSize: 15, fontWeight: '600', color: fresh.muted }}>{label}</Text>
    </Pressable>
  );
}

function Option({
  icon,
  title,
  detail,
  onPress,
  highlight,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  onPress: () => void;
  highlight?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md + spacing.xxs,
        borderWidth: 1.5,
        borderColor: highlight ? fresh.green : fresh.line,
        backgroundColor: highlight ? '#f5fbf7' : fresh.card,
        borderRadius: 20,
        padding: spacing.md + spacing.xxs,
        marginTop: spacing.md,
        opacity: pressed ? 0.75 : 1,
      })}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{title}</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 19, color: fresh.muted, marginTop: 2 }}>{detail}</Text>
      </View>
      <ChevronIcon />
    </Pressable>
  );
}

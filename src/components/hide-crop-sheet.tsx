import { ReactNode, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { CropTile, PlusIcon, TickIcon } from '@/components/garden-ui';
import { Seed } from '@/data/seeds';
import { useHiddenCrops } from '@/store/hidden';
import { fresh, freshFont, spacing } from '@/theme';

const RED = '#c0392b';
const RED_SOFT = '#fbe6e3';

/** An eye with a line through it: "hidden". */
export function HiddenIcon({ color = fresh.greenDark, size = 19 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 3l18 18" />
      <Path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.2 6.6C3.8 8.3 2.5 12 2.5 12S6 19 12 19a9.5 9.5 0 0 0 4.4-1.1" />
      <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Svg>
  );
}

/** Three dots, for the "more" button on a crop page. */
export function MoreIcon({ color = fresh.ink }: { color?: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill={color}>
      <Circle cx={5} cy={12} r={2} />
      <Circle cx={12} cy={12} r={2} />
      <Circle cx={19} cy={12} r={2} />
    </Svg>
  );
}

/**
 * The ⋯ sheet on a crop page: Add to my garden, or "Not for me, hide it", which
 * asks once and says where the crop will stop showing up. A custom sheet, not a
 * native menu (native dropdowns froze Android in Expo Go).
 */
export function HideCropSheet({
  seed,
  visible,
  onClose,
  onAdd,
  onHidden,
}: {
  seed: Seed;
  visible: boolean;
  onClose: () => void;
  onAdd: () => void;
  onHidden: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { hide } = useHiddenCrops();
  const [step, setStep] = useState<'menu' | 'confirm'>('menu');
  // Always open on the menu next time.
  const close = () => {
    setStep('menu');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: fresh.scrim }}
        />
        <View
          style={{
            backgroundColor: fresh.card,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingTop: spacing.sm + spacing.xxs,
            paddingHorizontal: spacing.lg + spacing.xs,
            paddingBottom: insets.bottom + spacing.lg,
          }}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#cfd8d2', alignSelf: 'center', marginBottom: spacing.md }} />
          {step === 'menu' ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: fresh.line }}>
                <CropTile seedId={seed.id} size={48} />
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.ink }}>{seed.name}</Text>
                  <Text style={{ fontSize: 13, color: fresh.muted }}>{CATEGORY[seed.category]}</Text>
                </View>
              </View>
              <MenuRow icon={<PlusIcon color={fresh.greenDark} size={19} />} title="Add to my garden" onPress={onAdd} />
              <MenuRow
                icon={<HiddenIcon color={RED} />}
                tint={RED_SOFT}
                title="Not for me, hide it"
                titleColor={RED}
                detail={`You won't see ${seed.name.toLowerCase()} suggested anywhere`}
                onPress={() => setStep('confirm')}
                divider
              />
            </>
          ) : (
            <>
              <Text style={{ fontFamily: freshFont.heading, fontSize: 24, color: fresh.ink }}>{`Hide ${seed.name.toLowerCase()}?`}</Text>
              <Text style={{ fontSize: 14, color: '#3e4d44', marginTop: spacing.sm }}>{`${seed.name} will be taken out of:`}</Text>
              <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                {['The seed library and search', '"Good to start now" suggestions', 'Sowing reminders', '"Good companions" on other crops'].map((t) => (
                  <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xxs }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: fresh.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                      <TickIcon color={fresh.greenDark} size={14} />
                    </View>
                    <Text style={{ fontSize: 14.5, color: fresh.ink }}>{t}</Text>
                  </View>
                ))}
              </View>
              <Text style={{ fontSize: 13, lineHeight: 18, color: fresh.muted, marginTop: spacing.md }}>
                {`It still shows under "Keep apart", so you know not to plant it nearby. Bring it back any time in Settings.`}
              </Text>
              <Pressable
                onPress={() => {
                  hide(seed.id);
                  setStep('menu');
                  onHidden();
                }}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: RED,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: spacing.lg,
                  opacity: pressed ? 0.8 : 1,
                })}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: fresh.white }}>{`Hide ${seed.name.toLowerCase()}`}</Text>
              </Pressable>
              <Pressable onPress={close} accessibilityRole="button" style={{ height: 48, alignItems: 'center', justifyContent: 'center', marginTop: spacing.xs }}>
                <Text style={{ fontSize: 15.5, fontWeight: '600', color: fresh.greenDark }}>Cancel</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const CATEGORY = { veg: 'Vegetable', fruit: 'Fruit', herb: 'Herb' } as const;

function MenuRow({
  icon,
  tint = fresh.greenSoft,
  title,
  titleColor = fresh.ink,
  detail,
  onPress,
  divider,
}: {
  icon: ReactNode;
  tint?: string;
  title: string;
  titleColor?: string;
  detail?: string;
  onPress: () => void;
  divider?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md + spacing.xxs,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: fresh.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15.5, fontWeight: '600', color: titleColor }}>{title}</Text>
        {detail ? <Text style={{ fontSize: 13, color: fresh.muted, marginTop: 1 }}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

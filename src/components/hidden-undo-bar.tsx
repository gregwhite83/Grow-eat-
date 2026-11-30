import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getSeed } from '@/data/seeds';
import { useHiddenCrops } from '@/store/hidden';
import { spacing } from '@/theme';

const SHOW_FOR_MS = 6000;

/** "Fennel hidden · Undo", for a few seconds after you hide a crop. Sits above the tab bar. */
export function HiddenUndoBar() {
  const insets = useSafeAreaInsets();
  const { justHidden, show, dismissUndo } = useHiddenCrops();

  useEffect(() => {
    if (!justHidden) return;
    const t = setTimeout(dismissUndo, SHOW_FOR_MS);
    return () => clearTimeout(t);
  }, [justHidden, dismissUndo]);

  const seed = justHidden ? getSeed(justHidden) : undefined;
  if (!justHidden || !seed) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: spacing.md + spacing.xxs, right: spacing.md + spacing.xxs, bottom: insets.bottom + 96 }}>
      <View
        accessibilityLiveRegion="polite"
        style={{
          height: 52,
          borderRadius: 16,
          backgroundColor: '#1d2e24',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: spacing.lg + spacing.xxs,
          paddingRight: spacing.xs,
          elevation: 6,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        }}>
        <Text style={{ fontSize: 14.5, color: '#fff', flex: 1 }} numberOfLines={1}>{`${seed.name} hidden`}</Text>
        <Pressable onPress={() => show(seed.id)} accessibilityRole="button" accessibilityLabel={`Undo, show ${seed.name} again`} hitSlop={8} style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xxs }}>
          <Text style={{ fontSize: 14.5, fontWeight: '700', color: '#9be3b9' }}>Undo</Text>
        </Pressable>
      </View>
    </View>
  );
}

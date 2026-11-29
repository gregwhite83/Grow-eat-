import { Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { CROP_ART } from '@/data/crop-art';
import { getSeed } from '@/data/seeds';

/** A crop's drawing, or its emoji when it has no drawing yet. */
export function CropArt({ seedId, size }: { seedId: string; size: number }) {
  const xml = CROP_ART[seedId];
  if (xml) return <SvgXml xml={xml} width={size} height={size} />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.6 }}>{getSeed(seedId)?.emoji ?? '🌱'}</Text>
    </View>
  );
}

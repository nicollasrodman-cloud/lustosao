import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LazyImage } from './LazyImage';

// The frame takes the photo's own shape, so the whole photo shows: nothing cut off, no side bars.
// maxHeight keeps tall (portrait) photos from getting huge: the frame narrows instead of cropping.
const ratios = new Map<string, number>();

export function FitImage({ uri, style, accessibilityLabel, lazy, maxHeight }: { uri: string; style?: StyleProp<ViewStyle>; accessibilityLabel?: string; lazy?: boolean; maxHeight?: number }) {
  const [ratio, setRatio] = useState<number>(() => ratios.get(uri) ?? 4 / 3);
  useEffect(() => {
    if (ratios.has(uri)) { setRatio(ratios.get(uri)!); return; }
    let alive = true;
    Image.getSize(uri, (w, h) => { if (!w || !h) return; ratios.set(uri, w / h); if (alive) setRatio(w / h); }, () => {});
    return () => { alive = false; };
  }, [uri]);
  const Img = lazy ? LazyImage : Image;
  return <View style={[{ width: '100%', aspectRatio: ratio, overflow: 'hidden' }, style, maxHeight ? { maxWidth: Math.round(maxHeight * ratio), alignSelf: 'center' } : null]}>
    <Img source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} accessibilityLabel={accessibilityLabel} />
  </View>;
}

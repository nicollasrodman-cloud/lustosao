import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LazyImage } from './LazyImage';

// Shows the whole photo (nothing cut off), with a soft blurred copy filling the empty edges.
export function FitImage({ uri, style, accessibilityLabel, lazy }: { uri: string; style?: StyleProp<ViewStyle>; accessibilityLabel?: string; lazy?: boolean }) {
  const Img = lazy ? LazyImage : Image;
  return <View style={[{ overflow: 'hidden', backgroundColor: '#1A1A1A' }, style]}>
    <Image source={{ uri }} resizeMode="cover" blurRadius={18} style={[StyleSheet.absoluteFill, { opacity: 0.55, transform: [{ scale: 1.15 }] }]} aria-hidden />
    <Img source={{ uri }} resizeMode="contain" style={StyleSheet.absoluteFill} accessibilityLabel={accessibilityLabel} />
  </View>;
}

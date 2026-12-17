import React from 'react';
import { Image, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LazyImage } from './LazyImage';

// Every vehicle photo sits in the same 4:3 frame, lying down or standing up.
// Standing (portrait) photos are framed a bit below the middle, where the car usually is,
// so mostly sky is trimmed and the car stays whole.
const RATIO = 4 / 3;

export function FitImage({ uri, style, accessibilityLabel, lazy, maxHeight }: { uri: string; style?: StyleProp<ViewStyle>; accessibilityLabel?: string; lazy?: boolean; maxHeight?: number }) {
  const frame = [{ width: '100%', aspectRatio: RATIO, overflow: 'hidden' } as ViewStyle, style, maxHeight ? { maxWidth: Math.round(maxHeight * RATIO), alignSelf: 'center' as const } : null];
  if (Platform.OS === 'web') {
    return <View style={frame}>
      {React.createElement('img', { src: uri, alt: accessibilityLabel || '', loading: lazy ? 'lazy' : 'eager', decoding: 'async', draggable: false,
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 85%' } })}
    </View>;
  }
  const Img = lazy ? LazyImage : Image;
  return <View style={frame}><Img source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} accessibilityLabel={accessibilityLabel} /></View>;
}

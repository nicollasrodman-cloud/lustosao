import React from 'react';
import { Image, ImageProps, Platform } from 'react-native';

export function LazyImage(props: ImageProps) {
  if (Platform.OS === 'web') {
    return <Image {...props} {...({ loading: 'lazy', decoding: 'async' } as any)} />;
  }
  return <Image {...props} />;
}

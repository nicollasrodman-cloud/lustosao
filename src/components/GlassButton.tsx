import React from 'react';
import { Text, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { AnimatedPressable } from './AnimatedPressable';
import { motion } from '../web/motion';

export type ButtonVariant = 'primary' | 'secondary' | 'dark';
export const buttonShape: ViewStyle = {
  minHeight: 44, borderRadius: 8, borderWidth: 1, paddingHorizontal: 20,
  flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
};

type Props = {
  children: React.ReactNode; onPress: () => void; variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string; compact?: boolean;
};

export function GlassButton({ children, onPress, variant = 'primary', style, textStyle, accessibilityLabel, compact }: Props) {
  const primary = variant === 'primary';
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
    {...motion({ magnetic: true, ripple: primary ? 'dark' : 'light' })}
    style={[buttonShape, { minHeight: compact ? 44 : 48, backgroundColor: primary ? '#FFC107' : '#20201E', borderColor: primary ? '#FFC107' : '#777772' }, style]}>
    <Text style={[{ fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 15, fontWeight: '700', textAlign: 'center' }, textStyle, { color: primary ? '#10100F' : '#fff' }]}>{children}</Text>
  </AnimatedPressable>;
}

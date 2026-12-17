import React, { useEffect, useRef } from 'react';
import { buttonShape } from './GlassButton';
import { StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AnimatedPressable } from './AnimatedPressable';

type Props = {
  onPress: () => void;
  accessibilityLabel: string;
  small?: boolean;
  plain?: boolean;
};

/** Shared dark pill back button for all Lustosão business pages. */
export function BackButton({ onPress, accessibilityLabel, small = false, plain = false }: Props) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const navigate = () => {
    if (timer.current) return;
    if (reduceMotion) { onPress(); return; }
    pressed.value = withTiming(1, { duration: 140 });
    timer.current = setTimeout(() => { timer.current = null; pressed.value = 0; onPress(); }, 155);
  };
  const arrowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -6 * pressed.value }] }));
  return (
    <AnimatedPressable onPress={navigate} accessibilityRole="button" accessibilityLabel={accessibilityLabel} pressDepth={0.02} hitSlop={small ? 4 : undefined}
      onPressIn={() => { if (!reduceMotion) pressed.value = withTiming(1, { duration: 110 }); }}
      onPressOut={() => { if (!reduceMotion) pressed.value = withTiming(0, { duration: 150 }); }}
      style={[buttonShape, styles.button, small && styles.buttonSmall, plain && styles.buttonPlain]}>
      <Animated.View style={arrowStyle}><Feather name="arrow-left" size={small ? 16 : 20} color="#FFFFFF" /></Animated.View>
      <Text style={[styles.label, small && styles.labelSmall]}>Voltar</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 18,  backgroundColor: '#262626', borderWidth: 1.5, borderColor: '#737373', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  buttonSmall: { minHeight: 44, paddingHorizontal: 12, gap: 6, borderWidth: 1 },
  // Text only: no box, no border (used on the vehicles site header).
  buttonPlain: { paddingHorizontal: 4, borderWidth: 0, backgroundColor: 'transparent', boxShadow: 'none' } as any,
  labelSmall: { fontSize: 13, lineHeight: 18 },
  label: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 22, fontWeight: '700' },
});

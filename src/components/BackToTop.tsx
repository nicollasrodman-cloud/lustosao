import React, { useEffect } from 'react';
import { Feather } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { AnimatedPressable } from './AnimatedPressable';
import { motion } from '../web/motion';

/** Floating "back to top" control. Big round target (Fitts) that pops in with a spring. */
export function BackToTop({ visible, onPress, right, bottom }: { visible: boolean; onPress: () => void; right: number; bottom: number }) {
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = reduceMotion ? (visible ? 1 : 0) : visible ? withSpring(1, { damping: 12, stiffness: 220 }) : withTiming(0, { duration: 180 });
  }, [reduceMotion, shown, visible]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value),
    transform: [{ translateY: (1 - shown.value) * 24 }, { scale: 0.6 + 0.4 * shown.value }],
  }));
  return (
    <Animated.View pointerEvents={visible ? 'auto' : 'none'} style={[{ position: 'absolute', zIndex: 30, right, bottom }, style]}>
      <AnimatedPressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Voltar ao topo" {...motion({ magnetic: true, ripple: 'light' })}
        style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(20,20,20,0.86)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
        <Feather name="arrow-up" size={22} color="#FFFFFF" />
      </AnimatedPressable>
    </Animated.View>
  );
}

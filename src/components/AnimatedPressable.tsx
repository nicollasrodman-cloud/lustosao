import React from 'react';
import { Pressable } from 'react-native';
import type { PressableProps, PressableStateCallbackType } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

const MotionPressable = Animated.createAnimatedComponent(Pressable);

type AnimatedPressableProps = PressableProps & { pressDepth?: number };

/** A shared press interaction for links and controls across Lustosão pages. */
export function AnimatedPressable({ style, onPressIn, onPressOut, pressDepth = 0.035, ...props }: AnimatedPressableProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * pressDepth }],
  }));

  const combinedStyle = typeof style === 'function'
    ? (state: PressableStateCallbackType) => [style(state), motionStyle]
    : [style, motionStyle];

  return (
    <MotionPressable
      {...props}
      style={combinedStyle}
      onPressIn={(event) => {
        onPressIn?.(event);
        if (!reduceMotion) pressed.value = withTiming(1, { duration: 90, easing: Easing.out(Easing.quad) });
      }}
      onPressOut={(event) => {
        onPressOut?.(event);
        if (!reduceMotion) pressed.value = withTiming(0, { duration: 140, easing: Easing.out(Easing.quad) });
      }}
    />
  );
}


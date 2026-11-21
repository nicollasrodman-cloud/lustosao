import React from 'react';
import { Pressable } from 'react-native';
import type { PressableProps, PressableStateCallbackType } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const MotionPressable = Animated.createAnimatedComponent(Pressable);

/** A shared press interaction for links and controls across Lustosão pages. */
export function AnimatedPressable({ style, onPressIn, onPressOut, ...props }: PressableProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.055 }],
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
        if (!reduceMotion) pressed.value = withSpring(1, { damping: 17, stiffness: 280 });
      }}
      onPressOut={(event) => {
        onPressOut?.(event);
        if (!reduceMotion) pressed.value = withSpring(0, { damping: 15, stiffness: 250 });
      }}
    />
  );
}

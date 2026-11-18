import React, { useState } from 'react';
import { Platform, Pressable, StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';
import { GlassView } from 'expo-glass-effect';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

export type ButtonVariant = 'primary' | 'secondary' | 'dark';

type Props = {
  children: React.ReactNode;
  onPress: () => void;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  compact?: boolean;
};

export function GlassButton({ children, onPress, variant = 'primary', style, textStyle, accessibilityLabel, compact }: Props) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  const ripple = useSharedValue(0);
  const [point, setPoint] = useState({ x: 40, y: 24 });
  const [size, setSize] = useState({ width: 180, height: 52 });

  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: lift.value }],
  }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: ripple.value === 0 ? 0 : 0.22 * (1 - ripple.value),
    transform: [{ scale: 0.3 + ripple.value * 2.4 }],
  }));

  const isPrimary = variant === 'primary';
  const isDark = variant === 'dark';
  const glassColor = isPrimary ? 'rgba(255, 193, 7, 0.24)' : isDark ? 'rgba(10, 10, 10, 0.56)' : 'rgba(255, 255, 255, 0.14)';
  const textColor = isPrimary ? '#0A0A0A' : '#FFFFFF';

  const background: ViewStyle = {
    minHeight: compact ? 44 : 52,
    paddingHorizontal: compact ? 18 : 24,
    borderRadius: 999,
    borderWidth: isPrimary ? 0 : 1,
    borderColor: isPrimary ? 'transparent' : 'rgba(255,255,255,0.35)',
    backgroundColor: glassColor,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  };
  const webBlur = Platform.OS === 'web'
    ? ({ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as any)
    : null;

  return (
    <Animated.View
      onLayout={(event) => setSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
      style={[{ borderRadius: 999, shadowColor: '#FFC107', shadowOpacity: isPrimary ? 0.24 : 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: isPrimary ? 6 : 1 }, motionStyle, style]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={(event) => {
          setPoint({ x: event.nativeEvent.locationX, y: event.nativeEvent.locationY });
          if (reduceMotion) return;
          scale.value = withSpring(0.95, { damping: 15, stiffness: 280 });
          lift.value = withTiming(0, { duration: 120 });
          ripple.value = 0;
          ripple.value = withTiming(1, { duration: 550 });
        }}
        onPressOut={() => {
          if (reduceMotion) return;
          scale.value = withSpring(1, { damping: 13, stiffness: 250 });
          lift.value = withSpring(0, { damping: 14, stiffness: 220 });
        }}
        onHoverIn={() => { if (!reduceMotion) lift.value = withSpring(-2, { damping: 14, stiffness: 220 }); }}
        onHoverOut={() => { if (!reduceMotion) lift.value = withSpring(0, { damping: 14, stiffness: 220 }); }}
        style={{ borderRadius: 999 }}
      >
        {Platform.OS === 'ios' ? (
          <GlassView glassEffectStyle="regular" tintColor={glassColor as any} style={[background, webBlur]}>
            <Text style={[{ color: textColor, fontWeight: '800', fontSize: 14, letterSpacing: 0.1 }, textStyle]}>{children}</Text>
          </GlassView>
        ) : (
          <View style={[background, webBlur]}>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: Math.max(size.width, size.height) * 1.7, height: Math.max(size.width, size.height) * 1.7, borderRadius: 999, left: point.x - Math.max(size.width, size.height) * 0.85, top: point.y - Math.max(size.width, size.height) * 0.85, backgroundColor: isPrimary ? '#FFFFFF' : '#FFC107' }, rippleStyle]} />
            <Text style={[{ color: textColor, fontWeight: '800', fontSize: 14, letterSpacing: 0.1 }, textStyle]}>{children}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

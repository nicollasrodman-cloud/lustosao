import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';

type Props = {
  onPress: () => void;
  accessibilityLabel: string;
};

/** Shared dark pill back button for all Lustosão business pages. */
export function BackButton({ onPress, accessibilityLabel }: Props) {
  return (
    <AnimatedPressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.button}>
      <Feather name="arrow-left" size={20} color="#FFFFFF" />
      <Text style={styles.label}>Voltar</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 18, borderRadius: 999, backgroundColor: '#262626', borderWidth: 1.5, borderColor: '#737373', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  label: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 22, fontWeight: '700' },
});

import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GlassButton } from './GlassButton';
import { LazyImage } from './LazyImage';

type Vehicle = {
  id: string; brand: string; brandLogo: string; model: string; year: string; km: string; price: string; type: string; image: string; alt: string;
};

export function VehicleCard({ vehicle, onInterest }: { vehicle: Vehicle; onInterest: (vehicle: Vehicle) => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.photoWrap}>
        <LazyImage source={{ uri: vehicle.image }} accessibilityLabel={vehicle.alt} style={styles.photo} resizeMode="cover" />
        <View style={styles.badge}><Text style={styles.badgeText}>EXEMPLO</Text></View>
        <View style={styles.typeBadge}><Text style={styles.typeText}>{vehicle.type}</Text></View>
      </View>
      <View style={styles.body}>
        <View style={styles.brandRow}><Text style={styles.brand}>{vehicle.brand}</Text><Image source={{ uri: vehicle.brandLogo }} style={styles.brandLogo} resizeMode="contain" accessibilityLabel={`Logo ${vehicle.brand}`} /></View>
        <Text style={styles.model}>{vehicle.model}</Text>
        <View style={styles.metaRow}>
          <View style={styles.meta}><Feather name="calendar" size={14} color="#6A6A6A" /><Text style={styles.metaText}>{vehicle.year}</Text></View>
          <View style={styles.meta}><Feather name="activity" size={14} color="#6A6A6A" /><Text style={styles.metaText}>{vehicle.km}</Text></View>
        </View>
        <View style={styles.priceRow}><Text style={styles.priceLabel}>A partir de</Text><Text style={styles.price}>{vehicle.price}</Text></View>
        <GlassButton compact onPress={() => onInterest(vehicle)} accessibilityLabel={`Tenho interesse no ${vehicle.model}`} style={styles.button}>
          Tenho interesse
        </GlassButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, overflow: 'hidden', flex: 1, minWidth: 260, maxWidth: 400 },
  photoWrap: { height: 220, backgroundColor: '#E5E5E5' },
  photo: { width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 14, left: 14, backgroundColor: '#FFC107', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { color: '#111111', fontFamily: 'Inter_900Black', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  typeBadge: { position: 'absolute', right: 14, bottom: 14, backgroundColor: 'rgba(10,10,10,0.76)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  typeText: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 11, fontWeight: '700' },
  body: { padding: 19 },
  brandRow: { minHeight: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandLogo: { width: 62, height: 28 },
  brand: { color: '#8A8A8A', fontFamily: 'Inter_800ExtraBold', fontSize: 11, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' },
  model: { color: '#111111', fontFamily: 'Inter_900Black', fontSize: 20, fontWeight: '900', marginTop: 3 },
  metaRow: { flexDirection: 'row', gap: 14, flexWrap: 'wrap', marginTop: 13 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { color: '#555555', fontFamily: 'Inter_400Regular', fontSize: 12 },
  priceRow: { gap: 3, marginBottom: 15 },
  priceLabel: { color: '#777777', fontFamily: 'Inter_400Regular', fontSize: 11 },
  price: { color: '#111111', fontFamily: 'Inter_900Black', fontSize: 23, fontWeight: '900' },
  button: { width: '100%' },
});

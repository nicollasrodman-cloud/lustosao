import React from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';
import { FitImage } from './FitImage';
import { motion } from '../web/motion';

type Item = { id: string | number; brand: string; model: string; year: string; mileage?: string; price: number | string; promo_price?: number | null; image_url?: string };

const YELLOW = '#FFC107';
const font = 'Satoshi, Arial, sans-serif';

/** "Destaques" section of the cars site: the vehicles chosen in the admin panel, in its order. */
export function FeaturedStrip({ items, compact, maxWidth, onOpen }: {
  items: Item[]; compact: boolean; maxWidth: number; onOpen: (id: string) => void;
}) {
  if (!items.length) return null;
  const cardWidth = compact ? 260 : 320;
  return (
    <View style={styles.section}>
      <View style={[styles.inner, { maxWidth, paddingHorizontal: compact ? 20 : 30 }]}>
        <View {...motion({ reveal: 'up' })} style={styles.head}>
          <Text style={styles.kicker}>★ SELECIONADOS PELA LOJA</Text>
          <Text style={[styles.title, { fontSize: compact ? 32 : 48, lineHeight: compact ? 38 : 56 }]}>Destaques da semana</Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={[styles.row, { paddingHorizontal: compact ? 20 : 30 }]} style={Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory' } as any) : undefined}>
        <View style={styles.rowInner}>
          {items.map((v, index) => (
            <View key={String(v.id)} {...motion({ reveal: 'up', delay: Math.min(index, 4) * 80, hover: 'lift' })} style={[styles.card, { width: cardWidth }, Platform.OS === 'web' ? ({ scrollSnapAlign: 'start' } as any) : null]}>
              <AnimatedPressable onPress={() => onOpen(String(v.id))} accessibilityRole="link" accessibilityLabel={`Ver ${v.brand} ${v.model}, em destaque`}>
                <View style={[styles.imageWrap, { height: compact ? 160 : 200 }]}>
                  {v.image_url ? <FitImage uri={v.image_url} style={StyleSheet.absoluteFill} accessibilityLabel={`${v.brand} ${v.model}`} /> : <View style={styles.noPhoto}><Feather name="camera-off" size={26} color="#777" /></View>}
                  <View style={styles.badge}><Feather name="star" size={12} color="#111" /><Text style={styles.badgeText}>{index === 0 ? 'Destaque nº 1' : 'Destaque'}</Text></View>
                </View>
                <View style={styles.body}>
                  <Text style={styles.brand} numberOfLines={1}>{v.brand}</Text>
                  <Text style={styles.model} numberOfLines={1}>{v.model}</Text>
                  <Text style={styles.meta} numberOfLines={1}>{v.year}{v.mileage ? ` · ${v.mileage}` : ''}</Text>
                  <View style={styles.foot}>
                    <Text style={styles.price}>R$ {Number(v.promo_price || v.price).toLocaleString('pt-BR')}</Text>
                    <View style={styles.go}><Feather name="arrow-up-right" size={17} color="#111" /></View>
                  </View>
                </View>
              </AnimatedPressable>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#0E0E0E', paddingTop: 64, paddingBottom: 56 },
  inner: { width: '100%', alignSelf: 'center' },
  head: { marginBottom: 26 },
  kicker: { color: YELLOW, fontFamily: font, fontWeight: '800', fontSize: 12, letterSpacing: 1.6 },
  title: { color: '#FFF', fontFamily: font, fontWeight: '900', marginTop: 8 },
  row: { flexGrow: 1, justifyContent: 'center' },
  rowInner: { flexDirection: 'row', gap: 18, paddingBottom: 8 },
  card: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#181818', borderWidth: 1, borderColor: '#2A2A2A' },
  imageWrap: { backgroundColor: '#222', position: 'relative' },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: YELLOW, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  badgeText: { color: '#111', fontFamily: font, fontWeight: '800', fontSize: 11 },
  body: { padding: 16 },
  brand: { color: 'rgba(255,255,255,.55)', fontFamily: font, fontWeight: '700', fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  model: { color: '#FFF', fontFamily: font, fontWeight: '900', fontSize: 20, marginTop: 3 },
  meta: { color: 'rgba(255,255,255,.6)', fontFamily: font, fontSize: 13, marginTop: 4 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  price: { color: YELLOW, fontFamily: font, fontWeight: '900', fontSize: 20 },
  go: { width: 40, height: 40, borderRadius: 20, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
});

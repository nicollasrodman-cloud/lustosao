import React, { useEffect } from 'react';
import { Image, ImageBackground, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHATSAPP = 'https://wa.me/5594991320060?text=Olá! Gostaria de falar com o Mix Lustosão Supermercado.';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=O+Posto+Lustosão%2C+BR-230%2C+Rua+do+Aeroporto%2C+Jardim+Vitória%2C+Marabá+-+PA';
const departments = [
  { icon: 'coffee', title: 'Padaria e lanchonete', description: 'Pães, lanches e opções para uma pausa no seu dia.' },
  { icon: 'shopping-bag', title: 'Açougue', description: 'Uma seção dedicada para as compras da sua casa e do seu churrasco.' },
  { icon: 'sun', title: 'Hortifruti', description: 'Frutas, verduras e legumes para levar mais frescor à mesa.' },
  { icon: 'home', title: 'Restaurante', description: 'Uma opção prática para fazer uma refeição durante o dia.' },
] as const;

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

export function SupermarketPage() {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  useEffect(() => { if (Platform.OS !== 'web' || typeof document === 'undefined' || document.querySelector('link[data-lustosao-font]')) return; const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700,900&display=swap'; link.setAttribute('data-lustosao-font', 'true'); document.head.appendChild(link); }, []);
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <ImageBackground source={{ uri: '/images/supermercado-lustosao.jpg' }} resizeMode="cover" style={[styles.hero, { height: compact ? 580 : 680 }]} imageStyle={styles.heroPhoto}>
        <View style={styles.shade} />
        <View style={[styles.header, { paddingHorizontal: compact ? 18 : 48 }]}>
          <Pressable onPress={() => visit('/')}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.logo, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" /></Pressable>
          <View style={styles.nav}>
            {!compact ? <Pressable onPress={() => visit('/veiculos')}><Text style={styles.navText}>Veículos</Text></Pressable> : null}
            <Pressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.whats}><Feather name="phone" size={15} color={BLACK} /><Text style={styles.whatsText}>Falar com a loja</Text></Pressable>
          </View>
        </View>
        <View style={[styles.heroContent, { paddingHorizontal: compact ? 22 : 48 }]}>
          <Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text>
          <Text style={[styles.title, compact ? styles.titleCompact : null]}>Seu mercado, sua parada.</Text>
          <Text style={styles.subtitle}>Mercado, restaurante e conveniência no mesmo endereço.</Text>
          <View style={[styles.heroActions, compact ? { alignItems: 'flex-start' } : null]}>
            <GlassButton onPress={() => Linking.openURL(MAPS)} variant="primary">Como chegar</GlassButton>
            <GlassButton onPress={() => Linking.openURL(WHATSAPP)} variant="secondary">Falar no WhatsApp</GlassButton>
          </View>
        </View>
      </ImageBackground>
      <View style={[styles.sections, { paddingHorizontal: compact ? 20 : 48 }]}>
        <Text style={styles.sectionEyebrow}>O MIX LUSTOSÃO</Text>
        <Text style={[styles.sectionTitle, compact ? { fontSize: 30, lineHeight: 36 } : null]}>Um lugar para resolver o seu dia.</Text>
        <Text style={styles.sectionIntro}>Conheça as áreas do supermercado e venha nos visitar em Marabá.</Text>
        <View style={[styles.grid, compact ? styles.gridCompact : null]}>
          {departments.map((item) => <View key={item.title} style={[styles.card, compact ? styles.cardCompact : null]}>
            <View style={styles.icon}><Feather name={item.icon as any} size={22} color={YELLOW} /></View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardText}>{item.description}</Text>
          </View>)}
        </View>
      </View>
      <View style={[styles.photoSection, { paddingHorizontal: compact ? 18 : 48 }]}>
        <Image source={{ uri: '/images/supermercado-lustosao.jpg' }} resizeMode="cover" style={[styles.storePhoto, { height: compact ? 300 : 480 }]} accessibilityLabel="Fachada do Mix Lustosão Supermercado em Marabá" />
        <View style={styles.photoCaption}><Text style={styles.photoTitle}>Mix Lustosão Supermercado</Text><Text style={styles.photoText}>BR-230, Jardim Vitória, Marabá - PA</Text></View>
      </View>
      <View style={[styles.visit, { paddingHorizontal: compact ? 22 : 48 }]}>
        <Text style={styles.visitTitle}>Passe por aqui.</Text>
        <Text style={styles.visitText}>Estamos na BR-230, no Jardim Vitória, em Marabá. Consulte a rota e fale com nossa equipe pelo WhatsApp.</Text>
        <View style={styles.visitActions}>
          <GlassButton onPress={() => Linking.openURL(MAPS)} variant="primary">Ver endereço</GlassButton>
          <GlassButton onPress={() => Linking.openURL(WHATSAPP)} variant="secondary">Falar com a loja</GlassButton>
        </View>
      </View>
      <View style={styles.footer}>
        <Pressable onPress={() => visit('/')}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.footerLogo, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" /></Pressable>
        <Pressable onPress={() => visit('/veiculos')}><Text style={styles.footerLink}>Lustosão Veículos</Text></Pressable>
        <Text style={styles.copyright}>© Lustosão · Marabá, Pará</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  pageContent: { paddingBottom: 0 },
  hero: { width: '100%', justifyContent: 'space-between', overflow: 'hidden', backgroundColor: BLACK },
  heroPhoto: { opacity: 0.82 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,7,9,0.55)' },
  header: { minHeight: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(10,10,10,0.34)' },
  logo: { width: 172, height: 60 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  navText: { color: '#fff', fontFamily: 'Satoshi', fontWeight: '700', fontSize: 14 },
  whats: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 999, backgroundColor: YELLOW },
  whatsText: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '800', fontSize: 12 },
  heroContent: { width: '100%', alignItems: 'flex-start', paddingTop: 60, paddingBottom: 64 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '900', fontSize: 11, letterSpacing: 2.2, marginBottom: 14 },
  title: { color: '#fff', fontFamily: 'Satoshi', fontWeight: '900', fontSize: 56, lineHeight: 64, maxWidth: 740 },
  titleCompact: { fontSize: 38, lineHeight: 45 },
  subtitle: { color: 'rgba(255,255,255,0.88)', fontFamily: 'Satoshi', fontWeight: '600', fontSize: 17, marginTop: 14 },
  heroActions: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 25 },
  sections: { paddingTop: 62, paddingBottom: 58, maxWidth: 1200, width: '100%', alignSelf: 'center' },
  sectionEyebrow: { color: '#917000', fontFamily: 'Satoshi', fontWeight: '900', fontSize: 10, letterSpacing: 2 },
  sectionTitle: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '900', fontSize: 40, lineHeight: 47, marginTop: 10, maxWidth: 720 },
  sectionIntro: { color: '#585858', fontFamily: 'Satoshi', fontSize: 15, lineHeight: 23, marginTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 30 },
  gridCompact: { flexDirection: 'column' },
  card: { width: '48%', flexGrow: 1, padding: 24, minHeight: 184, borderRadius: 18, backgroundColor: '#111', justifyContent: 'flex-start' },
  cardCompact: { width: '100%', minHeight: 148 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,193,7,0.14)', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  cardTitle: { color: '#fff', fontFamily: 'Satoshi', fontWeight: '800', fontSize: 18 },
  cardText: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi', fontWeight: '500', fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: 500 },
  photoSection: { paddingBottom: 62, maxWidth: 1296, width: '100%', alignSelf: 'center' },
  storePhoto: { width: '100%', borderRadius: 20 },
  photoCaption: { marginTop: 16, gap: 5 },
  photoTitle: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '800', fontSize: 18 },
  photoText: { color: '#656565', fontFamily: 'Satoshi', fontSize: 13 },
  visit: { paddingVertical: 58, backgroundColor: '#111' },
  visitTitle: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '900', fontSize: 34 },
  visitText: { color: 'rgba(255,255,255,0.78)', fontFamily: 'Satoshi', fontSize: 15, lineHeight: 23, maxWidth: 680, marginTop: 10 },
  visitActions: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 22 },
  footer: { minHeight: 130, backgroundColor: BLACK, paddingHorizontal: 24, paddingVertical: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 },
  footerLogo: { width: 156, height: 54 },
  footerLink: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 13 },
  copyright: { color: 'rgba(255,255,255,0.52)', fontFamily: 'Satoshi', fontSize: 11 },
});

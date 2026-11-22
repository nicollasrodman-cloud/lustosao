import React from 'react';
import { AnimatedPressable } from '../components/AnimatedPressable';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { Image, ImageBackground, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { POSTO_MAPS_URL as MAPS } from '../location';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const MAPS_QUERY = 'Posto Lustosão, Rodovia Transamazônica, S/N, KM 02, Loteamento do Aeroporto, Marabá - PA, 68502-700';
const INSTAGRAM = 'https://www.instagram.com/supermercado_lustosao/';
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

function MapsPreview({ compact }: { compact: boolean }) {
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(MAPS_QUERY)}&output=embed`;
  return (
    <View style={[styles.mapPreview, compact && styles.mapPreviewCompact]}>
      {Platform.OS === 'web'
        ? React.createElement('iframe' as any, {
            title: 'Mapa da unidade Mix Lustosão',
            src: embedUrl,
            loading: 'lazy',
            referrerPolicy: 'no-referrer-when-downgrade',
            style: { width: '100%', height: '100%', border: 0, display: 'block' },
          })
        : <AnimatedPressable onPress={() => Linking.openURL(MAPS)} style={styles.mapFallback}>
            <Feather name="map-pin" size={30} color={YELLOW} />
            <Text style={styles.mapFallbackText}>Abrir localização no Maps</Text>
          </AnimatedPressable>}
      <View pointerEvents="none" style={styles.mapBadge}><Text style={styles.mapBadgeText}>MAPS</Text></View>
    </View>
  );
}

export function SupermarketPage() {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const reduceMotion = useReducedMotion();
  const secondaryPhotoHeight = compact ? Math.min(480, Math.max(360, width * 1.05)) : 300;
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(900)}>
      <ImageBackground source={{ uri: '/images/mercado-visao-geral.jpg' }} resizeMode="cover" style={[styles.hero, { height: compact ? 580 : 680 }]} imageStyle={styles.heroPhoto}>
        <View style={styles.shade} />
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(650)} style={[styles.header, { paddingHorizontal: compact ? 18 : 48 }]}>
          <View style={styles.headerStart}>
            <AnimatedPressable onPress={() => visit('/')} style={[styles.backButton, compact && styles.backButtonCompact]} accessibilityRole="button" accessibilityLabel="Voltar para a página inicial">
              <Feather name="arrow-left" size={18} color="#fff" />
              {!compact ? <Text style={styles.backButtonText}>Voltar</Text> : null}
            </AnimatedPressable>
            <AnimatedPressable onPress={() => visit('/')}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.logo, compact && styles.logoCompact, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" /></AnimatedPressable>
          </View>
          <View style={styles.nav}>
            {!compact ? <AnimatedPressable onPress={() => visit('/veiculos')}><Text style={styles.navText}>Veículos</Text></AnimatedPressable> : null}
            <AnimatedPressable onPress={() => visit('/')}><Text style={styles.navText}>Início</Text></AnimatedPressable>
          </View>
        </Animated.View>
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(140).duration(720)} style={[styles.heroContent, { paddingHorizontal: compact ? 22 : 48 }]}>
          <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(200).duration(650)} style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Animated.Text>
          <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(300).duration(700)} style={[styles.title, compact ? styles.titleCompact : null]}>Seu mercado, sua parada.</Animated.Text>
          <View style={[styles.heroActions, compact ? { alignItems: 'flex-start' } : null]}>
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(520).duration(620)}><GlassButton onPress={() => Linking.openURL(MAPS)} variant="primary">Como chegar</GlassButton></Animated.View>
          </View>
        </Animated.View>
      </ImageBackground>
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(120).duration(750)} style={[styles.sections, { paddingHorizontal: compact ? 20 : 48 }]}>
        <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(180).duration(600)} style={styles.sectionEyebrow}>O MIX LUSTOSÃO</Animated.Text>
        <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(250).duration(650)} style={[styles.sectionTitle, compact ? { fontSize: 30, lineHeight: 36 } : null]}>Um lugar para resolver o seu dia.</Animated.Text>
        <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(330).duration(600)} style={styles.sectionIntro}>Conheça as áreas do supermercado e venha nos visitar em Marabá.</Animated.Text>
        <View style={[styles.grid, compact ? styles.gridCompact : null]}>
          {departments.map((item, index) => <Animated.View key={item.title} entering={reduceMotion ? undefined : FadeInDown.delay(index * 90).duration(550)} style={[styles.card, compact ? styles.cardCompact : null]}>
            <View style={styles.icon}><Feather name={item.icon as any} size={22} color={YELLOW} /></View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardText}>{item.description}</Text>
          </Animated.View>)}
        </View>
      </Animated.View>
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(180).duration(750)} style={[styles.photoSection, { paddingHorizontal: compact ? 18 : 48 }]}>
        <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(240).duration(600)} style={styles.sectionEyebrow}>CONHEÇA O MIX LUSTOSÃO</Animated.Text>
        <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(310).duration(650)} style={[styles.sectionTitle, compact ? { fontSize: 30, lineHeight: 36 } : null]}>Cada área, do seu jeito.</Animated.Text>
        <View style={[styles.photoGrid, compact && styles.photoGridCompact]}>
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(380).duration(650)} style={[styles.photoCard, compact && styles.photoCardCompact]}>
            <Image source={{ uri: '/images/mercado-visao-geral.jpg' }} resizeMode="cover" style={[styles.galleryPhoto, { height: secondaryPhotoHeight, objectPosition: 'center center' } as any]} accessibilityLabel="Visão geral do interior do Mix Lustosão" />
            <View style={styles.photoCaption}><Text style={styles.photoTitle}>O mercado por dentro</Text><Text style={styles.photoText}>Um lugar completo para resolver o seu dia.</Text></View>
          </Animated.View>
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(470).duration(650)} style={[styles.photoCard, compact && styles.photoCardCompact]}>
            <Image source={{ uri: '/images/mercado-padaria.jpg' }} resizeMode="cover" style={[styles.galleryPhoto, { height: secondaryPhotoHeight, objectPosition: 'center center' } as any]} accessibilityLabel="Padaria e lanchonete do Mix Lustosão" />
            <View style={styles.photoCaption}><Text style={styles.photoTitle}>Padaria e lanchonete</Text><Text style={styles.photoText}>Café, doces, salgados e opções para a pausa.</Text></View>
          </Animated.View>
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(560).duration(650)} style={[styles.photoCard, compact && styles.photoCardCompact]}>
            <Image source={{ uri: '/images/mercado-hortifruti.jpg' }} resizeMode="cover" style={[styles.galleryPhoto, { height: secondaryPhotoHeight, objectPosition: 'center center' } as any]} accessibilityLabel="Hortifruti, frios e congelados do Mix Lustosão" />
            <View style={styles.photoCaption}><Text style={styles.photoTitle}>Hortifruti, frios e congelados</Text><Text style={styles.photoText}>Mais variedade para as compras da casa.</Text></View>
          </Animated.View>
        </View>
      </Animated.View>
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(220).duration(750)} style={[styles.visit, { paddingHorizontal: compact ? 22 : 48 }]}>
        <View style={[styles.visitLayout, compact && styles.visitLayoutCompact]}>
          <View style={styles.visitCopy}>
            <Text style={styles.visitTitle}>Passe por aqui.</Text>
            <Text style={styles.visitText}>BR 230 Transamazônica, km 02 - KM2, Marabá - PA, 68503-430 · após o aeroporto. Consulte a rota para chegar ao Mix Lustosão.</Text>
            <View style={styles.visitActions}>
              <GlassButton onPress={() => Linking.openURL(MAPS)} variant="primary">Abrir rota no Maps</GlassButton>
            </View>
          </View>
          <MapsPreview compact={compact} />
        </View>
      </Animated.View>
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(700)} style={styles.footer}>
        <AnimatedPressable onPress={() => visit('/')}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.footerLogo, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" /></AnimatedPressable>
        <AnimatedPressable onPress={() => Linking.openURL(INSTAGRAM)} style={styles.instagramFooterLink} accessibilityRole="link" accessibilityLabel="Instagram do Mix Lustosão">
          <Feather name="instagram" size={17} color={YELLOW} />
          <Text style={styles.footerLink}>@supermercado_lustosao</Text>
        </AnimatedPressable>
        <AnimatedPressable onPress={() => visit('/veiculos')}><Text style={styles.footerLink}>Lustosão Veículos</Text></AnimatedPressable>
        <Text style={styles.copyright}>© Lustosão · Marabá, Pará</Text>
      </Animated.View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FFFFFF' },
  pageContent: { paddingBottom: 0 },
  hero: { width: '100%', justifyContent: 'space-between', overflow: 'hidden', backgroundColor: BLACK },
  heroPhoto: { opacity: 0.82 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,7,9,0.55)' },
  header: { minHeight: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(10,10,10,0.34)' },
  headerStart: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  backButton: { minHeight: 42, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)' },
  backButtonCompact: { width: 42, height: 42, paddingHorizontal: 0 },
  backButtonText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 13 },
  logo: { width: 172, height: 60 },
  logoCompact: { width: 124 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  navText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14 },
  heroContent: { width: '100%', alignItems: 'flex-start', paddingTop: 60, paddingBottom: 64 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 11, letterSpacing: 2.2, marginBottom: 14 },
  title: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 56, lineHeight: 64, maxWidth: 740 },
  titleCompact: { fontSize: 38, lineHeight: 45 },
  heroActions: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 25 },
  sections: { paddingTop: 62, paddingBottom: 58, maxWidth: 1200, width: '100%', alignSelf: 'center' },
  sectionEyebrow: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 10, letterSpacing: 2 },
  sectionTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 40, lineHeight: 47, marginTop: 10, maxWidth: 720 },
  sectionIntro: { color: '#585858', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 15, lineHeight: 23, marginTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 30 },
  gridCompact: { flexDirection: 'column' },
  card: { width: '48%', flexGrow: 1, padding: 24, minHeight: 184, borderRadius: 18, backgroundColor: '#111', justifyContent: 'flex-start' },
  cardCompact: { width: '100%', minHeight: 148 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,193,7,0.14)', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  cardTitle: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 18 },
  cardText: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500', fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: 500 },
  photoSection: { paddingBottom: 62, paddingTop: 8, maxWidth: 1296, width: '100%', alignSelf: 'center' },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 26 },
  photoGridCompact: { flexDirection: 'column', alignItems: 'center' },
  photoCard: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 190, overflow: 'hidden', borderRadius: 16, backgroundColor: '#fff' },
  photoCardCompact: { width: '100%', maxWidth: 560, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  galleryPhoto: { width: '100%', alignSelf: 'center', borderRadius: 16 },
  photoCaption: { marginTop: 13, gap: 5, paddingHorizontal: 2, paddingBottom: 8 },
  photoTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 18 },
  photoText: { color: '#656565', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 13 },
  visit: { paddingVertical: 58, backgroundColor: '#111' },
  visitLayout: { width: '100%', maxWidth: 1200, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 34 },
  visitLayoutCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 26 },
  visitCopy: { flex: 1, maxWidth: 560 },
  mapPreview: { width: '46%', maxWidth: 540, height: 300, overflow: 'hidden', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: '#202326' },
  mapPreviewCompact: { width: '100%', maxWidth: '100%', height: 250 },
  mapFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#202326' },
  mapFallbackText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14 },
  mapBadge: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: YELLOW },
  mapBadgeText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 10, letterSpacing: 1 },
  visitTitle: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 34 },
  visitText: { color: 'rgba(255,255,255,0.78)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 15, lineHeight: 23, maxWidth: 680, marginTop: 10 },
  visitActions: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 22 },
  footer: { minHeight: 130, backgroundColor: BLACK, paddingHorizontal: 24, paddingVertical: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 },
  footerLogo: { width: 156, height: 54 },
  instagramFooterLink: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footerLink: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 13 },
  copyright: { color: 'rgba(255,255,255,0.52)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 11 },
});




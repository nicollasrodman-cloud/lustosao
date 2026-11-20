import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, ImageBackground, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHATSAPP = 'https://wa.me/5594991320060?text=Olá! Gostaria de falar com o Mix Lustosão Supermercado.';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=O+Posto+Lustosão%2C+BR-230%2C+Rua+do+Aeroporto%2C+Jardim+Vitória%2C+Marabá+-+PA';
const marketPhotos = [
  { src: '/images/mercado-visao-geral.jpg', title: 'O mercado por dentro', description: 'Um lugar completo para resolver o seu dia.', alt: 'Visão geral do interior do Mix Lustosão' },
  { src: '/images/mercado-padaria.jpg', title: 'Padaria e lanchonete', description: 'Café, doces, salgados e opções para a pausa.', alt: 'Padaria e lanchonete do Mix Lustosão' },
  { src: '/images/mercado-hortifruti.jpg', title: 'Hortifruti, frios e congelados', description: 'Mais variedade para as compras da casa.', alt: 'Hortifruti, frios e congelados do Mix Lustosão' },
] as const;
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
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const photoOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      Animated.timing(photoOpacity, { toValue: 0, duration: 320, useNativeDriver: false }).start(({ finished }) => {
        if (!finished) return;
        setActivePhotoIndex((current) => (current + 1) % marketPhotos.length);
        Animated.timing(photoOpacity, { toValue: 1, duration: 520, useNativeDriver: false }).start();
      });
    }, 4600);

    return () => {
      clearInterval(interval);
      photoOpacity.stopAnimation();
    };
  }, [photoOpacity]);

  const activePhoto = marketPhotos[activePhotoIndex];
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <ImageBackground source={{ uri: '/images/mercado-visao-geral.jpg' }} resizeMode="cover" style={[styles.hero, { height: compact ? 580 : 680 }]} imageStyle={styles.heroPhoto}>
        <View style={styles.shade} />
        <View style={[styles.header, { paddingHorizontal: compact ? 18 : 48 }]}>
          <View style={styles.headerStart}>
            <Pressable onPress={() => visit('/')} style={[styles.backButton, compact && styles.backButtonCompact]} accessibilityRole="button" accessibilityLabel="Voltar para a página inicial">
              <Feather name="arrow-left" size={18} color="#fff" />
              {!compact ? <Text style={styles.backButtonText}>Voltar</Text> : null}
            </Pressable>
            <Pressable onPress={() => visit('/')}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.logo, compact && styles.logoCompact, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" /></Pressable>
          </View>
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
        <Text style={styles.sectionEyebrow}>CONHEÇA O MIX LUSTOSÃO</Text>
        <Text style={[styles.sectionTitle, compact ? { fontSize: 30, lineHeight: 36 } : null]}>Cada área, do seu jeito.</Text>
        <View style={styles.slideshow}>
          <Animated.View style={[styles.slideshowFrame, { height: compact ? 430 : 640, opacity: photoOpacity }]}>
            <Image
              key={activePhoto.src}
              source={{ uri: activePhoto.src }}
              resizeMode="cover"
              style={styles.slideshowPhoto}
              accessibilityLabel={activePhoto.alt}
            />
          </Animated.View>
          <View style={styles.slideshowCaption}>
            <Text style={styles.photoCount}>{String(activePhotoIndex + 1).padStart(2, '0')} / 03</Text>
            <Text style={styles.photoTitle}>{activePhoto.title}</Text>
            <Text style={styles.photoText}>{activePhoto.description}</Text>
          </View>
        </View>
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
  whats: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 999, backgroundColor: YELLOW },
  whatsText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 12 },
  heroContent: { width: '100%', alignItems: 'flex-start', paddingTop: 60, paddingBottom: 64 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 11, letterSpacing: 2.2, marginBottom: 14 },
  title: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 56, lineHeight: 64, maxWidth: 740 },
  titleCompact: { fontSize: 38, lineHeight: 45 },
  subtitle: { color: 'rgba(255,255,255,0.88)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '600', fontSize: 17, marginTop: 14 },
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
  slideshow: { width: '100%', maxWidth: 560, alignSelf: 'center', marginTop: 26 },
  slideshowFrame: { width: '100%', overflow: 'hidden', borderRadius: 20, backgroundColor: '#f1f1f1' },
  slideshowPhoto: { width: '100%', height: '100%', alignSelf: 'center', borderRadius: 20, backgroundColor: '#f1f1f1' },
  slideshowCaption: { alignItems: 'center', gap: 5, paddingTop: 14, paddingBottom: 8, paddingHorizontal: 12 },
  photoCount: { color: '#888', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 12, letterSpacing: 1.5 },
  photoTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 18 },
  photoText: { color: '#656565', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 13 },
  visit: { paddingVertical: 58, backgroundColor: '#111' },
  visitTitle: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 34 },
  visitText: { color: 'rgba(255,255,255,0.78)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 15, lineHeight: 23, maxWidth: 680, marginTop: 10 },
  visitActions: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 22 },
  footer: { minHeight: 130, backgroundColor: BLACK, paddingHorizontal: 24, paddingVertical: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 },
  footerLogo: { width: 156, height: 54 },
  footerLink: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 13 },
  copyright: { color: 'rgba(255,255,255,0.52)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 11 },
});


import React from 'react';
import { Image, ImageBackground, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHATSAPP = 'https://wa.me/5594991320060?text=Olá! Gostaria de falar com a equipe Lustosão.';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=BR+230+Transamazônica%2C+km+02+-+KM2%2C+Marabá+-+PA%2C+68503-430%2C+após+o+aeroporto';

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

export function BusinessHome() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  return (
    <View style={styles.page}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator>
      <ImageBackground source={{ uri: '/images/supermercado-lustosao.jpg' }} resizeMode="cover" style={[styles.hero, { minHeight: Math.max(height, compact ? 760 : 700) }]} imageStyle={styles.photo}>
        <View style={styles.shade} />
        <View style={[styles.header, { paddingHorizontal: compact ? 20 : 48 }]}>
          <Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.logo, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" />
          {!compact ? <View style={styles.headerLinks}>
            <Pressable onPress={() => visit('/veiculos')}><Text style={styles.headerLink}>Veículos</Text></Pressable>
            <Pressable onPress={() => visit('/supermercado')}><Text style={styles.headerLink}>Supermercado</Text></Pressable>
          </View> : null}
        </View>
        <View style={[styles.content, { paddingHorizontal: compact ? 22 : 48, paddingTop: compact ? 88 : 100 }]}>
          <Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text>
          <Text style={[styles.title, compact ? styles.titleCompact : null]}>Lustosão.{ '\n' }Tudo mais perto de você.</Text>
          <Text style={styles.description}>Escolha sua próxima experiência com a Lustosão: veículos, supermercado ou transporte para empresas.</Text>
          <View style={[styles.options, compact ? styles.optionsCompact : null]}>
            <View style={[styles.option, compact ? styles.optionCompact : null]}>
              <View style={styles.optionLogo}><Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={styles.vehicleLogo} accessibilityLabel="Logo Lustosão Veículos" /></View>
              <Text style={styles.optionDescription}>Carros selecionados e atendimento próximo para encontrar seu próximo veículo.</Text>
              <GlassButton onPress={() => visit('/veiculos')} variant="primary" style={styles.action} accessibilityLabel="Entrar na loja de veículos">Ver carros disponíveis</GlassButton>
            </View>
            <View style={[styles.option, compact ? styles.optionCompact : null]}>
              <View style={styles.optionLogo}><Image source={{ uri: '/images/logo-mix-lustosao-branco.svg' }} resizeMode="contain" style={styles.marketLogo} accessibilityLabel="Logo Mix Lustosão Supermercado" /></View>
              <Text style={styles.optionDescription}>Mercado, padaria, açougue, hortifruti e restaurante.</Text>
              <GlassButton onPress={() => visit('/supermercado')} variant="primary" style={styles.action} accessibilityLabel="Entrar no supermercado">Acessar o supermercado</GlassButton>
            </View>
            <View style={[styles.option, compact ? styles.optionCompact : null]}>
              <View style={styles.optionLogo}><Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.transportLogo} accessibilityLabel="Logo Lustosão Empresas Transportadora" /></View>
              <Text style={styles.optionDescription}>Transporte e soluções logísticas para empresas.</Text>
              <GlassButton onPress={() => visit('/transportadora')} variant="primary" style={styles.action} accessibilityLabel="Acessar a transportadora Lustosão Empresas">Acessar a transportadora</GlassButton>
            </View>
          </View>
          <Pressable onPress={() => Linking.openURL(MAPS)} style={styles.address}>
            <Feather name="map-pin" size={16} color={YELLOW} />
            <Text style={styles.addressText}>BR-230 · Jardim Vitória · Marabá, PA</Text>
          </Pressable>
        </View>
        <View style={styles.bottom}>
          <Text style={styles.bottomText}>LUSTOSÃO · MARABÁ, PARÁ</Text>
          <View style={[styles.footerLogos, compact ? styles.footerLogosCompact : null]}>
            <Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={styles.footerBrandLogo} accessibilityLabel="Logo Lustosão Veículos" />
            <Image source={{ uri: '/images/logo-mix-lustosao-branco.svg' }} resizeMode="contain" style={styles.footerBrandLogo} accessibilityLabel="Logo Mix Lustosão Supermercado" />
            <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.footerBrandLogo} accessibilityLabel="Logo Lustosão Empresas Transportadora" />
          </View>
          <Pressable onPress={() => Linking.openURL(MAPS)} style={styles.footerAddress} accessibilityRole="link" accessibilityLabel="Abrir endereço no mapa">
            <Feather name="map-pin" size={16} color={YELLOW} />
            <Text style={styles.footerAddressText}>BR 230 Transamazônica, km 02 - KM2, Marabá - PA, 68503-430 · após o aeroporto</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.contact}><Feather name="phone" size={15} color={YELLOW} /><Text style={styles.contactText}>Fale com a nossa equipe</Text></Pressable>
        </View>
      </ImageBackground>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: '100vh' as any, backgroundColor: BLACK },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  hero: { width: '100%', justifyContent: 'space-between', overflow: 'hidden' },
  photo: { opacity: 0.88 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,10,0.34)' },
  header: { width: '100%', minHeight: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(10,10,10,0.84)' },
  logo: { width: 174, height: 62 },
  headerLinks: { flexDirection: 'row', alignItems: 'center', gap: 30 },
  headerLink: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14 },
  content: { width: '100%', alignItems: 'flex-start', paddingBottom: 54 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 11, fontWeight: '900', letterSpacing: 2.2, marginBottom: 15 },
  title: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 58, lineHeight: 64, maxWidth: 720, letterSpacing: -0.4 },
  titleCompact: { fontSize: 40, lineHeight: 46 },
  description: { color: 'rgba(255,255,255,0.92)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 16, lineHeight: 25, maxWidth: 580, marginTop: 16 },
  options: { width: '100%', maxWidth: 1160, flexDirection: 'row', gap: 16, marginTop: 34 },
  optionsCompact: { flexDirection: 'column', gap: 12, marginTop: 26 },
  option: { flex: 1, minWidth: 0, padding: 24, borderRadius: 20, backgroundColor: 'rgba(10,10,10,0.94)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  optionCompact: { padding: 20, borderRadius: 18 },
  optionLogo: { width: '100%', height: 112, alignItems: 'flex-start', justifyContent: 'center', marginBottom: 12 },
  vehicleLogo: { width: '100%', maxWidth: 228, height: 76 },
  marketLogo: { width: '100%', maxWidth: 252, height: 112 },
  transportLogo: { width: '100%', maxWidth: 252, height: 112 },
  optionDescription: { color: 'rgba(255,255,255,0.76)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500', fontSize: 13, lineHeight: 20, height: 60, marginTop: 9 },
  action: { width: '100%', height: 52, marginTop: 18 },
  address: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 26, paddingVertical: 8 },
  addressText: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '600', fontSize: 13 },
  bottom: { width: '100%', minHeight: 190, paddingHorizontal: 26, paddingVertical: 22, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: 'rgba(10,10,10,0.84)' },
  bottomText: { color: 'rgba(255,255,255,0.65)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 10, letterSpacing: 1.4 },
  footerLogos: { width: '100%', maxWidth: 760, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 20 },
  footerLogosCompact: { flexWrap: 'wrap', justifyContent: 'center', gap: 16 },
  footerBrandLogo: { width: 180, height: 58 },
  footerAddress: { maxWidth: 720, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  footerAddressText: { color: 'rgba(255,255,255,0.84)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  contactText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 12 },
});


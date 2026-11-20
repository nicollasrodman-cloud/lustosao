import React from 'react';
import { Image, ImageBackground, Linking, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHATSAPP = 'https://wa.me/5594991320060?text=Olá! Gostaria de falar com a equipe Lustosão.';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=O+Posto+Lustosão%2C+BR-230%2C+Rua+do+Aeroporto%2C+Jardim+Vitória%2C+Marabá+-+PA';

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

export function BusinessHome() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  return (
    <View style={styles.page}>
      <ImageBackground source={{ uri: '/images/supermercado-lustosao.jpg' }} resizeMode="cover" style={[styles.hero, { minHeight: Math.max(height, compact ? 760 : 700) }]} imageStyle={styles.photo}>
        <View style={styles.shade} />
        <View style={[styles.header, { paddingHorizontal: compact ? 20 : 48 }]}>
          <Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.logo, { tintColor: '#fff' }]} accessibilityLabel="Lustosão" />
          {!compact ? <View style={styles.headerLinks}>
            <Pressable onPress={() => visit('/veiculos')}><Text style={styles.headerLink}>Veículos</Text></Pressable>
            <Pressable onPress={() => visit('/supermercado')}><Text style={styles.headerLink}>Supermercado</Text></Pressable>
            <Pressable onPress={() => visit('/admin')} style={styles.adminButton} accessibilityRole="button" accessibilityLabel="Abrir acesso da funcionária">
              <Feather name="lock" size={14} color={BLACK} /><Text style={styles.adminButtonText}>Área da funcionária</Text>
            </Pressable>
          </View> : <Pressable onPress={() => visit('/admin')} style={styles.adminButton} accessibilityRole="button" accessibilityLabel="Abrir acesso da funcionária">
            <Feather name="lock" size={14} color={BLACK} /><Text style={styles.adminButtonText}>Área da funcionária</Text>
          </Pressable>}
        </View>
        <View style={[styles.content, { paddingHorizontal: compact ? 22 : 48, paddingTop: compact ? 88 : 100 }]}>
          <Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text>
          <Text style={[styles.title, compact ? styles.titleCompact : null]}>Lustosão.{ '\n' }Tudo mais perto de você.</Text>
          <Text style={styles.description}>Escolha como quer viver a experiência Lustosão: encontre seu próximo carro ou conheça o supermercado da nossa família.</Text>
          <View style={[styles.options, compact ? styles.optionsCompact : null]}>
            <View style={[styles.option, compact ? styles.optionCompact : null]}>
              <View style={styles.optionLogo}><Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={styles.vehicleLogo} accessibilityLabel="Logo Lustosão Veículos" /></View>
              <Text style={styles.optionDescription}>Carros populares, atendimento próximo e opções para você encontrar seu próximo veículo.</Text>
              <GlassButton onPress={() => visit('/veiculos')} variant="primary" style={styles.action} accessibilityLabel="Entrar na loja de veículos">Ver carros disponíveis</GlassButton>
            </View>
            <View style={[styles.option, styles.marketOption, compact ? styles.optionCompact : null]}>
              <View style={styles.optionLogo}><Image source={{ uri: '/images/logo-mix-lustosao.svg' }} resizeMode="contain" style={styles.marketLogo} accessibilityLabel="Logo Mix Lustosão Supermercado" /></View>
              <Text style={[styles.optionDescription, styles.marketOptionDescription]}>Padaria e lanchonete, açougue, hortifruti e restaurante em um só lugar.</Text>
              <GlassButton onPress={() => visit('/supermercado')} variant="primary" style={styles.action} accessibilityLabel="Entrar no supermercado">Acessar o supermercado</GlassButton>
            </View>
          </View>
          <Pressable onPress={() => Linking.openURL(MAPS)} style={styles.address}>
            <Feather name="map-pin" size={16} color={YELLOW} />
            <Text style={styles.addressText}>BR-230 · Jardim Vitória · Marabá, PA</Text>
          </Pressable>
        </View>
        <View style={styles.bottom}><Text style={styles.bottomText}>LUSTOSÃO · MARABÁ, PARÁ</Text><Pressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.contact}><Feather name="phone" size={15} color={YELLOW} /><Text style={styles.contactText}>Fale com a nossa equipe</Text></Pressable></View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: YELLOW },
  hero: { width: '100%', justifyContent: 'space-between', overflow: 'hidden' },
  photo: { opacity: 0.44 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,193,7,0.62)' },
  header: { width: '100%', minHeight: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(10,10,10,0.84)' },
  logo: { width: 174, height: 62 },
  headerLinks: { flexDirection: 'row', alignItems: 'center', gap: 30 },
  headerLink: { color: '#fff', fontFamily: 'Inter_700Bold', fontWeight: '700', fontSize: 14 },
  adminButton: { minHeight: 40, paddingHorizontal: 13, borderRadius: 999, backgroundColor: YELLOW, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  adminButtonText: { color: BLACK, fontFamily: 'Inter_700Bold', fontWeight: '700', fontSize: 12 },
  content: { width: '100%', alignItems: 'flex-start', paddingBottom: 54 },
  eyebrow: { color: BLACK, fontFamily: 'Inter_400Regular', fontSize: 11, fontWeight: '900', letterSpacing: 2.2, marginBottom: 15 },
  title: { color: BLACK, fontFamily: 'Inter_900Black', fontWeight: '900', fontSize: 58, lineHeight: 64, maxWidth: 720, letterSpacing: -1.8 },
  titleCompact: { fontSize: 40, lineHeight: 46 },
  description: { color: 'rgba(10,10,10,0.86)', fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 25, maxWidth: 580, marginTop: 16 },
  options: { width: '100%', maxWidth: 960, flexDirection: 'row', gap: 16, marginTop: 34 },
  optionsCompact: { flexDirection: 'column', gap: 12, marginTop: 26 },
  option: { flex: 1, minWidth: 0, padding: 24, borderRadius: 20, backgroundColor: 'rgba(10,10,10,0.94)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  optionCompact: { padding: 20, borderRadius: 18 },
  marketOption: { backgroundColor: '#FFFFFF', borderColor: 'rgba(10,10,10,0.12)' },
  optionLogo: { width: '100%', height: 76, alignItems: 'flex-start', justifyContent: 'center', marginBottom: 12 },
  vehicleLogo: { width: 228, height: 76 },
  marketLogo: { width: 224, height: 76 },
  optionDescription: { color: 'rgba(255,255,255,0.76)', fontFamily: 'Inter_500Medium', fontWeight: '500', fontSize: 13, lineHeight: 20, minHeight: 58, marginTop: 9 },
  marketOptionDescription: { color: 'rgba(10,10,10,0.78)' },
  action: { width: '100%', marginTop: 18 },
  address: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 26, paddingVertical: 8 },
  addressText: { color: BLACK, fontFamily: 'Inter_600SemiBold', fontWeight: '600', fontSize: 13 },
  bottom: { minHeight: 62, paddingHorizontal: 26, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, backgroundColor: 'rgba(10,10,10,0.66)' },
  bottomText: { color: 'rgba(255,255,255,0.65)', fontFamily: 'Inter_700Bold', fontWeight: '700', fontSize: 10, letterSpacing: 1.4 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  contactText: { color: '#fff', fontFamily: 'Inter_700Bold', fontWeight: '700', fontSize: 12 },
});


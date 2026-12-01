import React from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions, Linking } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/BackButton';
import { GlassButton } from '../components/GlassButton';
import { POSTO_MAPS_URL } from '../location';

export function StationsPage({ second }: { second: boolean }) {
  const reduced = useReducedMotion();
  const compact = useWindowDimensions().width < 760;
  const name = second ? 'Posto 2000' : 'Posto Lustosão';
  const next = second ? 'Posto Lustosão' : 'Posto 2000';
  const go = (path: string) => window.location.assign(path);
  const margin = compact ? 20 : 48;
  return <ScrollView style={{ flex: 1, backgroundColor: '#111110' }} contentContainerStyle={{ alignItems: 'center' }}>
    <View style={{ width: '100%', maxWidth: second ? undefined : 1560 }}>
      <View style={[second && { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, backgroundColor: 'rgba(13,16,18,0.55)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as any, { paddingHorizontal: margin, height: second ? (compact ? 60 : 76) : compact ? 80 : 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
        <BackButton small={compact} onPress={() => go('/')} accessibilityLabel="Voltar à página inicial" />
        {second ? <Text style={{ fontWeight: '900', color: '#FFC107', fontStyle: 'italic', fontSize: compact ? 22 : 32 }}>Posto 2000</Text>
          : <Image source={{ uri: '/images/posto-letreiro.png' }} resizeMode="contain" accessibilityLabel={name} style={{ width: compact ? 115 : 160, height: compact ? 62 : 78 }} />}
      </View>
      <Animated.View entering={!reduced ? FadeInDown.duration(560) : undefined}>
      <Image source={{ uri: second ? '/images/pista-2000.webp' : '/images/pista-lustosao.webp' }} resizeMode={second ? "contain" : "cover"}
        accessibilityLabel={second ? 'Cobertura amarela do Posto 2000 vista da rua' : 'Posto Lustosão e Mix Supermercado ao entardecer'}
        style={{ width: '100%', aspectRatio: second ? 4 / 3 : compact ? 0.95 : 2.15 }} />
      </Animated.View>
      <View style={{ paddingHorizontal: margin, paddingVertical: compact ? 28 : 54, gap: 20, alignItems: 'flex-start' }}>
        <Text accessibilityRole="header" style={{ color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: compact ? 38 : 60 }}>{name}</Text>
        {!second && <><Text style={{ fontSize: 18, color: '#ddd', lineHeight: 28 }}>BR-230, km 02 · Marabá, PA{'\n'}Ao lado do Mix Lustosão, após o aeroporto.</Text>
          <GlassButton onPress={() => Linking.openURL(POSTO_MAPS_URL)}>Como chegar</GlassButton></>}
        <View style={{ width: '100%', borderTopWidth: 1, borderTopColor: '#444', paddingTop: 20, gap: 8 }}>
          <Text accessibilityRole="header" style={{ color: '#FFC107', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: compact ? 24 : 32, fontWeight: '700' }}>Óleos automotivos Ipiranga</Text>
          <Text style={{ color: '#ddd', fontSize: 17, lineHeight: 26 }}>Vendemos óleos lubrificantes Ipiranga. Consulte a equipe sobre os tipos e as viscosidades disponíveis neste posto.</Text>
        </View>
        <Image source={{ uri: '/images/oleos-ipiranga-linha.png' }} resizeMode="contain" accessibilityLabel="Linha ilustrativa de óleos automotivos Ipiranga em fundo branco" style={{ width: '100%', maxWidth: 760, height: compact ? 230 : 340, borderRadius: 12, backgroundColor: '#FFFFFF' }} />
        <GlassButton variant="dark" onPress={() => go(second ? '/postos' : '/postos/2000')}>Conheça o {next}</GlassButton>
      </View>
      {!second && <View style={{ paddingHorizontal: margin, paddingVertical: 24, alignItems: 'flex-start', borderTopWidth: 1, borderTopColor: '#444' }}>
        <GlassButton variant="dark" accessibilityLabel="Instagram do Posto Lustosão" onPress={() => Linking.openURL('https://www.instagram.com/postolustosaomaraba/')}><Feather name="instagram" size={17} />  @postolustosaomaraba</GlassButton>
      </View>}
    </View>
  </ScrollView>;
}

import React from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions, Linking } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/BackButton';
import { GlassButton } from '../components/GlassButton';
import { POSTO_MAPS_URL } from '../location';

export function StationsPage({ second }: { second: boolean }) {
  const compact = useWindowDimensions().width < 760;
  const name = second ? 'Posto 2000' : 'Posto Lustosão';
  const next = second ? 'Posto Lustosão' : 'Posto 2000';
  const go = (path: string) => window.location.assign(path);
  const margin = compact ? 20 : 48;
  return <ScrollView style={{ flex: 1, backgroundColor: '#111110' }} contentContainerStyle={{ alignItems: 'center' }}>
    <View style={{ width: '100%', maxWidth: 1560 }}>
      <View style={{ paddingHorizontal: margin, height: compact ? 80 : 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <BackButton small={compact} onPress={() => go(second ? '/postos' : '/')} accessibilityLabel={second ? 'Voltar ao Posto Lustosão' : 'Voltar à página inicial'} />
        {second ? <Text style={{ fontWeight: '900', color: '#FFC107', fontStyle: 'italic', fontSize: compact ? 22 : 32 }}>Posto 2000</Text>
          : <Image source={{ uri: '/images/posto-letreiro.png' }} resizeMode="contain" accessibilityLabel={name} style={{ width: compact ? 115 : 160, height: compact ? 62 : 78 }} />}
      </View>
      <Image source={{ uri: second ? '/images/pista-2000.webp' : '/images/pista-lustosao.webp' }} resizeMode="cover"
        accessibilityLabel={second ? 'Cobertura amarela do Posto 2000 vista da rua' : 'Posto Lustosão e Mix Supermercado ao entardecer'}
        style={{ width: '100%', aspectRatio: compact ? (second ? 1.26 : 0.95) : 2.15 }} />
      <View style={{ paddingHorizontal: margin, paddingVertical: compact ? 28 : 54, gap: 20, alignItems: 'flex-start' }}>
        <Text accessibilityRole="header" style={{ color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: compact ? 38 : 60 }}>{name}</Text>
        {!second && <><Text style={{ fontSize: 18, color: '#ddd', lineHeight: 28 }}>BR-230, km 02 · Marabá, PA{'\n'}Ao lado do Mix Lustosão, após o aeroporto.</Text>
          <GlassButton onPress={() => Linking.openURL(POSTO_MAPS_URL)}>Como chegar</GlassButton></>}
        <GlassButton variant="dark" onPress={() => go(second ? '/postos' : '/postos/2000')}>Conheça o {next}</GlassButton>
      </View>
      {!second && <View style={{ paddingHorizontal: margin, paddingVertical: 24, alignItems: 'flex-start', borderTopWidth: 1, borderTopColor: '#444' }}>
        <GlassButton variant="dark" accessibilityLabel="Instagram do Posto Lustosão" onPress={() => Linking.openURL('https://www.instagram.com/postolustosaomaraba/')}><Feather name="instagram" size={17} />  @postolustosaomaraba</GlassButton>
      </View>}
    </View>
  </ScrollView>;
}

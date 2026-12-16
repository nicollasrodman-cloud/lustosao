import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';

export type FeaturedVehicle = {
  id?: string; brand: string; model: string; year: string; mileage?: string; price: string | number;
  image_url?: string; active?: boolean; featured?: boolean; featured_order?: number | null;
};

const MAX = 8;
const font = 'Satoshi, Arial, sans-serif';
const YELLOW = '#FFC107';

/** Ordered list of current highlights, from the saved order. */
export function featuredIdsOf(vehicles: FeaturedVehicle[]) {
  return vehicles
    .filter((v) => v.featured && v.id)
    .sort((a, b) => (a.featured_order ?? 999) - (b.featured_order ?? 999))
    .map((v) => String(v.id));
}

/**
 * "Destaques" menu of the admin panel: pick which published vehicles appear in the
 * highlights of the site and in which order, then publish the list in one step.
 */
export function FeaturedManager({ vehicles, busy, onSave }: {
  vehicles: FeaturedVehicle[]; busy: boolean; onSave: (ids: string[]) => Promise<void>;
}) {
  const saved = useMemo(() => featuredIdsOf(vehicles), [vehicles]);
  const [ids, setIds] = useState<string[]>(saved);
  useEffect(() => { setIds(saved); }, [saved]);
  const byId = useMemo(() => new Map(vehicles.filter((v) => v.id).map((v) => [String(v.id), v])), [vehicles]);
  const chosen = ids.map((id) => byId.get(id)).filter((v): v is FeaturedVehicle => !!v);
  const available = vehicles.filter((v) => v.id && !ids.includes(String(v.id)));
  const changed = ids.join(',') !== saved.join(',');

  const move = (index: number, step: -1 | 1) => setIds((list) => {
    const next = [...list]; const target = index + step;
    if (target < 0 || target >= next.length) return list;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

  return (
    <View style={styles.panel}>
      <View style={styles.head}>
        <View style={{ flex: 1, minWidth: 220 }}>
          <Text style={styles.title}>Veículos em destaque</Text>
          <Text style={styles.sub}>Escolha até {MAX} veículos. Eles aparecem primeiro no site: o 1º vai para o cartão grande do topo e todos entram na seção “Destaques”, nesta ordem.</Text>
        </View>
        <AnimatedPressable disabled={busy || !changed} onPress={() => void onSave(ids)} accessibilityRole="button" style={[styles.publish, (busy || !changed) && { opacity: 0.55 }]}>
          {busy ? <ActivityIndicator color="#111" /> : <><Feather name="upload-cloud" size={16} color="#111" /><Text style={styles.publishText}>{changed ? 'Publicar destaques no site' : 'Destaques publicados'}</Text></>}
        </AnimatedPressable>
      </View>

      <Text style={styles.section}>NO SITE ({chosen.length}/{MAX})</Text>
      {chosen.length === 0 && <View style={styles.empty}><Feather name="star" size={20} color="#777" /><Text style={styles.emptyText}>Nenhum destaque ainda. Adicione veículos da lista abaixo.</Text></View>}
      {chosen.map((v, index) => (
        <View key={v.id} style={[styles.row, styles.rowChosen]}>
          <View style={styles.rank}><Text style={styles.rankText}>{index + 1}</Text></View>
          <Thumb uri={v.image_url} />
          <Info v={v} note={index === 0 ? 'Cartão grande do topo' : undefined} />
          <AnimatedPressable disabled={index === 0} onPress={() => move(index, -1)} accessibilityLabel={`Subir ${v.brand} ${v.model}`} style={[styles.icon, index === 0 && { opacity: 0.3 }]}><Feather name="arrow-up" size={17} color="#FFF" /></AnimatedPressable>
          <AnimatedPressable disabled={index === chosen.length - 1} onPress={() => move(index, 1)} accessibilityLabel={`Descer ${v.brand} ${v.model}`} style={[styles.icon, index === chosen.length - 1 && { opacity: 0.3 }]}><Feather name="arrow-down" size={17} color="#FFF" /></AnimatedPressable>
          <AnimatedPressable onPress={() => setIds((list) => list.filter((id) => id !== v.id))} accessibilityLabel={`Tirar ${v.brand} ${v.model} dos destaques`} style={styles.icon}><Feather name="x" size={17} color="#FF8E8E" /></AnimatedPressable>
        </View>
      ))}

      <Text style={[styles.section, { marginTop: 22 }]}>ADICIONAR AOS DESTAQUES</Text>
      {available.length === 0 && <Text style={styles.emptyText}>Todos os veículos cadastrados já estão nos destaques.</Text>}
      {available.map((v) => {
        const full = ids.length >= MAX;
        const hidden = v.active === false;
        return (
          <View key={v.id} style={styles.row}>
            <Thumb uri={v.image_url} />
            <Info v={v} note={hidden ? 'Oculto do site: publique o veículo para ele aparecer' : undefined} />
            <AnimatedPressable disabled={full || hidden} onPress={() => setIds((list) => [...list, String(v.id)])} accessibilityRole="button" style={[styles.add, (full || hidden) && { opacity: 0.4 }]}>
              <Feather name="star" size={15} color={YELLOW} /><Text style={styles.addText}>{full ? 'Limite atingido' : 'Destacar'}</Text>
            </AnimatedPressable>
          </View>
        );
      })}
    </View>
  );
}

function Thumb({ uri }: { uri?: string }) {
  return uri ? <Image source={{ uri }} style={styles.thumb} /> : <View style={[styles.thumb, { alignItems: 'center', justifyContent: 'center' }]}><Feather name="camera-off" size={18} color="#999" /></View>;
}
function Info({ v, note }: { v: FeaturedVehicle; note?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={styles.name} numberOfLines={1}>{v.brand} {v.model}</Text>
      <Text style={styles.meta} numberOfLines={1}>{v.year} · R$ {Number(v.price).toLocaleString('pt-BR')}</Text>
      {!!note && <Text style={[styles.meta, { color: YELLOW }]} numberOfLines={1}>{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: '#171717', padding: 22, borderRadius: 16, borderWidth: 1, borderColor: '#292929', marginBottom: 28 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 20 },
  title: { color: '#FFF', fontFamily: font, fontWeight: '900', fontSize: 21 },
  sub: { color: '#A7A7A7', fontFamily: font, fontSize: 13, lineHeight: 20, marginTop: 6, maxWidth: 560 },
  publish: { minHeight: 46, paddingHorizontal: 18, borderRadius: 10, backgroundColor: YELLOW, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  publishText: { color: '#111', fontFamily: font, fontWeight: '900', fontSize: 14 },
  section: { color: YELLOW, fontFamily: font, fontWeight: '800', fontSize: 11, letterSpacing: 1.4, marginBottom: 10 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: '#3A3A3A' },
  emptyText: { color: '#AAA', fontFamily: font, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#101010', borderWidth: 1, borderColor: '#292929', borderRadius: 12, padding: 10, marginBottom: 8 },
  rowChosen: { borderColor: '#5A4A19', backgroundColor: '#1A170D' },
  rank: { width: 28, height: 28, borderRadius: 14, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  rankText: { color: '#111', fontWeight: '900', fontSize: 13 },
  thumb: { width: 76, height: 54, borderRadius: 8, backgroundColor: '#222' },
  name: { color: '#FFF', fontFamily: font, fontWeight: '700', fontSize: 14 },
  meta: { color: '#AAA', fontFamily: font, fontSize: 12, marginTop: 3 },
  icon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#242424' },
  add: { minHeight: 40, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#5A4A19', flexDirection: 'row', alignItems: 'center', gap: 7 },
  addText: { color: YELLOW, fontFamily: font, fontWeight: '800', fontSize: 13 },
});

import React, { useEffect, useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInRight, FadeInLeft, useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';
import { LUSTOSAO_API_URL, LUSTOSAO_PUBLISHABLE_KEY } from '../config';

// "Avalie seu carro": one question per screen, tap an answer and the next one slides in.
// At the end the visitor leaves the car, name, WhatsApp and optional photos; it lands in the admin panel.
const QUESTIONS: { q: string; icon: React.ComponentProps<typeof Feather>['name']; options: string[] }[] = [
  { q: 'Quantos quilômetros o carro tem?', icon: 'activity', options: ['Até 50 mil km', '50 a 100 mil km', 'Mais de 100 mil km'] },
  { q: 'Como está a lataria e a pintura?', icon: 'droplet', options: ['Impecável', 'Pequenos detalhes', 'Precisa de reparos'] },
  { q: 'As revisões foram feitas na concessionária?', icon: 'tool', options: ['Todas na concessionária', 'Algumas', 'Nenhuma'] },
  { q: 'O carro ainda está na garantia de fábrica?', icon: 'award', options: ['Sim, na garantia', 'Garantia já venceu', 'Não sei'] },
  { q: 'Quantos donos o carro já teve?', icon: 'users', options: ['Único dono', 'Segundo dono', 'Três ou mais'] },
  { q: 'Tem a chave reserva?', icon: 'key', options: ['Sim, tenho', 'Não tenho', 'Não sei'] },
  { q: 'Tem o manual do proprietário?', icon: 'book-open', options: ['Sim, completo', 'Só uma parte', 'Não tenho'] },
  { q: 'O carro já teve batida?', icon: 'shield', options: ['Nunca', 'Batida leve', 'Batida forte'] },
  { q: 'Como estão pneus e mecânica?', icon: 'settings', options: ['Tudo em ordem', 'Pequenos ajustes', 'Precisa de manutenção'] },
  { q: 'E a documentação?', icon: 'file-text', options: ['Quitado e em dia', 'Ainda financiado', 'Tem pendências'] },
];
const MAX_PHOTOS = 8;
const YELLOW = '#FFC107';
const web = (style: object) => (Platform.OS === 'web' ? style : {}) as any;

type Photo = { blob: Blob; url: string };

async function shrink(file: File): Promise<Blob> {
  // Phone photos are huge: send a 1600px JPEG instead, which is plenty to evaluate the car.
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => { const i = new window.Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale); canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('foto'))), 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(url); }
}

export function EvaluateCar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const compact = width < 640;
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<(string | null)[]>(Array(QUESTIONS.length).fill(null));
  const [car, setCar] = useState(''); const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [sending, setSending] = useState(false); const [error, setError] = useState(''); const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const total = QUESTIONS.length + 1;

  useEffect(() => {
    if (open) return;
    // Reset a moment after closing so the next visit starts fresh.
    const t = setTimeout(() => { setStep(0); setAnswers(Array(QUESTIONS.length).fill(null)); setCar(''); setName(''); setPhone(''); setPhotos((p) => { p.forEach((x) => URL.revokeObjectURL(x.url)); return []; }); setError(''); setDone(false); }, 300);
    return () => clearTimeout(t);
  }, [open]);

  const go = (to: number) => { setDir(to > step ? 1 : -1); setStep(to); setError(''); };
  const choose = (option: string) => {
    setAnswers((a) => { const n = [...a]; n[step] = option; return n; });
    setTimeout(() => go(step + 1), reduce ? 0 : 260);
  };
  const progress = useAnimatedStyle(() => ({ width: withTiming(`${((done ? total : step) / total) * 100}%` as any, { duration: 380 }) }), [step, done]);

  const pick = async (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, room);
    const out: Photo[] = [];
    for (const f of list) { try { const blob = await shrink(f); out.push({ blob, url: URL.createObjectURL(blob) }); } catch { /* skip unreadable */ } }
    setPhotos((p) => [...p, ...out]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const send = async () => {
    if (car.trim().length < 2) return setError('Diga qual é o carro (marca, modelo e ano).');
    if (name.trim().length < 2) return setError('Informe seu nome.');
    if (phone.replace(/\D/g, '').length < 10) return setError('Informe seu WhatsApp com DDD.');
    setSending(true); setError('');
    try {
      const res = await fetch(LUSTOSAO_API_URL, { method: 'POST', headers: { 'content-type': 'application/json', apikey: LUSTOSAO_PUBLISHABLE_KEY },
        body: JSON.stringify({ action: 'evaluation_submit', car, name, phone, photo_count: photos.length, answers: QUESTIONS.map((x, i) => ({ q: x.q, a: answers[i] })) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não foi possível enviar agora.');
      await Promise.all((data.uploads as string[]).map((u, i) => fetch(u, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: photos[i].blob })));
      setDone(true);
    } catch (e) { setError((e as Error).message || 'Não foi possível enviar agora.'); } finally { setSending(false); }
  };

  const enter = reduce ? undefined : (dir === 1 ? FadeInRight : FadeInLeft).duration(320).springify().damping(18);
  const q = QUESTIONS[step];
  const input = [styles.input, web({ outlineStyle: 'none' })];

  return <Modal visible={open} transparent animationType={reduce ? 'none' : 'fade'} onRequestClose={onClose}>
    <View style={[styles.backdrop, web({ backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' })]}>
      <Pressable accessibilityLabel="Fechar" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={[styles.card, { width: Math.min(width - 24, 560), maxHeight: height - 32 }, web({ backdropFilter: 'blur(24px) saturate(160%)', WebkitBackdropFilter: 'blur(24px) saturate(160%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 30px 60px -20px rgba(0,0,0,.7)' })]}>
        <View style={styles.top}>
          {step > 0 && !done ? <Pressable onPress={() => go(step - 1)} accessibilityLabel="Pergunta anterior" style={styles.iconBtn}><Feather name="arrow-left" size={18} color="#fff" /></Pressable> : <View style={{ width: 38 }} />}
          <Text style={styles.kicker}>{done ? 'Enviado' : step < QUESTIONS.length ? `Pergunta ${step + 1} de ${QUESTIONS.length}` : 'Último passo'}</Text>
          <Pressable onPress={onClose} accessibilityLabel="Fechar avaliação" style={styles.iconBtn}><Feather name="x" size={18} color="#fff" /></Pressable>
        </View>
        <View style={styles.track}><Animated.View style={[styles.fill, progress]} /></View>

        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: compact ? 18 : 26, paddingTop: 22 }} keyboardShouldPersistTaps="handled">
          {done ? <Animated.View entering={reduce ? undefined : FadeIn.duration(400)} style={{ alignItems: 'center', gap: 12, paddingVertical: 18 }}>
            <View style={styles.okIcon}><Feather name="check" size={30} color="#111" /></View>
            <Text style={[styles.title, { textAlign: 'center' }]}>Recebemos sua avaliação!</Text>
            <Text style={[styles.lead, { textAlign: 'center' }]}>A equipe da Lustosão vai analisar e chamar você no WhatsApp com a proposta.</Text>
            <Pressable onPress={onClose} style={[styles.send, { marginTop: 10, alignSelf: 'stretch' }]}><Text style={styles.sendText}>Fechar</Text></Pressable>
          </Animated.View>
          : step < QUESTIONS.length ? <Animated.View key={step} entering={enter}>
            <View style={styles.qIcon}><Feather name={q.icon} size={20} color={YELLOW} /></View>
            <Text style={[styles.title, compact && { fontSize: 23, lineHeight: 29 }]}>{q.q}</Text>
            <View style={{ gap: 10, marginTop: 20 }}>
              {q.options.map((o, i) => {
                const on = answers[step] === o;
                return <Animated.View key={o} entering={reduce ? undefined : FadeInRight.delay(60 + i * 60).duration(280)}>
                  <Pressable onPress={() => choose(o)} accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={({ hovered }: any) => [styles.option, on && styles.optionOn, hovered && !on && { backgroundColor: 'rgba(255,255,255,0.12)' }, web({ transition: 'background-color .18s ease, border-color .18s ease, transform .18s ease', cursor: 'pointer' })]}>
                    <View style={[styles.letter, on && { backgroundColor: '#111' }]}><Text style={[styles.letterText, on && { color: YELLOW }]}>{'ABC'[i]}</Text></View>
                    <Text style={[styles.optionText, on && { color: '#111' }]}>{o}</Text>
                    {on && <Feather name="check" size={18} color="#111" />}
                  </Pressable>
                </Animated.View>;
              })}
            </View>
          </Animated.View>
          : <Animated.View key="final" entering={enter} style={{ gap: 12 }}>
            <Text style={[styles.title, compact && { fontSize: 23, lineHeight: 29 }]}>Agora, sobre você e o carro</Text>
            <TextInput value={car} onChangeText={setCar} placeholder="Carro (ex.: Toyota Corolla XEi 2020)" placeholderTextColor="rgba(255,255,255,.45)" style={input} maxLength={120} />
            <TextInput value={name} onChangeText={setName} placeholder="Seu nome" placeholderTextColor="rgba(255,255,255,.45)" style={input} maxLength={80} autoComplete="name" />
            <TextInput value={phone} onChangeText={setPhone} placeholder="WhatsApp com DDD" placeholderTextColor="rgba(255,255,255,.45)" style={input} maxLength={20} keyboardType="phone-pad" autoComplete="tel" />
            <Text style={[styles.lead, { marginTop: 6 }]}>Fotos do veículo (opcional, até {MAX_PHOTOS}): frente, traseira, laterais, painel e bancos.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {photos.map((p, i) => <Animated.View key={p.url} entering={reduce ? undefined : FadeIn.duration(250)} style={styles.thumb}>
                <Image source={{ uri: p.url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                <Pressable onPress={() => setPhotos((l) => l.filter((_, j) => j !== i))} accessibilityLabel={`Remover foto ${i + 1}`} style={styles.thumbX}><Feather name="x" size={13} color="#fff" /></Pressable>
              </Animated.View>)}
              {photos.length < MAX_PHOTOS && Platform.OS === 'web' && <Pressable onPress={() => fileRef.current?.click()} accessibilityRole="button" accessibilityLabel="Adicionar fotos" style={[styles.thumb, styles.addPhoto]}>
                <Feather name="camera" size={20} color={YELLOW} /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Adicionar</Text>
              </Pressable>}
            </View>
            {Platform.OS === 'web' && React.createElement('input', { ref: fileRef, type: 'file', accept: 'image/*', multiple: true, style: { display: 'none' }, onChange: (e: any) => pick(e.target.files) })}
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Pressable onPress={send} disabled={sending} accessibilityRole="button" style={[styles.send, sending && { opacity: 0.7 }, web({ cursor: 'pointer' })]}>
              <Feather name={sending ? 'loader' : 'send'} size={18} color="#111" />
              <Text style={styles.sendText}>{sending ? (photos.length ? 'Enviando fotos...' : 'Enviando...') : 'Enviar para a equipe avaliar'}</Text>
            </Pressable>
          </Animated.View>}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const font = 'Satoshi, Arial, sans-serif';
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 26, backgroundColor: 'rgba(48,48,48,0.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 14 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  kicker: { color: 'rgba(255,255,255,0.75)', fontFamily: font, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  track: { height: 4, marginHorizontal: 18, marginTop: 12, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: YELLOW, borderRadius: 4 },
  qIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,193,7,0.14)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { color: '#fff', fontFamily: font, fontSize: 27, lineHeight: 33, fontWeight: '700', letterSpacing: -0.4 },
  lead: { color: 'rgba(255,255,255,0.72)', fontFamily: font, fontSize: 14, lineHeight: 20 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  optionOn: { backgroundColor: YELLOW, borderColor: YELLOW },
  letter: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  letterText: { color: '#fff', fontFamily: font, fontWeight: '800', fontSize: 13 },
  optionText: { flex: 1, color: '#fff', fontFamily: font, fontSize: 16, fontWeight: '600' },
  input: { minHeight: 52, borderRadius: 14, paddingHorizontal: 14, color: '#fff', fontFamily: font, fontSize: 15, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  thumb: { width: 74, height: 74, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)' },
  thumbX: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' },
  addPhoto: { alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,193,7,0.6)' },
  error: { color: '#FF8A80', fontFamily: font, fontSize: 13, fontWeight: '600' },
  send: { minHeight: 56, borderRadius: 999, backgroundColor: YELLOW, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 6 },
  sendText: { color: '#111', fontFamily: font, fontSize: 16, fontWeight: '800' },
  okIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
});

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { ActivityIndicator, Image, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LUSTOSAO_API_URL, LUSTOSAO_PUBLISHABLE_KEY } from '../config';
import { FeaturedManager } from '../components/FeaturedManager';

const PHOTO_SLOTS = [
  { key: 'frente', title: 'Frente', hint: 'Foto frontal do carro', icon: 'camera' },
  { key: 'traseira', title: 'Traseira', hint: 'Foto da parte de trás', icon: 'camera' },
  { key: 'lateral', title: 'Lateral', hint: 'Foto de lado', icon: 'camera' },
  { key: 'externa', title: 'Exterior', hint: 'Visão externa em ângulo', icon: 'camera' },
  { key: 'interna', title: 'Interior', hint: 'Painel e bancos', icon: 'camera' },
] as const;
type PhotoSlot = typeof PHOTO_SLOTS[number]['key'];
type WMOption = { value: string; label: string; type?: string };
type WMVehicleData = { modality?: string; ad_type?: string; brand_code?: string; model_code?: string; version_code?: string; transmission?: string; transmission_label?: string; doors?: string; color?: string; color_label?: string; fuel?: string; fuel_label?: string; manufacture_year?: string; model_year?: string; ad_id?: string; status?: string; published_at?: string };
type Vehicle = { featured?: boolean; featured_order?: number | null; id?: string; brand: string; model: string; year: string; mileage: string; price: string; vehicle_type: string; description: string; image_url: string; image_urls?: string[]; image_slots?: Partial<Record<PhotoSlot, string>>; webmotors_data?: WMVehicleData; active: boolean };
const blank = (): Vehicle => ({ brand: '', model: '', year: '', mileage: '', price: '', vehicle_type: 'Carro', description: '', image_url: '', image_urls: [], image_slots: {}, webmotors_data: {}, active: true });
const baseHeaders = { 'content-type': 'application/json', apikey: LUSTOSAO_PUBLISHABLE_KEY };
const ADMIN_SESSION_KEY = 'lustosao-admin-session';
const LEGACY_SESSION_KEY = 'lustosao-admin-token';
const WEBMOTORS_ACCOUNT_TEST_KEY = 'lustosao-webmotors-account-login-tested';
const ADMIN_SESSION_DURATION = 3 * 60 * 60 * 1000;
type AdminSession = { token: string | null; expiresAt: number | null; username?: string };

function readAdminSession(): AdminSession {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return { token: null, expiresAt: null };
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as AdminSession;
      if (stored.token && stored.expiresAt && stored.expiresAt > Date.now()) return stored;
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
    }

    const legacyToken = window.sessionStorage.getItem(LEGACY_SESSION_KEY);
    if (legacyToken) {
      const migrated = { token: legacyToken, expiresAt: Date.now() + ADMIN_SESSION_DURATION };
      window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(migrated));
      window.sessionStorage.removeItem(LEGACY_SESSION_KEY);
      window.localStorage.removeItem('lustosao-webmotors-setup');
      return migrated;
    }
  } catch {
    return { token: null, expiresAt: null };
  }
  return { token: null, expiresAt: null };
}

async function request(action: string, data: Record<string, unknown> = {}, token?: string) {
  const response = await fetch(LUSTOSAO_API_URL, { method: 'POST', headers: { ...baseHeaders, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ action, ...data }) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Não foi possível concluir a operação.');
  return result;
}
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.readAsDataURL(file);
  });
}
function CatalogSelect({ label, value, options, onChange }: { label: string; value?: string; options: WMOption[]; onChange: (value: string) => void }) {
  const select = React.createElement('select', { value: value || '', onChange: (event: any) => onChange(event.currentTarget.value), style: { width: '100%', minHeight: 44, backgroundColor: '#101010', border: '1px solid #343434', borderRadius: 10, color: value ? '#FFF' : '#999', padding: '0 12px', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14 } },
    React.createElement('option', { value: '' }, `Selecione ${label.toLowerCase()}`),
    ...options.map((option) => React.createElement('option', { key: option.value, value: option.value }, option.label)));
  return <View style={styles.field}><Text style={styles.label}>{label}</Text>{select}</View>;
}
function WebmotorsLogo() {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 23, height: 23, borderRadius: 12, backgroundColor: '#E31C3D', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFF', fontSize: 9, fontWeight: '900' }}>WM</Text></View><Text style={{ color: '#FFF', fontFamily: 'Arial, sans-serif', fontWeight: '800', fontSize: 14, letterSpacing: -.4 }}>webmotors</Text></View>;
}
const money = (raw: string) => Number(raw.replace(/[^\d,]/g, '').replace(',', '.'));

export function AdminPage() {
  const [session, setSession] = useState<AdminSession>(readAdminSession);
  const token = session.token;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState<Vehicle>(blank());
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [slotFiles, setSlotFiles] = useState<Partial<Record<PhotoSlot, File>>>({});
  const slotPreviews = useMemo(() => {
    if (Platform.OS !== 'web' || typeof URL === 'undefined') return {} as Partial<Record<PhotoSlot, string>>;
    const previews: Partial<Record<PhotoSlot, string>> = {};
    PHOTO_SLOTS.forEach(({key}) => { if (slotFiles[key]) previews[key] = URL.createObjectURL(slotFiles[key]!); });
    return previews;
  }, [slotFiles]);
  useEffect(() => () => Object.values(slotPreviews).forEach((url) => { if (url) URL.revokeObjectURL(url); }), [slotPreviews]);
  const selectedPreviews = useMemo(() => Platform.OS === 'web' && typeof URL !== 'undefined' ? selectedFiles.map((file) => URL.createObjectURL(file)) : [], [selectedFiles]);
  useEffect(() => () => { selectedPreviews.forEach((url) => URL.revokeObjectURL(url)); }, [selectedPreviews]);
  const displayName = !session.username ? '' : session.username.toLowerCase() === 'kawaniadmin' ? 'Kawany' : session.username.charAt(0).toUpperCase() + session.username.slice(1);
  const [tab, setTab] = useState<'estoque' | 'destaques'>('estoque');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [webmotorsEmail, setWebmotorsEmail] = useState('');
  const [webmotorsAccountLoginTested, setWebmotorsAccountLoginTested] = useState(false);
  const [publishDestination, setPublishDestination] = useState<'site' | 'both'>('site');
  const [showIntegrationModal, setShowIntegrationModal] = useState(false);
  const [showPublishChoice, setShowPublishChoice] = useState(false);
  const [showWebmotorsDetails, setShowWebmotorsDetails] = useState(false);
  const [returnToPublish, setReturnToPublish] = useState(false);
  const [webmotorsCnpj, setWebmotorsCnpj] = useState('');
  const [webmotorsPassword, setWebmotorsPassword] = useState('');
  const [webmotorsHash, setWebmotorsHash] = useState('');
  const [webmotorsBusy, setWebmotorsBusy] = useState(false);
  const [webmotorsCatalogs, setWebmotorsCatalogs] = useState<Record<string, WMOption[]>>({});
  const [webmotorsModels, setWebmotorsModels] = useState<WMOption[]>([]);
  const [webmotorsVersions, setWebmotorsVersions] = useState<WMOption[]>([]);

  const loadVehicles = async (auth: string) => {
    try { const result = await request('admin_list', {}, auth); setVehicles(result.vehicles || []); }
    catch (e) { setError((e as Error).message); if ((e as Error).message.includes('Sessão')) logout(); }
  };
  useEffect(() => { if (token) void loadVehicles(token); }, [token]);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') setWebmotorsAccountLoginTested(window.sessionStorage.getItem(WEBMOTORS_ACCOUNT_TEST_KEY) === 'true');
  }, []);
  useEffect(() => {
    const wm = form.webmotors_data;
    if (showWebmotorsDetails && webmotorsHash && wm?.brand_code && webmotorsModels.length === 0) void loadWebmotorsModels(wm.brand_code);
  }, [showWebmotorsDetails, webmotorsHash, form.webmotors_data?.brand_code]);
  useEffect(() => {
    const modelCode = form.webmotors_data?.model_code;
    if (showWebmotorsDetails && webmotorsHash && modelCode && webmotorsModels.length > 0 && webmotorsVersions.length === 0) void loadWebmotorsVersions(modelCode);
  }, [showWebmotorsDetails, webmotorsHash, form.webmotors_data?.model_code, webmotorsModels.length]);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.localStorage.removeItem('lustosao-webmotors-setup');
  }, []);
  useEffect(() => {
    if (!session.token || !session.expiresAt || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const remaining = session.expiresAt - Date.now();
    if (remaining <= 0) {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      setSession({ token: null, expiresAt: null });
      setVehicles([]);
      setForm(blank());
      setWebmotorsHash(''); setWebmotorsCatalogs({}); setWebmotorsPassword(''); setWebmotorsEmail(''); setWebmotorsCnpj('');
      setNotice('Sua sessão expirou. Entre novamente.');
      return;
    }
    const timeout = window.setTimeout(() => {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      setSession({ token: null, expiresAt: null });
      setVehicles([]);
      setForm(blank());
      setWebmotorsHash(''); setWebmotorsCatalogs({}); setWebmotorsPassword(''); setWebmotorsEmail(''); setWebmotorsCnpj('');
      setNotice('Sua sessão expirou. Entre novamente.');
    }, remaining);
    return () => window.clearTimeout(timeout);
  }, [session.expiresAt, session.token]);

  function logout() {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      window.sessionStorage.removeItem(LEGACY_SESSION_KEY);
      window.localStorage.removeItem('lustosao-webmotors-setup');
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.sessionStorage.removeItem(WEBMOTORS_ACCOUNT_TEST_KEY);
    setWebmotorsAccountLoginTested(false);
    setSession({ token: null, expiresAt: null }); setVehicles([]); setForm(blank()); setWebmotorsHash(''); setWebmotorsCatalogs({}); setWebmotorsPassword(''); setWebmotorsEmail(''); setWebmotorsCnpj(''); setNotice('Sessão encerrada.');
  }
  async function login() {
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await request('login', { username, password });
      const nextSession = { token: result.token as string, expiresAt: Date.now() + ADMIN_SESSION_DURATION, username: String(result.username || username) };
      if (Platform.OS === 'web' && typeof window !== 'undefined') { window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(nextSession)); window.localStorage.removeItem('lustosao-webmotors-setup'); }
      setPassword(''); setSession(nextSession); setNotice('Acesso liberado.');
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function confirmWebmotorsAccountLogin() {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.sessionStorage.setItem(WEBMOTORS_ACCOUNT_TEST_KEY, 'true');
    setWebmotorsAccountLoginTested(true);
  }
  function openWebmotorsAccountLogin() {
    const url = 'https://www.webmotors.com.br/login';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    void import('react-native').then(({ Linking }) => Linking.openURL(url));
  }
  async function connectWebmotors() {
    if (!token) return;
    setWebmotorsBusy(true); setError('');
    try {
      const result = await request('webmotors_authenticate', { cnpj: webmotorsCnpj, email: webmotorsEmail, password: webmotorsPassword }, token);
      setWebmotorsHash(String(result.hash));
      setWebmotorsCatalogs(result.catalogs || {});
      setWebmotorsPassword('');
      setShowIntegrationModal(false);
      if (returnToPublish) { setShowPublishChoice(true); setReturnToPublish(false); }
    } catch (e) { setWebmotorsHash(''); setWebmotorsCatalogs({}); setError((e as Error).message); }
    finally { setWebmotorsBusy(false); }
  }
  async function loadWebmotorsModels(brandCode: string) {
    setWebmotorsModels([]); setWebmotorsVersions([]);
    if (!brandCode || !webmotorsHash || !token) return;
    try { const result = await request('webmotors_models', { hash: webmotorsHash, brand_code: brandCode }, token); setWebmotorsModels(result.options || []); }
    catch (e) { setError((e as Error).message); }
  }
  async function loadWebmotorsVersions(modelCode: string) {
    setWebmotorsVersions([]);
    if (!modelCode || !webmotorsHash || !token) return;
    try { const result = await request('webmotors_versions', { hash: webmotorsHash, model_code: modelCode }, token); setWebmotorsVersions(result.options || []); }
    catch (e) { setError((e as Error).message); }
  }
  function updateWebmotorsData(key: keyof WMVehicleData, value: string, label?: string) {
    const labelKey = key === 'transmission' ? 'transmission_label' : key === 'color' ? 'color_label' : undefined;
    setForm(old => ({ ...old, webmotors_data: { ...(old.webmotors_data || {}), [key]: value, ...(labelKey ? { [labelKey]: label || '' } : {}) } }));
  }
  function openPublishChoice() {
    setError(''); setNotice('');
    if (!form.brand.trim() || !form.model.trim() || !form.year.trim() || !money(form.price)) { setError('Preencha marca, modelo, ano e preço antes de publicar.'); return; }
    setShowPublishChoice(true);
  }
  async function choosePublishDestination(destination: 'site' | 'both') {
    setPublishDestination(destination); setError('');
    if (destination === 'site') { setShowPublishChoice(false); await save('site'); return; }
    if (!webmotorsHash) {
      setShowPublishChoice(false); setReturnToPublish(true); setShowIntegrationModal(true); return;
    }
    const wm = form.webmotors_data || {};
    const needed: (keyof WMVehicleData)[] = ['modality', 'brand_code', 'model_code', 'version_code', 'transmission', 'doors', 'color', 'fuel'];
    if (needed.some((key) => !wm[key])) { setShowPublishChoice(false); setShowWebmotorsDetails(true); return; }
    setShowPublishChoice(false); await save('both');
  }
  async function finishWebmotorsDetails() {
    const wm = form.webmotors_data || {};
    const needed: (keyof WMVehicleData)[] = ['modality', 'brand_code', 'model_code', 'version_code', 'transmission', 'doors', 'color', 'fuel'];
    if (needed.some((key) => !wm[key])) { setError('Complete os dados técnicos da Webmotors para este veículo.'); return; }
    setError(''); setShowWebmotorsDetails(false); await save('both');
  }
  async function save(destination: 'site' | 'both' = publishDestination) {
    if (!token) return;
    if (destination === 'both') {
      if (!webmotorsHash) { setError('Conecte sua conta Webmotors antes de publicar nos dois sites.'); return; }
      const wm = form.webmotors_data || {};
      const needed: (keyof WMVehicleData)[] = ['modality', 'brand_code', 'model_code', 'version_code', 'transmission', 'doors', 'color', 'fuel'];
      if (needed.some((key) => !wm[key])) { setError('Complete os dados técnicos da Webmotors para este veículo.'); return; }
    }
    setBusy(true); setError(''); setNotice('');
    let savedOnLustosao = false;
    try {
      const slots: Partial<Record<PhotoSlot, string>> = { ...(form.image_slots || {}) };
      const replaced = PHOTO_SLOTS.map(({ key }) => slotFiles[key] ? slots[key] : undefined).filter(Boolean);
      const gallery = [...(form.image_urls?.length ? form.image_urls : (form.image_url ? [form.image_url] : []))].filter((url) => !replaced.includes(url));
      for (const { key } of PHOTO_SLOTS) {
        const file = slotFiles[key];
        if (!file) continue;
        const base64 = await fileToBase64(file);
        const uploaded = await request('upload_vehicle_image', { mime_type: file.type, file_base64: base64 }, token);
        slots[key] = uploaded.image_url;
        gallery.push(uploaded.image_url);
      }
      for (const file of selectedFiles) {
        const base64 = await fileToBase64(file);
        const uploaded = await request('upload_vehicle_image', { mime_type: file.type, file_base64: base64 }, token);
        gallery.push(uploaded.image_url);
      }
      // Os cinco ângulos são sugestões, nunca campos obrigatórios.
      // Mantém a capa apenas quando alguma imagem foi informada.
      const uniqueGallery = Array.from(new Set([slots.frente, ...gallery].filter((uri): uri is string => !!uri)));
      const imageUrl = uniqueGallery[0] || '';
      const result = await request('save_vehicle', { vehicle: { ...form, price: money(form.price), image_url: imageUrl, image_urls: uniqueGallery, image_slots: slots } }, token);
      savedOnLustosao = true;
      setVehicles((old) => [result.vehicle, ...old.filter((item) => item.id !== result.vehicle.id)]);
      if (destination === 'both') {
        setForm({ ...result.vehicle, price: String(result.vehicle.price), image_url: imageUrl, image_urls: uniqueGallery, image_slots: slots });
        const published = await request('publish_webmotors', { hash: webmotorsHash, vehicle: { ...result.vehicle, image_url: imageUrl, image_urls: uniqueGallery, image_slots: slots } }, token);
        const updated = { ...result.vehicle, webmotors_data: published.webmotors_data };
        setVehicles((old) => old.map((item) => item.id === updated.id ? updated : item));
        setForm(blank()); setSelectedFiles([]); setSlotFiles({});
        setNotice(`Veículo anunciado no site Lustosão e na Webmotors${published.photo_errors?.length ? '. Confira as fotos da Webmotors.' : '.'}`);
      } else {
        setForm(blank()); setSelectedFiles([]); setSlotFiles({}); setNotice('Veículo salvo e publicado no estoque Lustosão.');
      }
    } catch (e) {
      setError(savedOnLustosao ? `O veículo foi salvo no site Lustosão, mas a Webmotors não confirmou o anúncio: ${(e as Error).message}` : (e as Error).message);
      if (savedOnLustosao && destination === 'both') setNotice('O anúncio está no site Lustosão. Corrija a mensagem acima e envie novamente para a Webmotors.');
    }
    finally { setBusy(false); }
  }
  async function saveFeatured(ids: string[]) {
    if (!token) return;
    setBusy(true); setError(''); setNotice('');
    try { const result = await request('set_featured', { ids }, token); setVehicles(result.vehicles || []); setNotice(ids.length ? 'Destaques publicados no site.' : 'Destaques removidos do site.'); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function remove(id?: string) {
    if (!token || !id) return;
    setBusy(true); setError('');
    try { await request('delete_vehicle', { id }, token); await loadVehicles(token); if (form.id === id) setForm(blank()); setNotice('Veículo excluído permanentemente.'); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function choosePhoto() {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.getElementById('lustosao-photo-input')?.click();
  }

  return <View style={styles.page}>
    <View style={styles.top}><Text style={styles.brand}>LUSTOSÃO <Text style={{ color: '#FFC107' }}>GESTÃO</Text></Text></View>
    {!token ? <View style={styles.loginWrap}><View style={styles.panel}><View style={styles.icon}><Feather name="lock" size={24} color="#FFC107"/></View><Text style={styles.title}>Acesso da gestão</Text><Text style={styles.sub}>Entre no painel para gerenciar o estoque de veículos.</Text><Text style={styles.label}>Usuário</Text><TextInput autoCapitalize="none" autoCorrect={false} value={username} onChangeText={setUsername} placeholder="Seu usuário" placeholderTextColor="#888" style={styles.input}/><Text style={styles.label}>Senha</Text><View style={styles.passwordRow}><TextInput secureTextEntry={!showPassword} value={password} onChangeText={setPassword} onSubmitEditing={login} placeholder="Sua senha" placeholderTextColor="#888" style={[styles.input, styles.passwordInput]}/><AnimatedPressable onPress={() => setShowPassword((visible) => !visible)} style={styles.passwordToggle} accessibilityRole="button" accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}><Feather name={showPassword ? 'eye-off' : 'eye'} size={19} color="#FFC107"/></AnimatedPressable></View><AnimatedPressable disabled={busy || !username || !password} onPress={login} style={[styles.primary, (busy || !username || !password) && { opacity: .6 }]}>{busy ? <ActivityIndicator color="#111"/> : <Text style={styles.primaryText}>Entrar</Text>}</AnimatedPressable>{!!error && <Text style={styles.error}>{error}</Text>}{!!notice && <Text style={styles.notice}>{notice}</Text>}</View></View>
    : <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.heading}><View><Text style={styles.eyebrow}>PAINEL DA LOJA</Text><Text style={[styles.title, { color: "#FFC107" }]}>Olá{displayName ? `, ${displayName}` : ''}!</Text><Text style={[styles.sub, { marginTop: 4, marginBottom: 0 }]}>Boas-vindas à gestão da Lustosão. Gerencie os veículos, as fotos e os destaques do site.</Text></View><View style={styles.headingActions}><AnimatedPressable accessibilityRole="button" onPress={() => { setError(''); setShowIntegrationModal(true); }} style={styles.integrationButton}><WebmotorsLogo/><Text style={styles.integrationText}>Integração</Text>{webmotorsHash && <Feather name="check-circle" size={14} color="#8AD69A"/>}</AnimatedPressable><AnimatedPressable onPress={logout} style={styles.logout}><Feather name="log-out" size={16} color="#FFC107"/><Text style={styles.backText}>Sair</Text></AnimatedPressable></View></View>
      <View style={styles.tabs} accessibilityRole={'tablist' as any}>
        {([['estoque', 'Estoque', 'truck'], ['destaques', 'Destaques', 'star']] as const).map(([key, label, icon]) => (
          <AnimatedPressable key={key} accessibilityRole={'tab' as any} accessibilityState={{ selected: tab === key }} onPress={() => { setTab(key); setError(''); setNotice(''); }} style={[styles.tab, tab === key && styles.tabActive]}>
            <Feather name={icon} size={15} color={tab === key ? '#111' : '#FFC107'} />
            <Text style={[styles.tabText, tab === key && { color: '#111' }]}>{label}{key === 'destaques' ? ` (${vehicles.filter(v => v.featured).length})` : ` (${vehicles.length})`}</Text>
          </AnimatedPressable>
        ))}
      </View>
      {tab === 'destaques' ? <><FeaturedManager vehicles={vehicles} busy={busy} onSave={saveFeatured} />{!!error && <Text style={styles.error}>{error}</Text>}{!!notice && <Text style={styles.notice}>{notice}</Text>}</> : <>
      <View style={styles.formPanel}><Text style={styles.formTitle}>{form.id ? 'Editar veículo' : 'Cadastrar veículo'}</Text><View style={styles.fields}>
        {([['brand','Marca'],['model','Modelo'],['year','Ano'],['mileage','Quilometragem'],['price','Preço (R$)'],['vehicle_type','Tipo']] as const).map(([key,label])=><View key={key} style={styles.field}><Text style={styles.label}>{label}</Text>{key === 'mileage' ? <View style={styles.mileageInputWrap}><Feather name="activity" size={16} color="#FFC107"/><TextInput keyboardType="numeric" value={form[key]} onChangeText={(value)=>setForm({...form,[key]:value})} placeholder="Ex.: 45.000 km" placeholderTextColor="#888" style={[styles.input,styles.mileageInput]}/></View> : <TextInput value={form[key]} onChangeText={(value)=>setForm({...form,[key]:value})} placeholder={label} placeholderTextColor="#888" style={styles.input}/>}</View>)}
      </View><Text style={styles.label}>Descrição e detalhes confirmados</Text><TextInput value={form.description} onChangeText={(description)=>setForm({...form,description})} placeholder="Inclua opcionais, estado de conservação, câmbio e combustível, se confirmados. Esses detalhes também podem ser encontrados pela busca do estoque." placeholderTextColor="#888" multiline style={[styles.input,styles.multiline]}/>
      <AnimatedPressable accessibilityRole={'checkbox' as any} accessibilityState={{ checked: !!form.featured }} onPress={() => setForm({ ...form, featured: !form.featured })} style={[styles.featureToggle, form.featured && styles.featureToggleOn]}>
        <View style={[styles.checkbox, form.featured && { backgroundColor: '#FFC107', borderColor: '#FFC107' }]}>{form.featured && <Feather name="check" size={14} color="#111" />}</View>
        <View style={{ flex: 1 }}><Text style={styles.featureTitle}>Mostrar em destaque no site</Text><Text style={styles.featureCopy}>O veículo entra na seção “Destaques”. A ordem é definida no menu Destaques.</Text></View>
        <Feather name="star" size={18} color="#FFC107" />
      </AnimatedPressable>
      <Text style={[styles.formTitle, { marginBottom: 7 }]}>Fotos por parte do veículo</Text>
      <Text style={[styles.sub, { marginTop: 0, marginBottom: 16 }]}>As cinco categorias são opcionais: preencha apenas as fotos que tiver. A prévia aparece antes de publicar. Se houver foto da frente, ela será usada como capa.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        {PHOTO_SLOTS.map(({key, title, hint}) => {
          const preview = slotPreviews[key] || form.image_slots?.[key];
          return <View key={key} style={{ width: 170, maxWidth: '100%', backgroundColor: '#202020', borderColor: preview ? '#FFC107' : '#484848', borderWidth: 1, borderRadius: 13, overflow: 'hidden' }}>
            <AnimatedPressable accessibilityRole="button" accessibilityLabel={`Anexar foto: ${title}`} onPress={() => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.getElementById(`lustosao-slot-${key}`)?.click(); }} style={{ height: 142, alignItems: 'center', justifyContent: 'center', backgroundColor: '#151515' }}>
              {preview ? <Image source={{ uri: preview }} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessibilityLabel={`Prévia: ${title}`}/> : <View style={{ alignItems: 'center', gap: 8 }}><Feather name="camera" size={28} color="#FFC107"/><Text style={{ color: '#FFC107', fontWeight: '800', fontSize: 13 }}>Adicionar foto</Text></View>}
            </AnimatedPressable>
            {Platform.OS === 'web' && <input id={`lustosao-slot-${key}`} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) setSlotFiles(old => ({ ...old, [key]: file })); event.currentTarget.value = ''; }}/>}
            <View style={{ padding: 12, gap: 5 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>{title}</Text>
              <Text style={{ color: '#AAAAAA', fontSize: 11, minHeight: 29 }}>{hint}</Text>
              {preview ? <View style={{ flexDirection: 'row', gap: 14, marginTop: 5 }}>
                <AnimatedPressable onPress={() => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.getElementById(`lustosao-slot-${key}`)?.click(); }}><Text style={{ color: '#FFC107', fontWeight: '800', fontSize: 12 }}>Trocar</Text></AnimatedPressable>
                <AnimatedPressable onPress={() => { setSlotFiles(old => { const next = { ...old }; delete next[key]; return next; }); const oldUrl = form.image_slots?.[key]; if (oldUrl) setForm(old => ({ ...old, image_slots: { ...old.image_slots, [key]: '' }, image_urls: (old.image_urls || []).filter(uri => uri !== oldUrl), image_url: old.image_url === oldUrl ? (old.image_urls || []).find(uri => uri !== oldUrl) || '' : old.image_url })); }}><Text style={{ color: '#EFA1A1', fontWeight: '700', fontSize: 12 }}>Remover</Text></AnimatedPressable>
              </View> : null}
            </View>
          </View>;
        })}
      </View>
      <Text style={[styles.label, { marginBottom: 8 }]}>Fotos adicionais (opcional)</Text>
      <AnimatedPressable onPress={choosePhoto} style={styles.photoPicker}><Feather name="image" size={19} color="#FFC107"/><Text style={styles.photoPickerText}>{selectedFiles.length ? `${selectedFiles.length} nova(s) foto(s) selecionada(s)` : 'Adicionar fotos do veículo (até 20)'}</Text></AnimatedPressable>
      {Platform.OS === 'web' && <input id="lustosao-photo-input" type="file" multiple accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(event)=>setSelectedFiles(Array.from(event.currentTarget.files || []).slice(0, 20))}/>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        {(form.image_urls?.length ? form.image_urls : form.image_url ? [form.image_url] : []).map((uri, index) => <View key={uri + index} style={{ position: 'relative' }}><Image source={{ uri }} style={styles.preview} resizeMode="cover"/><AnimatedPressable accessibilityLabel="Remover foto" onPress={() => { const next = (form.image_urls?.length ? form.image_urls : [form.image_url]).filter((_, i) => i !== index); setForm({ ...form, image_urls: next, image_url: next[0] || '' }); }} style={{ position: 'absolute', right: 5, top: 5, padding: 6, backgroundColor: '#000', borderRadius: 18 }}><Feather name="x" size={16} color="#FFF"/></AnimatedPressable></View>)}
        {selectedFiles.map((file, index) => <View key={file.name + index} style={{ width: 160, backgroundColor: '#252525', borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#494949' }}>
          {!!selectedPreviews[index] && <Image source={{ uri: selectedPreviews[index] }} resizeMode="cover" style={{ width: '100%', height: 110, backgroundColor: '#171717' }} accessibilityLabel={`Prévia da foto ${index + 1}`}/>}
          <View style={{ padding: 9 }}><Text style={{ color: '#FFF', fontSize: 11 }} numberOfLines={2}>{index === 0 && !(form.image_urls?.length || form.image_url) ? 'Foto principal · ' : ''}{file.name}</Text><AnimatedPressable accessibilityRole="button" accessibilityLabel={`Remover ${file.name}`} onPress={() => setSelectedFiles((files) => files.filter((_, i) => i !== index))} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 5 }}><Feather name="trash-2" size={13} color="#FFC107"/><Text style={{ color: '#FFC107', fontSize: 12, fontWeight: '700' }}>Remover</Text></AnimatedPressable></View>
        </View>)}
      </View>
      <View style={styles.actions}>{!!form.id && <AnimatedPressable onPress={()=>{setForm(blank());setSelectedFiles([]);setSlotFiles({});}} style={styles.secondary}><Text style={styles.backText}>Cancelar edição</Text></AnimatedPressable>}<AnimatedPressable disabled={busy} onPress={openPublishChoice} style={styles.primary}>{busy?<ActivityIndicator color="#111"/>:<Text style={styles.primaryText}>{form.id?'Salvar alterações':'Publicar veículo'}</Text>}</AnimatedPressable></View>
      {!!error && <Text style={styles.error}>{error}</Text>}{!!notice && <Text style={styles.notice}>{notice}</Text>}</View>
      <Text style={styles.formTitle}>Veículos cadastrados ({vehicles.length})</Text>
      {vehicles.length===0 ? <Text style={styles.empty}>Nenhum veículo cadastrado ainda.</Text> : vehicles.map((vehicle)=><View key={vehicle.id} style={styles.vehicleRow}>{vehicle.image_url ? <Image source={{uri:vehicle.image_url}} style={styles.thumb}/> : <View style={[styles.thumb, { alignItems: 'center', justifyContent: 'center' }]}><Feather name="camera-off" size={20} color="#999" /></View>}<View style={{flex:1}}><Text style={styles.vehicleTitle}>{vehicle.brand} {vehicle.model}</Text><Text style={styles.vehicleMeta}>{vehicle.year} · {vehicle.mileage || 'Km não informado'} · R$ {Number(vehicle.price).toLocaleString('pt-BR')}</Text><Text style={[styles.vehicleMeta,{color:vehicle.active?'#80D7A0':'#E9A6A6'}]}>{vehicle.active?'Publicado':'Oculto do site'}{vehicle.featured ? <Text style={{ color: '#FFC107' }}>  ★ Destaque</Text> : null}</Text></View><AnimatedPressable onPress={()=>{setForm({...vehicle,price:String(vehicle.price)});setSelectedFiles([]);setSlotFiles({});}} style={styles.iconButton}><Feather name="edit-2" size={17} color="#FFC107"/></AnimatedPressable><AnimatedPressable onPress={()=>void remove(vehicle.id)} style={styles.iconButton}><Feather name="trash-2" size={17} color="#FF8E8E"/></AnimatedPressable></View>)}
      </>}
    </ScrollView>}
    <Modal visible={showIntegrationModal} transparent animationType="fade" onRequestClose={() => { setShowIntegrationModal(false); setReturnToPublish(false); }}>
      <View style={styles.modalBackdrop}><View style={styles.modalPanel}>
        <View style={styles.modalHeader}><View><WebmotorsLogo/><Text style={styles.modalCopy}>Integração da conta</Text></View><AnimatedPressable accessibilityRole="button" accessibilityLabel="Fechar integração" onPress={() => { setShowIntegrationModal(false); setReturnToPublish(false); }} style={styles.modalClose}><Feather name="x" size={20} color="#DDD"/></AnimatedPressable></View>
        {webmotorsHash ? <><View style={styles.connectionRow}><Feather name="check-circle" size={18} color="#86D69A"/><Text style={styles.connectionText}>Conta conectada · {webmotorsEmail}</Text><AnimatedPressable onPress={() => { setWebmotorsHash(''); setWebmotorsCatalogs({}); setWebmotorsModels([]); setWebmotorsVersions([]); }}><Text style={styles.linkText}>Desconectar</Text></AnimatedPressable></View><Text style={styles.helper}>A conta está pronta. Ao publicar um veículo, escolha “Site + Webmotors”.</Text></> : <>
          <Text style={styles.modalCopy}>Conecte a conta Lustosão para anunciar no site e na Webmotors.</Text><TextInput autoCapitalize="none" keyboardType="email-address" value={webmotorsEmail} onChangeText={setWebmotorsEmail} placeholder="E-mail da conta" placeholderTextColor="#888" style={styles.input}/><TextInput keyboardType="numeric" value={webmotorsCnpj} onChangeText={setWebmotorsCnpj} placeholder="CNPJ da conta" placeholderTextColor="#888" style={styles.input}/><TextInput secureTextEntry value={webmotorsPassword} onChangeText={setWebmotorsPassword} placeholder="Senha Webmotors" placeholderTextColor="#888" style={styles.input}/><Text style={styles.helper}>A Webmotors exige e-mail, CNPJ e senha para conectar. A senha é usada somente na autenticação.</Text><AnimatedPressable disabled={webmotorsBusy || !webmotorsEmail || !webmotorsCnpj || !webmotorsPassword} onPress={connectWebmotors} style={[styles.primary, { opacity: webmotorsBusy || !webmotorsEmail || !webmotorsCnpj || !webmotorsPassword ? .6 : 1 }]}>{webmotorsBusy ? <ActivityIndicator color="#111"/> : <Text style={styles.primaryText}>Conectar por API</Text>}</AnimatedPressable><Text style={[styles.helper, { textAlign: 'center', marginTop: 12 }]}>Quer testar o acesso à conta sem CNPJ?</Text><AnimatedPressable accessibilityRole="button" onPress={openWebmotorsAccountLogin} style={styles.secondary}><Text style={styles.backText}>Entrar na Webmotors com e-mail e celular</Text></AnimatedPressable><Text style={styles.helper}>Abrimos o login oficial em outra aba. A Webmotors pode pedir senha e código enviado ao celular.</Text><AnimatedPressable accessibilityRole="button" onPress={confirmWebmotorsAccountLogin} style={[styles.secondary, { marginTop: 8 }]}><Text style={styles.backText}>Já entrei na conta</Text></AnimatedPressable>{webmotorsAccountLoginTested && <Text style={styles.notice}>Acesso confirmado por você · API de anúncios ainda não autenticada.</Text>}
        </>}
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View></View>
    </Modal>
    <Modal visible={showPublishChoice} transparent animationType="fade" onRequestClose={() => setShowPublishChoice(false)}>
      <View style={styles.modalBackdrop}><View style={styles.modalPanel}>
        <View style={styles.modalHeader}><View><Text style={styles.modalTitle}>Onde publicar este veículo?</Text><Text style={styles.modalCopy}>Escolha o destino do anúncio.</Text></View><AnimatedPressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => setShowPublishChoice(false)} style={styles.modalClose}><Feather name="x" size={20} color="#DDD"/></AnimatedPressable></View>
        <AnimatedPressable disabled={busy} onPress={() => void choosePublishDestination('site')} style={styles.publishOption}><Feather name="globe" size={20} color="#FFC107"/><View style={{ flex: 1 }}><Text style={styles.publishOptionTitle}>Somente no site Lustosão</Text><Text style={styles.publishOptionCopy}>Publicar normalmente no estoque do site.</Text></View><Feather name="chevron-right" size={18} color="#AAA"/></AnimatedPressable>
        <AnimatedPressable disabled={busy} onPress={() => void choosePublishDestination('both')} style={styles.publishOption}><WebmotorsLogo/><View style={{ flex: 1 }}><Text style={styles.publishOptionTitle}>Site + Webmotors</Text><Text style={styles.publishOptionCopy}>Enviar o mesmo veículo às duas plataformas.</Text></View><Feather name="chevron-right" size={18} color="#AAA"/></AnimatedPressable>
      </View></View>
    </Modal>
    <Modal visible={showWebmotorsDetails} transparent animationType="fade" onRequestClose={() => { setShowWebmotorsDetails(false); setError(''); }}>
      <View style={styles.modalBackdrop}><View style={[styles.modalPanel, { maxWidth: 760 }]}>
        <View style={styles.modalHeader}><View><Text style={styles.modalTitle}>Dados do anúncio Webmotors</Text><Text style={styles.modalCopy}>Selecione os dados técnicos para enviar nas duas plataformas.</Text></View><AnimatedPressable accessibilityRole="button" accessibilityLabel="Fechar dados do anúncio" onPress={() => { setShowWebmotorsDetails(false); setError(''); }} style={styles.modalClose}><Feather name="x" size={20} color="#DDD"/></AnimatedPressable></View>
        <ScrollView style={{ maxHeight: '68vh' as any }} contentContainerStyle={styles.fields}>
          <CatalogSelect label="Modalidade de anúncio" value={form.webmotors_data?.modality} options={webmotorsCatalogs.modalities || []} onChange={(value) => { const option = (webmotorsCatalogs.modalities || []).find(item => item.value === value); updateWebmotorsData('modality', value); updateWebmotorsData('ad_type', option?.type || 'Carro'); }}/>
          <CatalogSelect label="Marca" value={form.webmotors_data?.brand_code} options={webmotorsCatalogs.brands || []} onChange={(value) => { updateWebmotorsData('brand_code', value); updateWebmotorsData('model_code', ''); updateWebmotorsData('version_code', ''); void loadWebmotorsModels(value); }}/>
          <CatalogSelect label="Modelo" value={form.webmotors_data?.model_code} options={webmotorsModels} onChange={(value) => { updateWebmotorsData('model_code', value); updateWebmotorsData('version_code', ''); void loadWebmotorsVersions(value); }}/>
          <CatalogSelect label="Versão" value={form.webmotors_data?.version_code} options={webmotorsVersions} onChange={(value) => updateWebmotorsData('version_code', value)}/>
          <CatalogSelect label="Câmbio" value={form.webmotors_data?.transmission} options={webmotorsCatalogs.transmissions || []} onChange={(value) => updateWebmotorsData('transmission', value, (webmotorsCatalogs.transmissions || []).find(item => item.value === value)?.label)}/>
          <CatalogSelect label="Número de portas" value={form.webmotors_data?.doors} options={webmotorsCatalogs.doors || []} onChange={(value) => updateWebmotorsData('doors', value)}/>
          <CatalogSelect label="Cor" value={form.webmotors_data?.color} options={webmotorsCatalogs.colors || []} onChange={(value) => updateWebmotorsData('color', value, (webmotorsCatalogs.colors || []).find(item => item.value === value)?.label)}/>
          <CatalogSelect label="Combustível" value={form.webmotors_data?.fuel} options={webmotorsCatalogs.fuels || []} onChange={(value) => updateWebmotorsData('fuel', value, (webmotorsCatalogs.fuels || []).find(item => item.value === value)?.label)}/>
        </ScrollView>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <View style={[styles.actions, { marginTop: 14 }]}><AnimatedPressable onPress={() => { setShowWebmotorsDetails(false); setError(''); }} style={styles.secondary}><Text style={styles.backText}>Cancelar</Text></AnimatedPressable><AnimatedPressable disabled={busy} onPress={() => void finishWebmotorsDetails()} style={styles.primary}>{busy ? <ActivityIndicator color="#111"/> : <Text style={styles.primaryText}>Publicar nos dois</Text>}</AnimatedPressable></View>
      </View></View>
    </Modal>
  </View>;
}

const styles=StyleSheet.create({tabs:{flexDirection:'row',gap:8,marginBottom:18},tab:{minHeight:44,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:16,borderRadius:999,borderWidth:1,borderColor:'#414141',backgroundColor:'#171717'},tabActive:{backgroundColor:'#FFC107',borderColor:'#FFC107'},tabText:{color:'#FFF',fontFamily:'Satoshi, Arial, sans-serif',fontWeight:'800',fontSize:14},featureToggle:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:12,borderWidth:1,borderColor:'#343434',backgroundColor:'#101010',marginBottom:22},featureToggleOn:{borderColor:'#5A4A19',backgroundColor:'#1A170D'},checkbox:{width:22,height:22,borderRadius:6,borderWidth:2,borderColor:'#666',alignItems:'center',justifyContent:'center'},featureTitle:{color:'#FFF',fontFamily:'Satoshi, Arial, sans-serif',fontWeight:'800',fontSize:14},featureCopy:{color:'#AAA',fontFamily:'Satoshi, Arial, sans-serif',fontSize:12,marginTop:3},page:{flex:1,minHeight:'100vh' as any,backgroundColor:'#0A0A0A'},top:{height:70,paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderBottomColor:'#242424'},back:{flexDirection:'row',alignItems:'center',gap:8},backText:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:13},brand:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:16,fontStyle:'italic'},loginWrap:{flex:1,alignItems:'center',justifyContent:'center',padding:20},panel:{width:'100%',maxWidth:440,backgroundColor:'#171717',padding:28,borderRadius:18,borderWidth:1,borderColor:'#292929'},icon:{width:48,height:48,borderRadius:24,backgroundColor:'#28220E',alignItems:'center',justifyContent:'center',marginBottom:18},title:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:28},sub:{color:'#A7A7A7',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400',fontSize:14,lineHeight:21,marginTop:8,marginBottom:24},label:{color:'#D4D4D4',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:12,marginBottom:7},helper:{color:'#A7A7A7',fontFamily:'Satoshi, Arial, sans-serif',fontSize:12,lineHeight:18,marginBottom:14},choiceRow:{flexDirection:'row',flexWrap:'wrap',gap:9,marginBottom:16},choice:{minHeight:42,borderWidth:1,borderColor:'#484848',borderRadius:10,paddingHorizontal:13,justifyContent:'center',alignItems:'center'},choiceSelected:{borderColor:'#FFC107',backgroundColor:'#2A2410'},choiceText:{color:'#CCC',fontFamily:'Satoshi, Arial, sans-serif',fontWeight:'700',fontSize:13},choiceTextSelected:{color:'#FFC107'},connectionRow:{flexDirection:'row',alignItems:'center',gap:9,minHeight:42},connectionText:{flex:1,color:'#D7D7D7',fontSize:14},linkText:{color:'#FFC107',fontSize:13,fontWeight:'700'},input:{backgroundColor:'#101010',borderWidth:1,borderColor:'#343434',borderRadius:10,color:'#FFF',paddingHorizontal:13,paddingVertical:12,fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400',fontSize:14,marginBottom:16},passwordRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#101010',borderWidth:1,borderColor:'#343434',borderRadius:10,paddingRight:10,marginBottom:16},passwordInput:{flex:1,marginBottom:0,borderWidth:0,backgroundColor:'transparent'},passwordToggle:{width:42,height:44,alignItems:'center',justifyContent:'center'},mileageInputWrap:{minHeight:46,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#101010',borderWidth:1,borderColor:'#343434',borderRadius:10,paddingLeft:13,paddingRight:10,marginBottom:16},mileageInput:{flex:1,marginBottom:0,paddingHorizontal:0,borderWidth:0,backgroundColor:'transparent'},primary:{backgroundColor:'#FFC107',borderRadius:10,minHeight:46,paddingHorizontal:18,alignItems:'center',justifyContent:'center'},primaryText:{color:'#111',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:14},error:{color:'#FF9D9D',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500',fontSize:13,marginTop:13},notice:{color:'#9CE0AE',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500',fontSize:13,marginTop:13},content:{width:'100%',maxWidth:1000,alignSelf:'center',padding:20,paddingBottom:60},heading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:20},eyebrow:{color:'#FFC107',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:10,letterSpacing:1.4,marginBottom:5},logout:{flexDirection:'row',alignItems:'center',gap:8,padding:10},headingActions:{flexDirection:'row',alignItems:'center',gap:8},integrationButton:{minHeight:42,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:12,borderRadius:10,backgroundColor:'#191919',borderWidth:1,borderColor:'#414141'},integrationText:{color:'#FFF',fontSize:13,fontWeight:'800'},modalBackdrop:{flex:1,backgroundColor:'rgba(0,0,0,.76)',alignItems:'center',justifyContent:'center',padding:16},modalPanel:{width:'100%',maxWidth:520,maxHeight:'92%',backgroundColor:'#171717',padding:22,borderRadius:18,borderWidth:1,borderColor:'#3C3C3C'},modalHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:18},modalTitle:{color:'#FFF',fontFamily:'Satoshi, Arial, sans-serif',fontWeight:'900',fontSize:22},modalCopy:{color:'#A7A7A7',fontSize:13,lineHeight:19,marginTop:5},modalClose:{width:38,height:38,alignItems:'center',justifyContent:'center',borderRadius:19,backgroundColor:'#242424'},publishOption:{minHeight:72,flexDirection:'row',alignItems:'center',gap:14,paddingHorizontal:14,paddingVertical:12,borderWidth:1,borderColor:'#424242',borderRadius:13,backgroundColor:'#202020',marginBottom:10},publishOptionTitle:{color:'#FFF',fontSize:15,fontWeight:'800'},publishOptionCopy:{color:'#AAA',fontSize:12,marginTop:4},formPanel:{backgroundColor:'#171717',padding:22,borderRadius:16,borderWidth:1,borderColor:'#292929',marginBottom:28},formTitle:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:21,marginBottom:17},fields:{flexDirection:'row',flexWrap:'wrap',gap:12},field:{width:'31%',minWidth:180},multiline:{minHeight:90,textAlignVertical:'top'},photoPicker:{minHeight:48,borderWidth:1,borderColor:'#5A4A19',borderStyle:'dashed',borderRadius:10,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:14,marginBottom:14},photoPickerText:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500',fontSize:13},preview:{width:200,height:130,borderRadius:10,marginBottom:16},actions:{flexDirection:'row',justifyContent:'flex-end',gap:10},secondary:{minHeight:46,paddingHorizontal:15,justifyContent:'center'},empty:{color:'#AAA',padding:20},vehicleRow:{flexDirection:'row',alignItems:'center',gap:13,backgroundColor:'#171717',borderWidth:1,borderColor:'#292929',borderRadius:13,padding:12,marginBottom:10},thumb:{width:90,height:64,borderRadius:8,backgroundColor:'#222'},vehicleTitle:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:15},vehicleMeta:{color:'#AAA',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400',fontSize:12,marginTop:4},iconButton:{padding:10}});


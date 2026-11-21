import React, { useEffect, useState } from 'react';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { ActivityIndicator, Image, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LUSTOSAO_API_URL, LUSTOSAO_PUBLISHABLE_KEY } from '../config';

type Vehicle = { id?: string; brand: string; model: string; year: string; mileage: string; price: string; vehicle_type: string; description: string; image_url: string; active: boolean };
const blank = (): Vehicle => ({ brand: '', model: '', year: '', mileage: '', price: '', vehicle_type: 'Carro', description: '', image_url: '', active: true });
const baseHeaders = { 'content-type': 'application/json', apikey: LUSTOSAO_PUBLISHABLE_KEY };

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
const money = (raw: string) => Number(raw.replace(/[^\d,]/g, '').replace(',', '.'));

export function AdminPage() {
  const [token, setToken] = useState<string | null>(() => Platform.OS === 'web' && typeof window !== 'undefined' ? window.sessionStorage.getItem('lustosao-admin-token') : null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState<Vehicle>(blank());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadVehicles = async (auth: string) => {
    try { const result = await request('admin_list', {}, auth); setVehicles(result.vehicles || []); }
    catch (e) { setError((e as Error).message); if ((e as Error).message.includes('Sessão')) logout(); }
  };
  useEffect(() => { if (token) void loadVehicles(token); }, [token]);

  function logout() {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.sessionStorage.removeItem('lustosao-admin-token');
    setToken(null); setVehicles([]); setForm(blank()); setNotice('Sessão encerrada.');
  }
  async function login() {
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await request('login', { username, password });
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.sessionStorage.setItem('lustosao-admin-token', result.token);
      setPassword(''); setToken(result.token); setNotice('Acesso liberado.');
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function save() {
    if (!token) return;
    setBusy(true); setError(''); setNotice('');
    try {
      let imageUrl = form.image_url;
      if (selectedFile) {
        const base64 = await fileToBase64(selectedFile);
        const uploaded = await request('upload_vehicle_image', { mime_type: selectedFile.type, file_base64: base64 }, token);
        imageUrl = uploaded.image_url;
      }
      const result = await request('save_vehicle', { vehicle: { ...form, price: money(form.price), image_url: imageUrl } }, token);
      setVehicles((old) => [result.vehicle, ...old.filter((item) => item.id !== result.vehicle.id)]);
      setForm(blank()); setSelectedFile(null); setNotice('Veículo salvo e publicado no estoque.');
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function remove(id?: string) {
    if (!token || !id) return;
    setBusy(true); setError('');
    try { await request('delete_vehicle', { id }, token); await loadVehicles(token); if (form.id === id) setForm(blank()); setNotice('Veículo removido do estoque público.'); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function choosePhoto() {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.getElementById('lustosao-photo-input')?.click();
  }

  return <View style={styles.page}>
    <View style={styles.top}><AnimatedPressable onPress={() => { if (Platform.OS === 'web') window.location.assign('/'); }} style={styles.back}><Feather name="arrow-left" size={17} color="#FFC107"/><Text style={styles.backText}>Voltar ao site</Text></AnimatedPressable><Text style={styles.brand}>LUSTOSÃO <Text style={{ color: '#FFC107' }}>ADMIN</Text></Text></View>
    {!token ? <View style={styles.loginWrap}><View style={styles.panel}><View style={styles.icon}><Feather name="lock" size={24} color="#FFC107"/></View><Text style={styles.title}>Acesso da funcionária</Text><Text style={styles.sub}>Entre para cadastrar e atualizar os veículos da loja.</Text><Text style={styles.label}>Usuário</Text><TextInput autoCapitalize="none" autoCorrect={false} value={username} onChangeText={setUsername} placeholder="Seu usuário" placeholderTextColor="#888" style={styles.input}/><Text style={styles.label}>Senha</Text><TextInput secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={login} placeholder="Sua senha" placeholderTextColor="#888" style={styles.input}/><AnimatedPressable disabled={busy || !username || !password} onPress={login} style={[styles.primary, (busy || !username || !password) && { opacity: .6 }]}>{busy ? <ActivityIndicator color="#111"/> : <Text style={styles.primaryText}>Entrar</Text>}</AnimatedPressable>{!!error && <Text style={styles.error}>{error}</Text>}{!!notice && <Text style={styles.notice}>{notice}</Text>}</View></View>
    : <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.heading}><View><Text style={styles.eyebrow}>PAINEL DA LOJA</Text><Text style={styles.title}>Estoque de veículos</Text></View><AnimatedPressable onPress={logout} style={styles.logout}><Feather name="log-out" size={16} color="#FFC107"/><Text style={styles.backText}>Sair</Text></AnimatedPressable></View>
      <View style={styles.formPanel}><Text style={styles.formTitle}>{form.id ? 'Editar veículo' : 'Cadastrar veículo'}</Text><View style={styles.fields}>
        {([['brand','Marca'],['model','Modelo'],['year','Ano'],['mileage','Quilometragem'],['price','Preço (R$)'],['vehicle_type','Tipo']] as const).map(([key,label])=><View key={key} style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={form[key]} onChangeText={(value)=>setForm({...form,[key]:value})} placeholder={label} placeholderTextColor="#888" style={styles.input}/></View>)}
      </View><Text style={styles.label}>Descrição</Text><TextInput value={form.description} onChangeText={(description)=>setForm({...form,description})} placeholder="Informações adicionais" placeholderTextColor="#888" multiline style={[styles.input,styles.multiline]}/>
      <AnimatedPressable onPress={choosePhoto} style={styles.photoPicker}><Feather name="image" size={19} color="#FFC107"/><Text style={styles.photoPickerText}>{selectedFile?.name || (form.image_url ? 'Foto carregada · escolher outra' : 'Selecionar foto do veículo')}</Text></AnimatedPressable>
      {Platform.OS === 'web' && <input id="lustosao-photo-input" type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(event)=>setSelectedFile(event.currentTarget.files?.[0] ?? null)}/>}
      {!!(selectedFile || form.image_url) && <Image source={{ uri: selectedFile ? URL.createObjectURL(selectedFile) : form.image_url }} style={styles.preview} resizeMode="cover"/>}
      <View style={styles.actions}>{!!form.id && <AnimatedPressable onPress={()=>{setForm(blank());setSelectedFile(null);}} style={styles.secondary}><Text style={styles.backText}>Cancelar edição</Text></AnimatedPressable>}<AnimatedPressable disabled={busy} onPress={save} style={styles.primary}>{busy?<ActivityIndicator color="#111"/>:<Text style={styles.primaryText}>{form.id?'Salvar alterações':'Cadastrar veículo'}</Text>}</AnimatedPressable></View>
      {!!error && <Text style={styles.error}>{error}</Text>}{!!notice && <Text style={styles.notice}>{notice}</Text>}</View>
      <Text style={styles.formTitle}>Veículos cadastrados ({vehicles.length})</Text>
      {vehicles.length===0 ? <Text style={styles.empty}>Nenhum veículo cadastrado ainda.</Text> : vehicles.map((vehicle)=><View key={vehicle.id} style={styles.vehicleRow}><Image source={{uri:vehicle.image_url}} style={styles.thumb}/><View style={{flex:1}}><Text style={styles.vehicleTitle}>{vehicle.brand} {vehicle.model}</Text><Text style={styles.vehicleMeta}>{vehicle.year} · {vehicle.mileage || 'Km não informado'} · R$ {Number(vehicle.price).toLocaleString('pt-BR')}</Text><Text style={[styles.vehicleMeta,{color:vehicle.active?'#80D7A0':'#E9A6A6'}]}>{vehicle.active?'Publicado':'Oculto do site'}</Text></View><AnimatedPressable onPress={()=>{setForm({...vehicle,price:String(vehicle.price)});setSelectedFile(null);}} style={styles.iconButton}><Feather name="edit-2" size={17} color="#FFC107"/></AnimatedPressable><AnimatedPressable onPress={()=>void remove(vehicle.id)} style={styles.iconButton}><Feather name="trash-2" size={17} color="#FF8E8E"/></AnimatedPressable></View>)}
    </ScrollView>}
  </View>;
}

const styles=StyleSheet.create({page:{flex:1,minHeight:'100vh' as any,backgroundColor:'#0A0A0A'},top:{height:70,paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#242424'},back:{flexDirection:'row',alignItems:'center',gap:8},backText:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:13},brand:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:16,fontStyle:'italic'},loginWrap:{flex:1,alignItems:'center',justifyContent:'center',padding:20},panel:{width:'100%',maxWidth:440,backgroundColor:'#171717',padding:28,borderRadius:18,borderWidth:1,borderColor:'#292929'},icon:{width:48,height:48,borderRadius:24,backgroundColor:'#28220E',alignItems:'center',justifyContent:'center',marginBottom:18},title:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:28},sub:{color:'#A7A7A7',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400',fontSize:14,lineHeight:21,marginTop:8,marginBottom:24},label:{color:'#D4D4D4',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:12,marginBottom:7},input:{backgroundColor:'#101010',borderWidth:1,borderColor:'#343434',borderRadius:10,color:'#FFF',paddingHorizontal:13,paddingVertical:12,fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400',fontSize:14,marginBottom:16},primary:{backgroundColor:'#FFC107',borderRadius:10,minHeight:46,paddingHorizontal:18,alignItems:'center',justifyContent:'center'},primaryText:{color:'#111',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:14},error:{color:'#FF9D9D',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500',fontSize:13,marginTop:13},notice:{color:'#9CE0AE',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500',fontSize:13,marginTop:13},content:{width:'100%',maxWidth:1000,alignSelf:'center',padding:20,paddingBottom:60},heading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:20},eyebrow:{color:'#FFC107',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:10,letterSpacing:1.4,marginBottom:5},logout:{flexDirection:'row',alignItems:'center',gap:8,padding:10},formPanel:{backgroundColor:'#171717',padding:22,borderRadius:16,borderWidth:1,borderColor:'#292929',marginBottom:28},formTitle:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900',fontSize:21,marginBottom:17},fields:{flexDirection:'row',flexWrap:'wrap',gap:12},field:{width:'31%',minWidth:180},multiline:{minHeight:90,textAlignVertical:'top'},photoPicker:{minHeight:48,borderWidth:1,borderColor:'#5A4A19',borderStyle:'dashed',borderRadius:10,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:14,marginBottom:14},photoPickerText:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500',fontSize:13},preview:{width:200,height:130,borderRadius:10,marginBottom:16},actions:{flexDirection:'row',justifyContent:'flex-end',gap:10},secondary:{minHeight:46,paddingHorizontal:15,justifyContent:'center'},empty:{color:'#AAA',padding:20},vehicleRow:{flexDirection:'row',alignItems:'center',gap:13,backgroundColor:'#171717',borderWidth:1,borderColor:'#292929',borderRadius:13,padding:12,marginBottom:10},thumb:{width:90,height:64,borderRadius:8,backgroundColor:'#222'},vehicleTitle:{color:'#FFF',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700',fontSize:15},vehicleMeta:{color:'#AAA',fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400',fontSize:12,marginTop:4},iconButton:{padding:10}});

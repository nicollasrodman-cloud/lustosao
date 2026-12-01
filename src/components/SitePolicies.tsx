import { buttonShape } from './GlassButton';
import React, { useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';

const CONSENT_KEY = 'lustosao-site-preferences-v1';
type Choice = 'essential' | 'all';

export function hasExternalMediaConsent() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try { return window.localStorage.getItem(CONSENT_KEY) === 'all'; } catch { return false; }
}

function saveChoice(choice: Choice) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try { window.localStorage.setItem(CONSENT_KEY, choice); } catch { /* Preferences remain available for this visit. */ }
    window.dispatchEvent(new CustomEvent('lustosao:privacy-preference', { detail: choice }));
  }
}

const sections = [
  {
    title: 'Política de Privacidade',
    text: 'Este site apresenta informações sobre as unidades Lustosão. A página de Veículos consulta o estoque público para exibir os anúncios disponíveis. Se você salvar carros como favoritos, os identificadores desses anúncios ficam armazenados somente no navegador deste aparelho; o site não envia essa lista para uma conta nem para a equipe. Ao preencher o formulário de contato, seu nome, telefone e mensagem são usados para montar uma conversa no WhatsApp; o envio só acontece quando você abre e confirma o contato no aplicativo. O site não recebe esse formulário para armazenamento. Ao abrir links do WhatsApp, Instagram ou Google Maps, você passa a usar serviços sujeitos às políticas desses provedores.\n\nNo painel administrativo, a conexão com a Webmotors é opcional. O e-mail e o perfil informados ficam somente na memória do painel durante a sessão. Para conectar uma conta de revendedor, CNPJ, e-mail e senha são enviados pelo servidor da Lustosão ao serviço oficial da Webmotors para autenticação; a senha não é armazenada. Quando a funcionária escolhe publicar nas duas plataformas, os dados e fotos do veículo são enviados à Webmotors, e o identificador do anúncio externo é guardado para atualizar o anúncio existente.\n\nNão identificamos no código do site ferramentas próprias de publicidade comportamental ou medição de audiência. O conteúdo e o estoque podem mudar. Para solicitar acesso, correção ou exclusão de dados que você tenha enviado diretamente a uma unidade, fale pelos canais oficiais publicados no site e informe qual canal utilizou. Os pedidos serão encaminhados à equipe responsável.',
  },
  {
    title: 'Termos de Uso',
    text: 'Ao navegar, você pode consultar as informações institucionais, imagens, horários, localização, avaliações e anúncios de veículos. As informações são apresentadas para consulta e podem ser atualizadas sem aviso. A exibição de um veículo não garante disponibilidade, preço final, aprovação de financiamento ou conclusão de compra. Confirme as condições com a equipe antes de tomar uma decisão.\n\nOs links para serviços externos abrem plataformas de terceiros e seguem os termos e práticas de cada plataforma. O uso do site não cria contrato de compra, reserva ou prestação de serviço.',
  },
  {
    title: 'Política de Uso',
    text: 'Use o site de forma lícita e respeitosa. Não tente interromper seu funcionamento, acessar áreas administrativas sem autorização, enviar conteúdo ilícito ou usar informações e imagens para se passar pela empresa. Marcas, fotos e materiais exibidos pertencem aos respectivos titulares. Se notar uma informação incorreta ou um uso indevido, entre em contato pelos canais oficiais publicados no site.',
  },
  {
    title: 'Aviso de Cookies',
    text: 'Este site guarda no armazenamento local do navegador a escolha de privacidade e, se você usar o botão de favoritos, os IDs dos veículos salvos neste aparelho. No painel administrativo, o e-mail e o perfil da Webmotors informados antes do acesso também ficam salvos apenas no navegador usado pela equipe, para preencher a próxima entrada. Essas informações não aparecem no site público. O site não usa cookies próprios de publicidade ou análise. O mapa interativo do Google é conteúdo de terceiros e só é carregado depois que você permitir mídia externa. Você pode continuar sem carregar o mapa e abrir a localização diretamente no Google Maps quando quiser.',
  },
  {
    title: 'Política de Cookies',
    text: 'Preferências locais: “lustosao-site-preferences-v1” lembra se você escolheu “essencial” ou “todos”; “lustosao-vehicle-favorites-v1” guarda, neste navegador, os IDs dos veículos que você marcou como favoritos. São itens no armazenamento local, não cookies tradicionais. As informações de conexão com a Webmotors ficam apenas durante a sessão administrativa e não são gravadas em cookies nem no armazenamento local. Mídia externa: o mapa incorporado do Google Maps pode usar cookies e tecnologias próprias do Google quando você permite seu carregamento. A opção “Recusar opcionais” mantém o mapa incorporado bloqueado. Links externos para Google, Meta/Instagram ou WhatsApp só são acessados quando você clica neles; esses serviços podem aplicar as próprias tecnologias de armazenamento. Não há cookies próprios analíticos ou de publicidade configurados pelo site.',
  },
];

export function SitePolicies() {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [hasChoice, setHasChoice] = useState(true);
  const [selected, setSelected] = useState<Choice>('essential');

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let stored: string | null = null;
    try { stored = window.localStorage.getItem(CONSENT_KEY); } catch { /* Show the notice if preferences cannot be read. */ }
    if (stored === 'essential' || stored === 'all') {
      setHasChoice(true);
      setSelected(stored);
    } else {
      setHasChoice(false);
      setVisible(true);
    }
  }, []);

  const choose = (choice: Choice) => {
    saveChoice(choice);
    setSelected(choice);
    setHasChoice(true);
    setVisible(false);
  };

  return <>
    {Platform.OS === 'web' && <Pressable accessibilityRole="button" accessibilityLabel="Abrir privacidade, termos e cookies" onPress={() => setVisible(true)} style={styles.floating}>
      <Feather name="shield" size={14} color="#fff" /><Text style={styles.floatingText}>Privacidade</Text>
    </Pressable>}
    <Modal visible={visible} transparent animationType={reducedMotion ? "none" : "slide"} onRequestClose={() => { if (hasChoice) setVisible(false); }}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.panel}>
          <View style={styles.header}>
            <View style={styles.headingRow}><View style={styles.icon}><Feather name="shield" size={18} color="#FFD200" /></View><View style={{ flex: 1 }}><Text accessibilityRole="header" style={styles.title}>Sua privacidade importa</Text><Text style={styles.subtitle}>Escolha como usar conteúdo externo.</Text></View></View>
            {hasChoice && <Pressable accessibilityRole="button" accessibilityLabel="Fechar políticas" onPress={() => setVisible(false)} hitSlop={12} style={styles.close}><Feather name="x" size={20} color="#bbb" /></Pressable>}
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.policyContent}>
            <Text style={styles.intro}>O site guarda esta escolha e seus carros favoritos apenas neste navegador. O Google Maps incorporado só carrega se você permitir mídia externa.</Text>
            {sections.map(section => <View key={section.title} style={styles.policySection}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.body}>{section.text}</Text>
            </View>)}
            <Pressable onPress={() => Linking.openURL('https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais')} accessibilityRole="link"><Text style={styles.source}>Guia de Cookies e Proteção de Dados Pessoais · ANPD</Text></Pressable>
            <Pressable onPress={() => Linking.openURL('https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm')} accessibilityRole="link"><Text style={styles.source}>Lei Geral de Proteção de Dados · Lei nº 13.709/2018</Text></Pressable>
          </ScrollView>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={() => choose('essential')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Recusar opcionais</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => choose('all')} style={styles.primaryButton}><Text style={styles.primaryText}>Aceitar todos</Text></Pressable>
          </View>
          <Text style={styles.choiceHint}>{selected === 'all' && hasChoice && !visible ? 'Mídia externa permitida. Você pode mudar a escolha aqui.' : 'Sua escolha pode ser alterada a qualquer momento em “Privacidade”.'}</Text>
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  floating: { position: 'fixed', left: 14, bottom: 14, zIndex: 1000, display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999, backgroundColor: '#151515', borderWidth: 1, borderColor: '#444', boxShadow: '0 5px 18px rgba(0,0,0,.24)' } as any,
  floatingText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.72)', alignItems: 'center', justifyContent: 'flex-end', padding: 16 },
  panel: { width: '100%', maxWidth: 620, maxHeight: '88%', backgroundColor: '#111', borderRadius: 22, borderWidth: 1, borderColor: '#353535', overflow: 'hidden', shadowColor: '#000', shadowOpacity: .35, shadowRadius: 28, shadowOffset: { width: 0, height: 16 } },
  header: { paddingHorizontal: 22, paddingTop: 21, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#2b2b2b', flexDirection: 'row', alignItems: 'center', gap: 10 },
  headingRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#24210f' },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' }, subtitle: { color: '#aaa', marginTop: 3, fontSize: 13 },
  close: { padding: 5 }, scroll: { flexGrow: 0 }, policyContent: { paddingHorizontal: 22, paddingVertical: 17 },
  intro: { color: '#ddd', fontSize: 14, lineHeight: 21, marginBottom: 10 },
  policySection: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#292929' },
  sectionTitle: { color: '#FFD200', fontSize: 15, fontWeight: '800', marginBottom: 7 },
  body: { color: '#c9c9c9', fontSize: 13, lineHeight: 20 },
  source: { color: '#ffe36b', fontSize: 12, lineHeight: 19, textDecorationLine: 'underline', marginTop: 8 },
  actions: { paddingHorizontal: 18, paddingTop: 13, flexDirection: 'row', flexWrap: 'wrap', gap: 10, borderTopWidth: 1, borderTopColor: '#2b2b2b' },
  secondaryButton: { ...buttonShape, flexGrow: 1, minHeight: 45, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15, borderWidth: 1, borderColor: '#666', backgroundColor: '#202020' },
  secondaryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  primaryButton: { ...buttonShape, flexGrow: 1, minHeight: 45, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15, backgroundColor: '#FFC107' },
  primaryText: { color: '#111', fontSize: 13, fontWeight: '800' },
  choiceHint: { color: '#888', fontSize: 11, lineHeight: 16, textAlign: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 13 },
});

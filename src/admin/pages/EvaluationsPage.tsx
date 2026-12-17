import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ClipboardCheck, MessageCircle, Trash2, X } from 'lucide-react';
import { useStore } from '../AdminApp';
import { Button, Empty, Segmented, SkeletonRows, useConfirm, useToast } from '../ui';

export type EvalStatus = 'nova' | 'em_analise' | 'respondida';
type Evaluation = { id: string; created_at: string; status: EvalStatus; name: string; phone: string; car: string; answers: { q: string; a: string }[]; photos: string[] };
const LABEL: Record<EvalStatus, string> = { nova: 'Nova', em_analise: 'Em análise', respondida: 'Respondida' };
const BADGE: Record<EvalStatus, string> = { nova: 'lx-badge-star', em_analise: 'lx-badge-reservado', respondida: 'lx-badge-disponivel' };

export default function EvaluationsPage({ onSeen }: { onSeen: () => void }) {
  const { call } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [list, setList] = useState<Evaluation[] | null>(null);
  const [filter, setFilter] = useState<'todas' | EvalStatus>('todas');
  const [zoom, setZoom] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { const r = await call<{ evaluations: Evaluation[] }>('evaluations_list'); setList(r.evaluations); }
    catch (e) { toast('error', (e as Error).message); setList((l) => l ?? []); }
  }, [call, toast]);
  // New ones show up on their own while this page is open.
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  async function setStatus(ev: Evaluation, status: EvalStatus) {
    setList((l) => l?.map((x) => (x.id === ev.id ? { ...x, status } : x)) ?? l);
    try { await call('evaluation_status', { id: ev.id, status }); onSeen(); } catch (e) { toast('error', (e as Error).message); load(); }
  }
  async function remove(ev: Evaluation) {
    const ok = await confirm({ title: 'Excluir esta avaliação?', text: `A avaliação de ${ev.name} (${ev.car}) e as fotos enviadas serão apagadas.`, confirm: 'Excluir avaliação', danger: true });
    if (!ok) return;
    try { await call('evaluation_delete', { id: ev.id }); setList((l) => l?.filter((x) => x.id !== ev.id) ?? l); onSeen(); toast('success', 'Avaliação excluída.'); }
    catch (e) { toast('error', (e as Error).message); }
  }
  const whatsapp = (ev: Evaluation) => {
    const digits = ev.phone.replace(/\D/g, '');
    const number = digits.length <= 11 ? '55' + digits : digits;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(`Olá, ${ev.name.split(' ')[0]}! Aqui é da Lustosão Veículos, sobre a avaliação do seu ${ev.car}.`)}`, '_blank', 'noopener');
    if (ev.status === 'nova') setStatus(ev, 'em_analise');
  };

  const shown = (list ?? []).filter((e) => filter === 'todas' || e.status === filter);
  const count = (s: EvalStatus) => (list ?? []).filter((e) => e.status === s).length;

  return <>
    <div className="lx-head">
      <div><h1 className="lx-h1">Avaliações de carros</h1><p className="lx-lead">Pedidos enviados pelo botão "Avalie seu carro aqui" do site. Chegam sozinhos aqui, sem recarregar.</p></div>
    </div>
    <div style={{ marginBottom: 16 }}>
      <Segmented value={filter} onChange={setFilter} options={[
        { value: 'todas', label: `Todas (${list?.length ?? 0})` }, { value: 'nova', label: `Novas (${count('nova')})` },
        { value: 'em_analise', label: `Em análise (${count('em_analise')})` }, { value: 'respondida', label: `Respondidas (${count('respondida')})` },
      ]} />
    </div>
    {list === null ? <section className="lx-card"><SkeletonRows rows={4} /></section>
      : shown.length === 0 ? <section className="lx-card"><Empty icon={<ClipboardCheck size={24} />} title="Nenhuma avaliação aqui" text="Quando um cliente enviar o formulário do site, ela aparece nesta tela." /></section>
      : <div className="lx-stagger" style={{ display: 'grid', gap: 14 }}>
        {shown.map((ev) => <motion.section layout key={ev.id} className="lx-card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <h2 className="lx-h2" style={{ margin: 0 }}>{ev.car}</h2>
                <span className={`lx-badge ${BADGE[ev.status]}`}><i />{LABEL[ev.status]}</span>
              </div>
              <div className="lx-muted" style={{ marginTop: 4, fontSize: 13 }}>{ev.name} · {ev.phone} · {new Date(ev.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button variant="primary" icon={<MessageCircle size={16} />} onClick={() => whatsapp(ev)}>Chamar no WhatsApp</Button>
              {ev.status !== 'respondida' && <Button onClick={() => setStatus(ev, 'respondida')}>Marcar respondida</Button>}
              {ev.status === 'respondida' && <Button onClick={() => setStatus(ev, 'em_analise')}>Reabrir</Button>}
              <Button variant="ghost" iconOnly aria-label="Excluir avaliação" onClick={() => remove(ev)}><Trash2 size={16} /></Button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8, marginTop: 14 }}>
            {ev.answers.map((a, i) => <div key={i} style={{ background: 'var(--card-2)', border: '1px solid var(--border)', borderRadius: 12, padding: '9px 12px' }}>
              <div className="lx-faint" style={{ fontSize: 12 }}>{a.q}</div><div style={{ fontWeight: 700, marginTop: 2 }}>{a.a}</div>
            </div>)}
          </div>
          {ev.photos.length > 0 ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {ev.photos.map((src, i) => <button key={i} onClick={() => setZoom(src)} aria-label={`Ampliar foto ${i + 1}`} style={{ padding: 0, border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', width: 112, height: 84, cursor: 'zoom-in', background: 'var(--card-2)' }}>
              <img src={src} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </button>)}
          </div> : <p className="lx-faint" style={{ margin: '12px 0 0', fontSize: 13 }}>Sem fotos enviadas.</p>}
        </motion.section>)}
      </div>}
    {zoom && <div onClick={() => setZoom(null)} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,.85)', display: 'grid', placeItems: 'center', padding: 20, cursor: 'zoom-out' }}>
      <img src={zoom} alt="" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 12 }} />
      <button aria-label="Fechar foto" onClick={() => setZoom(null)} style={{ position: 'fixed', top: 16, right: 16, width: 40, height: 40, borderRadius: 20, border: 0, background: 'rgba(255,255,255,.15)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><X size={18} /></button>
    </div>}
  </>;
}

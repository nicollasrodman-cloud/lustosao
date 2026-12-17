import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Car, ChevronDown, Eye, EyeOff, Images, ImageOff, Pencil, PlusCircle, Search, SearchX, Star, Trash2 } from 'lucide-react';
import { useStore } from '../AdminApp';
import { money, photosOf, STATUS_LABEL, Vehicle, VehicleStatus, vehicleName, yearLabel } from '../api';
import { Button, Empty, PopMenu, Segmented, SkeletonRows, StatusBadge, useConfirm, useToast } from '../ui';

const FILTER_TO_STATUS: Record<string, VehicleStatus> = { disponiveis: 'disponivel', reservados: 'reservado', vendidos: 'vendido', rascunhos: 'rascunho' };
const STATUS_TO_FILTER: Record<string, string | undefined> = { todos: undefined, disponivel: 'disponiveis', reservado: 'reservados', vendido: 'vendidos', rascunho: 'rascunhos' };
const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PRICES = [{ v: '', l: 'Qualquer preço' }, { v: '0-50000', l: 'Até R$ 50 mil' }, { v: '50000-100000', l: 'R$ 50–100 mil' }, { v: '100000-200000', l: 'R$ 100–200 mil' }, { v: '200000-', l: 'Acima de R$ 200 mil' }];

export default function VehicleList({ filter }: { filter?: string }) {
  const { vehicles, loading, go, query: q, setQuery: setQ } = useStore();
  const status = (filter && FILTER_TO_STATUS[filter]) || 'todos';
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState('');

  const brands = useMemo(() => [...new Set(vehicles.map((v) => v.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [vehicles]);
  const models = useMemo(() => [...new Set(vehicles.filter((v) => !brand || v.brand === brand).map((v) => v.model).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [vehicles, brand]);
  const years = useMemo(() => [...new Set(vehicles.map((v) => v.model_year || Number(String(v.year).slice(-4))).filter(Boolean))].sort((a, b) => Number(b) - Number(a)), [vehicles]);
  const shown = useMemo(() => {
    const term = norm(q).trim();
    const [min, max] = price ? price.split('-').map((n) => (n ? Number(n) : null)) : [null, null];
    return vehicles.filter((v) => {
      const value = v.promo_price || v.price;
      return (status === 'todos' || v.status === status)
        && (!term || norm([v.brand, v.model, v.version, v.year, v.plate, v.color, v.fuel, v.transmission].join(' ')).includes(term))
        && (!brand || v.brand === brand) && (!model || v.model === model)
        && (!year || String(v.model_year || String(v.year).slice(-4)) === year)
        && (min === null || value >= min) && (max === null || value <= max);
    });
  }, [vehicles, status, q, brand, model, year, price]);
  const hasFilters = q || brand || model || year || price;
  const clear = () => { setQ(''); setBrand(''); setModel(''); setYear(''); setPrice(''); };
  const title = status === 'todos' ? 'Todos os veículos' : { disponivel: 'Disponíveis', reservado: 'Reservados', vendido: 'Vendidos', rascunho: 'Rascunhos' }[status];

  return <>
    <div className="lx-head">
      <div><h1 className="lx-h1">{title}</h1><p className="lx-lead">{loading ? 'Carregando estoque…' : `${shown.length} de ${vehicles.length} veículos`}</p></div>
      <Button variant="primary" size="lg" magnetic icon={<PlusCircle size={18} />} onClick={() => go({ name: 'novo' })}>Cadastrar veículo</Button>
    </div>

    <div className="lx-card lx-card-pad" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16, marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="lx-input-icon" style={{ flex: '1 1 240px', minWidth: 0 }}><Search size={16} />
          <input className="lx-input" type="search" placeholder="Buscar por marca, modelo, placa, cor…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar veículo" />
        </div>
        <div style={{ overflowX: 'auto', maxWidth: '100%', minWidth: 0 }}>
          <Segmented id="status" value={status as any} onChange={(s: string) => go({ name: 'estoque', filter: STATUS_TO_FILTER[s] })}
            options={[{ value: 'todos', label: 'Todos' }, ...(['disponivel', 'reservado', 'vendido', 'rascunho'] as VehicleStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] }))]} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 8 }}>
        <select className="lx-select" value={brand} onChange={(e) => { setBrand(e.target.value); setModel(''); }} aria-label="Marca"><option value="">Todas as marcas</option>{brands.map((b) => <option key={b}>{b}</option>)}</select>
        <select className="lx-select" value={model} onChange={(e) => setModel(e.target.value)} aria-label="Modelo"><option value="">Todos os modelos</option>{models.map((m) => <option key={m}>{m}</option>)}</select>
        <select className="lx-select" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Ano"><option value="">Todos os anos</option>{years.map((y) => <option key={y} value={String(y)}>{y}</option>)}</select>
        <select className="lx-select" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Preço">{PRICES.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}</select>
        {hasFilters && <Button onClick={clear}>Limpar filtros</Button>}
      </div>
    </div>

    <section className="lx-card" style={{ overflow: 'hidden' }}>
      {loading ? <SkeletonRows rows={6} /> : vehicles.length === 0
        ? <Empty icon={<Car size={24} />} title="Seu estoque está vazio" text="Cadastre o primeiro veículo. Ele aparece no site assim que for publicado." action={<Button variant="primary" icon={<PlusCircle size={16} />} onClick={() => go({ name: 'novo' })}>Cadastrar veículo</Button>} />
        : shown.length === 0
          ? <Empty icon={<SearchX size={24} />} title="Nenhum veículo encontrado" text="Tente outra busca ou limpe os filtros." action={hasFilters ? <Button onClick={clear}>Limpar filtros</Button> : undefined} />
          : <>
            <table className="lx-table lx-hide-m">
              <thead><tr><th>Veículo</th><th>Ano</th><th>Km</th><th>Preço</th><th>Status</th><th>Site</th><th style={{ textAlign: 'right' }}>Ações</th></tr></thead>
              <tbody><AnimatePresence initial={false}>{shown.map((v) => <Row key={v.id} v={v} />)}</AnimatePresence></tbody>
            </table>
            <div className="lx-list lx-only-m">{shown.map((v) => <MobileRow key={v.id} v={v} />)}</div>
          </>}
    </section>
  </>;
}

function useVehicleActions(v: Vehicle) {
  const { call, upsert, removeLocal, reloadActivity } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState('');
  async function setState(patch: { status?: VehicleStatus; active?: boolean }) {
    setBusy(patch.status ? 'status' : 'active');
    try {
      const r = await call<{ vehicle: Vehicle }>('set_vehicle_state', { id: v.id, ...patch });
      upsert(r.vehicle); reloadActivity();
      toast('success', patch.active !== undefined ? (patch.active ? 'Veículo publicado no site.' : 'Veículo oculto do site.') : `Status alterado para ${STATUS_LABEL[patch.status!]}.`);
    } catch (e) { toast('error', (e as Error).message); } finally { setBusy(''); }
  }
  async function remove() {
    const ok = await confirm({ title: 'Excluir veículo definitivamente?', text: `${vehicleName(v)} e todas as fotos dele serão apagados. Esta ação não pode ser desfeita.`, confirm: 'Excluir definitivamente', danger: true });
    if (!ok) return;
    setBusy('delete');
    try { await call('delete_vehicle', { id: v.id }); removeLocal(v.id); reloadActivity(); toast('success', 'Veículo excluído.'); }
    catch (e) { toast('error', (e as Error).message); setBusy(''); }
  }
  return { busy, setState, remove };
}

const DOT: Record<VehicleStatus, string> = { disponivel: 'var(--ok)', reservado: 'var(--warn)', vendido: 'var(--info)', rascunho: 'var(--faint)' };
/** Status badge that opens a small menu growing out of it. */
function StatusSelect({ v, busy, onChange }: { v: Vehicle; busy: boolean; onChange: (s: VehicleStatus) => void }) {
  return <PopMenu label={`Status de ${vehicleName(v)}`} className="lx-status-btn" disabled={busy}
    trigger={<><StatusBadge status={v.status} /><ChevronDown size={14} /></>}
    items={(['disponivel', 'reservado', 'vendido', 'rascunho'] as VehicleStatus[]).map((s) => ({
      label: STATUS_LABEL[s], active: v.status === s, icon: <span style={{ width: 8, height: 8, borderRadius: 99, background: DOT[s], margin: '0 4px' }} />,
      onSelect: () => { if (s !== v.status) onChange(s); },
    }))} />;
}

function Thumb({ v }: { v: Vehicle }) {
  const src = photosOf(v)[0];
  return src ? <img className="lx-thumb" src={src} alt="" loading="lazy" /> : <div className="lx-thumb"><ImageOff size={16} /></div>;
}
function Price({ v }: { v: Vehicle }) {
  return v.promo_price ? <div><span className="lx-price-old">{money(v.price)}</span><b>{money(v.promo_price)}</b></div> : <b>{money(v.price)}</b>;
}

function Row({ v }: { v: Vehicle }) {
  const { go } = useStore();
  const { busy, setState, remove } = useVehicleActions(v);
  return <motion.tr layout exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
    <td><div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}><Thumb v={v} /><div style={{ minWidth: 0 }}>
      <div className="lx-title" style={{ maxWidth: 280 }}>{vehicleName(v)}</div>
      <div className="lx-sub-text">{[v.plate, v.color, v.transmission].filter(Boolean).join(' · ') || '—'} {v.featured && <span className="lx-badge lx-badge-star" style={{ height: 20, marginLeft: 4 }}><Star size={10} />Destaque</span>}</div>
    </div></div></td>
    <td>{yearLabel(v)}</td>
    <td className="lx-muted">{v.mileage || '—'}</td>
    <td><Price v={v} /></td>
    <td><StatusSelect v={v} busy={busy === 'status'} onChange={(s) => setState({ status: s })} /></td>
    <td>{v.active ? <span className="lx-badge lx-badge-disponivel"><Eye size={12} />Visível</span> : <span className="lx-badge lx-badge-hidden"><EyeOff size={12} />Oculto</span>}</td>
    <td><div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
      <Button size="sm" iconOnly variant="ghost" title="Editar" aria-label="Editar" onClick={() => go({ name: 'editar', id: v.id })}><Pencil size={16} /></Button>
      <Button size="sm" iconOnly variant="ghost" title="Fotos" aria-label="Fotos" onClick={() => go({ name: 'galeria', id: v.id })}><Images size={16} /></Button>
      <Button size="sm" iconOnly variant="ghost" title={v.active ? 'Ocultar do site' : 'Publicar no site'} aria-label={v.active ? 'Ocultar do site' : 'Publicar no site'} loading={busy === 'active'} onClick={() => setState({ active: !v.active })}>{v.active ? <EyeOff size={16} /> : <Eye size={16} />}</Button>
      <Button size="sm" iconOnly variant="ghost" title="Excluir" aria-label="Excluir" loading={busy === 'delete'} onClick={remove}><Trash2 size={16} color="var(--danger)" /></Button>
    </div></td>
  </motion.tr>;
}

function MobileRow({ v }: { v: Vehicle }) {
  const { go } = useStore();
  const { busy, setState, remove } = useVehicleActions(v);
  return <div className="lx-row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
    <button style={{ display: 'flex', gap: 12, flex: '1 1 100%', minWidth: 0, background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer' }} onClick={() => go({ name: 'editar', id: v.id })}>
      <Thumb v={v} />
      <div className="lx-grow"><div className="lx-title">{vehicleName(v)}</div><div className="lx-sub-text">{yearLabel(v)} · {v.mileage || 'sem km'}</div><div style={{ marginTop: 4 }}><Price v={v} /></div></div>
    </button>
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%', flexWrap: 'wrap' }}>
      <StatusSelect v={v} busy={busy === 'status'} onChange={(s) => setState({ status: s })} />
      {!v.active && <span className="lx-badge lx-badge-hidden">Oculto</span>}{v.featured && <span className="lx-badge lx-badge-star">Destaque</span>}
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
        <Button size="sm" iconOnly aria-label="Fotos" onClick={() => go({ name: 'galeria', id: v.id })}><Images size={16} /></Button>
        <Button size="sm" iconOnly aria-label={v.active ? 'Ocultar do site' : 'Publicar no site'} loading={busy === 'active'} onClick={() => setState({ active: !v.active })}>{v.active ? <EyeOff size={16} /> : <Eye size={16} />}</Button>
        <Button size="sm" iconOnly aria-label="Excluir" loading={busy === 'delete'} onClick={remove}><Trash2 size={16} color="var(--danger)" /></Button>
      </div>
    </div>
  </div>;
}

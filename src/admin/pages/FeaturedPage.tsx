import React, { useEffect, useMemo, useState } from 'react';
import { motion, Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, GripVertical, ImageOff, Plus, Star, UploadCloud, X } from 'lucide-react';
import { useStore } from '../AdminApp';
import { isPublic, money, photosOf, Vehicle, vehicleName, yearLabel } from '../api';
import { Button, Empty, SkeletonRows, StatusBadge, Switch, useToast } from '../ui';

const MAX = 12;
type Item = { id: string; enabled: boolean };
const savedItems = (vehicles: Vehicle[]): Item[] => vehicles.filter((v) => v.featured).sort((a, b) => (a.featured_order ?? 99) - (b.featured_order ?? 99)).map((v) => ({ id: v.id, enabled: v.featured_enabled !== false }));

export default function FeaturedPage() {
  const { vehicles, loading, call, setVehicles, reloadActivity, dirty } = useStore();
  const toast = useToast();
  const saved = useMemo(() => savedItems(vehicles), [vehicles]);
  const [items, setItems] = useState<Item[]>(saved);
  const [saving, setSaving] = useState(false);
  const savedKey = JSON.stringify(saved);
  useEffect(() => { setItems(JSON.parse(savedKey)); }, [savedKey]);
  const changed = JSON.stringify(items) !== savedKey;
  useEffect(() => { dirty.current = changed; }, [changed, dirty]);
  useEffect(() => () => { dirty.current = false; }, [dirty]);

  const byId = useMemo(() => new Map(vehicles.map((v) => [v.id, v])), [vehicles]);
  const chosen = items.map((i) => ({ ...i, v: byId.get(i.id) })).filter((i): i is Item & { v: Vehicle } => !!i.v);
  const eligible = vehicles.filter((v) => isPublic(v) && !items.some((i) => i.id === v.id));
  const hiddenCount = vehicles.filter((v) => !isPublic(v)).length;

  const move = (from: number, to: number) => setItems((l) => { if (to < 0 || to >= l.length) return l; const n = [...l]; const [x] = n.splice(from, 1); n.splice(to, 0, x); return n; });
  async function publish() {
    setSaving(true);
    try {
      const r = await call<{ vehicles: Vehicle[] }>('set_featured', { items });
      setVehicles(r.vehicles); reloadActivity(); dirty.current = false;
      toast('success', 'Destaques publicados no site.');
    } catch (e) { toast('error', (e as Error).message); } finally { setSaving(false); }
  }
  const active = chosen.filter((c) => c.enabled);

  return <>
    <div className="lx-head">
      <div><h1 className="lx-h1">Veículos em destaque</h1><p className="lx-lead">Escolha e ordene os veículos que aparecem primeiro no site. O 1º ativo vai para o cartão grande do topo.</p></div>
      <Button variant="primary" size="lg" magnetic bar icon={<UploadCloud size={18} />} loading={saving} disabled={!changed} onClick={publish}>{changed ? 'Publicar destaques' : 'Destaques publicados'}</Button>
    </div>

    <div className="lx-grid lx-two">
      <section className="lx-card">
        <div className="lx-card-head"><h2 className="lx-h2">No site ({chosen.length}/{MAX})</h2><span className="lx-faint">Arraste para reordenar</span></div>
        {loading ? <SkeletonRows rows={3} /> : chosen.length === 0
          ? <Empty icon={<Star size={24} />} title="Nenhum destaque" text="Adicione veículos da lista ao lado. Vendidos e ocultos saem dos destaques automaticamente." />
          : <Reorder.Group axis="y" values={items} onReorder={setItems} as="div" className="lx-list">
            {chosen.map((c, i) => <FeaturedRow key={c.id} item={items.find((x) => x.id === c.id)!} v={c.v} index={i} count={chosen.length}
              onToggle={(enabled) => setItems((l) => l.map((x) => (x.id === c.id ? { ...x, enabled } : x)))}
              onMove={(d) => move(i, i + d)} onRemove={() => setItems((l) => l.filter((x) => x.id !== c.id))} />)}
          </Reorder.Group>}
      </section>

      <section className="lx-card">
        <div className="lx-card-head"><h2 className="lx-h2">Adicionar aos destaques</h2></div>
        {loading ? <SkeletonRows rows={3} /> : eligible.length === 0
          ? <Empty icon={<Plus size={24} />} title="Nada para adicionar" text={vehicles.length ? 'Todos os veículos publicados já estão nos destaques.' : 'Cadastre e publique veículos primeiro.'} />
          : <div className="lx-list">{eligible.map((v) => <div key={v.id} className="lx-row">
            {photosOf(v)[0] ? <img className="lx-thumb" src={photosOf(v)[0]} alt="" loading="lazy" /> : <div className="lx-thumb"><ImageOff size={16} /></div>}
            <div className="lx-grow"><div className="lx-title">{vehicleName(v)}</div><div className="lx-sub-text">{yearLabel(v)} · {money(v.promo_price || v.price)}</div></div>
            <Button size="sm" icon={<Star size={14} />} disabled={items.length >= MAX} onClick={() => setItems((l) => [...l, { id: v.id, enabled: true }])}>{items.length >= MAX ? 'Limite' : 'Destacar'}</Button>
          </div>)}</div>}
        {hiddenCount > 0 && <p className="lx-hint" style={{ padding: '0 24px 16px', margin: 0 }}>{hiddenCount} veículo(s) vendidos, em rascunho ou ocultos não podem ser destacados.</p>}
      </section>
    </div>

    <section className="lx-card" style={{ marginTop: 24 }}>
      <div className="lx-card-head"><h2 className="lx-h2">Prévia no site</h2><span className="lx-faint">{active.length} ativo(s)</span></div>
      {active.length === 0 ? <Empty icon={<Star size={24} />} title="A seção de destaques fica escondida" text="Sem destaques ativos, o site mostra só o estoque normal." />
        : <div style={{ display: 'flex', gap: 16, overflowX: 'auto', padding: 24, background: '#0E0E0E', borderRadius: '0 0 16px 16px' }}>
          {active.map((c, i) => <motion.div key={c.id} layout style={{ width: 240, flexShrink: 0, borderRadius: 16, overflow: 'hidden', background: '#181818', border: '1px solid #2A2A2A', color: '#fff' }}>
            <div style={{ aspectRatio: '4/3', background: '#222', position: 'relative', display: 'grid', placeItems: 'center', color: '#777' }}>
              {photosOf(c.v)[0] ? <img src={photosOf(c.v)[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ImageOff size={20} />}
              <span style={{ position: 'absolute', top: 8, left: 8, background: '#FFC107', color: '#111', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 800 }}>★ {i === 0 ? 'Destaque nº 1' : 'Destaque'}</span>
            </div>
            <div style={{ padding: 14 }}>
              <div style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>{c.v.brand}</div>
              <div style={{ fontWeight: 900, fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.v.model}</div>
              <div style={{ color: '#FFC107', fontWeight: 900, fontSize: 17, marginTop: 8 }}>{money(c.v.promo_price || c.v.price)}</div>
            </div>
          </motion.div>)}
        </div>}
    </section>
  </>;
}

function FeaturedRow({ item, v, index, count, onToggle, onMove, onRemove }: { item: Item; v: Vehicle; index: number; count: number; onToggle: (b: boolean) => void; onMove: (d: number) => void; onRemove: () => void }) {
  const controls = useDragControls();
  return <Reorder.Item value={item} as="div" dragListener={false} dragControls={controls} className="lx-row" style={{ background: 'var(--card)', position: 'relative', opacity: item.enabled ? 1 : 0.55 }}
    whileDrag={{ scale: 1.02, boxShadow: 'var(--shadow)', zIndex: 10 }}>
    <button type="button" aria-label="Arrastar" onPointerDown={(e) => controls.start(e)} style={{ cursor: 'grab', background: 'none', border: 0, color: 'var(--faint)', touchAction: 'none', padding: 4, display: 'grid' }}><GripVertical size={18} /></button>
    <div style={{ width: 28, height: 28, borderRadius: 14, background: item.enabled ? 'var(--accent)' : 'var(--card-2)', color: item.enabled ? 'var(--accent-ink)' : 'var(--muted)', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>{index + 1}</div>
    {photosOf(v)[0] ? <img className="lx-thumb lx-hide-m" src={photosOf(v)[0]} alt="" /> : <div className="lx-thumb lx-hide-m"><ImageOff size={16} /></div>}
    <div className="lx-grow"><div className="lx-title">{vehicleName(v)}</div><div className="lx-sub-text">{item.enabled ? (index === 0 ? 'Cartão grande do topo' : 'Seção Destaques') : 'Desativado: não aparece no site'}</div></div>
    <StatusBadge status={v.status} />
    <Switch checked={item.enabled} onChange={onToggle} label={`${item.enabled ? 'Desativar' : 'Ativar'} ${vehicleName(v)}`} />
    <div className="lx-hide-m" style={{ display: 'flex' }}>
      <Button size="sm" iconOnly variant="ghost" aria-label="Subir" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></Button>
      <Button size="sm" iconOnly variant="ghost" aria-label="Descer" disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></Button>
    </div>
    <Button size="sm" iconOnly variant="ghost" aria-label="Remover dos destaques" onClick={onRemove}><X size={16} color="var(--danger)" /></Button>
  </Reorder.Item>;
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Car, Images, ImageOff, Save, Search } from 'lucide-react';
import { useStore } from '../AdminApp';
import { photosOf, Vehicle, vehicleName, yearLabel } from '../api';
import { PhotoManager } from '../PhotoManager';
import { Button, Empty, Skeleton, StatusBadge, ease, useToast } from '../ui';

export default function GalleryPage({ id }: { id?: string }) {
  const { vehicles, loading, go } = useStore();
  const [q, setQ] = useState('');
  const vehicle = id ? vehicles.find((v) => v.id === id) : undefined;
  const list = useMemo(() => vehicles.filter((v) => !q || vehicleName(v).toLowerCase().includes(q.toLowerCase()) || v.plate.toLowerCase().includes(q.toLowerCase())), [vehicles, q]);

  if (id) {
    if (loading && !vehicle) return <Skeleton h={420} r={16} />;
    if (!vehicle) return <div className="lx-card"><Empty icon={<Car size={24} />} title="Veículo não encontrado" action={<Button onClick={() => go({ name: 'galeria' })}>Voltar à galeria</Button>} /></div>;
    return <VehicleGallery vehicle={vehicle} />;
  }
  return <>
    <div className="lx-head">
      <div><h1 className="lx-h1">Galeria de fotos</h1><p className="lx-lead">Escolha um veículo para enviar, organizar ou trocar as fotos.</p></div>
      <div className="lx-input-icon" style={{ width: 320, maxWidth: '100%' }}><Search size={16} /><input className="lx-input" type="search" placeholder="Buscar veículo ou placa" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar veículo" /></div>
    </div>
    {loading ? <div className="lx-photos" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} h={240} r={16} />)}</div>
      : list.length === 0 ? <div className="lx-card"><Empty icon={<Images size={24} />} title={vehicles.length ? 'Nenhum veículo encontrado' : 'Nenhum veículo cadastrado'} text={vehicles.length ? 'Tente outra busca.' : 'Cadastre um veículo para gerenciar as fotos dele.'} /></div>
        : <div className="lx-photos" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', marginTop: 0 }}>
          {list.map((v, i) => {
            const photos = photosOf(v);
            return <motion.button key={v.id} className="lx-card" style={{ overflow: 'hidden', textAlign: 'left', cursor: 'pointer', padding: 0 }} onClick={() => go({ name: 'galeria', id: v.id })}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.03, ease }} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}>
              <div style={{ aspectRatio: '4/3', background: 'var(--card-2)', display: 'grid', placeItems: 'center', color: 'var(--faint)' }}>
                {photos[0] ? <img src={photos[0]} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ImageOff size={24} />}
              </div>
              <div style={{ padding: 16 }}>
                <div className="lx-title">{vehicleName(v)}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}><StatusBadge status={v.status} /><span className="lx-faint">{photos.length} {photos.length === 1 ? 'foto' : 'fotos'}</span></div>
              </div>
            </motion.button>;
          })}
        </div>}
  </>;
}

function VehicleGallery({ vehicle }: { vehicle: Vehicle }) {
  const { go, call, upsert, reloadActivity, dirty, session } = useStore();
  const toast = useToast();
  const [photos, setPhotos] = useState(() => photosOf(vehicle));
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const changed = photos.join('|') !== photosOf(vehicle).join('|');
  useEffect(() => { dirty.current = changed; }, [changed, dirty]);
  useEffect(() => () => { dirty.current = false; }, [dirty]);
  const onChange = useCallback((urls: string[]) => setPhotos(urls), []);
  async function save() {
    setSaving(true);
    try {
      const r = await call<{ vehicle: Vehicle }>('save_vehicle', { vehicle: { ...vehicle, image_urls: photos } });
      upsert(r.vehicle); reloadActivity(); dirty.current = false;
      toast('success', 'Fotos salvas. O site já mostra a nova ordem.');
    } catch (e) { toast('error', (e as Error).message); } finally { setSaving(false); }
  }
  return <>
    <div className="lx-head">
      <div>
        <Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={() => go({ name: 'galeria' })} style={{ marginLeft: -12, marginBottom: 8 }}>Galeria</Button>
        <h1 className="lx-h1">{vehicleName(vehicle)}</h1>
        <p className="lx-lead">{yearLabel(vehicle)} · {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}</p>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button onClick={() => go({ name: 'editar', id: vehicle.id })}>Editar dados</Button>
        <Button variant="primary" magnetic icon={<Save size={16} />} bar loading={saving} disabled={!changed} onClick={save} progress={busy ? progress : null} progressLabel={`Enviando ${Math.round((progress ?? 0) * 100)}%`}>{changed ? 'Salvar fotos' : 'Fotos salvas'}</Button>
      </div>
    </div>
    <section className="lx-card lx-card-pad">
      <PhotoManager initial={photosOf(vehicle)} token={session.token} onChange={onChange} onBusy={setBusy} onProgress={setProgress} />
    </section>
  </>;
}

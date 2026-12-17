import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Camera, ImagePlus, RefreshCw, Star, Trash2, UploadCloud, AlertCircle } from 'lucide-react';
import { optimizePhoto, uploadPhoto } from './api';
import { Button, useToast } from './ui';

type Item = { key: string; url?: string; preview?: string; progress?: number; stage?: 'otimizando' | 'enviando'; error?: string };
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,.jpg,.jpeg,.png,.webp';
let seq = 0;
const newKey = () => `p${Date.now()}-${seq++}`;

/**
 * Photo list for one vehicle. Reports the finished URLs in display order (the first is the main photo)
 * and whether uploads are still running, so the form can wait before saving.
 */
export function PhotoManager({ initial, token, onChange, onBusy, onProgress }: { initial: string[]; token: string; onChange: (urls: string[]) => void; onBusy?: (busy: boolean) => void; onProgress?: (p: number | null) => void }) {
  const toast = useToast();
  const [items, setItems] = useState<Item[]>(() => initial.map((url) => ({ key: newKey(), url })));
  const [over, setOver] = useState(false);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replacing = useRef<string | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    onChange(items.filter((i) => i.url && !i.preview).map((i) => i.url!));
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const busy = items.some((i) => i.preview && !i.error);
  useEffect(() => { onBusy?.(busy); }, [busy, onBusy]);
  // Overall progress of the photos still being sent (optimizing counts as the first 10%).
  const pending = items.filter((i) => i.preview && !i.error);
  const overall = pending.length ? pending.reduce((sum, i) => sum + (i.stage === 'otimizando' ? 0.05 : 0.1 + (i.progress ?? 0) * 0.9), 0) / pending.length : null;
  useEffect(() => { onProgress?.(overall); }, [overall, onProgress]);
  useEffect(() => () => items.forEach((i) => i.preview && URL.revokeObjectURL(i.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (key: string, p: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function process(file: File, key: string) {
    try {
      patch(key, { stage: 'otimizando', progress: 0 });
      const blob = await optimizePhoto(file);
      patch(key, { stage: 'enviando' });
      const url = await uploadPhoto(blob, token, (p) => patch(key, { progress: p }));
      setItems((list) => list.map((i) => { if (i.key !== key) return i; if (i.preview) URL.revokeObjectURL(i.preview); return { key: i.key, url }; }));
    } catch (e) {
      patch(key, { error: (e as Error).message });
    }
  }
  function addFiles(files: FileList | File[] | null) {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    const added = list.map((file) => ({ file, item: { key: newKey(), preview: URL.createObjectURL(file), progress: 0, stage: 'otimizando' as const } }));
    setItems((cur) => [...cur, ...added.map((a) => a.item)]);
    // Runs up to three uploads at a time so phones on slow connections do not stall.
    const queue = [...added];
    const worker = async () => { for (let next = queue.shift(); next; next = queue.shift()) await process(next.file, next.item.key); };
    void Promise.all([worker(), worker(), worker()]).then(() => toast('success', list.length === 1 ? 'Foto enviada.' : `${list.length} fotos processadas.`));
  }
  function replace(file: File | undefined) {
    const key = replacing.current;
    replacing.current = null;
    if (!file || !key) return;
    patch(key, { preview: URL.createObjectURL(file), progress: 0, stage: 'otimizando', error: undefined });
    void process(file, key);
  }
  const move = (from: number, to: number) => setItems((list) => {
    if (to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    return next;
  });
  const remove = (key: string) => setItems((list) => list.filter((i) => i.key !== key));

  return <div>
    <div className="lx-drop" data-over={over} role="button" tabIndex={0} onClick={() => fileRef.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}>
      <UploadCloud size={28} color="var(--accent)" />
      <div style={{ fontWeight: 700 }}>Arraste as fotos aqui ou clique para escolher</div>
      <div className="lx-hint">Envie várias de uma vez · JPG, PNG, HEIC ou WebP · otimizadas automaticamente</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }} onClick={(e) => e.stopPropagation()}>
        <Button type="button" size="sm" icon={<ImagePlus size={16} />} onClick={() => fileRef.current?.click()}>Escolher fotos</Button>
        <Button type="button" size="sm" className="lx-only-m" icon={<Camera size={16} />} onClick={() => cameraRef.current?.click()}>Tirar foto</Button>
      </div>
    </div>
    <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
    <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
    <input ref={replaceRef} type="file" accept={ACCEPT} hidden onChange={(e) => { replace(e.target.files?.[0]); e.target.value = ''; }} />

    {items.length > 0 && <p className="lx-hint" style={{ marginTop: 16, marginBottom: 0 }}>Arraste para mudar a ordem. A primeira foto é a principal e aparece na capa do anúncio.</p>}
    <div className="lx-photos">
      <AnimatePresence initial={false}>
        {items.map((it, i) => <motion.div key={it.key} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }}
          className="lx-photo" draggable={!it.preview} data-dragging={drag?.from === i} data-over={!!drag && drag.to === i && drag.from !== i}
          onDragStart={(e: any) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); setDrag({ from: i, to: i }); }}
          onDragOver={(e: any) => { if (drag) { e.preventDefault(); if (drag.to !== i) setDrag({ ...drag, to: i }); } }}
          onDrop={(e: any) => { if (drag) { e.preventDefault(); move(drag.from, i); setDrag(null); } }}
          onDragEnd={() => setDrag(null)}>
          <img src={it.preview || it.url} alt={`Foto ${i + 1}`} loading="lazy" />
          {i === 0 && !it.preview && <span className="lx-photo-tag lx-badge lx-badge-star" style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}><Star size={12} />Principal</span>}
          {it.preview && <div className="lx-progress">
            {it.error ? <><AlertCircle size={22} color="#F05252" /><span style={{ fontSize: 12, textAlign: 'center', padding: '0 8px' }}>{it.error}</span>
              <div style={{ display: 'flex', gap: 4 }}><Button type="button" size="sm" onClick={() => remove(it.key)}>Remover</Button></div></>
              : <><span style={{ fontSize: 13 }}>{it.stage === 'otimizando' ? 'Otimizando…' : `${Math.round((it.progress ?? 0) * 100)}%`}</span>
                <div className="lx-progress-track"><div className="lx-progress-fill" style={{ width: `${it.stage === 'otimizando' ? 8 : Math.max(8, (it.progress ?? 0) * 100)}%` }} /></div></>}
          </div>}
          {!it.preview && <div className="lx-photo-bar">
            {i !== 0 && <Button type="button" size="sm" title="Definir como principal" aria-label="Definir como principal" onClick={() => move(i, 0)} icon={<Star size={14} />}><span className="lx-hide-m">Principal</span></Button>}
            <Button type="button" size="sm" iconOnly className="lx-only-m" aria-label="Mover para a esquerda" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowLeft size={14} /></Button>
            <Button type="button" size="sm" iconOnly className="lx-only-m" aria-label="Mover para a direita" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}><ArrowRight size={14} /></Button>
            <Button type="button" size="sm" iconOnly title="Substituir foto" aria-label="Substituir foto" onClick={() => { replacing.current = it.key; replaceRef.current?.click(); }}><RefreshCw size={14} /></Button>
            <Button type="button" size="sm" iconOnly title="Excluir foto" aria-label="Excluir foto" onClick={() => remove(it.key)}><Trash2 size={14} /></Button>
          </div>}
        </motion.div>)}
      </AnimatePresence>
    </div>
  </div>;
}

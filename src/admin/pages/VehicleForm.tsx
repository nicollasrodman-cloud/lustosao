import { SoldStamp } from '../../components/SoldStamp';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Eye, FileText, Plus, Save, Send, Trash2, X } from 'lucide-react';
import { useStore } from '../AdminApp';
import { ApiError, money, STATUS_LABEL, Vehicle, VehicleStatus, vehicleName } from '../api';
import { PhotoManager } from '../PhotoManager';
import { Button, Empty, Field, Modal, Skeleton, Switch, useConfirm, useToast } from '../ui';

const FUELS = ['Flex', 'Gasolina', 'Etanol', 'Diesel', 'Híbrido', 'Elétrico', 'GNV'];
const GEARS = ['Manual', 'Automático', 'Automatizado', 'CVT'];
const TYPES = ['Carro', 'SUV', 'Picape', 'Utilitário', 'Van', 'Moto'];
const COLORS = ['Branco', 'Preto', 'Prata', 'Cinza', 'Vermelho', 'Azul', 'Verde', 'Marrom', 'Bege', 'Amarelo', 'Laranja', 'Dourado', 'Vinho'];
const COMMON_OPTIONS = ['Ar-condicionado', 'Direção elétrica', 'Vidros elétricos', 'Travas elétricas', 'Airbags', 'Freios ABS', 'Central multimídia', 'Câmera de ré', 'Sensor de estacionamento',
  'Bancos de couro', 'Rodas de liga leve', 'Piloto automático', 'Teto solar', 'Chave presencial', 'Faróis de LED', 'Controle de tração', 'Tração 4x4', 'Engate', 'Capota marítima', 'Único dono', 'IPVA pago', 'Revisões em concessionária'];

type Form = {
  brand: string; model: string; version: string; manufacture_year: string; model_year: string; mileage: string; color: string; fuel: string; transmission: string;
  plate: string; price: string; promo_price: string; options: string[]; description: string; vehicle_type: string; status: VehicleStatus; active: boolean; image_urls: string[];
};
const empty: Form = { brand: '', model: '', version: '', manufacture_year: '', model_year: '', mileage: '', color: '', fuel: 'Flex', transmission: 'Manual', plate: '', price: '', promo_price: '', options: [], description: '', vehicle_type: 'Carro', status: 'disponivel', active: true, image_urls: [] };
function fromVehicle(v: Vehicle): Form {
  const ys = String(v.year || '').match(/(19|20)\d{2}/g) || [];
  return {
    brand: v.brand || '', model: v.model || '', version: v.version || '',
    manufacture_year: String(v.manufacture_year || ys[0] || ''), model_year: String(v.model_year || ys[1] || ys[0] || ''),
    mileage: String(v.mileage || '').replace(/\D/g, ''), color: v.color || '', fuel: v.fuel || '', transmission: v.transmission || '', plate: v.plate || '',
    price: v.price ? String(Math.round(v.price)) : '', promo_price: v.promo_price ? String(Math.round(v.promo_price)) : '', options: v.options || [], description: v.description || '',
    vehicle_type: v.vehicle_type || 'Carro', status: v.status || 'disponivel', active: v.active !== false,
    image_urls: Array.from(new Set([...(v.image_urls || []), v.image_url].filter(Boolean))),
  };
}
const digits = (s: string) => s.replace(/\D/g, '');
const fmtInt = (s: string) => (s ? Number(s).toLocaleString('pt-BR') : '');
const thisYear = new Date().getFullYear();

function validate(f: Form, draft: boolean) {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!f.brand.trim()) e.brand = 'Informe a marca.';
  if (!f.model.trim()) e.model = 'Informe o modelo.';
  const y = (s: string) => Number(s) >= 1950 && Number(s) <= thisYear + 2;
  if (!draft || f.manufacture_year) if (!y(f.manufacture_year)) e.manufacture_year = 'Ano inválido.';
  if (!draft || f.model_year) if (!y(f.model_year)) e.model_year = 'Ano inválido.';
  if (!e.model_year && !e.manufacture_year && f.manufacture_year && f.model_year && Number(f.model_year) < Number(f.manufacture_year)) e.model_year = 'Não pode ser menor que o de fabricação.';
  if (!draft && !(Number(f.price) > 0)) e.price = 'Informe o preço.';
  if (f.promo_price && !(Number(f.promo_price) < Number(f.price))) e.promo_price = 'Precisa ser menor que o preço.';
  if (f.plate && !/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(f.plate)) e.plate = 'Use ABC1D23 ou ABC1234.';
  return e;
}

export default function VehicleForm({ id }: { id?: string }) {
  const { vehicles, loading, go, call, upsert, removeLocal, reloadActivity, dirty, session } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const existing = id ? vehicles.find((v) => v.id === id) : undefined;
  const [form, setForm] = useState<Form>(() => (existing ? fromVehicle(existing) : empty));
  const [loadedId, setLoadedId] = useState(existing?.id);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [saving, setSaving] = useState<'' | 'draft' | 'publish' | 'save' | 'delete'>('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [newOption, setNewOption] = useState('');

  useEffect(() => { // The list may arrive after the page opened through a direct link.
    if (existing && loadedId !== existing.id) { setForm(fromVehicle(existing)); setLoadedId(existing.id); }
  }, [existing, loadedId]);
  useEffect(() => () => { dirty.current = false; }, [dirty]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { dirty.current = true; setForm((f) => ({ ...f, [k]: v })); if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined })); };
  const onPhotos = useCallback((urls: string[]) => { dirty.current = true; setForm((f) => ({ ...f, image_urls: urls })); }, [dirty]);

  const allOptions = useMemo(() => [...COMMON_OPTIONS, ...form.options.filter((o) => !COMMON_OPTIONS.includes(o))], [form.options]);

  if (id && !existing) {
    if (loading) return <div><Skeleton w={280} h={32} /><Skeleton h={420} r={16} style={{ marginTop: 24 }} /></div>;
    return <div className="lx-card"><Empty icon={<FileText size={24} />} title="Veículo não encontrado" text="Ele pode ter sido excluído." action={<Button onClick={() => go({ name: 'estoque' })}>Voltar ao estoque</Button>} /></div>;
  }

  async function save(mode: 'draft' | 'publish' | 'save') {
    const status: VehicleStatus = mode === 'draft' ? 'rascunho' : mode === 'publish' && form.status === 'rascunho' ? 'disponivel' : form.status;
    const errs = validate({ ...form, status }, status === 'rascunho');
    setErrors(errs);
    if (Object.keys(errs).length) { toast('error', 'Confira os campos destacados.'); document.querySelector('[aria-invalid=true]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (uploading) { toast('error', 'Aguarde o envio das fotos terminar.'); return; }
    setSaving(mode);
    try {
      const payload = {
        ...(existing ? { id: existing.id } : {}), ...form, status, active: mode === 'publish' ? true : form.active,
        manufacture_year: Number(form.manufacture_year) || null, model_year: Number(form.model_year) || null,
        price: Number(form.price) || 0, promo_price: form.promo_price ? Number(form.promo_price) : null,
      };
      const r = await call<{ vehicle: Vehicle }>('save_vehicle', { vehicle: payload });
      upsert(r.vehicle); reloadActivity();
      dirty.current = false;
      toast('success', mode === 'draft' ? 'Rascunho salvo.' : existing ? 'Alterações salvas e enviadas ao site.' : 'Veículo cadastrado e publicado no site.');
      if (!existing) go({ name: 'editar', id: r.vehicle.id }); else { setForm(fromVehicle(r.vehicle)); }
    } catch (e) {
      const err = e as ApiError;
      if (err.data?.duplicate_id) { toast('error', err.message); dirty.current = false; go({ name: 'editar', id: err.data.duplicate_id }); return; }
      toast('error', err.message);
    } finally { setSaving(''); }
  }
  async function remove() {
    if (!existing) return;
    if (!await confirm({ title: 'Excluir veículo definitivamente?', text: `${vehicleName(existing)} e todas as fotos dele serão apagados. Esta ação não pode ser desfeita.`, confirm: 'Excluir definitivamente', danger: true })) return;
    setSaving('delete');
    try { await call('delete_vehicle', { id: existing.id }); dirty.current = false; removeLocal(existing.id); reloadActivity(); toast('success', 'Veículo excluído.'); go({ name: 'estoque' }); }
    catch (e) { toast('error', (e as Error).message); setSaving(''); }
  }
  const toggleOption = (o: string) => set('options', form.options.includes(o) ? form.options.filter((x) => x !== o) : [...form.options, o]);
  const addOption = () => { const o = newOption.trim(); if (o && !form.options.includes(o)) set('options', [...form.options, o]); setNewOption(''); };
  const isDraft = form.status === 'rascunho';
  const busy = !!saving;

  return <>
    <div className="lx-head">
      <div>
        <Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={() => go({ name: 'estoque' })} style={{ marginLeft: -12, marginBottom: 8 }}>Estoque</Button>
        <h1 className="lx-h1">{existing ? vehicleName(existing) || 'Editar veículo' : 'Cadastrar veículo'}</h1>
        <p className="lx-lead">{existing ? `Status: ${STATUS_LABEL[existing.status]} · ${existing.active ? 'visível no site' : 'oculto do site'}` : 'Campos com * são obrigatórios para publicar. Rascunhos podem ficar incompletos.'}</p>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button icon={<Eye size={16} />} onClick={() => setPreview(true)}>Pré-visualizar</Button>
        {existing && <Button variant="ghost" icon={<Trash2 size={16} color="var(--danger)" />} loading={saving === 'delete'} disabled={busy} onClick={remove}>Excluir</Button>}
      </div>
    </div>

    <form onSubmit={(e) => { e.preventDefault(); void save(existing && !isDraft ? 'save' : 'publish'); }} noValidate style={{ display: 'grid', gap: 24 }}>
      <section className="lx-card lx-card-pad">
        <h2 className="lx-h2" style={{ marginBottom: 24 }}>Identificação</h2>
        <div className="lx-form-grid">
          <Field label="Marca" required error={errors.brand}><input className="lx-input" aria-invalid={!!errors.brand} value={form.brand} onChange={(e) => set('brand', e.target.value)} placeholder="Ex.: Toyota" list="lx-brands" /></Field>
          <Field label="Modelo" required error={errors.model}><input className="lx-input" aria-invalid={!!errors.model} value={form.model} onChange={(e) => set('model', e.target.value)} placeholder="Ex.: Corolla" /></Field>
          <Field label="Versão" className="lx-span-2"><input className="lx-input" value={form.version} onChange={(e) => set('version', e.target.value)} placeholder="Ex.: XEi 2.0 Flex Automático" /></Field>
          <Field label="Ano de fabricação" required error={errors.manufacture_year}><input className="lx-input" inputMode="numeric" maxLength={4} aria-invalid={!!errors.manufacture_year} value={form.manufacture_year} onChange={(e) => set('manufacture_year', digits(e.target.value))} placeholder={String(thisYear)} /></Field>
          <Field label="Ano do modelo" required error={errors.model_year}><input className="lx-input" inputMode="numeric" maxLength={4} aria-invalid={!!errors.model_year} value={form.model_year} onChange={(e) => set('model_year', digits(e.target.value))} placeholder={String(thisYear)} /></Field>
          <Field label="Tipo"><select className="lx-select" value={form.vehicle_type} onChange={(e) => set('vehicle_type', e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Placa" hint="Visível só no painel." error={errors.plate}><input className="lx-input" aria-invalid={!!errors.plate} value={form.plate} maxLength={7} onChange={(e) => set('plate', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="ABC1D23" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }} /></Field>
        </div>
        <datalist id="lx-brands">{['Fiat', 'Toyota', 'Jeep', 'RAM', 'Chevrolet', 'Volkswagen', 'Ford', 'Honda', 'Hyundai', 'Renault', 'Nissan', 'Mitsubishi', 'Peugeot', 'Citroën', 'BMW', 'Mercedes-Benz', 'Audi', 'Porsche'].map((b) => <option key={b} value={b} />)}</datalist>
      </section>

      <section className="lx-card lx-card-pad">
        <h2 className="lx-h2" style={{ marginBottom: 24 }}>Especificações e preço</h2>
        <div className="lx-form-grid">
          <Field label="Quilometragem"><input className="lx-input" inputMode="numeric" value={fmtInt(form.mileage)} onChange={(e) => set('mileage', digits(e.target.value).slice(0, 7))} placeholder="Ex.: 35.000" /></Field>
          <Field label="Cor"><input className="lx-input" value={form.color} onChange={(e) => set('color', e.target.value)} list="lx-colors" placeholder="Ex.: Prata" /></Field>
          <Field label="Combustível"><select className="lx-select" value={form.fuel} onChange={(e) => set('fuel', e.target.value)}><option value="">—</option>{FUELS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Câmbio"><select className="lx-select" value={form.transmission} onChange={(e) => set('transmission', e.target.value)}><option value="">—</option>{GEARS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Preço (R$)" required error={errors.price}><input className="lx-input" inputMode="numeric" aria-invalid={!!errors.price} value={fmtInt(form.price)} onChange={(e) => set('price', digits(e.target.value).slice(0, 10))} placeholder="Ex.: 89.900" /></Field>
          <Field label="Preço promocional (R$)" hint="Opcional. Aparece no site com o preço antigo riscado." error={errors.promo_price}><input className="lx-input" inputMode="numeric" aria-invalid={!!errors.promo_price} value={fmtInt(form.promo_price)} onChange={(e) => set('promo_price', digits(e.target.value).slice(0, 10))} placeholder="Opcional" /></Field>
          <Field label="Status">
            <select className="lx-select" value={form.status} onChange={(e) => set('status', e.target.value as VehicleStatus)}>{(['disponivel', 'reservado', 'vendido', 'rascunho'] as VehicleStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
          </Field>
          <div className="lx-field"><span className="lx-label">Visível no site</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44 }}><Switch checked={form.active} onChange={(v) => set('active', v)} label="Visível no site" /><span className="lx-muted">{form.active ? (isDraft ? 'Rascunho oculto' : form.status === 'vendido' ? 'Aparece no catálogo com o selo VENDIDO' : 'Aparece no catálogo') : 'Oculto'}</span></div>
          </div>
        </div>
        <datalist id="lx-colors">{COLORS.map((c) => <option key={c} value={c} />)}</datalist>
      </section>

      <section className="lx-card lx-card-pad">
        <h2 className="lx-h2" style={{ marginBottom: 8 }}>Opcionais</h2>
        <p className="lx-hint" style={{ marginTop: 0, marginBottom: 16 }}>Toque para marcar. Você pode adicionar outros.</p>
        <div className="lx-chips">{allOptions.map((o) => <button type="button" key={o} className="lx-chip" aria-pressed={form.options.includes(o)} onClick={() => toggleOption(o)}>{o}{!COMMON_OPTIONS.includes(o) && <X size={12} />}</button>)}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, maxWidth: 420 }}>
          <input className="lx-input" value={newOption} onChange={(e) => setNewOption(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOption(); } }} placeholder="Outro opcional" aria-label="Outro opcional" />
          <Button type="button" icon={<Plus size={16} />} onClick={addOption} disabled={!newOption.trim()}>Adicionar</Button>
        </div>
        <Field label="Descrição" className="lx-mt-24" hint="Conte o estado do veículo, revisões e diferenciais.">
          <textarea className="lx-textarea" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={4000} style={{ marginTop: 8 }} />
        </Field>
      </section>

      <section className="lx-card lx-card-pad">
        <h2 className="lx-h2" style={{ marginBottom: 8 }}>Fotografias</h2>
        <p className="lx-hint" style={{ marginTop: 0, marginBottom: 16 }}>Opcional. Envie quantas quiser, no seu tempo. Elas aparecem no site na ordem definida aqui.</p>
        <PhotoManager key={existing?.id ?? 'new'} initial={form.image_urls} token={session.token} onChange={onPhotos} onBusy={setUploading} onProgress={setUploadProgress} />
      </section>

      <div className="lx-card" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', position: 'sticky', bottom: 16, zIndex: 5, boxShadow: 'var(--shadow)', padding: '12px 16px' }}>
        <Completeness form={form} />
        <Button type="button" onClick={() => go({ name: 'estoque' })} disabled={busy}>Cancelar</Button>
        {(!existing || isDraft) && <Button type="button" icon={<Save size={16} />} bar loading={saving === 'draft'} disabled={busy || uploading} onClick={() => save('draft')}>Salvar rascunho</Button>}
        {existing && !isDraft
          ? <Button type="submit" variant="primary" magnetic icon={<Save size={16} />} bar loading={saving === 'save'} disabled={busy} progress={uploading ? uploadProgress : null} progressLabel={`Enviando fotos ${Math.round((uploadProgress ?? 0) * 100)}%`}>Salvar alterações</Button>
          : <Button type="submit" variant="primary" magnetic icon={<Send size={16} />} bar loading={saving === 'publish'} disabled={busy} progress={uploading ? uploadProgress : null} progressLabel={`Enviando fotos ${Math.round((uploadProgress ?? 0) * 100)}%`}>Publicar no site</Button>}
      </div>
    </form>

    <Modal open={preview} onClose={() => setPreview(false)} title="Pré-visualização do anúncio" footer={<Button onClick={() => setPreview(false)}>Fechar</Button>}>
      <p className="lx-muted" style={{ marginTop: 0 }}>Assim o cartão aparece no catálogo do site.</p>
      <AdPreview form={form} />
    </Modal>
  </>;
}

/** Shows how complete the ad is; follows the form as it is filled. */
function Completeness({ form }: { form: Form }) {
  const checks = [form.brand, form.model, form.version, form.manufacture_year, form.model_year, form.mileage, form.color, form.fuel, form.transmission, form.price, form.description, form.options.length, form.image_urls.length];
  const pct = checks.filter(Boolean).length / checks.length;
  return <div className="lx-meter" title="Quanto mais completo, melhor o anúncio no site" aria-label={`Anúncio ${Math.round(pct * 100)}% completo`}>
    <div className="lx-meter-track"><motion.div className="lx-meter-fill" initial={false} animate={{ scaleX: pct }} transition={{ type: 'spring', stiffness: 200, damping: 26 }} style={{ originX: 0 }} /></div>
    <span><span className="lx-hide-m">Anúncio </span>{Math.round(pct * 100)}%<span className="lx-hide-m"> completo</span></span>
  </div>;
}

export function AdPreview({ form }: { form: Pick<Form, 'brand' | 'model' | 'version' | 'manufacture_year' | 'model_year' | 'mileage' | 'price' | 'promo_price' | 'image_urls' | 'status' | 'description'> }) {
  const year = form.manufacture_year && form.model_year && form.manufacture_year !== form.model_year ? `${form.manufacture_year}/${form.model_year}` : form.model_year || form.manufacture_year || '—';
  return <div className="lx-ad" style={{ margin: '0 auto' }}>
    <div className="lx-ad-img">{form.image_urls[0] ? <img src={form.image_urls[0]} alt="" style={{ filter: form.status === 'vendido' ? 'grayscale(100%)' : undefined }} /> : 'Sem foto'}
      {form.status === 'vendido' && <SoldStamp />}
      {form.status === 'reservado' && <span className="lx-badge" style={{ position: 'absolute', top: 12, left: 12, background: '#111', color: '#FFC107', border: 0 }}>Reservado</span>}
    </div>
    <div className="lx-ad-body">
      <div className="lx-ad-brand">{form.brand || 'Marca'}</div>
      <div className="lx-ad-model">{[form.model || 'Modelo', form.version].filter(Boolean).join(' ')}</div>
      <div style={{ color: '#666', fontSize: 13, marginTop: 4 }}>{year} · {form.mileage ? `${fmtInt(form.mileage)} km` : 'Consulte a quilometragem'}</div>
      {form.promo_price ? <><div style={{ color: '#999', textDecoration: 'line-through', marginTop: 8, fontSize: 13 }}>{money(Number(form.price))}</div><div className="lx-ad-price" style={{ marginTop: 0 }}>{money(Number(form.promo_price))}</div></>
        : <div className="lx-ad-price">{form.price ? money(Number(form.price)) : 'R$ —'}</div>}
      {form.description && <div style={{ color: '#555', fontSize: 13, marginTop: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as any}>{form.description}</div>}
      <div className="lx-ad-cta">Ver detalhes</div>
    </div>
  </div>;
}

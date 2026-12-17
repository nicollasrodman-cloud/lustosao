import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, CalendarPlus, Car, Check, ChevronLeft, ChevronRight, Clock, Phone, Trash2, User, XCircle } from 'lucide-react';
import { useStore } from '../AdminApp';
import { Appointment, APPOINTMENT_STATUS, AppointmentStatus, Category, CATEGORY, vehicleName } from '../api';
import { Button, Empty, Field, Modal, Skeleton, ease, useConfirm, useToast } from '../ui';

const START_H = 6, END_H = 22, ROW = 56;
const DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Monday 00:00 to next Monday 00:00 (local time) for the week containing `d`. */
export function weekRange(d: Date) {
  const from = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
  const to = new Date(from); to.setDate(to.getDate() + 7);
  return { from, to };
}
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const pad = (n: number) => String(n).padStart(2, '0');
const dateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Places overlapping events side by side, like a calendar app. */
function layout(events: Appointment[]) {
  const sorted = [...events].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const out: { a: Appointment; col: number; cols: number }[] = [];
  let cluster: { a: Appointment; col: number; cols: number }[] = [];
  let clusterEnd = 0;
  const flush = () => { const n = Math.max(1, ...cluster.map((c) => c.col + 1)); cluster.forEach((c) => (c.cols = n)); out.push(...cluster); cluster = []; };
  for (const a of sorted) {
    const s = Date.parse(a.starts_at);
    if (cluster.length && s >= clusterEnd) flush();
    const used = new Set(cluster.filter((c) => Date.parse(c.a.ends_at) > s).map((c) => c.col));
    let col = 0; while (used.has(col)) col++;
    cluster.push({ a, col, cols: 1 });
    clusterEnd = Math.max(clusterEnd, Date.parse(a.ends_at));
  }
  if (cluster.length) flush();
  return out;
}

type Draft = { id?: string; title: string; client_name: string; phone: string; vehicle_id: string; date: string; start: string; end: string; category: Category; notes: string; status: AppointmentStatus };
const toDraft = (a: Appointment): Draft => ({ id: a.id, title: a.title, client_name: a.client_name, phone: a.phone, vehicle_id: a.vehicle_id || '', date: dateInput(new Date(a.starts_at)), start: timeInput(new Date(a.starts_at)), end: timeInput(new Date(a.ends_at)), category: a.category, notes: a.notes, status: a.status });

export default function AgendaPage() {
  const { call, vehicles, reloadActivity } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [anchor, setAnchor] = useState(() => new Date());
  const [events, setEvents] = useState<Appointment[] | null>(null);
  const [day, setDay] = useState(() => (new Date().getDay() + 6) % 7);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<{ title?: string; time?: string }>({});
  const [busy, setBusy] = useState('');
  const [now, setNow] = useState(() => new Date());
  const { from, to } = useMemo(() => weekRange(anchor), [anchor]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); return d; }), [from]);
  const isThisWeek = sameDay(weekRange(new Date()).from, from);

  const load = useCallback(() => {
    setEvents(null);
    call<{ appointments: Appointment[] }>('appointments_list', { from: from.toISOString(), to: to.toISOString() })
      .then((r) => setEvents(r.appointments)).catch((e) => { toast('error', e.message); setEvents([]); });
  }, [call, from, to, toast]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const placed = useRef(false);
  useEffect(() => { // Opens the page at the start of the working day, once; changing week keeps the screen still.
    if (placed.current) return;
    const el = document.querySelector('.lx-scroll'); const grid = document.getElementById('lx-cal-grid');
    if (el && grid && grid.offsetParent) { placed.current = true; el.scrollTo({ top: grid.offsetTop + (8 - START_H) * ROW - 24, behavior: 'instant' as ScrollBehavior }); }
  }, [events]);

  const shiftWeek = (n: number) => setAnchor((a) => { const d = new Date(a); d.setDate(d.getDate() + n * 7); return d; });
  const today = () => { setAnchor(new Date()); setDay((new Date().getDay() + 6) % 7); };
  const openNew = (date: Date, hour = 9, minutes = 0) => {
    const s = new Date(date); s.setHours(hour, minutes, 0, 0);
    const e = new Date(s); e.setHours(s.getHours() + 1);
    setErrors({});
    setDraft({ title: '', client_name: '', phone: '', vehicle_id: '', date: dateInput(s), start: timeInput(s), end: timeInput(e), category: 'test_drive', notes: '', status: 'agendado' });
  };
  const eventsOn = (d: Date) => (events ?? []).filter((a) => sameDay(new Date(a.starts_at), d));

  async function save() {
    if (!draft) return;
    const e: typeof errors = {};
    if (!draft.title.trim()) e.title = 'Informe um título.';
    const starts = new Date(`${draft.date}T${draft.start}`), ends = new Date(`${draft.date}T${draft.end}`);
    if (!draft.date || isNaN(+starts) || isNaN(+ends) || ends <= starts) e.time = 'O horário final precisa ser depois do inicial.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy('save');
    try {
      const r = await call<{ appointment: Appointment }>('save_appointment', { appointment: { ...draft, vehicle_id: draft.vehicle_id || null, starts_at: starts.toISOString(), ends_at: ends.toISOString() } });
      const inWeek = Date.parse(r.appointment.starts_at) < +to && Date.parse(r.appointment.ends_at) > +from;
      setEvents((list) => { const rest = (list ?? []).filter((x) => x.id !== r.appointment.id); return inWeek ? [...rest, r.appointment] : rest; });
      reloadActivity();
      toast('success', draft.id ? 'Compromisso atualizado.' : 'Compromisso agendado.');
      if (!inWeek) { setAnchor(starts); setDay((starts.getDay() + 6) % 7); }
      setDraft(null);
    } catch (err) { toast('error', (err as Error).message); } finally { setBusy(''); }
  }
  async function setStatus(status: AppointmentStatus) {
    if (!draft?.id) return;
    setDraft({ ...draft, status });
    const original = events?.find((x) => x.id === draft.id);
    if (!original) return;
    setBusy(status);
    try {
      const r = await call<{ appointment: Appointment }>('save_appointment', { appointment: { ...original, status } });
      setEvents((list) => (list ?? []).map((x) => (x.id === r.appointment.id ? r.appointment : x))); reloadActivity();
      toast('success', `Marcado como ${APPOINTMENT_STATUS[status].toLowerCase()}.`); setDraft(null);
    } catch (err) { toast('error', (err as Error).message); } finally { setBusy(''); }
  }
  async function remove() {
    if (!draft?.id || !await confirm({ title: 'Excluir compromisso?', text: `“${draft.title}” será apagado da agenda.`, confirm: 'Excluir', danger: true })) return;
    setBusy('delete');
    try { await call('delete_appointment', { id: draft.id }); setEvents((l) => (l ?? []).filter((x) => x.id !== draft.id)); reloadActivity(); toast('success', 'Compromisso excluído.'); setDraft(null); }
    catch (err) { toast('error', (err as Error).message); } finally { setBusy(''); }
  }

  const monthLabel = (() => {
    const a = days[0], b = days[6];
    const m = (d: Date) => d.toLocaleDateString('pt-BR', { month: 'long' });
    return a.getMonth() === b.getMonth() ? `${m(a)} de ${a.getFullYear()}` : `${m(a)} – ${m(b)} de ${b.getFullYear()}`;
  })();
  const vehicleLabel = (id: string | null) => { const v = vehicles.find((x) => x.id === id); return v ? vehicleName(v) : ''; };

  return <>
    <div className="lx-head">
      <div><h1 className="lx-h1">{cap(monthLabel)}</h1><p className="lx-lead">{events ? `${events.filter((e) => e.status !== 'cancelado').length} compromisso(s) nesta semana` : 'Carregando agenda…'}</p></div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button iconOnly aria-label="Semana anterior" onClick={() => shiftWeek(-1)}><ChevronLeft size={18} /></Button>
        <Button onClick={today} disabled={isThisWeek && sameDay(days[day], new Date())}>Hoje</Button>
        <Button iconOnly aria-label="Próxima semana" onClick={() => shiftWeek(1)}><ChevronRight size={18} /></Button>
        <Button variant="primary" magnetic icon={<CalendarPlus size={16} />} onClick={() => openNew(days[day] && window.innerWidth <= 860 ? days[day] : new Date())}>Novo compromisso</Button>
      </div>
    </div>

    <div className="lx-chips" style={{ marginBottom: 16 }}>
      {(Object.keys(CATEGORY) as Category[]).map((c) => <span key={c} className="lx-badge" style={{ background: 'transparent' }}><span className="lx-dot" style={{ background: CATEGORY[c].color }} />{CATEGORY[c].label}</span>)}
    </div>

    {/* Desktop: week grid */}
    <section className="lx-card lx-hide-m" style={{ overflow: 'hidden' }}>
      <div className="lx-cal lx-cal-head">
        <div />
        {days.map((d, i) => <div key={i} className="lx-cal-day" data-today={sameDay(d, now)}><span>{DAYS[i]}</span><b>{d.getDate()}</b></div>)}
      </div>
      <div className="lx-cal" id="lx-cal-grid">
        <div className="lx-cal-hours">{Array.from({ length: END_H - START_H }, (_, i) => <div key={i} className="lx-cal-hour">{i === 0 ? '' : `${pad(START_H + i)}:00`}</div>)}</div>
        {days.map((d, i) => <div key={i} className="lx-cal-col" data-today={sameDay(d, now)} style={{ height: (END_H - START_H) * ROW }}
          onClick={(e) => { if (e.target !== e.currentTarget) return; const y = e.nativeEvent.offsetY; const mins = Math.floor((y / ROW) * 2) * 30; openNew(d, START_H + Math.floor(mins / 60), mins % 60); }}
          title="Clique para agendar">
          {events === null && i % 2 === 0 && <Skeleton h={ROW * 1.5} style={{ position: 'absolute', top: ROW * (3 + i / 2), left: 4, right: 4, width: 'auto' }} />}
          {sameDay(d, now) && now.getHours() >= START_H && now.getHours() < END_H && <div className="lx-now" style={{ top: (now.getHours() - START_H + now.getMinutes() / 60) * ROW }} />}
          <AnimatePresence>
            {layout(eventsOn(d)).map(({ a, col, cols }) => {
              const s = new Date(a.starts_at), e = new Date(a.ends_at);
              const top = Math.max(0, (s.getHours() - START_H + s.getMinutes() / 60) * ROW);
              const height = Math.max(24, Math.min((END_H - START_H) * ROW - top, ((+e - +s) / 3600e3) * ROW) - 2);
              return <motion.button key={a.id} className="lx-event" data-status={a.status} onClick={() => { setErrors({}); setDraft(toDraft(a)); }}
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.18, ease }}
                style={{ top, height, left: `calc(${(col / cols) * 100}% + 3px)`, width: `calc(${100 / cols}% - 6px)`, right: 'auto', background: CATEGORY[a.category].color }}
                title={`${a.title} · ${hhmm(a.starts_at)}–${hhmm(a.ends_at)}`}>
                <b>{a.status === 'concluido' && '✓ '}{a.title}</b>
                {height > 34 && <span>{hhmm(a.starts_at)}–{hhmm(a.ends_at)}{a.client_name ? ` · ${a.client_name}` : ''}</span>}
              </motion.button>;
            })}
          </AnimatePresence>
        </div>)}
      </div>
    </section>

    {/* Mobile: day picker + list */}
    <div className="lx-only-m">
      <div className="lx-daystrip" style={{ marginBottom: 16 }}>
        {days.map((d, i) => <motion.button key={i} whileTap={{ scale: 0.94 }} aria-pressed={day === i} onClick={() => setDay(i)}>
          <span>{DAYS[i]}</span>{d.getDate()}{eventsOn(d).length > 0 && <i />}
        </motion.button>)}
      </div>
      <section className="lx-card">
        <div className="lx-card-head"><h2 className="lx-h2">{cap(days[day].toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</h2></div>
        {events === null ? <div className="lx-card-pad" style={{ display: 'grid', gap: 8 }}><Skeleton h={64} /><Skeleton h={64} /></div>
          : eventsOn(days[day]).length === 0 ? <Empty icon={<CalendarDays size={24} />} title="Dia livre" text="Nenhum compromisso neste dia." action={<Button variant="primary" icon={<CalendarPlus size={16} />} onClick={() => openNew(days[day])}>Agendar</Button>} />
            : <div className="lx-list">{eventsOn(days[day]).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)).map((a) => <button key={a.id} className="lx-row lx-row-btn" onClick={() => { setErrors({}); setDraft(toDraft(a)); }}
              style={{ opacity: a.status === 'cancelado' ? 0.55 : 1 }}>
              <div style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: CATEGORY[a.category].color }} />
              <div style={{ width: 52, flexShrink: 0 }}><b>{hhmm(a.starts_at)}</b><div className="lx-faint">{hhmm(a.ends_at)}</div></div>
              <div className="lx-grow"><div className="lx-title" style={{ textDecoration: a.status === 'cancelado' ? 'line-through' : undefined }}>{a.title}</div>
                <div className="lx-sub-text">{CATEGORY[a.category].label}{a.client_name ? ` · ${a.client_name}` : ''}</div></div>
              {a.status !== 'agendado' && <span className="lx-badge">{APPOINTMENT_STATUS[a.status]}</span>}
            </button>)}</div>}
      </section>
    </div>

    <Modal open={!!draft} onClose={() => setDraft(null)} large title={draft?.id ? 'Editar compromisso' : 'Novo compromisso'}
      footer={draft && <>
        {draft.id && <Button variant="ghost" icon={<Trash2 size={16} color="var(--danger)" />} loading={busy === 'delete'} onClick={remove} style={{ marginRight: 'auto' }}>Excluir</Button>}
        {draft.id && draft.status !== 'concluido' && <Button icon={<Check size={16} />} loading={busy === 'concluido'} onClick={() => setStatus('concluido')}>Concluído</Button>}
        {draft.id && draft.status !== 'cancelado' && <Button icon={<XCircle size={16} />} loading={busy === 'cancelado'} onClick={() => setStatus('cancelado')}>Cancelar compromisso</Button>}
        {draft.id && draft.status !== 'agendado' && <Button loading={busy === 'agendado'} onClick={() => setStatus('agendado')}>Reabrir</Button>}
        <Button variant="primary" bar loading={busy === 'save'} onClick={save}>{draft.id ? 'Salvar' : 'Agendar'}</Button>
      </>}>
      {draft && <form onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate className="lx-form-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
        <Field label="Título" required error={errors.title} className="lx-span-4"><input className="lx-input" aria-invalid={!!errors.title} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Test-drive Corolla" maxLength={120} /></Field>
        <Field label="Categoria" className="lx-span-4">
          <div className="lx-chips">{(Object.keys(CATEGORY) as Category[]).map((c) => <button type="button" key={c} className="lx-chip" aria-pressed={draft.category === c} onClick={() => setDraft({ ...draft, category: c })}><span className="lx-dot" style={{ background: CATEGORY[c].color }} />{CATEGORY[c].label}</button>)}</div>
        </Field>
        <Field label="Data" required><input className="lx-input" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Field label="Início" required><input className="lx-input" type="time" step={900} aria-invalid={!!errors.time} value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></Field>
          <Field label="Fim" required><input className="lx-input" type="time" step={900} aria-invalid={!!errors.time} value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></Field>
        </div>
        {errors.time && <div className="lx-error-text lx-span-4" role="alert">{errors.time}</div>}
        <Field label="Nome do cliente"><div className="lx-input-icon"><User size={16} /><input className="lx-input" value={draft.client_name} onChange={(e) => setDraft({ ...draft, client_name: e.target.value })} maxLength={120} /></div></Field>
        <Field label="Telefone"><div className="lx-input-icon"><Phone size={16} /><input className="lx-input" type="tel" inputMode="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="(94) 9 0000-0000" maxLength={30} /></div></Field>
        <Field label="Veículo relacionado" className="lx-span-4">
          <div className="lx-input-icon"><Car size={16} /><select className="lx-select" style={{ paddingLeft: 42 }} value={draft.vehicle_id} onChange={(e) => setDraft({ ...draft, vehicle_id: e.target.value })}>
            <option value="">Nenhum</option>{vehicles.filter((v) => v.status !== 'vendido' || v.id === draft.vehicle_id).map((v) => <option key={v.id} value={v.id}>{vehicleName(v)}{v.plate ? ` · ${v.plate}` : ''}</option>)}
          </select></div>
        </Field>
        <Field label="Observações" className="lx-span-4"><textarea className="lx-textarea" style={{ minHeight: 88 }} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} maxLength={2000} /></Field>
        {draft.id && <div className="lx-span-4 lx-faint" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Clock size={14} />Status: {APPOINTMENT_STATUS[draft.status]}{draft.vehicle_id && vehicleLabel(draft.vehicle_id) ? ` · ${vehicleLabel(draft.vehicle_id)}` : ''}</div>}
        <button type="submit" hidden />
      </form>}
    </Modal>
  </>;
}

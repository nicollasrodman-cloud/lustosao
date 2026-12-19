
export type VehicleStatus = 'disponivel' | 'reservado' | 'vendido' | 'rascunho';
export type Vehicle = {
  id: string; brand: string; model: string; version: string;
  manufacture_year: number | null; model_year: number | null; year: string;
  mileage: string; color: string; fuel: string; transmission: string; plate: string;
  price: number; promo_price: number | null; options: string[]; vehicle_type: string; description: string;
  image_url: string; image_urls: string[]; image_slots?: Record<string, string>;
  status: VehicleStatus; active: boolean; featured: boolean; featured_enabled: boolean; featured_order: number | null;
  created_at: string; updated_at: string; sold_at?: string | null;
};
export type Category = 'test_drive' | 'visita' | 'entrega' | 'reuniao' | 'fotos' | 'interno' | 'outros';
export type AppointmentStatus = 'agendado' | 'concluido' | 'cancelado';
export type Appointment = {
  id: string; title: string; client_name: string; phone: string; vehicle_id: string | null;
  starts_at: string; ends_at: string; category: Category; notes: string; status: AppointmentStatus;
  created_by?: string; created_at?: string;
};
export type Activity = { id: number; username: string; action: string; entity: string; entity_id: string | null; summary: string; created_at: string };

export const STATUS_LABEL: Record<VehicleStatus, string> = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido', rascunho: 'Rascunho' };
export const CATEGORY: Record<Category, { label: string; color: string }> = {
  test_drive: { label: 'Test-drive', color: '#F5B301' },
  visita: { label: 'Visita de cliente', color: '#3B82F6' },
  entrega: { label: 'Entrega de veículo', color: '#22A06B' },
  reuniao: { label: 'Reunião', color: '#8B5CF6' },
  fotos: { label: 'Sessão de fotografias', color: '#EC4899' },
  interno: { label: 'Compromisso interno', color: '#64748B' },
  outros: { label: 'Outros', color: '#F97316' },
};
export const APPOINTMENT_STATUS: Record<AppointmentStatus, string> = { agendado: 'Agendado', concluido: 'Concluído', cancelado: 'Cancelado' };

// ---- Session ---------------------------------------------------------------
const SESSION_KEY = 'lustosao-admin-session';
export type Session = { token: string; username: string; expiresAt: number };

export function readSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s.token === 'cookie' && s.expiresAt > Date.now()) return s;
    }
  } catch { /* invalid metadata */ }
  window.localStorage.removeItem(SESSION_KEY);
  return null;
}
export function saveSession(_token: string, username: string): Session {
  const session = { token: 'cookie', username, expiresAt: Date.now() + 8 * 3600e3 };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem('lustosao-admin-token');
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public data: any = {}) { super(message); }
}
let onExpired: () => void = () => {};
export function setExpiredHandler(handler: () => void) { onExpired = handler; }

export async function api<T = any>(action: string, data: Record<string, unknown> = {}, token?: string): Promise<T> {
  if (action === 'login') {
    let challenge: {nonce: string} | undefined;
    try { challenge = await api<{nonce: string}>('login_challenge', {username: data.username}); }
    catch (error) { if (!(error instanceof ApiError && error.status === 400 && error.message === 'Ação inválida.')) throw error; }
    if (challenge) {
      const encoder = new TextEncoder();
      const deadline = Date.now() + 120000;
      let solution = '';
      for (let start = 0; start < 10000000 && Date.now() < deadline && !solution; start += 256) {
        const results = await Promise.all(Array.from({length: 256}, (_, offset) =>
          crypto.subtle.digest('SHA-256', encoder.encode(challenge!.nonce + ':' + (start + offset)))
        ));
        const match = results.findIndex(buffer => { const hash = new Uint8Array(buffer); return hash[0] === 0 && hash[1] === 0; });
        if (match >= 0) solution = String(start + match);
      }
      if (!solution) throw new ApiError('Não foi possível concluir a verificação de segurança. Tente novamente.', 400);
      data = {...data, challenge_nonce: challenge.nonce, challenge_proof: solution};
    }
  }
  let response: Response;
  try {
    response = await fetch('/api/lustosao-session', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-lustosao-admin': '1' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...data }),
    });
  } catch {
    throw new ApiError('Sem conexão com o servidor. Confira sua internet e tente de novo.', 0);
  }
  let result: any = {};
  try { result = await response.json(); } catch { /* empty body */ }
  if (response.status === 401 && token) { onExpired(); throw new ApiError('Sua sessão expirou. Entre novamente.', 401); }
  if (!response.ok) throw new ApiError(result.error || 'Não foi possível concluir a operação.', response.status, result);
  return result as T;
}

// ---- Photos ----------------------------------------------------------------
const MAX_SIDE = 2000;

async function decode(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(blob, { imageOrientation: 'from-image' } as any); } catch { /* fall back */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

/** Converts HEIC, shrinks to at most 2000px on the longest side (keeping the proportion) and compresses. */
export async function optimizePhoto(file: File): Promise<Blob> {
  const isHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  const okType = /^image\/(jpe?g|png|webp)$/i.test(file.type) || isHeic || /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!okType) throw new Error(`“${file.name}” não é uma imagem JPG, PNG, HEIC ou WebP.`);
  let source: Blob = file;
  let image: ImageBitmap | HTMLImageElement;
  try { image = await decode(source); }
  catch {
    if (!isHeic) throw new Error(`Não foi possível ler “${file.name}”.`);
    const heic2any = (await import('heic2any')).default as any;
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    source = Array.isArray(converted) ? converted[0] : converted;
    image = await decode(source);
  }
  const w = 'naturalWidth' in image ? image.naturalWidth : image.width;
  const h = 'naturalHeight' in image ? image.naturalHeight : image.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image as CanvasImageSource, 0, 0, canvas.width, canvas.height);
  if ('close' in image) image.close();
  const toBlob = (type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let out = await toBlob('image/webp', 0.82);
  if (!out || out.type !== 'image/webp') out = await toBlob('image/jpeg', 0.85);
  if (!out) throw new Error(`Não foi possível otimizar “${file.name}”.`);
  return out;
}

/** Sends an optimized photo straight to storage, reporting progress from 0 to 1. Returns its public URL. */
export async function uploadPhoto(blob: Blob, token: string, onProgress: (p: number) => void): Promise<string> {
  const { upload_url, public_url } = await api<{ upload_url: string; public_url: string }>('image_upload_url', { mime_type: blob.type }, token);
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', upload_url);
    xhr.setRequestHeader('content-type', blob.type);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('O envio da foto falhou. Tente novamente.')));
    xhr.onerror = () => reject(new Error('Sem conexão durante o envio da foto.'));
    xhr.send(blob);
  });
  onProgress(1);
  return public_url;
}

// ---- Formatting ------------------------------------------------------------
export const money = (n: number | null | undefined) => (n ? `R$ ${Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}` : '—');
export const vehicleName = (v: Pick<Vehicle, 'brand' | 'model' | 'version'>) => [v.brand, v.model, v.version].filter(Boolean).join(' ');
export const yearLabel = (v: Pick<Vehicle, 'manufacture_year' | 'model_year' | 'year'>) =>
  v.manufacture_year && v.model_year ? (v.manufacture_year === v.model_year ? String(v.model_year) : `${v.manufacture_year}/${v.model_year}`) : v.year || '—';
export const photosOf = (v: Pick<Vehicle, 'image_urls' | 'image_url'>) => Array.from(new Set([...(v.image_urls || []), v.image_url].filter(Boolean)));
export const isPublic = (v: Vehicle) => v.active && (v.status === 'disponivel' || v.status === 'reservado');
export function timeAgo(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `há ${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

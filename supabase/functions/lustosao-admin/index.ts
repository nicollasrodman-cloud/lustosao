import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const siteOrigin = "https://lustosao.vercel.app";
const url = Deno.env.get("SUPABASE_URL")!;
const publishableKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const secretMap = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); } catch { return {}; }
})();
const serviceKey = secretMap.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const fromB64url = (value: string) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));
const enc = new TextEncoder();
const json = (value: unknown, status = 200, headers: Record<string,string> = {}) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

function cors(origin: string | null) {
  // Only the official site, local dev and this project's own Vercel previews.
  const allowed = origin === siteOrigin || origin === "http://localhost:8081" || (!!origin && /^https:\/\/lustosao-[a-z0-9]+-rodmann-projects\.vercel\.app$/.test(origin));
  return {
    "access-control-allow-origin": allowed ? origin! : siteOrigin,
    "access-control-allow-headers": "authorization, apikey, content-type",
    "access-control-allow-methods": "POST, OPTIONS",
    "vary": "Origin",
  };
}

// Reserve attempts atomically before password verification.
async function claimAttempt(key: string) {
  const { data, error } = await supabase.rpc("lustosao_claim_login_attempt", { p_key: key });
  if (error) throw error;
  return data === true;
}
function clientIp(req: Request) {
  return req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
}
async function clearAttempts(keys: string[]) {
  await supabase.from("lustosao_login_attempts").delete().in("key", keys);
}
async function derive(password: string, salt: Uint8Array, iterations: number) {
  const material = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, material, 256));
}
function same(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function hashToken(token: string) {
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(token))));
}
async function signToken(username: string) {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const { error } = await supabase.from("lustosao_admin_sessions").insert({
    token_hash: await hashToken(token), username, expires_at: new Date(Date.now() + 8 * 3600e3).toISOString(),
  });
  if (error) throw error;
  return token;
}
async function verifyToken(token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { data: session } = await supabase.from("lustosao_admin_sessions").select("username").eq("token_hash", await hashToken(token)).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (!session) return null;
  const { data } = await supabase.from("lustosao_admin_users").select("username,active").eq("username", session.username).maybeSingle();
  return data?.active ? session.username : null;
}
// Deletes photos of this bucket that no vehicle uses anymore.
async function removeFiles(urls: string[]) {
  const marker = "/storage/v1/object/public/lustosao-veiculos/";
  const paths = [...new Set(urls.filter((u) => typeof u === "string" && u.includes(marker)).map((u) => decodeURIComponent(u.split(marker)[1])))];
  if (!paths.length) return;
  const { data: stillUsed } = await supabase.from("lustosao_vehicles").select("image_urls").overlaps("image_urls", urls);
  const keep = new Set((stillUsed ?? []).flatMap((r: any) => r.image_urls ?? []));
  const toRemove = paths.filter((p) => !keep.has(`${url}${marker}${p}`) && ![...keep].some((k) => String(k).endsWith(p)));
  if (!toRemove.length) return;
  const { error } = await supabase.storage.from("lustosao-veiculos").remove(toRemove);
  if (error) console.error("could not remove photos", error.message);
}
async function logActivity(username: string, action: string, entity: string, entityId: string | null, summary: string) {
  const { error } = await supabase.from("lustosao_activity").insert({ username, action, entity, entity_id: entityId, summary: summary.slice(0, 300) });
  if (error) console.error("activity log failed", error.message);
}

const evaluationFields = ["name", "phone", "car", "answers"];
const appointmentFields = ["title", "client_name", "phone", "notes"];
async function privateFields<T>(rows: T, fields: string[], encrypt: boolean): Promise<T> {
  const { data, error } = await supabase.rpc("lustosao_private_fields", { p_rows: rows, p_fields: fields, p_encrypt: encrypt });
  if (error) throw error;
  return data as T;
}
Deno.serve(async (req: Request) => {
  const headers = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    if (!url || !serviceKey) return json({ error: "Configuração do servidor incompleta." }, 500, headers);
    if (req.method !== "POST") return json({ error: "Método inválido." }, 405, headers);
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 9 * 1024 * 1024) return json({ error: "Solicitação muito grande." }, 413, headers);
    let body: any;
    try { body = await req.json(); } catch { return json({ error: "JSON inválido." }, 400, headers); }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.action !== "string") return json({ error: "Solicitação inválida." }, 400, headers);
    const action = body.action;
    if (action === "login_challenge") {
      const username = String(body.username ?? "").trim().toLowerCase().slice(0, 80);
      if (!username) return json({ error: "Informe o usuário." }, 400, headers);
      if (!await claimAttempt(`challenge:${clientIp(req)}`)) return json({ error: "Muitas solicitações. Aguarde até 15 minutos." }, 429, headers);
      const nonce = b64url(crypto.getRandomValues(new Uint8Array(24)));
      const now = new Date().toISOString();
      await supabase.from("lustosao_login_challenges").delete().lt("expires_at", now);
      const { error } = await supabase.from("lustosao_login_challenges").insert({ nonce, username, expires_at: new Date(Date.now() + 180000).toISOString() });
      if (error) throw error;
      return json({ nonce }, 200, headers);
    }
    if (action === "login") {
      const username = String(body.username ?? "").trim().toLowerCase().slice(0, 80);
      const password = String(body.password ?? "").slice(0, 200);
      const nonce = String(body.challenge_nonce ?? "");
      const proof = String(body.challenge_proof ?? "");
      if (!/^[A-Za-z0-9_-]{32}$/.test(nonce) || !/^\d{1,9}$/.test(proof)) return json({ error: "Verificação de segurança necessária. Atualize a página e tente novamente." }, 400, headers);
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(nonce + ":" + proof)));
      if (digest[0] !== 0 || digest[1] !== 0) return json({ error: "Verificação de segurança inválida." }, 400, headers);
      const { data: challenge, error: challengeError } = await supabase.from("lustosao_login_challenges").delete().eq("nonce", nonce).eq("username", username).gt("expires_at", new Date().toISOString()).select("nonce").maybeSingle();
      if (challengeError) throw challengeError;
      if (!challenge) return json({ error: "Verificação de segurança expirada. Tente novamente." }, 400, headers);
      const keys = [`user:${username.toLowerCase()}`, `ip:${clientIp(req)}`];
      const [userAllowed, ipAllowed] = await Promise.all(keys.map(claimAttempt));
      if (!userAllowed || !ipAllowed) return json({ error: "Muitas tentativas. Aguarde até 15 minutos." }, 429, { ...headers, "retry-after": "900" });
      const fail = () => json({ error: "Usuário ou senha inválidos." }, 401, headers);
      const { data, error } = await supabase.from("lustosao_admin_users").select("username,password_hash,active").eq("username", username).maybeSingle();
      if (error || !data?.active) return await fail();
      const [salt, expected, iter] = data.password_hash.split(":");
      const actual = await derive(password, fromB64url(salt), Number(iter));
      if (!same(actual, fromB64url(expected))) return await fail();
      if (Number(iter) < 600000) {
        const newSalt = crypto.getRandomValues(new Uint8Array(16));
        const newHash = await derive(password, newSalt, 600000);
        const { error: upgradeError } = await supabase.from("lustosao_admin_users").update({ password_hash: `${b64url(newSalt)}:${b64url(newHash)}:600000` }).eq("username", username).eq("password_hash", data.password_hash);
        if (upgradeError) console.error("password hash upgrade failed", upgradeError.message);
      }
      await clearAttempts([...keys, `challenge:${clientIp(req)}`]);
      return json({ token: await signToken(username), username }, 200, headers);
    }
    if (action === "ping") return json({ ok: true }, 200, headers);
    if (action === "public_vehicles") {
      // Only what the website needs: never plate, internal notes or anything about appointments.
      const { data, error } = await supabase.from("lustosao_vehicles")
        .select("id,brand,model,version,year,manufacture_year,model_year,mileage,color,fuel,transmission,price,promo_price,options,vehicle_type,description,image_url,image_urls,image_slots,status,featured,featured_enabled,featured_order")
        .eq("active", true).in("status", ["disponivel", "reservado", "vendido"]).order("created_at", { ascending: false });
      if (error) throw error;
      const vehicles = (data ?? []).map(({ featured_enabled, ...v }) => ({ ...v, featured: v.status !== "vendido" && v.featured && featured_enabled !== false }));
      return json({ vehicles }, 200, headers);
    }
    if (action === "evaluation_submit") {
      // Public "Avalie seu carro" form. Photos go to a private bucket through one-time upload links.
      const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
      const name = clip(body.name, 80), phone = clip(body.phone, 30).replace(/[^0-9()+ -]/g, ""), car = clip(body.car, 120);
      const answers = Array.isArray(body.answers) ? body.answers.slice(0, 12).map((a: any) => ({ q: clip(a?.q, 120), a: clip(a?.a, 80) })) : [];
      const photos = Math.max(0, Math.min(8, Math.floor(Number(body.photo_count) || 0)));
      if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || car.length < 2 || answers.length < 6 || answers.some((a: any) => !a.q || !a.a)) {
        return json({ error: "Preencha nome, WhatsApp, o carro e todas as respostas." }, 400, headers);
      }
      const ipHash = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("lx-eval:" + clientIp(req))))).slice(0, 32);
      if (!await claimAttempt(`evaluation:${ipHash}`)) return json({ error: "Muitos envios. Tente novamente mais tarde." }, 429, headers);
      const since = new Date(Date.now() - 3600e3).toISOString();
      const { count, error: rateError } = await supabase.from("lustosao_evaluations").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gt("created_at", since);
      if (rateError) throw rateError;
      if ((count ?? 0) >= 5) return json({ error: "Recebemos vários envios seus. Tente de novo em uma hora ou fale pelo WhatsApp." }, 429, headers);
      const id = crypto.randomUUID();
      const paths = Array.from({ length: photos }, (_, i) => `${id}/${i + 1}.jpg`);
      const { error } = await supabase.from("lustosao_evaluations").insert(await privateFields({ id, name, phone, car, answers, photo_paths: paths, ip_hash: ipHash }, evaluationFields, true));
      if (error) throw error;
      const uploads: string[] = [];
      for (const path of paths) {
        const { data, error: upErr } = await supabase.storage.from("lustosao-avaliacoes").createSignedUploadUrl(path);
        if (upErr) throw upErr;
        uploads.push(data.signedUrl);
      }
      return json({ success: true, uploads }, 200, headers);
    }
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const user = await verifyToken(token);
    if (!user) return json({ error: "Sessão expirada. Entre novamente." }, 401, headers);
    if (action === "logout") {
      const { error } = await supabase.from("lustosao_admin_sessions").delete().eq("token_hash", await hashToken(token));
      if (error) throw error;
      return json({ success: true }, 200, headers);
    }
    if (action === "admin_list") {
      const { data, error } = await supabase.from("lustosao_vehicles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return json({ vehicles: data ?? [] }, 200, headers);
    }
    if (action === "activity_list") {
      const { data, error } = await supabase.from("lustosao_activity").select("*").order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      return json({ activity: data ?? [] }, 200, headers);
    }
    if (action === "save_vehicle") {
      const v = body.vehicle ?? {};
      const id = v.id ? String(v.id) : "";
      let existing: Record<string, any> | null = null;
      if (id) {
        const { data, error } = await supabase.from("lustosao_vehicles").select("*").eq("id", id).maybeSingle();
        if (error) throw error;
        if (!data) return json({ error: "Veículo não encontrado. Ele pode ter sido excluído." }, 404, headers);
        existing = data;
      }
      const text = (value: unknown, max = 120) => String(value ?? "").trim().slice(0, max);
      const year = (value: unknown) => { const n = Number(value); return Number.isInteger(n) && n >= 1950 && n <= new Date().getFullYear() + 2 ? n : null; };
      const status = ["disponivel", "reservado", "vendido", "rascunho"].includes(v.status) ? v.status : "disponivel";
      const photos: string[] = Array.isArray(v.image_urls) ? [...new Set<string>(v.image_urls.filter((x: unknown) => typeof x === "string" && /^https:\/\//.test(x)))].slice(0, 30) : [];
      const km = String(v.mileage ?? "").replace(/\D/g, "");
      const price = Number(v.price);
      const promo = v.promo_price === null || v.promo_price === "" || v.promo_price === undefined ? null : Number(v.promo_price);
      // Older clients send only "year" ("2020" or "2020/2021").
      const legacyYears = String(v.year ?? "").match(/(19|20)\d{2}/g) ?? [];
      const manufacture = year(v.manufacture_year) ?? year(legacyYears[0]);
      const model = year(v.model_year) ?? year(legacyYears[1] ?? legacyYears[0]);
      const row = {
        brand: text(v.brand, 60), model: text(v.model, 80), version: text(v.version, 120),
        manufacture_year: manufacture, model_year: model,
        year: manufacture && model && manufacture !== model ? `${manufacture}/${model}` : String(model ?? manufacture ?? ""),
        mileage: km ? `${Number(km).toLocaleString("pt-BR")} km` : "",
        color: text(v.color, 40), fuel: text(v.fuel, 40), transmission: text(v.transmission, 40),
        plate: text(v.plate, 8).toUpperCase().replace(/[^A-Z0-9]/g, ""),
        price, promo_price: promo,
        options: Array.isArray(v.options) ? [...new Set<string>(v.options.map((o: unknown) => text(o, 60)).filter(Boolean))].slice(0, 60) : [],
        vehicle_type: text(v.vehicle_type || "Carro", 30), description: text(v.description, 4000),
        image_urls: photos, image_url: photos[0] ?? "",
        status, active: v.active !== false,
        ...(existing ? {} : { featured: false }),
      };
      const problems: string[] = [];
      if (!row.brand) problems.push("marca");
      if (!row.model) problems.push("modelo");
      if (status !== "rascunho") {
        if (!manufacture) problems.push("ano de fabricação");
        if (!model) problems.push("ano do modelo");
        if (!Number.isFinite(price) || price <= 0) problems.push("preço");
      }
      if (problems.length) return json({ error: `Confira: ${problems.join(", ")}.`, fields: problems }, 400, headers);
      if (!Number.isFinite(row.price)) row.price = 0;
      if (manufacture && model && model < manufacture) return json({ error: "O ano do modelo não pode ser menor que o de fabricação." }, 400, headers);
      if (promo !== null && (!Number.isFinite(promo) || promo <= 0 || promo >= row.price)) return json({ error: "O preço promocional precisa ser menor que o preço normal." }, 400, headers);
      if (row.plate && !/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(row.plate)) return json({ error: "Placa inválida. Use o formato ABC1D23 ou ABC1234." }, 400, headers);
      if (!existing) {
        // Prevents the same car being saved twice by a double click or a repeated submit.
        const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
        const { data: dupes } = await supabase.from("lustosao_vehicles").select("id").eq("brand", row.brand).eq("model", row.model).eq("version", row.version).eq("price", row.price).gte("created_at", since).limit(1);
        if (dupes?.length) return json({ error: "Este veículo acabou de ser cadastrado. Confira o estoque antes de salvar de novo.", duplicate_id: dupes[0].id }, 409, headers);
      }
      const result = existing ? await supabase.from("lustosao_vehicles").update(row).eq("id", id).select().single() : await supabase.from("lustosao_vehicles").insert(row).select().single();
      if (result.error) {
        if ((result.error as any).code === "23505") return json({ error: "Já existe um veículo cadastrado com esta placa." }, 409, headers);
        throw result.error;
      }
      if (existing) {
        const removed = [...new Set<string>([...(existing.image_urls ?? []), existing.image_url, ...Object.values(existing.image_slots ?? {})].filter(Boolean) as string[])].filter((u) => !photos.includes(u));
        await removeFiles(removed);
      }
      await logActivity(user, existing ? "update" : "create", "vehicle", result.data.id, `${existing ? "Editou" : "Cadastrou"} ${row.brand} ${row.model}${status === "rascunho" ? " (rascunho)" : ""}`);
      return json({ vehicle: result.data }, 200, headers);
    }
    if (action === "set_vehicle_state") {
      const id = String(body.id ?? "");
      const patch: Record<string, unknown> = {};
      if (["disponivel", "reservado", "vendido", "rascunho"].includes(body.status)) patch.status = body.status;
      if (typeof body.active === "boolean") patch.active = body.active;
      if (!id || !Object.keys(patch).length) return json({ error: "Alteração inválida." }, 400, headers);
      const { data, error } = await supabase.from("lustosao_vehicles").update(patch).eq("id", id).select().maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "Veículo não encontrado." }, 404, headers);
      const labels: Record<string, string> = { disponivel: "disponível", reservado: "reservado", vendido: "vendido", rascunho: "rascunho" };
      await logActivity(user, "status", "vehicle", id, typeof body.active === "boolean" ? `${body.active ? "Publicou" : "Ocultou"} ${data.brand} ${data.model}` : `Marcou ${data.brand} ${data.model} como ${labels[String(body.status)]}`);
      return json({ vehicle: data }, 200, headers);
    }
    if (action === "set_featured") {
      // Replaces the highlight list. Each item keeps its order; disabled items stay listed but hidden on the site.
      const items: { id: string; enabled: boolean }[] = Array.isArray(body.items)
        ? body.items.map((i: any) => ({ id: String(i?.id ?? ""), enabled: i?.enabled !== false })).filter((i: any) => i.id).slice(0, 12)
        : Array.isArray(body.ids) ? body.ids.map((id: unknown) => ({ id: String(id), enabled: true })).slice(0, 12) : [];
      if (!Array.isArray(body.items) && !Array.isArray(body.ids)) return json({ error: "Lista de destaques inválida." }, 400, headers);
      const { error: clearError } = await supabase.from("lustosao_vehicles").update({ featured: false, featured_order: null }).eq("featured", true);
      if (clearError) throw clearError;
      for (const [index, item] of items.entries()) {
        const { error } = await supabase.from("lustosao_vehicles").update({ featured: true, featured_order: index, featured_enabled: item.enabled }).eq("id", item.id).in("status", ["disponivel", "reservado"]).eq("active", true);
        if (error) throw error;
      }
      await logActivity(user, "featured", "vehicle", null, `Atualizou os destaques do site (${items.filter(i => i.enabled).length} ativos)`);
      const { data, error } = await supabase.from("lustosao_vehicles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return json({ vehicles: data ?? [] }, 200, headers);
    }
    if (action === "delete_vehicle") {
      const id = String(body.id ?? "").trim();
      if (!id) return json({ error: "Cadastro inválido." }, 400, headers);
      const { data, error } = await supabase.from("lustosao_vehicles").delete().eq("id", id).select("id,brand,model,image_url,image_urls,image_slots").maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "Veículo não encontrado." }, 404, headers);
      await removeFiles([...(data.image_urls ?? []), data.image_url, ...Object.values(data.image_slots ?? {})] as string[]);
      await logActivity(user, "delete", "vehicle", id, `Excluiu ${data.brand} ${data.model}`);
      return json({ success: true, deleted: true }, 200, headers);
    }
    if (action === "image_upload_url") {
      // The browser uploads the already-optimized photo straight to Storage with this one-time URL.
      const mime = String(body.mime_type ?? "");
      const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[mime];
      if (!ext) return json({ error: "Formato de imagem não suportado." }, 400, headers);
      const path = `veiculos/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
      const { data, error } = await supabase.storage.from("lustosao-veiculos").createSignedUploadUrl(path);
      if (error) throw error;
      const { data: publicData } = supabase.storage.from("lustosao-veiculos").getPublicUrl(path);
      return json({ upload_url: data.signedUrl, public_url: publicData.publicUrl }, 200, headers);
    }
    if (action === "upload_vehicle_image") {
      const mime = String(body.mime_type ?? "");
      const allowed = ["image/jpeg", "image/png", "image/webp"];
      const bytes = fromB64url(String(body.file_base64 ?? ""));
      const magic = mime === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 :
        mime === "image/png" ? bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10" :
        mime === "image/webp" && new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
      if (!allowed.includes(mime) || bytes.length > 6 * 1024 * 1024 || !magic) return json({ error: "Envie uma imagem JPG, PNG ou WebP de até 6 MB." }, 400, headers);
      const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("lustosao-veiculos").upload(path, bytes, { contentType: mime, upsert: false });
      if (error) throw error;
      const { data: publicData } = supabase.storage.from("lustosao-veiculos").getPublicUrl(path);
      return json({ image_url: publicData.publicUrl }, 200, headers);
    }
    if (action === "evaluations_list") {
      const { data, error } = await supabase.from("lustosao_evaluations").select("id,created_at,status,name,phone,car,answers,photo_paths").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      const rows = await privateFields(data ?? [], evaluationFields, false);
      const all = rows.flatMap(r => r.photo_paths ?? []);
      const signed = new Map<string, string>();
      if (all.length) {
        const { data: links } = await supabase.storage.from("lustosao-avaliacoes").createSignedUrls(all, 3600);
        for (const l of links ?? []) if (l.signedUrl && !l.error) signed.set(l.path ?? "", l.signedUrl);
      }
      return json({ evaluations: rows.map(r => ({ ...r, photos: (r.photo_paths ?? []).map((p: string) => signed.get(p)).filter(Boolean) })) }, 200, headers);
    }
    if (action === "evaluations_count") {
      const { count, error } = await supabase.from("lustosao_evaluations").select("id", { count: "exact", head: true }).eq("status", "nova");
      if (error) throw error;
      return json({ count: count ?? 0 }, 200, headers);
    }
    if (action === "evaluation_status") {
      const status = String(body.status ?? "");
      if (!["nova", "em_analise", "respondida"].includes(status)) return json({ error: "Situação inválida." }, 400, headers);
      const { error } = await supabase.from("lustosao_evaluations").update({ status }).eq("id", String(body.id ?? ""));
      if (error) throw error;
      return json({ success: true }, 200, headers);
    }
    if (action === "evaluation_delete") {
      const id = String(body.id ?? "");
      const { data } = await supabase.from("lustosao_evaluations").select("photo_paths,name,car").eq("id", id).maybeSingle();
      if (data?.photo_paths?.length) await supabase.storage.from("lustosao-avaliacoes").remove(data.photo_paths);
      const { error } = await supabase.from("lustosao_evaluations").delete().eq("id", id);
      if (error) throw error;
      if (data) await logActivity(user, "delete", "evaluation", id, "Excluiu avaliação");
      return json({ success: true }, 200, headers);
    }
    if (action === "appointments_list") {
      const from = Date.parse(String(body.from ?? "")), to = Date.parse(String(body.to ?? ""));
      if (!from || !to || to <= from || to - from > 62 * 864e5) return json({ error: "Período inválido." }, 400, headers);
      const { data, error } = await supabase.from("lustosao_appointments").select("*").lt("starts_at", new Date(to).toISOString()).gt("ends_at", new Date(from).toISOString()).order("starts_at");
      if (error) throw error;
      return json({ appointments: await privateFields(data ?? [], appointmentFields, false) }, 200, headers);
    }
    if (action === "save_appointment") {
      const a = body.appointment ?? {};
      const text = (value: unknown, max = 160) => String(value ?? "").trim().slice(0, max);
      const starts = Date.parse(String(a.starts_at ?? "")), ends = Date.parse(String(a.ends_at ?? ""));
      const row = {
        title: text(a.title, 120), client_name: text(a.client_name, 120), phone: text(a.phone, 30).replace(/[^\d()+\s-]/g, ""),
        vehicle_id: a.vehicle_id ? String(a.vehicle_id) : null,
        starts_at: Number.isFinite(starts) ? new Date(starts).toISOString() : "", ends_at: Number.isFinite(ends) ? new Date(ends).toISOString() : "",
        category: ["test_drive", "visita", "entrega", "reuniao", "fotos", "interno", "outros"].includes(a.category) ? a.category : "outros",
        notes: text(a.notes, 2000), status: ["agendado", "concluido", "cancelado"].includes(a.status) ? a.status : "agendado",
        updated_at: new Date().toISOString(),
      };
      if (!row.title) return json({ error: "Informe o título do compromisso.", fields: ["title"] }, 400, headers);
      if (!row.starts_at || !row.ends_at || ends <= starts) return json({ error: "O horário final precisa ser depois do inicial.", fields: ["time"] }, 400, headers);
      const id = a.id ? String(a.id) : "";
      const encryptedRow = await privateFields(row, appointmentFields, true);
      const result = id
        ? await supabase.from("lustosao_appointments").update(encryptedRow).eq("id", id).select().maybeSingle()
        : await supabase.from("lustosao_appointments").insert({ ...encryptedRow, created_by: user }).select().single();
      if (result.error) throw result.error;
      if (!result.data) return json({ error: "Compromisso não encontrado." }, 404, headers);
      await logActivity(user, id ? "update" : "create", "appointment", result.data.id, id ? "Atualizou compromisso" : "Agendou compromisso");
      return json({ appointment: await privateFields(result.data, appointmentFields, false) }, 200, headers);
    }
    if (action === "delete_appointment") {
      const id = String(body.id ?? "");
      const { data, error } = await supabase.from("lustosao_appointments").delete().eq("id", id).select("id,title").maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "Compromisso não encontrado." }, 404, headers);
      await logActivity(user, "delete", "appointment", id, "Excluiu compromisso");
      return json({ success: true }, 200, headers);
    }
    return json({ error: "Ação inválida." }, 400, headers);
  } catch (error) {
    console.error("lustosao-admin error", error);
    return json({ error: "Não foi possível concluir a operação." }, 500, headers);
  }
});


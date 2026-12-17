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
const json = (value: unknown, status = 200, headers: Record<string,string> = {}) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json", ...headers } });
const wmLoginUrl = "https://integracao.webmotors.com.br/wsLoginSistemaRevendedor.asmx";
const wmStockUrl = "https://integracao.webmotors.com.br/wsEstoqueRevendedorWebMotors.asmx";
const wmNamespace = "www.webmotors.com.br/wsEstoqueRevendedorWebMotors";
const xmlEscape = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&apos;");
const xmlValue = (xml: string, tag: string) => {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1]?.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">" ).trim() ?? "";
};
async function wmSoap(url: string, operation: string, namespace: string, inner: string) {
  const envelope = `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><${operation} xmlns="${namespace}">${inner}</${operation}></soap:Body></soap:Envelope>`;
  const response = await fetch(url, { method: "POST", headers: { "content-type": "text/xml; charset=utf-8", SOAPAction: `"${namespace}/${operation}"` }, body: envelope });
  const text = await response.text();
  if (!response.ok || /<soap:Fault|<Fault/i.test(text)) throw new Error("A Webmotors recusou a solicitação. Confira a conta e os dados do anúncio.");
  return text;
}
function wmCatalog(xml: string, itemTag: string, codeTags: string[], labelTags: string[]) {
  return Array.from(xml.matchAll(new RegExp(`<${itemTag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${itemTag}>`, "gi"))).map((match) => {
    const block = match[1];
    const value = codeTags.map((tag) => xmlValue(block, tag)).find(Boolean) ?? "";
    const label = labelTags.map((tag) => xmlValue(block, tag)).find(Boolean) ?? "";
    const type = xmlValue(block, "TipoAnuncio");
    return value && label && !/^(string|decimal|int)$/i.test(label) ? { value, label, ...(type && !/^(string)$/i.test(type) ? { type } : {}) } : null;
  }).filter((item): item is { value: string; label: string } => !!item);
}
async function wmCatalogCall(hash: string, operation: string, params = "") {
  return await wmSoap(wmStockUrl, operation, wmNamespace, `<pHashAutenticacao>${xmlEscape(hash)}</pHashAutenticacao>${params}`);
}
async function wmAuthenticate(cnpj: string, email: string, password: string) {
  const inner = `<cnpj>${xmlEscape(cnpj.replace(/\D/g, ""))}</cnpj><email>${xmlEscape(email)}</email><senha>${xmlEscape(password)}</senha>`;
  const response = await wmSoap(wmLoginUrl, "autenticar", "www.webmotors.com.br/wsLoginSistemaRevendedor", inner);
  const hash = xmlValue(response, "HashAutenticacao");
  if (!hash || hash.toLowerCase() === "string") throw new Error("Não foi possível autenticar. Confira o CNPJ, o e-mail, a senha e a liberação da integração na Webmotors.");
  return hash;
}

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

// Brute-force protection: after MAX_FAILURES wrong passwords for the same user or IP
// inside WINDOW_MS, logins from that key are refused for LOCK_MS.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
type Attempt = { key: string; failures: number; window_start: string; locked_until: string | null };
function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
}
async function readAttempts(keys: string[]): Promise<Attempt[] | null> {
  const { data, error } = await supabase.from("lustosao_login_attempts").select("key,failures,window_start,locked_until").in("key", keys);
  if (error) { console.error("login attempts unavailable", error.message); return null; }
  return (data ?? []) as Attempt[];
}
function lockedUntil(attempts: Attempt[]) {
  const now = Date.now();
  return attempts.map(a => a.locked_until ? Date.parse(a.locked_until) : 0).filter(t => t > now).sort((a, b) => b - a)[0] ?? 0;
}
async function recordFailure(keys: string[], existing: Attempt[]) {
  const now = Date.now();
  const rows = keys.map((key) => {
    const old = existing.find(a => a.key === key);
    const fresh = !old || now - Date.parse(old.window_start) > WINDOW_MS;
    const failures = fresh ? 1 : old!.failures + 1;
    return {
      key, failures,
      window_start: fresh ? new Date(now).toISOString() : old!.window_start,
      locked_until: failures >= MAX_FAILURES ? new Date(now + LOCK_MS).toISOString() : (old?.locked_until ?? null),
    };
  });
  const { error } = await supabase.from("lustosao_login_attempts").upsert(rows, { onConflict: "key" });
  if (error) console.error("could not record login failure", error.message);
}
async function clearAttempts(keys: string[]) {
  const { error } = await supabase.from("lustosao_login_attempts").delete().in("key", keys);
  if (error) console.error("could not clear login attempts", error.message);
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
async function signToken(username: string) {
  const header = b64url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = b64url(enc.encode(JSON.stringify({ sub: username, exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60 })));
  const input = `${header}.${payload}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(serviceKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${input}.${b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(input))))}`;
}
// Returns the signed-in username, or null. The user must still exist and be active,
// so deactivating someone in lustosao_admin_users ends their sessions right away.
async function verifyToken(token: string): Promise<string | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const key = await crypto.subtle.importKey("raw", enc.encode(serviceKey), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("HMAC", key, fromB64url(parts[2]), enc.encode(parts.slice(0,2).join(".")));
  if (!valid) return null;
  const payload = JSON.parse(new TextDecoder().decode(fromB64url(parts[1])));
  if (typeof payload.sub !== "string" || !(payload.exp > Math.floor(Date.now() / 1000))) return null;
  const { data } = await supabase.from("lustosao_admin_users").select("username,active").eq("username", payload.sub).maybeSingle();
  return data?.active ? payload.sub : null;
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

Deno.serve(async (req: Request) => {
  const headers = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    if (!url || !serviceKey) return json({ error: "Configuração do servidor incompleta." }, 500, headers);
    const body = await req.json();
    const action = body.action;
    if (action === "login") {
      const username = String(body.username ?? "").trim().slice(0, 80);
      const password = String(body.password ?? "").slice(0, 200);
      const keys = [`user:${username.toLowerCase()}`, `ip:${clientIp(req)}`];
      const attempts = await readAttempts(keys);
      const lockEnd = attempts ? lockedUntil(attempts) : 0;
      if (lockEnd) {
        const minutes = Math.max(1, Math.ceil((lockEnd - Date.now()) / 60000));
        return json({ error: `Muitas tentativas. Tente novamente em ${minutes} min.` }, 429, { ...headers, "retry-after": String(minutes * 60) });
      }
      const fail = async () => {
        if (attempts) await recordFailure(keys, attempts);
        return json({ error: "Usuário ou senha inválidos." }, 401, headers);
      };
      const { data, error } = await supabase.from("lustosao_admin_users").select("username,password_hash,active").eq("username", username).maybeSingle();
      if (error || !data?.active) return await fail();
      const [salt, expected, iter] = data.password_hash.split(":");
      const actual = await derive(password, fromB64url(salt), Number(iter));
      if (!same(actual, fromB64url(expected))) return await fail();
      if (attempts?.length) await clearAttempts(keys);
      return json({ token: await signToken(username), username }, 200, headers);
    }
    if (action === "public_vehicles") {
      // Only what the website needs: never plate, internal notes or anything about appointments.
      const { data, error } = await supabase.from("lustosao_vehicles")
        .select("id,brand,model,version,year,manufacture_year,model_year,mileage,color,fuel,transmission,price,promo_price,options,vehicle_type,description,image_url,image_urls,image_slots,status,featured,featured_enabled,featured_order")
        .eq("active", true).in("status", ["disponivel", "reservado"]).order("created_at", { ascending: false });
      if (error) throw error;
      const vehicles = (data ?? []).map(({ featured_enabled, ...v }) => ({ ...v, featured: v.featured && featured_enabled !== false }));
      return json({ vehicles }, 200, headers);
    }
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const user = await verifyToken(token);
    if (!user) return json({ error: "Sessão expirada. Entre novamente." }, 401, headers);
    if (action === "webmotors_authenticate") {
      const cnpj = String(body.cnpj ?? "");
      const email = String(body.email ?? "").trim();
      const password = String(body.password ?? "");
      if (cnpj.replace(/\D/g, "").length !== 14 || !email || !password) return json({ error: "Informe o CNPJ, o e-mail e a senha da conta de revendedor." }, 400, headers);
      const hash = await wmAuthenticate(cnpj, email, password);
      const catalogsXml = await Promise.all(["ObterMarca", "ObterModalidade", "ObterCambio", "ObterCombustivel", "ObterCores", "ObterNumeroPortas"].map((operation) => wmCatalogCall(hash, operation)));
      const catalogs = {
        brands: wmCatalog(catalogsXml[0], "MarcaWM", ["CodigoMarca"], ["NomeMarca"]),
        modalities: wmCatalog(catalogsXml[1], "ModalidadeWM", ["CodigoModalidade"], ["Descricao"]),
        transmissions: wmCatalog(catalogsXml[2], "TipoCambioWM", ["CodigoCambio"], ["Descricao"]),
        fuels: wmCatalog(catalogsXml[3], "CombustivelWM", ["CodigoCombustivel"], ["Descricao"]),
        colors: wmCatalog(catalogsXml[4], "CorWM", ["CodigoCor"], ["Descricao"]),
        doors: wmCatalog(catalogsXml[5], "NumeroPortasWM", ["CodigoPortas"], ["Descricao"]),
      };
      return json({ hash, catalogs }, 200, headers);
    }
    if (action === "webmotors_models" || action === "webmotors_versions") {
      const hash = String(body.hash ?? "");
      if (!hash || hash.length > 500) return json({ error: "Conecte novamente sua conta Webmotors." }, 400, headers);
      if (action === "webmotors_models") {
        const code = String(body.brand_code ?? "").replace(/[^\d]/g, "");
        if (!code) return json({ error: "Selecione uma marca." }, 400, headers);
        const xml = await wmCatalogCall(hash, "ObterModelo", `<pCodigoMarca>${code}</pCodigoMarca>`);
        return json({ options: wmCatalog(xml, "ModeloWM", ["CodigoModelo"], ["NomeModelo"]) }, 200, headers);
      }
      const code = String(body.model_code ?? "").replace(/[^\d]/g, "");
      if (!code) return json({ error: "Selecione um modelo." }, 400, headers);
      const xml = await wmCatalogCall(hash, "ObterVersao", `<pCodigoModelo>${code}</pCodigoModelo><pDataInicioAtualizacao>2000-01-01T00:00:00</pDataInicioAtualizacao><pDataFimAtualizacao>2099-12-31T23:59:59</pDataFimAtualizacao>`);
      return json({ options: wmCatalog(xml, "Versao", ["CodigoVersao"], ["NomeVersao"]) }, 200, headers);
    }
    if (action === "publish_webmotors") {
      const hash = String(body.hash ?? "");
      const v = body.vehicle ?? {};
      const wm = v.webmotors_data ?? {};
      const required = ["modality", "brand_code", "model_code", "version_code", "transmission", "doors", "color", "fuel"];
      const missing = required.filter((field) => !String(wm[field] ?? "").trim());
      if (!hash || missing.length) return json({ error: missing.length ? "Complete os campos técnicos exigidos pela Webmotors." : "Conecte novamente sua conta Webmotors.", missing }, 400, headers);
      const yearDigits = String(v.year ?? "").match(/(19|20)\d{2}/g) ?? [];
      const manufactureYear = Number(wm.manufacture_year || yearDigits[0]);
      const modelYear = Number(wm.model_year || yearDigits[1] || yearDigits[0]);
      const km = Number(String(v.mileage ?? "").replace(/\D/g, "")) || 0;
      const price = Number(v.price);
      if (!manufactureYear || !modelYear || !price) return json({ error: "Confira ano de fabricação, ano do modelo e preço." }, 400, headers);
      const adId = String(wm.ad_id ?? "0").replace(/\D/g, "") || "0";
      const xmlValueTag = (name: string, value: unknown) => `<${name}>${xmlEscape(value)}</${name}>`;
      const fields = [
        ["CodigoAnuncio", adId], ["CodigoModalidade", wm.modality], ["TipoAnuncio", wm.ad_type || "Carro"],
        ["CodigoMarca", wm.brand_code], ["CodigoModelo", wm.model_code], ["CodigoVersao", wm.version_code],
        ["AnoDoModelo", modelYear], ["AnoFabricacao", manufactureYear], ["Km", km],
        ["CodigoCambio", wm.transmission], ["DescricaoCambio", wm.transmission_label || ""], ["NrPortas", wm.doors],
        ["CodigoCor", wm.color], ["DescricaoCor", wm.color_label || ""], ["CodigoCombustivel", wm.fuel], ["DescricaoCombustivel", wm.fuel_label || ""],
        ["Blindado", ""], ["AdaptadoDeficientesFisicos", ""], ["UnicoDono", ""], ["Alienado", ""],
        ["IpvaPago", ""], ["NaoAceitaTroca", ""], ["RevisadoOficinaAgendaDoCarro", ""], ["RevisoesEmConcessionaria", ""],
        ["GarantiaDeFabrica", ""], ["Licenciado", ""], ["Leilao", ""], ["PrecoReal", price], ["PrecoVenda", price],
        ["Observacao", String(v.description ?? "").slice(0, 2000)],
      ];
      const ad = `<pAnuncio>${fields.map(([key, value]) => xmlValueTag(key as string, value)).join("")}</pAnuncio>`;
      const operation = adId === "0" ? "IncluirCarro" : "AlterarCarro";
      const resultXml = await wmCatalogCall(hash, operation, ad);
      const rawId = xmlValue(resultXml, "CodigoAnuncio");
      const numericId = Number(rawId);
      const id = Number.isInteger(numericId) && numericId > 0 ? String(numericId) : "";
      const returnCode = xmlValue(resultXml, "CodigoRetorno");
      if (!id || !/^\d+$/.test(id) || id === "0" || (returnCode && !["0", "1", "OK"].includes(returnCode.toUpperCase()))) {
        return json({ error: `A Webmotors não confirmou o anúncio (retorno ${returnCode || "sem código"}). Confira os dados e tente novamente.` }, 502, headers);
      }
      const webmotorsData = { ...wm, ad_id: id, status: "published", published_at: new Date().toISOString() };
      const saveId = String(v.id ?? "");
      if (!saveId) return json({ error: "O anúncio foi criado, mas não foi possível vincular ao veículo do site." }, 500, headers);
      const { error: persistError } = await supabase.from("lustosao_vehicles").update({ webmotors_data: webmotorsData, updated_at: new Date().toISOString() }).eq("id", saveId);
      if (persistError) throw persistError;
      const imageUrls = Array.isArray(v.image_urls) ? v.image_urls.filter((url: unknown) => typeof url === "string" && /^https:\/\//.test(url)).slice(0, 20) : [];
      const photoErrors: string[] = [];
      if (adId === "0") {
        for (const imageUrl of imageUrls) {
          try { await wmCatalogCall(hash, "IncluirFotoUrl", `<oUrlImagem>${xmlEscape(imageUrl)}</oUrlImagem><pCodigoAnuncio>${id}</pCodigoAnuncio>`); }
          catch { photoErrors.push(imageUrl); }
        }
      }
      return json({ success: true, ad_id: id, webmotors_data: webmotorsData, photo_errors: photoErrors }, 200, headers);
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
      if (!allowed.includes(mime) || bytes.length > 6 * 1024 * 1024 || bytes.length === 0) return json({ error: "Envie uma imagem JPG, PNG ou WebP de até 6 MB." }, 400, headers);
      const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("lustosao-veiculos").upload(path, bytes, { contentType: mime, upsert: false });
      if (error) throw error;
      const { data: publicData } = supabase.storage.from("lustosao-veiculos").getPublicUrl(path);
      return json({ image_url: publicData.publicUrl }, 200, headers);
    }
    if (action === "appointments_list") {
      const from = Date.parse(String(body.from ?? "")), to = Date.parse(String(body.to ?? ""));
      if (!from || !to || to <= from || to - from > 62 * 864e5) return json({ error: "Período inválido." }, 400, headers);
      const { data, error } = await supabase.from("lustosao_appointments").select("*").lt("starts_at", new Date(to).toISOString()).gt("ends_at", new Date(from).toISOString()).order("starts_at");
      if (error) throw error;
      return json({ appointments: data ?? [] }, 200, headers);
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
      const result = id
        ? await supabase.from("lustosao_appointments").update(row).eq("id", id).select().maybeSingle()
        : await supabase.from("lustosao_appointments").insert({ ...row, created_by: user }).select().single();
      if (result.error) throw result.error;
      if (!result.data) return json({ error: "Compromisso não encontrado." }, 404, headers);
      await logActivity(user, id ? "update" : "create", "appointment", result.data.id, `${id ? "Atualizou" : "Agendou"} “${row.title}”`);
      return json({ appointment: result.data }, 200, headers);
    }
    if (action === "delete_appointment") {
      const id = String(body.id ?? "");
      const { data, error } = await supabase.from("lustosao_appointments").delete().eq("id", id).select("id,title").maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "Compromisso não encontrado." }, 404, headers);
      await logActivity(user, "delete", "appointment", id, `Excluiu o compromisso “${data.title}”`);
      return json({ success: true }, 200, headers);
    }
    return json({ error: "Ação inválida." }, 400, headers);
  } catch (error) {
    console.error("lustosao-admin error", error);
    return json({ error: "Não foi possível concluir a operação." }, 500, headers);
  }
});


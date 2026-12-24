/* Trip Studio file server (Cloudflare Pages Function).
   Needs: MEDIA (an R2 bucket), SUPABASE_URL and SUPABASE_SECRET_KEY (an encrypted secret).
   Files are private. They are written with a signed ticket and read with a signed, expiring link. */
const PART = 8 * 1024 * 1024, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp', heic: 'image/heic', heif: 'image/heif', hif: 'image/heif', mov: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
class Stop extends Error { constructor(status, body) { super(body.error); this.status = status; this.body = body; } }
const stop = (status, error, more) => { throw new Stop(status, { error, ...more }); };

const enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hmac = (env, use) => crypto.subtle.importKey('raw', enc.encode(env.SUPABASE_SECRET_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, [use]);
const sign = async (env, text) => b64(await crypto.subtle.sign('HMAC', await hmac(env, 'sign'), enc.encode(text)));
const verify = async (env, text, sig) => { try { return await crypto.subtle.verify('HMAC', await hmac(env, 'verify'), unb64(sig), enc.encode(text)); } catch (e) { return false; } };
const makeTicket = async (env, o) => { const p = b64(enc.encode(JSON.stringify(o))); return p + '.' + await sign(env, 'ticket:' + p); };
async function readTicket(env, t) {
  const [p, s] = String(t || '').split('.');
  if (!p || !s || !await verify(env, 'ticket:' + p, s)) stop(403, 'ticket');
  const o = JSON.parse(new TextDecoder().decode(unb64(p)));
  if (o.exp < Date.now()) stop(403, 'ticket_old');
  return o;
}

const head = env => ({ apikey: env.SUPABASE_SECRET_KEY, authorization: 'Bearer ' + env.SUPABASE_SECRET_KEY, 'content-type': 'application/json' });
async function db(env, path, init = {}) {
  const r = await fetch(env.SUPABASE_URL + '/rest/v1/' + path, { ...init, headers: { ...head(env), ...init.headers } });
  if (!r.ok) { console.error('db', path.split('?')[0], r.status, await r.text()); stop(502, 'database'); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const rpc = (env, name, args) => db(env, 'rpc/' + name, { method: 'POST', body: JSON.stringify(args) });
async function who(env, req) {
  const a = req.headers.get('authorization') || '';
  if (!a.startsWith('Bearer ')) stop(401, 'sign_in');
  const r = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SECRET_KEY, authorization: a } });
  if (r.status >= 500) stop(502, 'database');
  if (!r.ok) stop(401, 'sign_in');
  const u = await r.json(); if (!UUID.test(u.id || '')) stop(401, 'sign_in');
  return u.id;
}
const keyOf = (o, t, n, k) => `${o}/${t}/${n}.${k}`;
/* delete everything under a folder; says so if there is more left than one request may do */
async function clear(env, prefix) {
  for (let i = 0; i < 15; i++) { const l = await env.MEDIA.list({ prefix, limit: 1000 }); if (!l.objects.length) return false; await env.MEDIA.delete(l.objects.map(o => o.key)); if (!l.truncated) return false; }
  return true;
}

/* expiring links to the full-size files of one trip */
async function fileLinks(env, owner, trip, hours) {
  const rows = await db(env, `media?select=photo,kind,size,name&ready=is.true&owner=eq.${owner}&trip=eq.${trip}&limit=2000`);
  const exp = (Math.floor(Date.now() / 36e5) + hours) * 36e5;
  return Promise.all(rows.map(async r => { const k = keyOf(owner, trip, r.photo, r.kind); return { photo: r.photo, kind: r.kind, size: r.size, url: `/api/file?${new URLSearchParams({ k, e: exp, n: r.name, s: await sign(env, `read:${k}:${exp}:${r.name}`) })}` }; }));
}

/* ----- shared trips ----- */
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const openShare = async (env, url, data) => { const s = url.searchParams.get('s') || ''; return (TOKEN.test(s) && await rpc(env, 'share_open', { p_token: s, p_data: data })) || stop(404, 'no_share'); };
const SHOW = ['id', 'w', 'h', 'iw', 'ih', 't', 'z', 'tApprox', 'L', 'Sat', 'con', 'hue', 'avg', 'sw', 'mood', 'lap', 'hash', 'cap', 'word', 'tags', 'score', 'score0', 'blurry', 'dupOf', 'was'];
/* a copy with only what a visitor may see: no removed photos, expenses, file names or exact positions */
function trim(o) {
  const d = o.data, gone = new Set(d.removed || []), kept = (d.photos || []).filter(p => !gone.has(p.id)), ids = new Set(kept.map(p => p.id));
  const photos = kept.map(p => {
    const q = {}; for (const k of SHOW) if (p[k] != null) q[k] = p[k];
    if (!ids.has(q.dupOf)) delete q.dupOf;
    if (o.places && p.lat != null && p.lon != null) { q.lat = Math.round(p.lat * 100) / 100; q.lon = Math.round(p.lon * 100) / 100; const n = d.places?.[p.place]; if (n) q.pname = String(n); }
    return q;
  });
  const journal = {}; [...new Set(kept.map(p => p.day))].sort((a, b) => a - b).forEach((day, i) => { if (d.journal?.[day]) journal[i] = d.journal[day]; });
  return { v: d.v, film: d.film, board: d.board?.filter?.(i => ids.has(i)) || null, journal, photos };
}
/* short-lived addresses for the small copies */
async function previews(env, owner, trip, ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 500) {
    const part = ids.slice(i, i + 500), r = await fetch(env.SUPABASE_URL + '/storage/v1/object/sign/previews', { method: 'POST', headers: head(env), body: JSON.stringify({ expiresIn: 3600, paths: part.map(n => `${owner}/${trip}/${n}.jpg`) }) });
    if (!r.ok) { console.error('sign', r.status, await r.text()); stop(502, 'database'); }
    (await r.json()).forEach((x, k) => { if (x.signedURL) out[part[k]] = env.SUPABASE_URL + '/storage/v1' + x.signedURL; });
  }
  return out;
}

const ROUTES = {
  'GET status': async ({ env }) => json({ on: !!env.MEDIA, share: true }),
  'GET usage': async ({ env, req }) => json(await rpc(env, 'media_usage', { p_owner: await who(env, req) })),

  'POST start': async ({ env, req }) => {
    const me = await who(env, req), b = await req.json().catch(() => ({})), size = Number(b.size), n = Number(b.photo);
    const name = String(b.name || 'file').replace(/[^\p{L}\p{N}._ ()-]/gu, '_').slice(-120), type = TYPES[name.split('.').pop().toLowerCase()];
    if (!UUID.test(b.trip || '') || !Number.isInteger(n) || n < 0 || n > 999 || !['photo', 'video'].includes(b.kind) || !Number.isSafeInteger(size) || size < 1) stop(400, 'bad_request');
    if (!type || type.split('/')[0] !== (b.kind === 'photo' ? 'image' : 'video')) stop(415, 'type');
    const r = await rpc(env, 'media_start', { p_owner: me, p_trip: b.trip, p_photo: n, p_kind: b.kind, p_size: size, p_type: type, p_name: name });
    if (r.error) stop(r.error === 'quota' ? 413 : 404, r.error, { used: r.used, limit: r.limit });
    if (r.done) return json({ done: true });
    const key = keyOf(me, b.trip, n, b.kind), meta = { httpMetadata: { contentType: type } };
    const up = size > PART ? (await env.MEDIA.createMultipartUpload(key, meta)).uploadId : null;
    return json({ part: PART, ticket: await makeTicket(env, { me, trip: b.trip, n, kind: b.kind, size, key, type, up, exp: Date.now() + 864e5 }) });
  },
  'PUT part': async ({ env, req, url }) => {
    const t = await readTicket(env, req.headers.get('x-ticket')), n = Number(url.searchParams.get('n')), last = Math.ceil(t.size / PART);
    if (!Number.isInteger(n) || n < 1 || n > last) stop(400, 'bad_request');
    const want = n < last ? PART : t.size - PART * (last - 1);
    if (Number(req.headers.get('content-length')) !== want || !req.body) stop(400, 'length');
    if (!t.up) { await env.MEDIA.put(t.key, req.body, { httpMetadata: { contentType: t.type } }); return json({ n }); }
    const p = await env.MEDIA.resumeMultipartUpload(t.key, t.up).uploadPart(n, req.body);
    return json({ n, etag: p.etag });
  },
  'POST finish': async ({ env, req }) => {
    const b = await req.json().catch(() => ({})), t = await readTicket(env, b.ticket);
    let h = await env.MEDIA.head(t.key);
    if (t.up && !(h && h.size === t.size && b.again)) {
      const parts = (Array.isArray(b.parts) ? b.parts : []).map(p => ({ partNumber: Number(p.n), etag: String(p.etag) })).sort((a, c) => a.partNumber - c.partNumber);
      try { h = await env.MEDIA.resumeMultipartUpload(t.key, t.up).complete(parts); } catch (e) { stop(409, 'incomplete'); }
    }
    if (!h || h.size !== t.size) { await env.MEDIA.delete(t.key); stop(409, 'incomplete'); }
    if (!await rpc(env, 'media_done', { p_owner: t.me, p_trip: t.trip, p_photo: t.n, p_kind: t.kind, p_size: t.size })) { await env.MEDIA.delete(t.key); stop(404, 'no_trip'); }
    return json({ ok: true });
  },

  'POST links': async ({ env, req }) => {
    const me = await who(env, req), { trip } = await req.json().catch(() => ({})); if (!UUID.test(trip || '')) stop(400, 'bad_request');
    return json(await fileLinks(env, me, trip, 25));                       // steady within the hour, so browsers can reuse downloads
  },
  'GET file': async ({ env, req, url }) => {
    const q = url.searchParams, k = q.get('k') || '', e = q.get('e') || '', name = q.get('n') || 'file';
    if (Number(e) < Date.now() || !await verify(env, `read:${k}:${e}:${name}`, q.get('s') || '')) stop(403, 'link');
    const range = req.headers.get('range'), o = await env.MEDIA.get(k, range ? { range: req.headers } : {}).catch(() => null);
    if (!o) { if (range && await env.MEDIA.head(k)) return new Response(null, { status: 416 }); stop(404, 'gone'); }
    const h = new Headers({ 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'accept-ranges': 'bytes', etag: o.httpEtag, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'referrer-policy': 'no-referrer' });
    if (q.get('d')) h.set('content-disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name)}`);
    let status = 200, len = o.size;
    if (range && o.range) { const from = o.range.suffix != null ? Math.max(0, o.size - o.range.suffix) : o.range.offset || 0; len = o.range.length ?? o.size - from; if (o.range.suffix != null) len = o.size - from; h.set('content-range', `bytes ${from}-${from + len - 1}/${o.size}`); status = 206; }
    h.set('content-length', String(len));
    return new Response(o.body, { status, headers: h });
  },

  'GET share': async ({ env, req, url }) => {
    const me = await who(env, req), t = url.searchParams.get('trip') || ''; if (!UUID.test(t)) stop(400, 'bad_request');
    return json({ link: await rpc(env, 'share_get', { p_owner: me, p_trip: t }) });
  },
  'GET shares': async ({ env, req }) => json(await rpc(env, 'share_list', { p_owner: await who(env, req) })),
  'POST share': async ({ env, req }) => {
    const me = await who(env, req), b = await req.json().catch(() => ({}));
    if (!UUID.test(b.trip || '') || typeof b.places !== 'boolean' || typeof b.full !== 'boolean' || ![null, 0, 7, 30].includes(b.days ?? null)) stop(400, 'bad_request');
    const link = await rpc(env, 'share_set', { p_owner: me, p_trip: b.trip, p_places: b.places, p_full: b.full, p_days: b.days ?? null });
    if (link.error) stop(404, link.error);
    return json({ link });
  },
  'DELETE share': async ({ env, req, url }) => {
    const me = await who(env, req), t = url.searchParams.get('trip') || ''; if (!UUID.test(t)) stop(400, 'bad_request');
    await rpc(env, 'share_off', { p_owner: me, p_trip: t }); return json({ ok: true });
  },
  /* open to anyone who holds the link */
  'GET shared': async ({ env, url }) => {
    const o = await openShare(env, url, true), data = trim(o), ids = new Set(data.photos.map(p => p.id));
    const [small, full] = await Promise.all([previews(env, o.owner, o.trip, [...ids]), o.full && env.MEDIA ? fileLinks(env, o.owner, o.trip, 2) : []]);
    data.photos.forEach(p => p.small = small[p.id]);
    return json({ name: o.name, data, full: full.filter(f => ids.has(f.photo)) });
  },
  'GET cover': async ({ env, url }) => {
    const o = await openShare(env, url, false); if (o.cover == null || o.removed.includes(o.cover)) stop(404, 'gone');
    const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/previews/${o.owner}/${o.trip}/${o.cover}.jpg`, { headers: head(env) }); if (!r.ok) stop(404, 'gone');
    return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=300', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
  },

  'DELETE trip': async ({ env, req, url }) => {
    const me = await who(env, req), t = url.searchParams.get('id') || ''; if (!UUID.test(t)) stop(400, 'bad_request');
    if (await clear(env, `${me}/${t}/`)) return json({ more: true });
    await db(env, `media?owner=eq.${me}&trip=eq.${t}`, { method: 'DELETE' }); return json({ ok: true });
  },
  'DELETE account': async ({ env, req }) => {
    const me = await who(env, req); if (await clear(env, `${me}/`)) return json({ more: true });
    await db(env, `media?owner=eq.${me}`, { method: 'DELETE' }); return json({ ok: true });
  }
};
const OPEN = new Set(['status', 'share', 'shares', 'shared', 'cover']);   // these work without the full-size store
export async function onRequest({ request: req, env, params }) {
  const url = new URL(req.url), path = [].concat(params.path || []).join('/');
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return json({ on: false, error: 'not_set_up' }, 503);
    const f = ROUTES[req.method + ' ' + path]; if (!f) return json({ error: 'not_found' }, 404);
    if (!env.MEDIA && !OPEN.has(path)) return json({ error: 'not_set_up' }, 503);
    return await f({ env, req, url });
  } catch (e) { if (e instanceof Stop) return json(e.body, e.status); console.error(path, e && e.stack || e); return json({ error: 'server' }, 500); }
}

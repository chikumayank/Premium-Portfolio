/* /trip?s=CODE  The page a share link opens. Same page as the home page, plus a title and picture for chat apps. */
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const day = d => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url), s = url.searchParams.get('s') || ''; let o = null;
  if (/^[A-Za-z0-9_-]{43}$/.test(s) && env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) try {
    const r = await fetch(env.SUPABASE_URL + '/rest/v1/rpc/share_open', { method: 'POST', headers: { apikey: env.SUPABASE_SECRET_KEY, authorization: 'Bearer ' + env.SUPABASE_SECRET_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_token: s, p_data: false }) });
    if (r.ok) o = await r.json(); else console.error('share_open', r.status);
  } catch (e) { console.error('share_open', e.message); }
  const page = await env.ASSETS.fetch(new URL('/', url)), h = new Headers(page.headers);
  for (const k of ['etag', 'content-length', 'last-modified']) h.delete(k);
  h.set('cache-control', 'private, no-store'); h.set('x-robots-tag', 'noindex, nofollow'); h.set('referrer-policy', 'no-referrer');
  const title = o ? o.name : 'Trip Studio', about = o ? `${o.count} ${o.count === 1 ? 'photo' : 'photos'}${o.starts ? ', ' + (o.starts === o.ends ? day(o.starts) : day(o.starts) + ' to ' + day(o.ends)) : ''}` : 'A shared trip';
  const pic = o && o.cover != null && !o.removed.includes(o.cover) ? `${url.origin}/api/cover?s=${s}` : '';
  const tags = `<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}">${pic ? `<meta property="og:image" content="${esc(pic)}"><meta name="twitter:card" content="summary_large_image">` : ''}`;
  return new HTMLRewriter().on('html', { element(e) { e.setAttribute('class', 'shared'); } }).on('title', { element(e) { e.setInnerContent(title); } }).on('head', { element(e) { e.append(tags, { html: true }); } })
    .transform(new Response(page.body, { status: o ? 200 : 404, headers: h }));
}

/* Opens iPhone HEIC photos on the viewer's device, using libheif (LGPL-3.0, see LICENSE.txt).
   In: {id, file, max}. Out: {id, w, h, blob} or {id, w, h, dw, dh, px} or {id, err}. */
let lib;
const good = l => l && l.HeifDecoder;
async function start() {
  const load = async f => { importScripts(f); const l = await self.libheif(); if (!good(l)) throw new Error('decoder'); new l.HeifDecoder(); return l; };
  try { return await load('libheif-wasm.js'); }          // fast build
  catch (e) { return load('libheif-plain.js'); }          // plain JavaScript, where WebAssembly is blocked
}
/* iPhones save in the wider Display P3 colours. Look for that name in the colour profile. */
function isP3(b) {
  const w = [0, 68, 0, 105, 0, 115, 0, 112, 0, 108, 0, 97, 0, 121, 0, 32, 0, 80, 0, 51], n = Math.min(b.length, 400000) - w.length;
  for (let i = 0; i < n; i++) { if (b[i + 1] !== 68 || b[i]) continue; let k = 2; while (k < w.length && b[i + k] === w[k]) k++; if (k === w.length) return true; }
  return false;
}
async function open({ file, max }) {
  lib = lib || start();
  const L = await lib, bytes = new Uint8Array(await file.arrayBuffer());
  const dec = new L.HeifDecoder(), all = dec.decode(bytes);
  if (!all || !all.length) throw new Error('unreadable');
  try {
    const im = all.find(i => i.is_primary && i.is_primary()) || all[0], w = im.get_width(), h = im.get_height();
    if (w * h > 1e8) throw new Error('too big');
    let id; try { id = new ImageData(w, h, isP3(bytes) ? { colorSpace: 'display-p3' } : undefined); } catch (e) { id = new ImageData(w, h); }
    await new Promise((ok, no) => im.display(id, r => r ? ok() : no(new Error('unreadable'))));
    if (!self.OffscreenCanvas) return { w, h, dw: w, dh: h, px: id.data.buffer };
    const full = new OffscreenCanvas(w, h); full.getContext('2d').putImageData(id, 0, 0); id = null;
    const s = Math.min(1, max / Math.max(w, h)), out = new OffscreenCanvas(Math.round(w * s), Math.round(h * s)), x = out.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, out.width, out.height); x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, out.width, out.height);
    full.width = full.height = 0;
    return { w, h, blob: await out.convertToBlob({ type: 'image/jpeg', quality: .92 }) };
  } finally { all.forEach(i => { try { i.free(); } catch (e) {} }); }
}
onmessage = async e => {
  const id = e.data.id;
  try { const r = await open(e.data); postMessage({ id, ...r }, r.px ? [r.px] : []); }
  catch (err) { postMessage({ id, err: String(err && err.message || err) }); }
};

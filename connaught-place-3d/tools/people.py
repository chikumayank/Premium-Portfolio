"""Builds people/ from MakeHuman CC0 data (npm package ara3d-data). Usage: people.py <assets dir> <work dir>
Writes raw meshes, texture atlases and baked poses; people.mjs then simplifies and packs them."""
import sys, json, gzip, struct, math, os
import numpy as np
from PIL import Image
A, W = sys.argv[1], sys.argv[2]; os.makedirs(W, exist_ok=True)

def load(f):
    d = gzip.decompress(open(f'{A}/{f}', 'rb').read()); n = struct.unpack_from('<I', d, 4)[0]; h = json.loads(d[8:8 + n]); T = dict(Uint32Array='<u4', Uint16Array='<u2', Uint8Array='u1', Float32Array='<f4')
    return h['meta'], {a['name']: np.frombuffer(d, T[a['type']], a['length'], 8 + n + a['offset']) for a in h['arrays']}
BM, B = load('base.pack'); TM, TG = load('targets.pack'); CAT = json.load(open(f'{A}/catalog.json')); BASE = B['positions'].reshape(-1, 3).astype(float)

def target(P, name, w):
    if name not in TM['targets']: raise KeyError(name)
    if w <= 0: return
    o, n, s = TM['targets'][name]; i = TG['idx'][o:o + n].astype(int)
    for k, a in enumerate('xyz'): P[i, k] += w * s * (TG[a + 'lo'][o:o + n].astype(int) | TG[a + 'hi'][o:o + n].astype(int) << 8).astype(np.uint16).view(np.int16)

def shape(sex, age, weight, height, muscle=.35):
    P = BASE.copy(); ages = [('young', 1 - age), ('old', age)]; ws = [('averageweight', 1 - abs(weight)), ('maxweight' if weight > 0 else 'minweight', abs(weight))]; ms = [('averagemuscle', muscle * 2), ('minmuscle', 1 - muscle * 2)]
    for a, aw in ages:
        for race, rw in (('caucasian', .6), ('asian', .2), ('african', .2)): target(P, f'macrodetails/{race}-{sex}-{a}', aw * rw)
        for m, mw in ms:
            for w, ww in ws:
                k = aw * mw * ww; target(P, f'macrodetails/universal-{sex}-{a}-{m}-{w}', k)
                target(P, f'macrodetails/height/{sex}-{a}-{m}-{w}-{"max" if height > 0 else "min"}height', k * abs(height)); target(P, f'macrodetails/proportions/{sex}-{a}-{m}-{w}-idealproportions', k * .4)
    return P

# main skeleton; every other bone follows its nearest kept ancestor
KEEP = ['root', 'spine05', 'spine03', 'spine01', 'neck01', 'head'] + [f'{b}.{s}' for s in 'LR' for b in ('clavicle', 'upperarm01', 'lowerarm01', 'wrist', 'finger3-1', 'upperleg01', 'lowerleg01', 'foot')]
PAR = {b['name']: b['parent'] for b in BM['bones']}; NAMES = [b['name'] for b in BM['bones']]
def kept(n):
    if n.startswith('finger') and not n.startswith('finger1'): return 'finger3-1.' + n[-1]
    while n not in KEEP: n = PAR[n]
    return n
MAP = np.array([KEEP.index(kept(n)) for n in NAMES]); KPAR = [-1 if k == 'root' else KEEP.index('wrist.' + k[-1] if k.startswith('finger') else kept(PAR[k])) for k in KEEP]
NB = len(KEEP); BW = np.zeros((len(BASE), NB)); off = B['wOff']
for v in range(len(BASE)):
    for q in range(off[v], off[v + 1]): BW[v, MAP[B['wBone'][q]]] += B['wVal'][q]

def fit(P, f, deleted=None):
    m, a = load(f); r = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3).astype(float); o = a['offsets'].reshape(-1, 3)
    sc = [abs(P[q[0], k] - P[q[1], k]) / q[2] if q else None for k, q in enumerate(m.get('scale') or [None] * 3)]; known = [q for q in sc if q]; sc = np.array([q or (np.mean(known) if known else 1) for q in sc])
    V = (P[r] * w[..., None]).sum(1) + o * sc; K = (BW[r] * w[..., None]).sum(1); fs = a['faceSizes']; fv = a['faceVerts'].reshape(len(fs), -1); fu = a['faceUVs'].reshape(len(fs), -1); uv = a['uvs'].reshape(-1, 2)
    keep = np.ones(len(fs), bool)
    if deleted is not None: gone = np.isin(r, deleted).all(1); keep = ~np.array([gone[q[:n]].any() for q, n in zip(fv, fs)])
    T = []
    for q, t, n in zip(fv[keep], fu[keep], fs[keep]):
        for k in range(2, n): T += [(q[0], t[0]), (q[k - 1], t[k - 1]), (q[k], t[k])]
    return m, V, K, uv, np.array(T), a['deleteVerts']

def part(V, K, uv, T, cell, nrm=None):
    """triangles -> unique (vertex, uv) pairs, uv moved into its atlas cell"""
    N = np.zeros_like(V); t = T[:, 0].reshape(-1, 3); fn = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]])
    for k in range(3): np.add.at(N, t[:, k], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); u, inv = np.unique(T, axis=0, return_inverse=True); x, y, s = cell; e = .004
    U = uv[u[:, 1]].astype(float); U = np.clip(U, 0, 1); U = np.stack([x + (e + U[:, 0] * (1 - 2 * e)) * s, 1 - (y + (e + (1 - U[:, 1]) * (1 - 2 * e)) * s)], 1)
    return V[u[:, 0]], N[u[:, 0]], U, K[u[:, 0]], inv.reshape(-1)

rx = lambda a: np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); ry = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); rz = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
def swing(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; x = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + x + x @ x / (1 + c)
D = math.pi / 180
curve = lambda t, pts: float(np.interp(t % 1, [p[0] for p in pts], [p[1] for p in pts]))
def smooth(t, pts): return np.mean([curve(t + q, pts) for q in np.linspace(-.05, .05, 7)])
HIP = [(0, 27), (.12, 24), (.35, 2), (.52, -13), (.6, -8), (.75, 16), (.88, 29), (1, 27)]; KNEE = [(0, 4), (.14, 17), (.38, 5), (.5, 14), (.62, 42), (.73, 62), (.86, 28), (.96, 3), (1, 4)]; ANK = [(0, 1), (.08, -6), (.42, 11), (.52, 4), (.63, -19), (.8, 1), (1, 1)]

def pose(J, rot, y0=None, ground=None):
    """J rest joint heads; rot name->3x3 in rest axes. Returns 3x4 matrices"""
    M = [None] * NB
    for i, n in enumerate(KEEP):
        R = rot.get(n, np.eye(3)); L = np.eye(4); L[:3, :3] = R; L[:3, 3] = J[i] - R @ J[i]; M[i] = L if KPAR[i] < 0 else M[KPAR[i]] @ L
    dy = y0 if y0 is not None else 0
    if ground is not None: dy = -min((M[i] @ np.append(p, 1))[1] for i, p in ground)
    out = np.array(M)[:, :3]; out[:, 1, 3] += dy; return out

def poses(J, sex, feet):
    F = []; idx = KEEP.index; w = 1 if sex == 'male' else .8
    hang = {s: swing(J[idx(f'wrist.{s}')] - J[idx(f'upperarm01.{s}')], np.array([(.17 if s == 'L' else -.17), -1, .02])) for s in 'LR'}
    sg = {s: np.sign(J[idx(f'upperarm01.{s}')][0]) for s in 'LR'}; hang = {s: swing(J[idx(f'wrist.{s}')] - J[idx(f'upperarm01.{s}')], np.array([.15 * sg[s], -1, .03])) for s in 'LR'}
    lh = {s: swing((J[idx(f'foot.{s}')] - J[idx(f'upperleg01.{s}')]) * np.array([1, 1, 0]), np.array([.012 * sg[s], -1, 0])) for s in 'LR'}
    def arm(r, s, sh, el, out=0, tw=0, curl=36):
        H = hang[s]; r[f'upperarm01.{s}'] = rz(out * D * sg[s]) @ rx(-sh * D) @ H; r[f'lowerarm01.{s}'] = H.T @ ry(tw * D * sg[s]) @ rx(-el * D) @ H; ax = H.T @ rz(-curl * D * sg[s]) @ H; r[f'finger3-1.{s}'] = ax
    def leg(r, s, hip, knee, ank, out=0, turn=0):
        H = lh[s]; r[f'upperleg01.{s}'] = rz(out * D * sg[s]) @ ry(turn * D * sg[s]) @ rx(-hip * D) @ H; r[f'lowerleg01.{s}'] = H.T @ rx(knee * D) @ H; r[f'foot.{s}'] = H.T @ rx(-ank * D)
    for f in range(24):
        t = f / 24; r = {}; c = math.cos(2 * math.pi * t)
        for s, q in (('L', 0), ('R', .5)): leg(r, s, smooth(t + q, HIP), smooth(t + q, KNEE), smooth(t + q, ANK), -1.5); a = math.cos(2 * math.pi * (t + q)); arm(r, s, 1 - 16 * w * a, 13 - 9 * a, 1)
        r['root'] = ry(-5 * D * c * sg['L']) @ rz(1.6 * D * math.sin(2 * math.pi * t)); r['spine03'] = ry(5 * D * c * sg['L']) @ rx(2 * D); r['spine01'] = ry(4 * D * c * sg['L']); r['head'] = ry(-4 * D * c * sg['L']); F.append(pose(J, r, ground=feet))
    for f in range(8):
        a = math.sin(f / 8 * 2 * math.pi); r = {'root': rz(1.5 * D), 'spine03': rz(-2 * D) @ rx(.6 * D * a), 'head': ry(9 * D * a)}; arm(r, 'L', 4 + a, 14, 1); arm(r, 'R', 2 - a, 20, 2); leg(r, 'L', 1, 3, 0, 3, 6); leg(r, 'R', 5, 11, 4, 5, 14); F.append(pose(J, r, ground=feet))
    hipY = J[idx('upperleg01.L')][1]
    r = {'root': rx(-4 * D), 'spine03': rx(9 * D), 'head': rx(3 * D)}; arm(r, 'L', 32, 62, 3, -25); arm(r, 'R', 36, 66, 3, -25); leg(r, 'L', 84, 82, 0, 5); leg(r, 'R', 82, 86, 0, 5); F.append(pose(J, r, y0=.585 - hipY))             # 32 chair
    r = {'root': rx(-10 * D), 'spine03': rx(20 * D), 'head': rx(-6 * D)}; arm(r, 'L', 42, 50, 8, -20); arm(r, 'R', 42, 50, 8, -20); leg(r, 'L', 88, 128, -12, 42, 26); leg(r, 'R', 84, 132, -12, 42, 26); F.append(pose(J, r, y0=.13 - hipY))  # 33 on the grass
    r = {'spine03': rx(5 * D), 'head': rx(8 * D)}; arm(r, 'L', 24, 66, 3, -20); arm(r, 'R', 28, 72, 3, -20); leg(r, 'L', 0, 2, 0, 3, 5); leg(r, 'R', 0, 2, 0, 3, 5); F.append(pose(J, r, ground=feet))                                 # 34 behind a counter
    r = {'root': rz(1.5 * D), 'neck01': rx(10 * D), 'head': rx(17 * D)}; arm(r, 'L', 4, 16, 1); arm(r, 'R', 12, 78, 2, -20); leg(r, 'L', 1, 3, 0, 3, 6); leg(r, 'R', 5, 11, 4, 5, 14); F.append(pose(J, r, ground=feet))               # 35 on the phone
    return np.array(F)

def tint(im, c): a = np.asarray(im.convert('RGBA')).astype(float); a[..., :3] *= np.array(c); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
def bleed(im):
    """give fully transparent texels the average hair colour so edges do not glow"""
    a = np.asarray(im).astype(float); w = a[..., 3:] / 255; m = (a[..., :3] * w).sum((0, 1)) / max(w.sum(), 1); a[..., :3] = a[..., :3] * w + m * (1 - w); return Image.fromarray(a.astype(np.uint8), 'RGBA')
tex = lambda f: Image.open(f'{A}/textures/{f}').convert('RGBA'); item = lambda k, i: next(x for x in CAT[k] if x['id'] == i)

# sex, age, weight, height, skin texture, skin tone, outfit, cloth texture, cloth tint, hair, hair tint, shoes
S1, S2, S3, S4 = (.90, .81, .73), (.80, .69, .60), (.68, .57, .49), (.97, .90, .83)
# clothes: None keeps the photographed texture; (top colour, split) recolours everything above the split; a third colour also recolours the trousers
K = lambda top, split=.41, low=None: (top, split, low)
C = [
 ('male', .1, .1, .1, 'young_caucasian_male', S2, 'male_casualsuit01', None, 0, 'short02', .5, 'shoes01'),
 ('male', .5, .55, -.1, 'middleage_caucasian_male', S2, 'male_casualsuit02', K((.93, .92, .88)), 0, 'short04', .5, 'shoes02'),
 ('male', 0, -.4, .2, 'young_caucasian_male2', S3, 'male_casualsuit03', None, 0, 'short01', .8, 'shoes04'),
 ('male', .2, .2, 0, 'young_asian_male', S2, 'male_casualsuit04', K((.20, .24, .30)), 0, 'short02', .45, 'shoes01'),
 ('male', .1, 0, .3, 'young_caucasian_male', S1, 'male_casualsuit05', None, 0, 'short04', .5, 'shoes03'),
 ('male', .4, .3, -.2, 'middleage_asian_male', S3, 'male_casualsuit06', K((.55, .20, .18)), 0, 'short01', .8, 'shoes02'),
 ('male', .35, .15, .1, 'middleage_caucasian_male', S1, 'male_elegantsuit01', None, 0, 'short02', .45, 'shoes02'),
 ('male', .9, .3, -.3, 'old_caucasian_male', S2, 'male_casualsuit02', K((.90, .88, .82), .41, (.88, .86, .80)), .52, 'short04', 1.9, 'shoes02'),
 ('male', .1, -.2, 0, 'young_asian_male', S3, 'male_casualsuit04', K((.44, .52, .42)), 0, 'short01', .8, 'shoes04'),
 ('female', .05, 0, .1, 'young_caucasian_female', S1, 'female_casualsuit01', K((.80, .62, .24), .42), .42, 'long01', .5, 'shoes04'),
 ('female', .1, .1, -.1, 'young_asian_female', S2, 'female_casualsuit01', K((.86, .85, .82), .42), 0, 'ponytail01', .5, 'shoes03'),
 ('female', .35, .25, 0, 'middleage_caucasian_female', S2, 'female_casualsuit01', K((.50, .14, .24), .42, (.90, .86, .78)), .55, 'braid01', .5, 'shoes03'),
 ('female', 0, -.2, .2, 'young_caucasian_female2', S4, 'female_casualsuit01', K((.24, .38, .50), .42, (.16, .17, .20)), .36, 'long01', .45, 'shoes04'),
 ('female', .6, .5, -.2, 'middleage_asian_female', S3, 'female_casualsuit01', K((.16, .42, .36), .42, (.85, .72, .42)), .60, 'braid01', .5, 'shoes03'),
 ('male', .45, .4, 0, 'middleage_caucasian_male', S3, 'male_casualsuit02', K((.36, .44, .56), .41, (.92, .90, .86)), .55, 'short02', .5, 'shoes02'),
]
def cloth(om, k):
    im = tex(om['diffuse'])
    if not k: return im
    top, split, low = k; a = np.asarray(im.convert('RGB').resize((1024, 1024))).astype(float); so = np.asarray(tex(om['solid']).convert('RGB').resize((1024, 1024))).astype(float).mean(2, keepdims=True); so = 1 + (so / np.median(so) - 1) * .5; n = int(split * 1024)
    rng = np.random.default_rng(3); weave = 1 + rng.normal(0, .025, (1024, 1024, 1)); a[:n] = so[:n] * weave[:n] * np.array(top) * 235
    if low: a[n:] = np.clip(so[n:], .75, 1.1) * weave[n:] * np.array(low) * 235
    a[n:595, 800:] = (np.array(top) * 235 * weave * so)[n:595, 800:]; a[595:, 764:] = (np.array(top) * 235 * weave * np.clip(so, .9, 1.08))[595:, 764:]; a[940:, 860:] = np.array(top) * 235 * weave[940:, 860:]; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')

def kurta(P, V0, drop):
    """hanging skirt of a kurta: rings around the body from the waist down, following both legs"""
    J = {k: P[BM['joints'][next(x for x in BM['bones'] if x['name'] == k)['head']]].mean(0) for k in ('upperleg01.L', 'lowerleg01.L', 'spine05')}; hip = J['upperleg01.L'][1]; knee = J['lowerleg01.L'][1]; top = hip + 1.25; bot = hip - (hip - knee) * drop * 1.7; body = V0[abs(V0[:, 0]) < 2.3]; R, Q = 14, 40; V, W2, T, uv = [], [], [], []; L, Rr = KEEP.index('upperleg01.L'), KEEP.index('upperleg01.R'); sL = np.sign(J['upperleg01.L'][0]); pw = pd = 0
    for r in range(R):
        y = top + (bot - top) * r / (R - 1); sl = body[abs(body[:, 1] - y) < .22]; sl = sl[abs(sl[:, 0]) < 2.1]; w = abs(sl[:, 0]).max() + .17; z0, z1 = sl[:, 2].min() - .17, sl[:, 2].max() + .17; d = (z1 - z0) / 2; cz = (z0 + z1) / 2
        if y < hip: w = max(w, pw * 1.0); d = max(d, pd * 1.0)
        pw, pd = w, d; k = max(0, (hip + .2 - y) / (hip - bot))
        for q in range(Q + 1):
            a = q / Q * 2 * math.pi; f = 1 + .025 * math.sin(a * 9) * k; x = math.sin(a) * w * f; V.append((x, y, cz + math.cos(a) * d * f)); side = 1 / (1 + math.exp(-sL * x / .5)); lw = min(.8, k * 1.3); row = np.zeros(NB); row[0] = 1 - lw; row[L] = lw * side; row[Rr] = lw * (1 - side); W2.append(row); uv.append((.88 + .1 * abs((q / Q * 4) % 2 - 1), .01 + .05 * r / R))
    for r in range(R - 1):
        for q in range(Q): i = r * (Q + 1) + q; j = i + Q + 1; T += [(i, i), (j, j), (i + 1, i + 1), (i + 1, i + 1), (j, j), (j + 1, j + 1)]
    return np.array(V), np.array(W2), np.array(uv), np.array(T)
if len(sys.argv) > 3: C = [C[int(i)] for i in sys.argv[3].split(',')]
def one(job):
    n, (sex, age, wt, ht, skin, tone, outfit, wear, drop, hair, htint, shoes) = job
    P = shape(sex, age, wt, ht); parts = []; O = item('outfits', outfit); H = item('hair', hair); Sh = item('shoes', shoes)
    o = fit(P, O['file']); s = fit(P, Sh['file']); h = fit(P, H['file']); dead = np.concatenate([o[5], s[5]])
    b = fit(P, f'proxies/body_{"male_generic" if sex == "male" else "female_generic"}.pack', dead); e = fit(P, 'proxies/eyes_low-poly.pack'); br = fit(P, f'proxies/eyebrows_eyebrow{(n * 5) % 12 + 1:03d}.pack')
    if drop: # trousers under the kurta skirt are never seen and only poke through
        J = {k: P[BM['joints'][next(x for x in BM['bones'] if x['name'] == k)['head']]].mean(0)[1] for k in ('upperleg01.L', 'lowerleg01.L')}; hip = J['upperleg01.L']; bot = hip - (hip - J['lowerleg01.L']) * drop * 1.7
        def under(q): t = q[4].reshape(-1, 3, 2); y = q[1][t[:, :, 0]][..., 1]; x = abs(q[1][t[:, :, 0]][..., 0]); return q[:4] + (t[~((y.min(1) > bot + .3) & (y.max(1) < hip + .7) & (x.max(1) < 2.4))].reshape(-1, 2),) + q[5:]
        sk = kurta(P, o[1], drop); o = under(o); b = under(b)
    # a few eyelid points of the proxy fly off: put them back among their neighbours
    bt = b[4].reshape(-1, 3, 2)[:, :, 0]; su = np.zeros_like(b[1]); ct = np.zeros(len(su))
    for k in range(3):
        for j in (1, 2): np.add.at(su, bt[:, k], b[1][bt[:, (k + j) % 3]]); np.add.at(ct, bt[:, k], 1)
    mean = su / np.maximum(ct, 1)[:, None]; nk = P[BM['joints'][next(x for x in BM['bones'] if x['name'] == 'head')['head']]].mean(0)[1]; far = (np.linalg.norm(b[1] - mean, axis=1) > .45) & (ct > 0) & (b[1][:, 1] > nk); med = np.array([np.median(b[1][np.unique(bt[(bt == i).any(1)])], 0) for i in np.where(far)[0]]).reshape(-1, 3); b[1][far] = med
    # sink the scalp a little below the hair, and drop stray strands standing above it
    hv = h[1]; ht_ = h[4].reshape(-1, 3, 2); ys = hv[ht_[:, :, 0]]; edge = np.linalg.norm(ys - np.roll(ys, 1, 1), axis=2).max(1); crown = b[1][:, 1].max(); ht_ = ht_[(ys[..., 1].max(1) < crown + .45) & (edge < 3)]; h = h[:4] + (ht_.reshape(-1, 2),) + h[5:]
    bv = b[1]; hc = P[BM['joints'][next(x for x in BM['bones'] if x['name'] == 'head')['head']]].mean(0); cen = np.array([0, crown - 1, hc[2] + .15]); top_ = np.where(bv[:, 1] > crown - 1.1)[0]; hs = hv[np.unique(ht_[..., 0])]
    for i in top_:
        dn = np.linalg.norm(hs - bv[i], axis=1).min(); bv[i] += (cen - bv[i]) * (.13 * max(0, 1 - dn / .5))
    im = Image.new('RGBA', (1024, 1024), (90, 70, 60, 255))
    def put(i, x, y, z): im.paste(i.resize((z, z), Image.LANCZOS), (x, y))
    put(tint(tex(f'skin_{skin}.jpg'), tone), 0, 0, 512); om = O['material']; put(cloth(om, wear), 512, 0, 512); put(bleed(tint(tex(H['material']['diffuse']), (htint,) * 3)), 0, 512, 512)
    put(tex(Sh['material']['diffuse']), 512, 512, 256); put(tint(tex('eyes_darkbrown.png'), (.95,) * 3), 768, 512, 256); put(bleed(tint(tex(item('eyebrows', f'eyebrow{(n * 5) % 12 + 1:03d}')['material']['diffuse']), (.45,) * 3)), 512, 768, 256)
    im.save(f'{W}/{n}.webp', quality=82, method=6, exact=True)
    q = .5; cells = [(b, (0, 0, q), 1), (o, (.5, 0, q), 1), (h, (0, .5, q), .8), (s, (.5, .5, .25), .6), (e, (.75, .5, .25), .3), (br, (.5, .75, .25), .5)]
    V, N, U, K, I, prio = [], [], [], [], [], []; base = 0
    for (m, v, k, uv, t, _), cell, pr in cells: a = part(v, k, uv, t, cell); V.append(a[0]); N.append(a[1]); U.append(a[2]); K.append(a[3]); I.append(a[4] + base); prio.append(len(a[4])); base += len(a[0])
    if drop: a = part(*sk, (.5, 0, q)); V.append(a[0]); N.append(a[1]); U.append(a[2]); K.append(a[3]); I.append(a[4] + base); prio.append(len(a[4])); base += len(a[0])
    else: prio.append(0)
    V, N, U, K, I = map(np.concatenate, (V, N, U, K, I)); J = np.array([P[BM['joints'][next(x for x in BM['bones'] if x['name'] == k)['head']]].mean(0) for k in KEEP]) * .1; V = V * .1
    top4 = np.argsort(-K, 1)[:, :4]; w4 = np.take_along_axis(K, top4, 1); w4 = w4 / np.maximum(w4.sum(1, keepdims=True), 1e-9)
    low = V[:, 1].min(); fi = [KEEP.index('foot.L'), KEEP.index('foot.R')]; near = V[:, 1] < low + .012; feet = []
    for f in fi:
        g = V[near & (np.sign(V[:, 0]) == np.sign(J[f][0]))]; feet += [(f, g[g[:, 2].argmin()]), (f, g[g[:, 2].argmax()]), (f, g[len(g) // 2])]
    F = poses(J, sex, feet)
    np.concatenate([V.astype('<f4').ravel().view('u1'), N.astype('<f4').ravel().view('u1'), U.astype('<f4').ravel().view('u1'), top4.astype('<u4').ravel().view('u1'), w4.astype('<f4').ravel().view('u1'), I.astype('<u4').view('u1')]).tofile(f'{W}/{n}.raw'); F.astype('<f4').tofile(f'{W}/{n}.pose')
    d = dict(sex=sex, verts=len(V), index=len(I), parts=prio, bones=NB, frames=len(F), height=round(float(V[:, 1].max() - low), 3)); print(n, d, int(far.sum()), flush=True); return d
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: meta = p.map(one, enumerate(C), 1)
    json.dump(meta, open(f'{W}/meta.json', 'w'))

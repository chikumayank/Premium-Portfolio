"""Builds people/ from MakeHuman CC0 data (npm package ara3d-data). Usage: people.py <assets dir> <work dir>
Writes raw meshes, texture atlases and joint positions; people.mjs then simplifies and packs them."""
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
    o, n, s = TM['targets'][name]; i = np.cumsum(TG['idx'][o:o + n].astype(int))
    # positions of the moved points and their shifts are both stored as running differences
    for k, a in enumerate('xyz'): P[i, k] += w * s * np.cumsum((TG[a + 'lo'][o:o + n].astype(int) | TG[a + 'hi'][o:o + n].astype(int) << 8).astype(np.uint16).view(np.int16).astype(int))

def shape(sex, age, weight, height, muscle=.35):
    P = BASE.copy(); ages = [('young', 1 - age), ('old', age)]; ws = [('averageweight', 1 - abs(weight)), ('maxweight' if weight > 0 else 'minweight', abs(weight))]; ms = [('averagemuscle', muscle * 2), ('minmuscle', 1 - muscle * 2)]
    for a, aw in ages:
        for race, rw in (('caucasian', .6), ('asian', .2), ('african', .2)): target(P, f'macrodetails/{race}-{sex}-{a}', aw * rw)
        for m, mw in ms:
            for w, ww in ws:
                k = aw * mw * ww; target(P, f'macrodetails/universal-{sex}-{a}-{m}-{w}', k)
                target(P, f'macrodetails/height/{sex}-{a}-{m}-{w}-{"max" if height > 0 else "min"}height', k * abs(height)); target(P, f'macrodetails/proportions/{sex}-{a}-{m}-{w}-idealproportions', k * (.4 if sex == 'male' else .35))
    return P

def sloped(P, sex):
    """the body is modelled with its arms out; hanging down, the muscle over the joint would stand up like a pad"""
    J = lambda k: P[BM['joints'][next(x for x in BM['bones'] if x['name'] == k)['head']]].mean(0)
    for s in 'LR':
        a, e = J('upperarm01.' + s), J('lowerarm01.' + s); ax = (e - a) / np.linalg.norm(e - a); up = np.array([abs(ax[1]) * np.sign(ax[0]), abs(ax[0]), 0]); up /= np.linalg.norm(up)
        r = P - a; al = r @ ax; h = r @ up; near = np.linalg.norm(r, axis=1) < 3.2; k = np.where(al < .5, np.exp(-((al - .5) / .75) ** 2), np.exp(-((al - .5) / 1.15) ** 2)) * np.clip(h / .75, 0, 1.2) * near; P -= up * (k * (.30 if sex == 'male' else .20))[:, None]
    return P

def features(P, n, sex):
    """give every figure a face of its own, with the corners of the mouth slightly up"""
    g = np.random.default_rng(40 + n); both = lambda a, b, k: target(P, a if (r := g.uniform(-1, 1)) > 0 else b, abs(r) * k * (1 if sex == 'male' else .5))
    for k in ('nose/nose-scale-vert', 'nose/nose-scale-depth', 'nose/nose-hump', 'nose/nose-flaring', 'nose/nose-width2', 'nose/nose-volume', 'mouth/mouth-scale-horiz', 'mouth/mouth-lowerlip-volume', 'mouth/mouth-upperlip-volume', 'chin/chin-width', 'chin/chin-height', 'chin/chin-prominent', 'head/head-fat', 'head/head-scale-horiz', 'head/head-scale-vert', 'forehead/forehead-scale-vert'): both(k + '-incr', k + '-decr', .45)
    target(P, 'head/' + g.choice(['head-oval', 'head-round', 'head-square', 'head-rectangular', 'head-diamond'] if sex == 'male' else ['head-oval', 'head-round']), .45); target(P, 'mouth/mouth-angles-up', g.uniform(.45, .8) * (.8 if sex == 'male' else .5)); target(P, 'eyebrows/eyebrows-angle-up', g.uniform(.1, .4))
    target(P, 'torso/torso-scale-horiz-decr', .30 if sex == 'male' else .22); target(P, 'torso/torso-muscle-dorsi-decr', .5); target(P, 'torso/torso-vshape-decr', .35); target(P, 'buttocks/buttocks-volume-decr', .3); return P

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

def bare(P, deleted):
    """the MakeHuman base body itself, without what clothes and shoes cover"""
    fv = B['faceVerts'].reshape(-1, 4).astype(int); fu = B['faceUVs'].reshape(-1, 4).astype(int); keep = ~np.isin(fv, deleted).any(1); fv, fu = fv[keep], fu[keep]
    T = np.stack([np.stack([fv[:, c], fu[:, c]], 1) for c in (0, 1, 2, 0, 2, 3)], 1).reshape(-1, 2); return None, P.copy(), BW, SKINUV, T, None

CELL = dict(head=(0, 0, 1024, 1024), cloth=(1024, 0, 1024, 1024), hair=(0, 1024, 1024, 768), skirt=(0, 1792, 512, 256), drape=(512, 1792, 512, 256), dark=(1680, 1420, 64, 64), shoes=(1024, 1024, 512, 512), body=(1536, 1024, 512, 384), teeth=(1536, 1408, 128, 128), hands=(1024, 1536, 512, 256), eyes=(1536, 1536, 512, 512), brows=(1024, 1792, 256, 256), lashes=(1280, 1792, 256, 256))
# the head and the hands are cut out of the skin picture (u from, u to, v from, v to) and get far more room than the rest
CUT = dict(head=(.635, 1, .143, .824), hands=(.355, .769, .005, .203), body=(0, 1, 0, 1))
def skinuv(uv):
    out = np.zeros_like(uv); hd = (uv[:, 0] > .6405) & (uv[:, 1] > .1485); ha = (uv[:, 0] > .3605) & (uv[:, 1] < .1975) & (uv[:, 0] < .7635)
    # islands that only touch those boxes belong to the body
    fu = B['faceUVs'].reshape(-1, 4).astype(int); par = np.arange(len(uv))
    for _ in range(400):
        m = par[fu].min(1); q = par.copy(); np.minimum.at(q, fu.ravel(), np.repeat(m, 4))
        if (q == par).all(): break
        par = q
    box = {g: uv[par == g] for g in np.unique(par[fu[:, 0]])}; kind = np.array(['body'] * len(uv), dtype=object)
    for g, p in box.items():
        lo, hi = p.min(0), p.max(0); kind[par == g] = 'head' if lo[0] > .64 and hi[1] > .7 else 'hands' if lo[0] > .36 and hi[1] < .198 and hi[0] < .764 else 'body'
    for k, (a, b, c, d) in CUT.items():
        x, y, w, h = CELL[k]; m = kind == k; out[m, 0] = (x + 1 + (uv[m, 0] - a) / (b - a) * (w - 2)) / 2048; out[m, 1] = 1 - (y + 1 + (1 - (uv[m, 1] - c) / (d - c)) * (h - 2)) / 2048
    return out, kind
SKINUV, KIND = skinuv(B['uvs'].reshape(-1, 2).astype(float))

def part(V, K, uv, T, cell, nrm=None):
    """triangles -> unique (vertex, uv) pairs, uv moved into its atlas cell"""
    N = np.zeros_like(V); t = T[:, 0].reshape(-1, 3); fn = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]])
    for k in range(3): np.add.at(N, t[:, k], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); u, inv = np.unique(T, axis=0, return_inverse=True); e = .004
    if cell is None: return V[u[:, 0]], N[u[:, 0]], uv[u[:, 1]], K[u[:, 0]], inv.reshape(-1), u[:, 0]
    x, y, sx, sy = [q / 2048 for q in cell]
    U = uv[u[:, 1]].astype(float); U = np.clip(U, 0, 1); U = np.stack([x + (e + U[:, 0] * (1 - 2 * e)) * sx, 1 - (y + (e + (1 - U[:, 1]) * (1 - 2 * e)) * sy)], 1)
    return V[u[:, 0]], N[u[:, 0]], U, K[u[:, 0]], inv.reshape(-1), u[:, 0]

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
 ('male', 0, -.35, .1, 'young_caucasian_male2', S3, 'male_casualsuit03', None, 0, 'short01', .8, 'shoes04'),
 ('male', .2, .2, 0, 'young_asian_male', S2, 'male_casualsuit04', K((.20, .24, .30)), 0, 'short02', .45, 'shoes01'),
 ('male', .1, 0, .15, 'young_caucasian_male', S1, 'male_casualsuit05', None, 0, 'short04', .5, 'shoes03'),
 ('male', .4, .3, -.2, 'middleage_asian_male', S3, 'male_casualsuit06', K((.55, .20, .18)), 0, 'short01', .8, 'shoes02'),
 ('male', .35, .15, .1, 'middleage_caucasian_male', S1, 'male_elegantsuit01', None, 0, 'short02', .45, 'shoes02'),
 ('male', .9, .3, -.3, 'old_caucasian_male', S2, 'male_casualsuit02', K((.90, .88, .82), .41, (.88, .86, .80)), .86, 'short04', 1.9, 'shoes02'),
 ('male', .1, -.2, 0, 'young_asian_male', S3, 'male_casualsuit04', K((.44, .52, .42)), 0, 'short01', .8, 'shoes04'),
 ('female', .05, 0, .1, 'young_caucasian_female', S1, 'female_casualsuit01', K((.62, .50, .30), .42), .75, 'long01', .5, 'shoes04'),
 ('female', .1, .1, -.1, 'young_asian_female', S2, 'female_casualsuit01', K((.86, .85, .82), .42), 0, 'ponytail01', .5, 'shoes03'),
 ('female', .35, .25, 0, 'middleage_caucasian_female', S2, 'female_casualsuit01', K((.62, .30, .34), .42, (.62, .30, .34)), 1, 'braid01', .5, 'shoes03'),
 ('female', 0, -.2, .2, 'young_caucasian_female2', (.88, .79, .70), 'female_casualsuit01', K((.40, .48, .58), .42, (.84, .80, .72)), .95, 'long01', .45, 'shoes04'),
 ('female', .6, .5, -.2, 'middleage_asian_female', S3, 'female_casualsuit01', K((.30, .48, .42), .42, (.30, .48, .42)), 1, 'rehmanpolanski_hair_bun_brown', .5, 'shoes03'),
 ('male', .45, .4, 0, 'middleage_caucasian_male', S3, 'male_casualsuit02', K((.36, .44, .56), .41, (.92, .90, .86)), .9, 'short02', .5, 'shoes02'),
 # the player (figure 1) in other clothes: suit, kurta, T-shirt
 ('male', .5, .55, -.1, 'middleage_caucasian_male', S2, 'male_elegantsuit01', None, 0, 'short04', .5, 'shoes02'),
 ('male', .5, .55, -.1, 'middleage_caucasian_male', S2, 'male_casualsuit02', K((.93, .90, .84), .41, (.90, .88, .82)), .9, 'short04', .5, 'shoes02'),
 ('male', .5, .55, -.1, 'middleage_caucasian_male', S2, 'male_casualsuit04', K((.80, .80, .80)), 0, 'short04', .5, 'shoes01'),
]
SAME = {15: 1, 16: 1, 17: 1} # whose face
# ---- cloth: folds, prints and borders are worked out in space, so they run on across the seams of the picture
_G = np.random.default_rng(11).random((32, 32, 32))
def noise(x, y, z):
    i = [np.floor(q).astype(int) for q in (x, y, z)]; f = [(lambda t: t * t * (3 - 2 * t))(q - k) for q, k in zip((x, y, z), i)]; o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + _G[(i[0] + a) % 32, (i[1] + b) % 32, (i[2] + c) % 32] * (f[0] if a else 1 - f[0]) * (f[1] if b else 1 - f[1]) * (f[2] if c else 1 - f[2])
    return o
ridge = lambda x, y, z: (1 - np.abs(2 * noise(x, y, z) - 1)) ** 2.2
def spread(V, K, uv, T, size=1024):
    """position, arm share and leg share for every texel of a garment"""
    M = np.full((size, size, 5), np.nan); arm = sum(K[:, i] for i, k in enumerate(KEEP) if 'arm' in k or 'wrist' in k); leg = sum(K[:, i] for i, k in enumerate(KEEP) if 'leg' in k); D = np.c_[V, arm, leg]; px = np.c_[uv[:, 0] * size, (1 - uv[:, 1]) * size]
    for t in T.reshape(-1, 3, 2):
        p = px[t[:, 1]]; v = D[t[:, 0]]; x0, y0 = np.maximum(np.floor(p.min(0) - 2).astype(int), 0); x1, y1 = np.minimum(np.ceil(p.max(0) + 2).astype(int), size - 1); d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); w0 = ((p[1, 1] - p[2, 1]) * (X - p[2, 0]) + (p[2, 0] - p[1, 0]) * (Y - p[2, 1])) / d; w1 = ((p[2, 1] - p[0, 1]) * (X - p[2, 0]) + (p[0, 0] - p[2, 0]) * (Y - p[2, 1])) / d; w2 = 1 - w0 - w1
        inside = (w0 > -.02) & (w1 > -.02) & (w2 > -.02); ok = (inside | (np.isnan(M[Y, X, 0]) & (w0 > -.5) & (w1 > -.5) & (w2 > -.5))); M[Y[ok], X[ok]] = (w0[..., None] * v[0] + w1[..., None] * v[1] + w2[..., None] * v[2])[ok]
    return M
def folds(M, J, n, amt=1):
    """how light falls on creased cloth: hanging folds towards the hem, pulls from the armpit, rings at elbow and knee"""
    ok = ~np.isnan(M[..., 0]); m = np.nan_to_num(M); arm, leg = np.clip(m[..., 3], 0, 1), np.clip(m[..., 4], 0, 1); hip, knee, chest = J['hip'], J['knee'], J['chest']; o = n * 3.7
    def h(x, y, z):
        s = np.where(x < 0, -1, 1); ax = np.abs(x); wob = noise(x * .6 + o, y * .6, z * .6) * 1.6; low = sm(chest + .2, hip + .3, y)
        torso = ridge(x * 1.9 + wob + o, y * .36 + wob * .3, z * 1.9) * (.10 + .75 * low) + .42 * ridge(ax * 1.5 - y * 1.1 + wob * .5, (y + ax) * .6 + o, z * 1.1) * np.exp(-((ax - 1.3) / .7) ** 2) + .5 * ridge(x * .55 + o, y * 1.5 + wob, z * .55 + 5) * sm(hip + 1.5, hip + .6, y)
        al = ax * .72 - y * .69; sleeve = ridge(al * 1.7 + wob * .8 + o, (ax * .69 + y * .72) * .55, z * .7) + .45 * ridge(al * .5, (ax + y) * 1.3 + wob, z * 1.4)
        kn = np.exp(-((y - knee) / 1.1) ** 2) + .9 * np.exp(-((y - hip) / .8) ** 2) + .8 * sm(knee - 2.6, knee - 3.7, y); trouser = ridge(x * .5 + o, y * 1.5 + wob + ax * .7, z * .7) * (.25 + .75 * kn) + .4 * ridge(x * 1.5 + wob, y * .3, z * 1.5 + o)
        return torso * (1 - arm) * (1 - leg) + sleeve * arm + trouser * leg * (1 - arm)
    x, y, z = m[..., 0], m[..., 1], m[..., 2]; a = h(x, y, z); b = h(x + .05 * np.sign(x), y + .10, z + .03); c = h(x, y + .28, z); s = 1 + amt * (np.clip((a - b) * 1.5, -.24, .22) + np.clip((a - c) * .35, -.12, .12)) - amt * .16 * (1 - np.clip(a * 1.3, 0, 1)) * .8
    return np.where(ok, s, 1), ok, m
ZARI, CREAM = np.array([.86, .68, .32]), np.array([.93, .90, .82])
def buti(u, v, kind):
    """a small block-printed motif repeated over the cloth; u and v in repeats"""
    r = np.floor(v); fu = (u + .5 * (r % 2)) % 1 - .5; fv = v % 1 - .5; R = np.hypot(fu, fv); a = np.arctan2(fu, fv)
    if kind == 'flower': return (R < .20 + .07 * np.cos(5 * a)) & (R > .055)
    if kind == 'leaf': return ((np.abs(fu) < .13 * np.cos(np.clip(fv / .34, -1, 1) * 1.57)) & (np.abs(fv) < .34)) | ((np.abs(np.abs(fu) - .2) < .05) & (np.abs(fv + .12) < .07))
    if kind == 'dot': return R < .13
    return (np.abs(fu) + np.abs(fv) < .24) & (np.abs(fu) + np.abs(fv) > .13)
def cloth(om, k, M=None, J=None, n=0, look=None):
    im = tex(om['diffuse']).resize((1024, 1024), Image.LANCZOS)
    if M is None: return im
    fo, ok, m = folds(M, J, n, 1 if k else .55)
    if not k: return Image.fromarray(np.clip(np.asarray(im.convert('RGB')).astype(float) * fo[..., None], 0, 255).astype(np.uint8)).convert('RGBA')
    top, split, low = k; a = np.asarray(im.convert('RGB')).astype(float); so = np.asarray(tex(om['solid']).convert('RGB').resize((1024, 1024))).astype(float).mean(2, keepdims=True); so = 1 + (so / np.median(so) - 1) * .4; q = int(split * 1024)
    rng = np.random.default_rng(3); weave = 1 + rng.normal(0, .025, (1024, 1024, 1)); up = np.zeros((1024, 1024), bool); up[:q] = 1; up[q:595, 800:] = 1; up[595:, 764:] = 1; T_ = np.array(top) * 235
    a = np.where(up[..., None], np.clip(so, .86, 1.1) * weave * T_, a)
    if low is not None: a = np.where(up[..., None], a, np.clip(so, .85, 1.08) * weave * np.array(low) * 235)
    a *= fo[..., None]
    if look:
        x, y, z = m[..., 0], m[..., 1], m[..., 2]; ang = np.arctan2(x, z - .1) * 1.35; p = buti(np.where(m[..., 3] > .5, z * 1.0 + .5, ang * look['n']), y * look['n'], look['print']) & up & ok
        neck = (np.abs(x) < .16) & (z > .4) & (y > J['chest'] - .3) & (m[..., 3] < .4); a = np.where((p | neck & up & (np.abs(np.abs(x) - .1) < .035))[..., None], np.array(look['ink']) * 235 * (.75 + .25 * fo[..., None]), a)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
def panel(top, look, kind, w=512, h=256):
    """picture of a hanging piece of cloth: across, and from the top (0) to the hem"""
    v, u = np.mgrid[0:h, 0:w]; u = u / w; v = v / h; g = np.random.default_rng(8); a = np.ones((h, w, 3)) * np.array(top) * 235 * (1 + g.normal(0, .025, (h, w, 1)))
    wob = noise(u * 9, v * 2.5, u * 0 + 3) * 1.2
    f = lambda u: ridge(u * (26 if kind != 'drape' else 5) + wob * (.8 + v), v * (1.1 if kind != 'drape' else 2.2) + 2, u * 0 + 1.5)
    s = 1 + np.clip((f(u) - f(u + .006)) * 2.2, -.26, .22) - .13 * (1 - np.clip(f(u) * 1.4, 0, 1)); s = s[..., None]; a *= s
    if look:
        ink = np.array(look['ink']) * 235 * (.7 + .3 * s); rep = look['n'] * (5.2 if kind != 'drape' else 2.2); p = buti(u * round(rep * 1.6), v * rep * (.8 if kind != 'saree' else 1.7), look['print'])
        e = v if kind != 'drape' else np.maximum(np.abs(u - .5) * 2 * .97, np.maximum(1 - v * 9, 1 - (1 - v) * 7) * 1.0); lo = {'saree': .885, 'kurta': .90, 'drape': .86}[kind]; band = (e > lo) & (e < .985); zig = np.abs((u * 60 if kind != 'drape' else v * 40) % 1 - .5) * 2
        a = np.where((p & (e < lo - .03))[..., None], ink, a); a = np.where(band[..., None], np.array(look.get('edge', look['ink'])) * 235 * s * (.72 + .28 * (((e - lo) / (1 - lo) > .25 + .4 * zig)[..., None])), a)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')

JY = lambda P, n: P[BM['joints'][next(x for x in BM['bones'] if x['name'] == n)['head']]].mean(0)
def skirt(P, V0, K0, kind, drop):
    """the part of a kurta or saree that hangs free: rings from under the chest down, falling straight, following both legs"""
    L, Rr, l2, r2 = [KEEP.index(k) for k in ('upperleg01.L', 'upperleg01.R', 'lowerleg01.L', 'lowerleg01.R')]; hip, knee, foot = JY(P, 'upperleg01.L')[1], JY(P, 'lowerleg01.L')[1], JY(P, 'foot.L')[1]; sL = np.sign(JY(P, 'upperleg01.L')[0]); arm = sum(K0[:, i] for i, k in enumerate(KEEP) if 'arm' in k or 'wrist' in k or 'clav' in k)
    fem = kind != 'mkurta'; top = hip + (1.15 if kind == 'saree' else 2.3 if fem else 1.25); bot = foot - .25 if kind == 'saree' else hip - (hip - knee) * drop; body = V0[(arm < .25) & (V0[:, 1] > hip - 1.2)]; R, Q = (30 if kind == 'saree' else 20), 56; V, W2, T, uv = [], [], [], []; pw = pd = 0; cz = None
    for r in range(R):
        f = r / (R - 1); y = top + (bot - top) * f; sl = body[abs(body[:, 1] - max(y, hip - .9)) < .22]; mg = .04 + .07 * min(1, f * 5); w = abs(sl[:, 0]).max() + mg; z0, z1 = sl[:, 2].min() - mg, sl[:, 2].max() + mg; d = (z1 - z0) / 2; c = (z0 + z1) / 2; cz = c if cz is None else cz * .7 + c * .3
        w = max(w, pw * (.988 if kind == 'saree' else 1.004)) if y > hip - .5 else pw * (.982 if kind == 'saree' else 1.004); d = max(d, pd * (.99 if kind == 'saree' else 1.0)) if y > hip - .5 else pd * (.995 if kind == 'saree' else 1.005); pw, pd = w, d; k = max(0, (hip + .2 - y) / (hip - bot))
        for q in range(Q + 1):
            a = q / Q * 2 * math.pi - math.pi; g = 1 + (.022 * math.sin(a * 9 + 1) + .012 * math.sin(a * 16)) * min(1, k * 2.2); sn, cs = math.sin(a), math.cos(a); e = .95; x = math.copysign(abs(sn) ** e, sn) * w * g; z = cz + math.copysign(abs(cs) ** e, cs) * d * g
            if kind == 'saree' and cs > 0 and abs(x) < .62: z += .075 * math.sin(x * 17) * min(1, f * 6) + .10 * (1 - (x / .62) ** 2) # the pleats in front
            V.append((x, y, z)); side = 1 / (1 + math.exp(-sL * x / .5)); lw = min(.8, k * (1.3 if kind != 'saree' else 2.6)); sh = .85 * float(sm(knee + .6, knee - .9, y)); row = np.zeros(NB); row[0] = 1 - lw
            row[L] = lw * side * (1 - sh); row[Rr] = lw * (1 - side) * (1 - sh); row[l2] = lw * side * sh; row[r2] = lw * (1 - side) * sh; W2.append(row); uv.append((q / Q, 1 - f))
    for r in range(R - 1):
        for q in range(Q): i = r * (Q + 1) + q; j = i + Q + 1; T += [(i, i), (j, j), (i + 1, i + 1), (i + 1, i + 1), (j, j), (j + 1, j + 1)]
    return np.array(V), np.array(W2), np.array(uv), np.array(T)
def drape(P, V0, K0, kind):
    """cloth laid over the left shoulder: the free end of a saree, or a dupatta"""
    hip = JY(P, 'upperleg01.L')[1]; sx = np.sign(JY(P, 'upperarm01.L')[0]); sh = abs(JY(P, 'upperarm01.L')[0]); arms = [i for i, k in enumerate(KEEP) if 'arm' in k or 'wrist' in k or 'finger' in k]; aw = K0[:, arms].sum(1); ok = aw < .75; B0, KB = V0[ok], K0[ok].copy(); KB[:, arms] = 0; KB /= KB.sum(1, keepdims=True); KB[~np.isfinite(KB)] = 0
    xs = .66 * sh; up = B0[(np.abs(B0[:, 0] - sx * xs) < .3)]; ridge_ = up[up[:, 1].argmax()]; yR, zR = ridge_[1], ridge_[2]
    def surf(x, y, front):
        d = np.hypot(B0[:, 0] - x, (B0[:, 1] - y) * .9); s = B0[:, 2] if front else -B0[:, 2]; w = d < .30; v = s[w].max() if w.any() else s[d.argmin()]; return v if front else -v
    N, C = 46, 15; V = np.zeros((N, C, 3)); half = N * (.52 if kind == 'saree' else .5)
    for i in range(N):
        fr = i < half; t = i / half if fr else (N - 1 - i) / (N - 1 - half)  # 0 at a free end, 1 on the shoulder
        for c in range(C):
            o = (c / (C - 1) - .5) * 2
            if fr and kind == 'saree': wd = .95 - .42 * t; x = sx * (-1.25 + (xs + 1.25) * t ** .95) + o * wd * .62 * sx; y = hip + 1.0 + (yR - hip - 1.0) * t - o * wd * .62 * (1 - t) ** .6
            else: end = hip - (2.6 if kind == 'saree' else 1.6); wd = .62 - .20 * t; x = sx * (xs + .05 * (1 - t)) + o * wd * .8 * sx; y = end + (yR - end) * t
            near = up[np.abs(up[:, 0] - x) < .12]; top = min(yR + .02, near[:, 1].max() if len(near) else yR); y = min(y, top); z = surf(x, y, fr) + (.07 if fr else -.07); g = sm(.82, 1, t); z = z * (1 - g) + zR * g + (.03 if fr else -.03) * (1 - g); fold = .045 * math.sin(o * 11 + t * 2); V[i, c] = (x, y + .09 * g + fold * g, z + (fold if fr else -fold) * (1 - g))
    for _ in range(5): V[1:-1] = V[1:-1] * .5 + (V[2:] + V[:-2]) * .25
    F = V.reshape(-1, 3)
    for k in range(len(F)): # keep clear of what lies beneath
        i = k // C; fr = i < half; z = surf(F[k, 0], F[k, 1], fr); t = i / half if fr else (N - 1 - i) / (N - 1 - half)
        if t < .86: F[k, 2] = max(F[k, 2], z + .05) if fr else min(F[k, 2], z - .05)
    W2 = np.array([(lambda d: (KB[d.argsort()[:6]]).mean(0))(((B0 - q) ** 2).sum(1)) for q in F]); W2 /= np.maximum(W2.sum(1, keepdims=True), 1e-9); uv = np.array([(c / (C - 1), 1 - i / (N - 1)) for i in range(N) for c in range(C)]); T = []
    for i in range(N - 1):
        for c in range(C - 1): a = i * C + c; b = a + C; q = [(a, a), (b, b), (a + 1, a + 1), (a + 1, a + 1), (b, b), (b + 1, b + 1)]; T += q if sx < 0 else q[::-1]
    return F, W2, uv, np.array(T)
def specs(eyes):
    """a thin pair of spectacles"""
    V, T = [], []; tube = .018
    def bar(pts, closed=False):
        n = len(pts); b0 = len(V)
        for i, p in enumerate(pts):
            q = pts[(i + 1) % n] if closed or i < n - 1 else pts[i]; o = pts[i - 1] if closed or i else pts[i]; d = np.array(q) - np.array(o); d /= np.linalg.norm(d); a = np.cross(d, (0, .99, .1)); a = a if np.linalg.norm(a) > .1 else np.cross(d, (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a)
            for k in range(4): V.append(np.array(p) + tube * (a * math.cos(k * 1.5708) + b * math.sin(k * 1.5708)))
        for i in range(n if closed else n - 1):
            for k in range(4): a, b, c, d = b0 + i * 4 + k, b0 + i * 4 + (k + 1) % 4, b0 + (i + 1) % n * 4 + k, b0 + (i + 1) % n * 4 + (k + 1) % 4; T.extend([(a, 0), (c, 0), (b, 0), (b, 0), (c, 0), (d, 0)])
    cs = []
    for s in (-1, 1):
        e = eyes[eyes[:, 0] * s > 0]; c = e.mean(0); z = e[:, 2].max() + .13; cs.append((c, z)); bar([(c[0] + math.copysign(abs(math.cos(a)) ** .7, math.cos(a)) * .235, c[1] - .03 + math.copysign(abs(math.sin(a)) ** .7, math.sin(a)) * .165, z - .05 * abs(c[0] + math.cos(a) * .235)) for a in np.linspace(0, 2 * math.pi, 20, endpoint=False)], True)
        x = c[0] + s * .235; bar([(x, c[1] + .04, z - .05 * abs(x)), (x + s * .13, c[1] + .05, z - .22), (x + s * .15, c[1] + .03, z - 1.25), (x + s * .13, c[1] - .12, z - 1.42)])
    bar([(cs[0][0][0] + .22, cs[0][0][1] + .02, cs[0][1]), (0, cs[0][0][1] + .05, cs[0][1] + .05), (cs[1][0][0] - .22, cs[1][0][1] + .02, cs[1][1])])
    K = np.zeros((len(V), NB)); K[:, KEEP.index('head')] = 1; return None, np.array(V), K, np.array([[.5, .5]]), np.array(T), None
# ---- faces: the picture of the head is painted with beard, lips, kohl and shade, placed by where each texel lies on the head
def headmap():
    """position on the unshaped head for every texel of the head cell"""
    M = np.full((1024, 1024, 3), np.nan); fu = B['faceUVs'].reshape(-1, 4).astype(int); fv = B['faceVerts'].reshape(-1, 4).astype(int); k = KIND[fu[:, 0]] == 'head'; px = SKINUV * 2048; px[:, 1] = 2048 - px[:, 1]
    for a, b in zip(fu[k], fv[k]):
        for t in ((0, 1, 2), (0, 2, 3)):
            p = px[a[list(t)]]; v = BASE[b[list(t)]]; x0, y0 = np.floor(p.min(0) - 1).astype(int); x1, y1 = np.ceil(p.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, 1023) + 1), np.arange(y0, min(y1, 1023) + 1)); d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
            if abs(d) < 1e-9: continue
            w0 = ((p[1, 1] - p[2, 1]) * (X - p[2, 0]) + (p[2, 0] - p[1, 0]) * (Y - p[2, 1])) / d; w1 = ((p[2, 1] - p[0, 1]) * (X - p[2, 0]) + (p[0, 0] - p[2, 0]) * (Y - p[2, 1])) / d; w2 = 1 - w0 - w1; ok = (w0 > -.15) & (w1 > -.15) & (w2 > -.15); M[Y[ok], X[ok]] = (w0[..., None] * v[0] + w1[..., None] * v[1] + w2[..., None] * v[2])[ok]
    return M
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
HM = np.nan_to_num(headmap(), nan=-9)
def paint(im, n, sex, age, beard, bindi):
    a = np.asarray(im.convert('RGB')).astype(float) / 255; x, y, z = np.abs(HM[..., 0]), HM[..., 1], HM[..., 2]; g = np.random.default_rng(90 + n); on = y > 0
    # hair grows downwards: the picture lies on its side, so down is along x
    nz = g.random((1024, 1024)); L = 11; nz = sum(np.roll(nz, k, 1) for k in range(L)) / L; nz = (nz - nz.mean()) / nz.std(); fine = g.normal(0, 1, (1024, 1024)); fine = (fine + np.roll(fine, 1, 0) + np.roll(fine, 1, 1)) / 1.7
    # skin: less orange than the source picture, pores, blotches, redder nose, cheeks and ears, a drier lighter forehead
    grey = a.mean(2, keepdims=True); a = (a * .80 + grey * .20) * np.array([1.0, 1.0, 1.03]); a *= (1 + .034 * fine)[..., None]
    big = np.asarray(Image.fromarray((g.random((26, 26)) * 255).astype(np.uint8)).resize((1024, 1024), Image.BICUBIC)).astype(float) / 255 - .5; mid = np.asarray(Image.fromarray((g.random((110, 110)) * 255).astype(np.uint8)).resize((1024, 1024), Image.BICUBIC)).astype(float) / 255 - .5
    a *= 1 + big[..., None] * np.array([.10, .15, .15]) + mid[..., None] * np.array([.05, .08, .08])
    flush = np.exp(-((x / .16) ** 2 + ((y - 6.98) / .16) ** 2)) * (z > 1.2) + .8 * np.exp(-(((x - .52) / .22) ** 2 + ((y - 6.95) / .2) ** 2)) * (z > .7); a *= 1 - flush[..., None] * np.array([.0, .10, .08])
    fold = np.exp(-((x - .27 - (6.86 - y) * .42) / .028) ** 2) * sm(6.6, 6.68, y) * sm(6.95, 6.86, y) * (z > 1); a *= 1 - fold[..., None] * (.10 + .22 * age)
    spots = (g.random((1024, 1024)) > .99996) * 1.; spots = sum(np.roll(np.roll(spots, i, 0), j, 1) for i in range(3) for j in range(3)); a *= 1 - .38 * np.clip(spots, 0, 1)[..., None] * on[..., None]
    lips = np.exp(-(((x / .27) ** 2 + ((y - 6.61) / .085) ** 2) ** 2)) * (z > 1.2); eye = np.sqrt(((x - .33) / .2) ** 2 + ((y - 7.29) / .12) ** 2); shade = sm(2.0, .9, eye) * (z > .8)
    a *= 1 - shade[..., None] * np.array([.16, .20, .20]) * (.6 + age); a *= 1 - lips[..., None] * (np.array([.20, .26, .20]) if sex == 'male' else np.array([.10, .32, .24]))
    if sex == 'female': ring = np.sqrt(((x - .335) / .165) ** 2 + ((y - 7.295) / .062) ** 2); k = np.exp(-((ring - 1) / .22) ** 2) * (z > .9); a *= 1 - .5 * k[..., None]
    if bindi: a = np.where(((HM[..., 0] ** 2 + (y - 7.56) ** 2) < .034 ** 2)[..., None] & (z > 1)[..., None], np.array([.55, .03, .07]), a)
    if beard:
        cheek = 7.02 - .37 * sm(.55, 1.4, z) # upper edge, from the sideburns to the corners of the mouth
        jaw = sm(cheek + .05, cheek - .07, y) * sm(6.02, 6.2, y) * sm(.30, .52, z); tash = sm(6.655, 6.70, y + .12 * x) * sm(6.865, 6.81, y + .22 * np.maximum(0, x - .1)) * sm(.38, .30, x) * (z > 1.2); mouth = sm(1.35, .9, np.sqrt((x / .30) ** 2 + ((y - 6.61) / .085) ** 2)) * (z > 1.1)
        k, col = beard; m = {'full': np.maximum(jaw, tash), 'tash': tash, 'stubble': np.maximum(jaw, tash) * .42, 'shave': np.maximum(jaw, tash) * .24}[k] * (1 - mouth * (1 - tash)); m = m * on
        thick = np.clip(m * (1.02 + .5 * mid) - .12 + nz * .17 * sm(.02, .4, m), 0, .86) if k in ('full', 'tash') else np.clip(m * (1 + .5 * nz + .9 * mid), 0, .7); c = (np.array(col) + .010 * np.clip(nz, 0, 2)[..., None]) * (1 + .22 * nz[..., None]); a = a * (1 - thick[..., None]) + np.clip(c, 0, 1) * thick[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')

def turban(P, col):
    """a wound turban: a dome whose folds meet in a point above the forehead"""
    hc = P[BM['joints'][next(x for x in BM['bones'] if x['name'] == 'head')['head']]].mean(0); hd = P[KIND_V]; crown = hd[:, 1].max(); wx = abs(hd[:, 0]).max(); zc = .16; R, Q = 34, 72; V, T, uv = [], [], []
    for r in range(R):
        for q in range(Q + 1):
            a = q / Q * 2 * math.pi; f = r / (R - 1); front = max(0, math.cos(a)); lo = crown - 1.02 + .24 * front ** 2 - .10 * max(0, -math.cos(a)); th = f * math.pi / 2; y = lo + (crown + .52 - lo) * math.sin(th); w = math.cos(th) ** .62 if f < 1 else 0
            s = (f * 7.5 + abs(math.sin(a)) * 2.6 * (1 if math.cos(a) > 0 else 1)) % 1; fold = .075 * (1 - s) ** .7 * min(1, f * 6 + .5); X = math.sin(a) * (wx * 1.13 + .06 + fold) * w; Z = zc + math.cos(a) * (1.20 + fold) * w; V.append((X, y, Z)); uv.append((q / Q, f))
    for r in range(R - 1):
        for q in range(Q): i = r * (Q + 1) + q; j = i + Q + 1; T += [(i, i), (i + 1, i + 1), (j, j), (i + 1, i + 1), (j + 1, j + 1), (j, j)]
    K = np.zeros((len(V), NB)); K[:, KEEP.index('head')] = 1; g = np.random.default_rng(5); f = (1 - np.linspace(0, 1, 512))[:, None]; a = np.abs(np.sin(np.linspace(0, 2 * math.pi, 512)))[None]; s = (f * 7.5 + a * 2.6) % 1; im = np.array(col) * (1.06 - .5 * np.exp(-(s / .10)) - .12 * s)[..., None] * (1 + g.normal(0, .03, (512, 512, 1)))
    return (None, np.array(V), K, np.array(uv), np.array(T), None), Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
KIND_V = np.unique(B['faceVerts'].reshape(-1, 4)[KIND[B['faceUVs'].reshape(-1, 4)[:, 0]] == 'head'])
BLK, GRY = (.07, .055, .05), (.50, .48, .46)
FACE = [('stubble', BLK), ('tash', (.16, .13, .12)), ('full', BLK), ('shave', BLK), ('stubble', BLK), ('full', BLK), ('shave', BLK), ('tash', (.62, .60, .58)), ('shave', BLK), None, None, None, None, None, ('tash', BLK)]
WEAR = {7: ('mkurta', 0), 9: ('kurta', 0), 11: ('saree', 1), 12: ('kurta', 1), 13: ('saree', 1), 14: ('mkurta', 0), 16: ('mkurta', 0)}
LOOK = {7: None, 9: dict(print='flower', n=2.6, ink=CREAM), 11: dict(print='leaf', n=1.9, ink=ZARI, edge=ZARI), 12: dict(print='flower', n=3.2, ink=CREAM, edge=ZARI), 13: dict(print='dot', n=3.0, ink=ZARI, edge=ZARI), 14: None, 16: None}
GLASS = (1, 4, 7, 10, 13)
def moods(P):
    """the same head blinking, speaking, smiling, frowning and sad"""
    U = 'expression/units/caucasian/'; out = []; two = lambda k, w: ((f'eye-left-{k}', w), (f'eye-right-{k}', w)); br = lambda k, w: ((f'eyebrows-left-{k}', w), (f'eyebrows-right-{k}', w))
    # shut eyes, open mouth, smile, frown (taken backwards: raised brows), sorrow
    for L in (two('closure', 1), (('mouth-open', .55), ('mouth-part-later', .25)), (('mouth-corner-puller', .95), ('mouth-elevation', .15), *two('slit', .3)), (*br('down', 1), ('nose-compression', .5), *two('slit', .3)), (('mouth-depression', .8), ('mouth-depression-retraction', .35), *br('inner-up', .9))):
        Q = P.copy()
        for n, w in L: target(Q, U + n, w)
        out.append(Q)
    return out
BROW = [8, 1, 2, 4, 12, 8, 1, 8, 4, 10, 2, 1, 11, 12, 4]
PICK = [int(i) for i in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(len(C))
def one(job):
    n, (sex, age, wt, ht, skin, tone, outfit, wear, drop, hair, htint, shoes) = job; who = SAME.get(n, n)
    P = sloped(features(shape(sex, age, wt, ht), who, sex), sex); parts = []; O = item('outfits', outfit); H = item('hair', hair); Sh = item('shoes', shoes); sikh = n == 5
    o = fit(P, O['file']); s = fit(P, Sh['file']); h = fit(P, H['file']); dead = np.concatenate([o[5], s[5]])
    b = bare(P, dead); e = fit(P, 'proxies/eyes_low-poly.pack'); e[1][:, 2] -= .035; br = fit(P, f'proxies/eyebrows_eyebrow{BROW[who]:03d}.pack'); el = fit(P, f'proxies/eyelashes_eyelashes0{1 if sex == "male" else 3}.pack')
    te = fit(P, 'proxies/teeth_teeth_base.pack'); MO = moods(P); same = [lambda Q, f=f: fit(Q, f)[1] for f in ('proxies/eyes_low-poly.pack', f'proxies/eyebrows_eyebrow{BROW[who]:03d}.pack', f'proxies/eyelashes_eyelashes0{1 if sex == "male" else 3}.pack', 'proxies/teeth_teeth_base.pack')]; still = [f(P) for f in same]; MD = [[Q - P for Q in MO]] + [[f(Q) - v for Q in MO] for f, v in zip(same, still)]
    arm = [i for i, k in enumerate(KEEP) if 'upperarm' in k or 'lowerarm' in k]; J = dict(hip=JY(P, 'upperleg01.L')[1], knee=JY(P, 'lowerleg01.L')[1], chest=JY(P, 'spine01')[1]); M = spread(o[1], o[2], o[3], o[4])
    # looser clothes: sleeves stand off the arm, a shirt hangs from the chest instead of hugging the waist
    if outfit != 'male_elegantsuit01':
        N = np.zeros_like(o[1]); t = o[4][:, 0].reshape(-1, 3); fn = np.cross(o[1][t[:, 1]] - o[1][t[:, 0]], o[1][t[:, 2]] - o[1][t[:, 0]]); [np.add.at(N, t[:, k], fn) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        a = np.clip(o[2][:, arm].sum(1), 0, 1); y = o[1][:, 1]; belly = np.exp(-((y - J['hip'] - 1.7) / .95) ** 2) * (1 - a); leg = np.clip(o[2][:, [i for i, k in enumerate(KEEP) if 'leg' in k]].sum(1), 0, 1) * (y < J['knee'] + .8)
        o[1][:] += N * (.07 * a + (.10 if sex == 'male' else .16) * belly + .05 * leg)[:, None]
    # skin under trousers is never seen and only shows through
    ft_ = b[4].reshape(-1, 3, 2); lw_ = BW[:, [i for i, k in enumerate(KEEP) if 'leg' in k]].sum(1); hem = o[1][:, 1].min(); b = b[:4] + (ft_[~((lw_[ft_[..., 0]].min(1) > .5) & (b[1][ft_[..., 0]][..., 1].min(1) > hem + .1))].reshape(-1, 2),) + b[5:]
    kind, over = WEAR.get(n, (None, 0))
    if kind == 'saree': t_ = s[4].reshape(-1, 3, 2); s = s[:4] + (t_[s[1][t_[..., 0]][..., 1].min(1) < s[1][:, 1].min() + .85].reshape(-1, 2),) + s[5:] # the shafts of the shoes would stand out beside the hem
    look = LOOK.get(n); sk = dr = None
    if kind:
        sk = skirt(P, o[1], o[2], kind, drop); bot = sk[0][:, 1].min(); hi = J['hip'] + (.7 if kind != 'saree' else .9)
        def under(q): t = q[4].reshape(-1, 3, 2); y = q[1][t[:, :, 0]][..., 1]; x = abs(q[1][t[:, :, 0]][..., 0]); return q[:4] + (t[~((y.min(1) > bot + .3) & (y.max(1) < hi) & (x.max(1) < 2.4))].reshape(-1, 2),) + q[5:]
        o = under(o); b = under(b)
        if over: dr = drape(P, np.concatenate([o[1], sk[0]]), np.concatenate([o[2], sk[1]]), kind)
    # sink the scalp a little below the hair, and drop stray strands standing above it
    hv = h[1]; ht_ = h[4].reshape(-1, 3, 2); ys = hv[ht_[:, :, 0]]; edge = np.linalg.norm(ys - np.roll(ys, 1, 1), axis=2).max(1); crown = b[1][:, 1].max(); ht_ = ht_[(ys[..., 1].max(1) < crown + .45) & (edge < 3)]; h = h[:4] + (ht_.reshape(-1, 2),) + h[5:]
    bv = b[1]; hc = P[BM['joints'][next(x for x in BM['bones'] if x['name'] == 'head')['head']]].mean(0); cen = np.array([0, crown - 1, hc[2] + .15]); top_ = np.where(bv[:, 1] > crown - 1.1)[0]; hs = hv[np.unique(ht_[..., 0])]
    for i in top_:
        dn = np.linalg.norm(hs - bv[i], axis=1).min(); bv[i] += (cen - bv[i]) * (.13 * max(0, 1 - dn / .5))
    if sikh: h, wrap = turban(P, (.13, .20, .42))
    im = Image.new('RGBA', (2048, 2048), (90, 70, 60, 255))
    def put(i, c): x, y, w, h_ = CELL[c]; im.paste(i.resize((w, h_), Image.LANCZOS), (x, y))
    skin_ = tint(tex(f'skin_{skin}.jpg'), tone)
    gr = np.asarray(skin_.convert('RGB')).astype(float); gr = (gr * .80 + gr.mean(2, keepdims=True) * .20) * np.array([1, 1, 1.03]); toned = Image.fromarray(np.clip(gr, 0, 255).astype(np.uint8)).convert('RGBA') # the same tone as the face
    for c in ('body', 'hands', 'head'): u0, u1, v0, v1 = [q * 2048 for q in CUT[c]]; q = (skin_ if c == 'head' else toned).crop((round(u0), round(2048 - v1), round(u1), round(2048 - v0))); put(paint(q.resize((1024, 1024), Image.LANCZOS), who, sex, age, FACE[who], who in (9, 11, 13)) if c == 'head' else q, c)
    om = O['material']; put(cloth(om, wear, M, J, n, look), 'cloth'); im.paste((14, 13, 13, 255), (1664, 1408, 1792, 1500))
    if kind: put(panel(wear[0], look, kind), 'skirt')
    if dr: put(panel(tuple(np.array(wear[0]) * (1 if kind == 'saree' else 1.15)), look, 'drape'), 'drape')
    put(wrap if sikh else bleed(tint(tex(H['material']['diffuse']), (htint,) * 3)), 'hair')
    put(tex(Sh['material']['diffuse']) if sex == 'male' else Image.fromarray(np.clip(np.asarray(tex(Sh['material']['diffuse']).convert('L')).astype(float)[..., None] * np.array([1.5, 1.05, .75]) + np.array([92, 58, 38]), 0, 255).astype(np.uint8)).convert('RGBA'), 'shoes'); put(tint(tex('eyes_darkbrown.png'), (1.12, 1.06, 1.02)), 'eyes'); put(bleed(tint(tex(f'eyelashes_eyelashes0{1 if sex == "male" else 3}.png'), (.3,) * 3)), 'lashes'); put(bleed(tint(tex(item('eyebrows', f'eyebrow{BROW[who]:03d}')['material']['diffuse']), (.85, .78, .72))), 'brows'); put(tint(tex('teeth_teeth_base.png'), (.72, .68, .6)), 'teeth')
    im.save(f'{W}/{n}.webp', quality=80, method=6, exact=True)
    ft = b[4].reshape(-1, 3, 2); hd = KIND[ft[:, 0, 1]] == 'head'; bh, bb = b[:4] + (ft[hd].reshape(-1, 2), None), b[:4] + (ft[~hd].reshape(-1, 2), None)
    cells = [(bh, None, 0), (bb, None, 0), (o, 'cloth', None), (h, 'hair', None), (s, 'shoes', None), (e, 'eyes', 1), (br, 'brows', 2), (el, 'lashes', 3), (te, 'teeth', 4), (sk, 'skirt', None), (dr, 'drape', None), (specs(e[1]) if who in GLASS else None, 'dark', None)]
    V, N, U, K, I, F, prio = [], [], [], [], [], [], []; base = 0; mid = {}
    for cell_ in cells:
        q, c, md = cell_
        if q is None: prio.append(0); continue
        if c in ('skirt', 'drape'): v, k, uv, t = q[:4]; a = part(v, k, uv, t, CELL[c])
        else: _, v, k, uv, t, _ = q; a = part(v, k, uv, t, c and CELL[c])
        V.append(a[0]); N.append(a[1]); U.append(a[2]); K.append(a[3]); I.append(a[4] + base); prio.append(len(a[4])); base += len(a[0]); F.append(np.concatenate([d[a[5]] for d in MD[md]], 1) if md is not None else np.zeros((len(a[0]), 15)))
    # one smooth skin across the cut between head and neck
    p0 = {tuple(np.round(q, 4)): i for i, q in enumerate(V[0])}
    for i, q in enumerate(V[1]):
        j = p0.get(tuple(np.round(q, 4)))
        if j is not None: m = N[0][j] + N[1][i]; m /= np.linalg.norm(m); N[0][j] = m; N[1][i] = m
    F = np.concatenate(F) * .1
    V, N, U, K, I = map(np.concatenate, (V, N, U, K, I)); J = np.array([P[BM['joints'][next(x for x in BM['bones'] if x['name'] == k)['head']]].mean(0) for k in KEEP]) * .1; V = V * .1
    top4 = np.argsort(-K, 1)[:, :4]; w4 = np.take_along_axis(K, top4, 1); w4 = w4 / np.maximum(w4.sum(1, keepdims=True), 1e-9)
    low = V[:, 1].min(); fi = [KEEP.index('foot.L'), KEEP.index('foot.R')]; near = V[:, 1] < low + .012; feet = []
    for f in fi:
        g = V[near & (np.sign(V[:, 0]) == np.sign(J[f][0]))]; feet += [(f, g[g[:, 2].argmin()]), (f, g[g[:, 2].argmax()]), (f, g[len(g) // 2])]
    np.concatenate([V.astype('<f4').ravel().view('u1'), N.astype('<f4').ravel().view('u1'), U.astype('<f4').ravel().view('u1'), top4.astype('<u4').ravel().view('u1'), w4.astype('<f4').ravel().view('u1'), I.astype('<u4').view('u1'), F.astype('<f4').ravel().view('u1')]).tofile(f'{W}/{n}.raw')
    d = dict(sex=sex, wear=kind or '', verts=len(V), index=len(I), parts=prio, joints=J.round(5).tolist(), feet=[[f, *map(lambda q: round(float(q), 4), p)] for f, p in feet], height=round(float(V[:, 1].max() - low), 3)); print(n, d, flush=True); return d
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: meta = p.map(one, [(i, C[i]) for i in PICK], 1)
    json.dump(meta, open(f'{W}/meta.json', 'w'))

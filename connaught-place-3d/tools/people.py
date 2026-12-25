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
                target(P, f'macrodetails/height/{sex}-{a}-{m}-{w}-{"max" if height > 0 else "min"}height', k * abs(height)); target(P, f'macrodetails/proportions/{sex}-{a}-{m}-{w}-idealproportions', k * (.4 if sex == 'male' else .9))
    return P

def features(P, n, sex):
    """give every figure a face of its own, with the corners of the mouth slightly up"""
    g = np.random.default_rng(40 + n); both = lambda a, b, k: target(P, a if (r := g.uniform(-1, 1)) > 0 else b, abs(r) * k * (1 if sex == 'male' else .5))
    for k in ('nose/nose-scale-vert', 'nose/nose-scale-depth', 'nose/nose-hump', 'nose/nose-flaring', 'nose/nose-width2', 'nose/nose-volume', 'mouth/mouth-scale-horiz', 'mouth/mouth-lowerlip-volume', 'mouth/mouth-upperlip-volume', 'chin/chin-width', 'chin/chin-height', 'chin/chin-prominent', 'head/head-fat', 'head/head-scale-horiz', 'head/head-scale-vert', 'forehead/forehead-scale-vert'): both(k + '-incr', k + '-decr', .45)
    target(P, 'head/' + g.choice(['head-oval', 'head-round', 'head-square', 'head-rectangular', 'head-diamond'] if sex == 'male' else ['head-oval', 'head-round']), .45); target(P, 'mouth/mouth-angles-up', g.uniform(.45, .8)); target(P, 'eyebrows/eyebrows-angle-up', g.uniform(.1, .4)); return P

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

CELL = dict(head=(0, 0, 1024, 1024), cloth=(1024, 0, 1024, 1024), hair=(0, 1024, 1024, 1024), shoes=(1024, 1024, 512, 512), body=(1536, 1024, 512, 384), teeth=(1536, 1408, 128, 128), hands=(1024, 1536, 512, 256), eyes=(1536, 1536, 512, 512), brows=(1024, 1792, 256, 256), lashes=(1280, 1792, 256, 256))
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
    a *= (1 + .018 * fine)[..., None] # pores
    lips = np.exp(-(((x / .27) ** 2 + ((y - 6.61) / .085) ** 2) ** 2)) * (z > 1.2); eye = np.sqrt(((x - .33) / .2) ** 2 + ((y - 7.29) / .12) ** 2); shade = sm(2.0, .9, eye) * (z > .8)
    a *= 1 - shade[..., None] * np.array([.16, .20, .20]) * (.6 + age); a *= 1 - lips[..., None] * (np.array([.16, .30, .26]) if sex == 'male' else np.array([.04, .36, .28]))
    if sex == 'female': ring = np.sqrt(((x - .335) / .165) ** 2 + ((y - 7.295) / .062) ** 2); k = np.exp(-((ring - 1) / .22) ** 2) * (z > .9); a *= 1 - .7 * k[..., None]
    if bindi: a = np.where(((HM[..., 0] ** 2 + (y - 7.56) ** 2) < .034 ** 2)[..., None] & (z > 1)[..., None], np.array([.55, .03, .07]), a)
    if beard:
        cheek = 7.02 - .37 * sm(.55, 1.4, z) # upper edge, from the sideburns to the corners of the mouth
        jaw = sm(cheek + .05, cheek - .07, y) * sm(6.02, 6.2, y) * sm(.30, .52, z); tash = sm(6.655, 6.70, y + .12 * x) * sm(6.865, 6.81, y + .22 * np.maximum(0, x - .1)) * sm(.38, .30, x) * (z > 1.2); mouth = sm(1.35, .9, np.sqrt((x / .30) ** 2 + ((y - 6.61) / .085) ** 2)) * (z > 1.1)
        k, col = beard; m = {'full': np.maximum(jaw, tash), 'tash': tash, 'stubble': np.maximum(jaw, tash) * .42, 'shave': np.maximum(jaw, tash) * .24}[k] * (1 - mouth * (1 - tash)); m = m * on
        thick = np.clip(m * 1.35 + nz * .22 * (m > .03) * (1 - .5 * m), 0, 1) if k in ('full', 'tash') else np.clip(m * (1 + .55 * nz), 0, .8); c = np.array(col) * (1 + .35 * nz[..., None]); a = a * (1 - thick[..., None]) + np.clip(c, 0, 1) * thick[..., None]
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
def moods(P):
    """the same head blinking, speaking and smiling"""
    U = 'expression/units/caucasian/'; out = []
    for L in ((('eye-left-closure', 1), ('eye-right-closure', 1)), (('mouth-open', .55), ('mouth-part-later', .25)), (('mouth-corner-puller', .8), ('eye-left-slit', .25), ('eye-right-slit', .25))):
        Q = P.copy()
        for n, w in L: target(Q, U + n, w)
        out.append(Q)
    return out
BROW = [8, 1, 2, 4, 12, 8, 1, 8, 4, 10, 2, 1, 11, 12, 4]
if len(sys.argv) > 3: C = [C[int(i)] for i in sys.argv[3].split(',')]
def one(job):
    n, (sex, age, wt, ht, skin, tone, outfit, wear, drop, hair, htint, shoes) = job
    P = features(shape(sex, age, wt, ht), n, sex); parts = []; O = item('outfits', outfit); H = item('hair', hair); Sh = item('shoes', shoes); sikh = n == 5
    o = fit(P, O['file']); s = fit(P, Sh['file']); h = fit(P, H['file']); dead = np.concatenate([o[5], s[5]])
    b = bare(P, dead); e = fit(P, 'proxies/eyes_low-poly.pack'); e[1][:, 2] -= .035; br = fit(P, f'proxies/eyebrows_eyebrow{BROW[n]:03d}.pack'); el = fit(P, f'proxies/eyelashes_eyelashes0{1 if sex == "male" else 3}.pack')
    te = fit(P, 'proxies/teeth_teeth_base.pack'); MO = moods(P); same = [lambda Q, f=f: fit(Q, f)[1] for f in ('proxies/eyes_low-poly.pack', f'proxies/eyebrows_eyebrow{BROW[n]:03d}.pack', f'proxies/eyelashes_eyelashes0{1 if sex == "male" else 3}.pack', 'proxies/teeth_teeth_base.pack')]; still = [f(P) for f in same]; MD = [[Q - P for Q in MO]] + [[f(Q) - v for Q in MO] for f, v in zip(same, still)]
    if drop: # trousers under the kurta skirt are never seen and only poke through
        J = {k: P[BM['joints'][next(x for x in BM['bones'] if x['name'] == k)['head']]].mean(0)[1] for k in ('upperleg01.L', 'lowerleg01.L')}; hip = J['upperleg01.L']; bot = hip - (hip - J['lowerleg01.L']) * drop * 1.7
        def under(q): t = q[4].reshape(-1, 3, 2); y = q[1][t[:, :, 0]][..., 1]; x = abs(q[1][t[:, :, 0]][..., 0]); return q[:4] + (t[~((y.min(1) > bot + .3) & (y.max(1) < hip + .7) & (x.max(1) < 2.4))].reshape(-1, 2),) + q[5:]
        sk = kurta(P, o[1], drop); o = under(o); b = under(b)
    # sink the scalp a little below the hair, and drop stray strands standing above it
    hv = h[1]; ht_ = h[4].reshape(-1, 3, 2); ys = hv[ht_[:, :, 0]]; edge = np.linalg.norm(ys - np.roll(ys, 1, 1), axis=2).max(1); crown = b[1][:, 1].max(); ht_ = ht_[(ys[..., 1].max(1) < crown + .45) & (edge < 3)]; h = h[:4] + (ht_.reshape(-1, 2),) + h[5:]
    bv = b[1]; hc = P[BM['joints'][next(x for x in BM['bones'] if x['name'] == 'head')['head']]].mean(0); cen = np.array([0, crown - 1, hc[2] + .15]); top_ = np.where(bv[:, 1] > crown - 1.1)[0]; hs = hv[np.unique(ht_[..., 0])]
    for i in top_:
        dn = np.linalg.norm(hs - bv[i], axis=1).min(); bv[i] += (cen - bv[i]) * (.13 * max(0, 1 - dn / .5))
    if sikh: h, wrap = turban(P, (.13, .20, .42))
    im = Image.new('RGBA', (2048, 2048), (90, 70, 60, 255))
    def put(i, c): x, y, w, h_ = CELL[c]; im.paste(i.resize((w, h_), Image.LANCZOS), (x, y))
    skin_ = tint(tex(f'skin_{skin}.jpg'), tone)
    for c in ('body', 'hands', 'head'): u0, u1, v0, v1 = [q * 2048 for q in CUT[c]]; q = skin_.crop((round(u0), round(2048 - v1), round(u1), round(2048 - v0))); put(paint(q.resize((1024, 1024), Image.LANCZOS), n, sex, age, FACE[n], n in (9, 11, 13)) if c == 'head' else q, c)
    om = O['material']; put(cloth(om, wear), 'cloth'); put(wrap if sikh else bleed(tint(tex(H['material']['diffuse']), (htint,) * 3)), 'hair')
    put(tex(Sh['material']['diffuse']), 'shoes'); put(tint(tex('eyes_darkbrown.png'), (1.12, 1.06, 1.02)), 'eyes'); put(bleed(tint(tex(f'eyelashes_eyelashes0{1 if sex == "male" else 3}.png'), (.3,) * 3)), 'lashes'); put(bleed(tint(tex(item('eyebrows', f'eyebrow{BROW[n]:03d}')['material']['diffuse']), (.45,) * 3)), 'brows'); put(tint(tex('teeth_teeth_base.png'), (.72, .68, .6)), 'teeth')
    im.save(f'{W}/{n}.webp', quality=80, method=6, exact=True)
    ft = b[4].reshape(-1, 3, 2); hd = KIND[ft[:, 0, 1]] == 'head'; bh, bb = b[:4] + (ft[hd].reshape(-1, 2), None), b[:4] + (ft[~hd].reshape(-1, 2), None)
    cells = [(bh, None, 0), (bb, None, 0), (o, 'cloth', None), (h, 'hair', None), (s, 'shoes', None), (e, 'eyes', 1), (br, 'brows', 2), (el, 'lashes', 3), (te, 'teeth', 4)] + ([(sk + (None,) if len(sk) == 4 else sk, 'skirt', None)] if drop else [])
    V, N, U, K, I, F, prio = [], [], [], [], [], [], []; base = 0; mid = {}
    for cell_ in cells:
        q, c, md = cell_
        if c == 'skirt': v, k, uv, t = q[:4]; a = part(v, k, uv, t, CELL['cloth'])
        else: _, v, k, uv, t, _ = q; a = part(v, k, uv, t, c and CELL[c])
        V.append(a[0]); N.append(a[1]); U.append(a[2]); K.append(a[3]); I.append(a[4] + base); prio.append(len(a[4])); base += len(a[0]); F.append(np.concatenate([d[a[5]] for d in MD[md]], 1) if md is not None else np.zeros((len(a[0]), 9)))
    if not drop: prio.append(0)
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
    d = dict(sex=sex, verts=len(V), index=len(I), parts=prio, joints=J.round(5).tolist(), feet=[[f, *map(lambda q: round(float(q), 4), p)] for f, p in feet], height=round(float(V[:, 1].max() - low), 3)); print(n, d, flush=True); return d
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: meta = p.map(one, enumerate(C), 1)
    json.dump(meta, open(f'{W}/meta.json', 'w'))

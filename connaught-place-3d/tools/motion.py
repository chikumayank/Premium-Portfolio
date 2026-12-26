"""Builds people/motion.json from recorded human motion (Carnegie Mellon Motion Capture Database, mocap.cs.cmu.edu, free to use and modify),
read from the copy fitted to one skeleton in dm_control. Usage: motion.py <folder of npz clips: p body positions, q body quaternions, z up> <out.json>
Every frame holds, per bone, the turn away from the recorder's rest pose; people.js applies it to each figure's own joints."""
import sys, json, base64, math
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]; D = math.pi / 180
BODY = 'root lfemur ltibia lfoot ltoes rhipjoint rfemur rtibia rfoot rtoes lowerback upperback thorax lowerneck upperneck head headend lclavicle lhumerus lradius lwrist lhand lfingers lthumb rclavicle rhumerus rradius rwrist rhand rfingers rthumb'.split()
KEEP = ['root', 'spine05', 'spine03', 'spine01', 'neck01', 'head'] + [f'{b}.{s}' for s in 'LR' for b in ('clavicle', 'upperarm01', 'lowerarm01', 'wrist', 'finger3-1', 'upperleg01', 'lowerleg01', 'foot')]
SIDE = {'clavicle': 'clavicle', 'upperarm01': 'humerus', 'lowerarm01': 'radius', 'wrist': 'hand', 'finger3-1': 'hand', 'upperleg01': 'femur', 'lowerleg01': 'tibia', 'foot': 'foot'}
FROM = [BODY.index({'root': 'root', 'spine05': 'lowerback', 'spine03': 'upperback', 'spine01': 'thorax', 'neck01': 'lowerneck', 'head': 'head'}.get(k) or k[-1].lower() + SIDE[k[:-2]]) for k in KEEP]
def R(q): # w x y z, any leading shape
    q = q / np.linalg.norm(q, axis=-1, keepdims=True); w, x, y, z = np.moveaxis(q, -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], -1), np.stack([2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], -1), np.stack([2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], -1)], -2)
def Q(m):
    m = np.asarray(m); t = np.einsum('...ii', m); K = np.empty(m.shape[:-2] + (4, 4)); a = m
    K[..., 0, 0] = t; K[..., 1, 1] = a[..., 0, 0] * 2 - t; K[..., 2, 2] = a[..., 1, 1] * 2 - t; K[..., 3, 3] = a[..., 2, 2] * 2 - t
    for i, j, v in ((0, 1, a[..., 2, 1] - a[..., 1, 2]), (0, 2, a[..., 0, 2] - a[..., 2, 0]), (0, 3, a[..., 1, 0] - a[..., 0, 1]), (1, 2, a[..., 0, 1] + a[..., 1, 0]), (1, 3, a[..., 0, 2] + a[..., 2, 0]), (2, 3, a[..., 1, 2] + a[..., 2, 1])): K[..., i, j] = K[..., j, i] = v
    return np.linalg.eigh(K)[1][..., -1]
rx = lambda a: np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); ry = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); rz = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
# rest turns of the recorder's skeleton
loc = {'lfemur': (.984808, 0, 0, .173648), 'rfemur': (.984808, 0, 0, -.173648), 'lfoot': (1, -1, 0, 0), 'rfoot': (1, -1, 0, 0), 'lhumerus': (.183013, .683013, -.683013, .183013), 'rhumerus': (.183013, .683013, .683013, -.183013), 'lwrist': (-.5, 0, .866025, 0), 'rwrist': (-.5, 0, -.866025, 0)}
rel = {k: R(np.array(v, float)) for k, v in loc.items()}; REST = {}
for s in 'lr':
    f = rel[s + 'femur']; h = rel[s + 'humerus']; REST |= {s + 'femur': f, s + 'tibia': f, s + 'foot': f @ rel[s + 'foot'], s + 'humerus': h, s + 'radius': h, s + 'hand': h @ rel[s + 'wrist']}
RB = np.array([REST.get(BODY[i], np.eye(3)) for i in FROM]); DIR = [(-RB[i][:, 1]).round(4).tolist() if BODY[FROM[i]] in REST else None for i in range(len(KEEP))]
C = rx(-90 * D); LEG = .404945 + .415693
def level(T): # the recorder's head marker sits low: bring the gaze back to the horizon
    for b, a in (('neck01', -4), ('head', -13)): j = KEEP.index(b); T[:, j] = T[:, j] @ rx(a * D)
    for S_, a in (('L', -7), ('R', 7)): j = KEEP.index('clavicle.' + S_); T[:, j] = T[:, j] @ rz(a * D) # and its shoulders high
    return T
def load(k):
    z = np.load(f'{SRC}/{k}.npz'); n = z['p'].shape[1]; p = z['p'].T.reshape(n, 31, 3) @ C.T; g = C @ R(z['q'].T.reshape(n, 31, 4)); T = g[:, FROM] @ RB.transpose(0, 2, 1); return p, level(T)
def heading(p): # from the hips, unwrapped
    v = p[:, 1] - p[:, 6]; return np.unwrap(np.arctan2(-v[:, 2], v[:, 0]))
def slerp(a, b, k):
    a, b = Q(a), Q(b); b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); q = a * (1 - k) + b * k; return R(q)
def cycle(p, T, lo, hi, blend, still=0, a0=0, a1=None):
    """best repeating stretch: pose and speed at the end match the start"""
    n = len(p) if a1 is None else a1; loc_ = p - p[:, :1]; h = heading(p); f = np.einsum('nij,nbj->nbi', np.array([ry(-a) for a in h]), loc_); vel = np.gradient(f, axis=0) * 5; best = None
    for a in range(a0 + 2, n - lo - 2, 1 if n < 500 else 3):
        for b in range(a + lo, min(a + hi, n - 2), 1 if n < 500 else 3):
            c = np.abs(f[a] - f[b]).mean() + np.abs(vel[a] - vel[b]).mean()
            if still: q = p[a:b, 0]; c += .5 * np.linalg.norm(p[a, 0, [0, 2]] - p[b, 0, [0, 2]]) + still * np.ptp(q[:, 0]) + still * np.ptp(q[:, 2]) + .1 * abs(h[a] - h[b]) + .06 * np.ptp(h[a:b])
            if best is None or c < best[0]: best = (c, a, b)
    return best
def take(p, T, a, b, walk, blend, every=1):
    n = b - a; h = heading(p); idx = np.arange(a, b); r = p[:, 0]
    if walk: # straight ahead, on the spot
        dirn = np.arctan2(r[b, 0] - r[a, 0], r[b, 2] - r[a, 2]); turn = lambda i: ry(-dirn)
    else: base = h[a:b].mean(); turn = lambda i: ry(-base)
    M = np.array([turn(i) for i in range(a, b)]); X = np.einsum('nij,nbjk->nbik', M, T[a:b]); root = np.einsum('nij,nj->ni', M, r[a:b]); dist = np.linalg.norm((r[b] - r[a])[[0, 2]])
    if walk: root[:, 2] -= np.linspace(0, dist, n, endpoint=False) + root[0, 2]; root[:, 0] -= np.linspace(root[0, 0], (turn(0) @ r[b])[0], n, endpoint=False)
    root[:, [0, 2]] -= root[:, [0, 2]].mean(0)
    # fade the last frames into what came just before the first ones
    for j in range(blend):
        k = (j + 1) / (blend + 1); i = n - blend + j; s = a - blend + j
        if s < 0: continue
        m = turn(0); X[i] = slerp(X[i], m @ T[s], k); y = (m @ r[s])[1]; root[i, 1] = root[i, 1] * (1 - k) + y * k
    return X[::every], root[::every] / LEG, dist / LEG, n * .03
CL = []
def add(kind, X, root, step=0, sec=1, ground=1): CL.append(dict(kind=kind, X=X, root=root, step=round(float(step), 4), sec=round(float(sec), 3), ground=ground)); print(kind, len(X), 'step %.2f sec %.2f' % (step, sec))
W = sys.argv[3].split() if len(sys.argv) > 3 else '007_01 008_01 016_15 035_01 069_01 016_31'.split()
for k in W: p, T = load(k); c, a, b = cycle(p, T, 28, 48, 5); print(k, 'match %.3f' % c, a, b, end=' '); add('walk', *take(p, T, a, b, 1, 5))
p, T = load('009_01'); c, a, b = cycle(p, T, 16, 30, 3); print('run match %.3f' % c, a, b, end=' '); add('run', *take(p, T, a, b, 1, 3), ground=0)
IDLE = [('wait', '041_10', 0, 330), ('wait', '041_11', 0, 300), ('wait', '077_02', 0, 520), ('wait', '040_10', 0, 1600), ('talk', '041_10', 280, 1080), ('talk', '041_11', 250, 860), ('talk', '041_11', 0, 500)]
for kind, k, lo, hi in IDLE:
    p, T = load(k); c, a, b = cycle(p, T, 150, 260, 14, 1.2, lo + 14, min(hi, len(p))); print(k, 'match %.3f' % c, a, b, end=' '); X, root, st, sec = take(p, T, a, b, 0, 14, 2)
    for i in range(len(X)): # the fitted skeleton stands with soft knees; straighten most of it
        f = X[i, 0] @ [0, 0, 1]; up = ry(math.atan2(f[0], f[2]))
        for S_ in 'LR':
            for q in ('upperleg01.', 'lowerleg01.'): j = KEEP.index(q + S_); X[i, j] = slerp(X[i, j], up @ rz(-16 * D if S_ == 'L' else 16 * D), .62)
    add(kind, X, root, st, sec)
# work and sitting: recorded breathing body, hands led along paths
SH = {'l': np.array([.18, .455, .012]), 'r': np.array([-.18, .455, .012])}; UP, FO = .2768, .1815 + .0908 # shoulder from the hips; arm lengths
def frame_(d, hinge): d = d / np.linalg.norm(d); hinge = hinge - d * (hinge @ d); hinge /= np.linalg.norm(hinge); return np.stack([d, hinge, np.cross(d, hinge)], 1)
def turned(bone, d, hinge): r = REST[bone]; return frame_(d, hinge) @ frame_(-r[:, 1], r[:, 0]).T
def reach(X, i, s, target, out=.35, wrist=None):
    """two-bone arm: hand to a point given from the hips (recorder's size, metres)"""
    S = s.upper(); ch = X[i, KEEP.index('spine01')]; sg = 1 if s == 'l' else -1; sh = ch @ (SH[s] - [0, .227, 0]) + X[i, KEEP.index('root')] @ np.array([0, .227, 0]); v = np.array(target, float) - sh; L = np.linalg.norm(v); m = min(L, (UP + FO) * .985); v = v / L * m
    ca = (UP * UP + m * m - FO * FO) / (2 * UP * m); pole = np.array([sg * out, -1, -.45]); pole -= v / m * (pole @ v / m); pole /= np.linalg.norm(pole); el = v / m * UP * ca + pole * UP * math.sqrt(max(0, 1 - ca * ca)); fo = v - el; hinge = np.cross(fo, el); hinge = hinge if np.linalg.norm(hinge) > 1e-5 else np.array([1., 0, 0])
    X[i, KEEP.index('upperarm01.' + S)] = turned(s + 'humerus', el, hinge); X[i, KEEP.index('lowerarm01.' + S)] = F = turned(s + 'radius', fo, hinge); H = F
    if wrist is not None: hr = REST[s + 'hand']; d, palm = map(lambda q: np.array(q, float), wrist); H = frame_(d, palm) @ frame_(-hr[:, 1], np.array([0, -1., 0])).T
    X[i, KEEP.index('wrist.' + S)] = H; X[i, KEEP.index('finger3-1.' + S)] = H
def path(keys, n, i): # keys: (time 0..1, x, y, z), eased, looping
    t = i / n; ks = keys + [(keys[0][0] + 1, *keys[0][1:])]; t = t + 1 if t < ks[0][0] else t
    for a, b in zip(ks, ks[1:]):
        if a[0] <= t <= b[0]: k = (t - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k); return np.array(a[1:]) * (1 - k) + np.array(b[1:]) * k
wait = [c for c in CL if c['kind'] == 'wait']
def body(src, n): c = wait[src]; m = len(c['X']); i = np.abs((np.arange(n) + m) % (2 * m - 2) - (m - 1)) if n > m else np.arange(n); return c['X'][i].copy(), c['root'][i].copy()
def loop_(X, root, k=8):
    n = len(X)
    for j in range(k): w = (j + 1) / (k + 1) ; X[n - k + j] = slerp(X[n - k + j], X[0], w); root[n - k + j] = root[n - k + j] * (1 - w) + root[0] * w
    return X, root
def lean(X, i, deg, yaw=0, head=0):
    for b, f in (('spine05', .3), ('spine03', .65), ('spine01', 1), ('neck01', 1), ('head', 1)): X[i, KEEP.index(b)] = ry(yaw * D * f) @ rx(deg * D * f) @ (rx(head * D) if b == 'head' else np.eye(3)) @ X[i, KEEP.index(b)]
    for s in 'LR': X[i, KEEP.index('clavicle.' + s)] = ry(yaw * D) @ rx(deg * D) @ X[i, KEEP.index('clavicle.' + s)]
FL = ((0, -.15, 1), (0, -1, 0)); IN = lambda s: ((-.25 if s == 'l' else .25, -.1, 1), (-1 if s == 'l' else 1, -.35, 0))
def work(name, n, src, hands, move=lambda t: (8, 0, 14), wrists=None):
    X, root = loop_(*body(src, n))
    for i in range(n):
        lean(X, i, *move(i / n))
        for s in 'lr':
            if hands.get(s): reach(X, i, s, path(hands[s], n, i), wrist=(wrists or {}).get(s, FL))
    add(name, X, root, 0, n * .06)
sn = lambda t, k=1, p=0: math.sin((t * k + p) * 2 * math.pi)
work('serve', 110, 0, dict(r=[(0, -.16, .13, .36), (.12, -.38, .16, .34), (.2, -.36, .2, .3), (.34, -.06, .15, .42), (.44, -.1, .13, .4), (.56, -.12, .22, .52), (.68, -.12, .22, .52), (.8, -.18, .13, .36)], l=[(0, .16, .13, .36), (.3, .06, .14, .4), (.44, .08, .13, .42), (.7, .2, .13, .34)]), lambda t: (7 + 4 * max(0, sn(t, 1, -.35)), -14 * max(0, sn(t, 1.0, .08)), 13 - 14 * (.52 < t < .7) * math.sin((t - .52) / .18 * math.pi)), dict(r=IN('r'), l=IN('l')))
work('wipe', 80, 1, dict(r=[(k / 12, -.02 + .24 * math.sin(k / 12 * 2 * math.pi) - .04, .11, .4 + .09 * math.cos(k / 6 * 2 * math.pi)) for k in range(12)], l=[(0, .24, .12, .3), (.5, .26, .12, .31)]), lambda t: (17, 7 * sn(t), 10))
work('cook', 72, 2, dict(r=[(k / 12, -.1 + .08 * math.sin(k / 3 * 2 * math.pi), .2 + .02 * math.cos(k / 3 * 2 * math.pi), .39 + .07 * math.cos(k / 3 * 2 * math.pi)) for k in range(12)], l=[(0, .2, .17, .34), (.4, .19, .17, .34), (.55, .1, .22, .4), (.7, .2, .17, .34)]), lambda t: (9, 4 * sn(t), 18), dict(r=((.2, -.55, 1), (0, -.8, -.5)), l=IN('l')))
work('till', 90, 3, dict(r=[(0, -.02, .19, .42), (.06, -.05, .16, .43), (.12, .02, .19, .42), (.18, .04, .16, .44), (.24, -.02, .19, .42), (.3, -.07, .16, .43), (.4, -.1, .17, .4), (.55, -.2, .13, .34), (.7, -.2, .13, .34), (.85, -.05, .19, .4)], l=[(0, .2, .13, .34), (.6, .12, .16, .4), (.75, .2, .13, .34)]), lambda t: (6, 0, 15 - 16 * (.55 < t < .85) * math.sin((t - .55) / .3 * math.pi)))
work('phone', 90, 2, dict(r=[(0, -.08, .27, .27), (.3, -.08, .275, .275), (.5, -.075, .27, .27), (.8, -.085, .275, .265)], l=[(0, .01, .235, .27), (.1, .0, .245, .285), (.2, .015, .235, .275), (.5, .0, .245, .285), (.6, .01, .235, .27)]), lambda t: (3, 0, 25), dict(r=((.45, .5, .75), (.4, .5, -.8)), l=((-.6, .45, .6), (-.5, .4, -.8))))
work('fold', 100, 1, dict(r=[(0, -.24, .12, .4), (.18, -.05, .19, .38), (.3, -.05, .12, .4), (.42, -.22, .12, .46), (.6, -.12, .2, .36), (.72, -.14, .12, .42), (.88, -.25, .12, .4)], l=[(0, .24, .12, .4), (.18, .24, .12, .4), (.42, .22, .12, .46), (.6, .12, .2, .36), (.72, .14, .12, .42), (.88, .25, .12, .4)]), lambda t: (12, 3 * sn(t), 15))
# standing with something in the hand, eating it, waving, taking a photo; and arms that hang when nobody is doing anything
side = lambda s, t, k=.012: np.array([(1 if s == 'l' else -1) * (.2 + k * sn(t)), -.095, .045 + k * sn(t, 1, .25)])
HANG = lambda s: ((0, -1, .22), (-1 if s == 'l' else 1, 0, -.25))
def hang(X, n, both=1):
    for i in range(n):
        for s in 'lr' if both else 'l': reach(X, i, s, side(s, i / n), out=.7, wrist=HANG(s))
X, root = loop_(*body(0, 100)); hang(X, 100); [lean(X, i, 0, 0, 5 * sn(i / 100)) for i in range(100)]; add('stand', X, root, 0, 6)
def onehand(name, keys, move, wrist, n=100):
    X, root = loop_(*body(0, n))
    for i in range(n): lean(X, i, *move(i / n)); reach(X, i, 'l', side('l', i / n), out=.7, wrist=HANG('l')); reach(X, i, 'r', path(keys, n, i), wrist=wrist)
    add(name, X, root, 0, n * .05)
onehand('hold', [(0, -.12, .17, .3), (.5, -.12, .175, .305)], lambda t: (2, 0, 4 * sn(t)), IN('r'))
onehand('bite', [(0, -.12, .17, .3), (.2, -.12, .17, .3), (.38, -.045, .5, .19), (.55, -.045, .5, .19), (.75, -.12, .17, .3)], lambda t: (3, 0, 4 + 5 * (.36 < t < .58)), IN('r'), 60)
onehand('wave', [(0, -.3, .72, .12), (.25, -.18, .74, .14), (.5, -.3, .72, .12), (.75, -.18, .74, .14)], lambda t: (0, 0, -4), ((-.1, 1, .15), (0, 0, 1)), 24)
work('snap', 80, 1, dict(r=[(0, -.05, .5, .33), (.5, -.05, .505, .33)], l=[(0, .07, .5, .33), (.5, .07, .505, .33)]), lambda t: (2, 5 * sn(t), 2), dict(r=((.3, .9, .3), (.6, 0, -.8)), l=((-.3, .9, .3), (-.6, 0, -.8))))
for k, c in enumerate(wait[:3]): hang(c['X'], len(c['X']), k != 1)
def seated(name, n, src, hip, knee, spread, turn, y, hands=None, move=lambda t: (4, 0, 4), wrists=None):
    X, root = loop_(*body(src, n)); Z = lambda b: KEEP.index(b)
    for i in range(n):
        a = X[i, 0].copy(); fix = a.T # keep only the body's sway above the hips
        for b in ('spine05', 'spine03', 'spine01', 'neck01', 'head', 'clavicle.L', 'clavicle.R', 'upperarm01.L', 'upperarm01.R', 'lowerarm01.L', 'lowerarm01.R', 'wrist.L', 'wrist.R', 'finger3-1.L', 'finger3-1.R'): X[i, Z(b)] = fix @ X[i, Z(b)]
        X[i, 0] = rx(-6 * D); lean(X, i, *move(i / n))
        for s, S, sg in (('l', 'L', 1), ('r', 'R', -1)):
            th = ry(sg * spread * D) @ rx(-(hip - 90) * D) @ np.array([0, 0, 1.]); hg = ry(sg * spread * D) @ np.array([1., 0, 0]); hg = hg * math.cos(turn * D) + np.cross(th, hg) * math.sin(turn * D) * sg; q = knee * D; sh = th * math.cos(q) + np.cross(hg, th) * math.sin(q); ft = np.cross(sh, hg); ft = ft if ft @ np.array([0, 0, 1.]) > -.2 else -ft
            X[i, Z('upperleg01.' + S)] = turned(s + 'femur', th, hg); X[i, Z('lowerleg01.' + S)] = turned(s + 'tibia', sh, hg); fr = REST[s + 'foot']; X[i, Z('foot.' + S)] = frame_(np.array([sg * .12, -.02, 1.]) if knee < 110 else ft, hg) @ frame_(-fr[:, 1], fr[:, 0]).T
        for s in 'lr':
            if hands and hands.get(s): reach(X, i, s, path(hands[s], n, i), wrist=(wrists or {}).get(s, FL))
    root[:] = [0, y, 0]; add(name, X, root, 0, n * .06, 2)
rest_l = [(0, .15, -.02, .3), (.5, .15, -.015, .31)]; tab_l = [(0, .16, .15, .36), (.5, .15, .15, .37)]
seated('sit', 90, 3, 86, 84, 9, 0, 0, dict(l=rest_l, r=[(0, -.15, -.02, .3), (.35, -.14, -.015, .31), (.5, -.12, .15, .33), (.62, -.16, .17, .31), (.75, -.15, -.02, .3)]))
seated('eat', 100, 1, 86, 84, 9, 0, 0, dict(l=tab_l, r=[(0, -.1, .15, .4), (.1, -.08, .145, .41), (.24, -.05, .5, .23), (.32, -.05, .5, .23), (.45, -.12, .16, .38), (.6, -.08, .145, .41), (.72, -.05, .5, .23), (.78, -.05, .5, .23), (.9, -.14, .15, .37)]), lambda t: (9, 0, 9 + 6 * max(0, sn(t, 2, .3))), dict(r=IN('r')))
seated('chat', 110, 0, 86, 84, 9, 0, 0, dict(l=[(0, .16, .15, .34), (.3, .2, .24, .37), (.38, .15, .22, .39), (.5, .2, .25, .36), (.65, .16, .15, .34)], r=[(0, -.15, .15, .35), (.25, -.18, .25, .38), (.33, -.12, .22, .4), (.42, -.2, .26, .37), (.55, -.13, .2, .39), (.7, -.15, .15, .35)]), lambda t: (5 + 2 * sn(t, 2), 8 * sn(t), 2 + 4 * sn(t, 4)), dict(l=((-.2, .3, 1), (-1, .1, .2)), r=((.2, .3, 1), (1, .1, .2))))
seated('grass', 90, 1, 82, 132, 44, 46, 0, dict(l=[(0, .2, .02, .3), (.4, .19, .06, .31), (.5, .12, .16, .33), (.6, .19, .04, .31)], r=[(0, -.2, .02, .3), (.3, -.2, .03, .3), (.45, -.12, .17, .34), (.62, -.2, .02, .3)]), lambda t: (12, 6 * sn(t), 0))
seated('ride', 60, 0, 72, 78, 7, 0, 0, dict(l=[(0, .27, .24, .43), (.5, .27, .245, .43)], r=[(0, -.27, .24, .43), (.5, -.27, .245, .43)]), lambda t: (8, 3 * sn(t), 0))
# feelings and gestures
def act(name, n, src, r=None, l=None, move=lambda t: (0, 0, 0), wr=None, wl=None, up=lambda t: 0, sec=None):
    X, root = loop_(*body(src, n))
    for i in range(n):
        t = i / n; lean(X, i, *move(t))
        for S_, g in (('L', 1), ('R', -1)): j = KEEP.index('clavicle.' + S_); X[i, j] = X[i, j] @ rz(g * up(t) * D)
        for s, k, w in (('r', r, wr), ('l', l, wl)): reach(X, i, s, path(k, n, i) if k else side(s, t), out=.35 if k else .7, wrist=w if k else HANG(s))
    add(name, X, root, 0, sec or n * .05)
P_ = lambda *k: [(i / len(k), *p) for i, p in enumerate(k)]
act('namaste', 60, 0, P_((-.015, .35, .25), (-.015, .34, .25)), P_((.015, .35, .25), (.015, .34, .25)), lambda t: (5 + 3 * sn(t), 0, 10 + 4 * sn(t)), ((0, 1, .3), (1, 0, 0)), ((0, 1, .3), (-1, 0, 0)))
act('laugh', 60, 1, P_((-.06, .12, .2), (-.05, .14, .21), (-.06, .12, .2), (-.05, .14, .21)), None, lambda t: (2 + 7 * sn(t) + 2 * sn(t, 6), 5 * sn(t, 1, .3), -10 + 5 * sn(t, 6)), ((.9, .1, .3), (0, 0, -1)), up=lambda t: 5 + 5 * sn(t, 6))
act('shrug', 60, 0, P_((-.33, .20, .26), (-.36, .25, .27)), P_((.33, .20, .26), (.36, .25, .27)), lambda t: (2, 0, -3 + 5 * sn(t)), ((-.5, .1, 1), (0, 1, 0)), ((.5, .1, 1), (0, 1, 0)), lambda t: 6 + 6 * sn(t))
act('angry', 60, 2, P_((-.16, .36, .36), (-.1, .42, .47), (-.16, .37, .37), (-.12, .43, .48), (-.24, .34, .38), (-.1, .41, .46)), P_((.27, .2, .2), (.31, .24, .26), (.27, .2, .2)), lambda t: (8 + 3 * sn(t, 3), 8 * sn(t, 2), 3 + 3 * sn(t, 3)), ((.1, .5, 1), (1, 0, 0)), ((.3, .2, 1), (-1, .3, 0)), lambda t: 5)
act('scared', 50, 1, P_((-.17, .44, .33), (-.15, .47, .35), (-.17, .44, .33), (-.15, .47, .35)), P_((.17, .44, .33), (.15, .47, .35), (.17, .44, .33), (.15, .47, .35)), lambda t: (-9 + 1.5 * sn(t, 4), 0, 6), ((-.1, 1, .1), (0, 0, 1)), ((.1, 1, .1), (0, 0, 1)), lambda t: 11, 1.8)
act('sad', 90, 0, None, None, lambda t: (9, 4 * sn(t), 17 + 4 * sn(t, 1, .2)), up=lambda t: -5)
act('think', 90, 2, P_((-.035, .44, .19), (-.03, .45, .19)), P_((-.06, .2, .22), (-.06, .205, .22)), lambda t: (2, 6 * sn(t), 3 + 4 * sn(t, 2)), ((.35, .8, -.3), (.3, .2, -1)), ((-1, .1, .2), (0, 0, -1)))
act('cross', 90, 0, P_((.11, .24, .19), (.11, .245, .195)), P_((-.11, .21, .22), (-.11, .215, .225)), lambda t: (0, 4 * sn(t), 2 + 3 * sn(t, 2)), ((1, .15, .1), (0, 0, -1)), ((-1, .15, .1), (0, 0, -1)))
act('point', 70, 0, P_((-.42, .42, .34), (-.44, .44, .36), (-.38, .41, .4)), None, lambda t: (2, -14 + 5 * sn(t), 0), ((-.75, .15, .65), (0, -1, .1)))
act('clap', 36, 1, P_((-.1, .3, .3), (-.02, .33, .31), (-.1, .3, .3), (-.02, .33, .31)), P_((.1, .3, .3), (.02, .33, .31), (.1, .3, .3), (.02, .33, .31)), lambda t: (2, 0, -3), ((.3, .7, .7), (1, 0, 0)), ((-.3, .7, .7), (-1, 0, 0)), sec=1.1)
act('give', 60, 0, P_((-.08, .2, .43), (-.08, .21, .45)), None, lambda t: (7, 0, 5), ((.1, .1, 1), (0, 1, 0)))
raw = np.concatenate([Q(c['X']) for c in CL]).astype(float); raw *= np.where(raw[..., :1] < 0, -1, 1)
pos = np.concatenate([c['root'] for c in CL]); at = 0; clips = []
for c in CL: n = len(c['X']); clips.append(dict(kind=c['kind'], at=at, n=n, step=c['step'], sec=c['sec'], ground=c['ground'])); at += n
json.dump(dict(bones=KEEP, dir=DIR, clips=clips, frames=at, q=base64.b64encode(np.round(raw * 32767).astype('<i2').tobytes()).decode(), root=base64.b64encode(pos.astype('<f4').tobytes()).decode()), open(OUT, 'w')); print('frames', at, 'KB', len(open(OUT).read()) // 1024)
print({k: d for k, d in zip(KEEP, DIR) if d})

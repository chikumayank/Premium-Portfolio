"""leaves.py <Poly Haven models dir> <work dir>: picks twig clusters out of the scanned trees (for the page in tools/leaves.html
to photograph) and spreads card positions through each crown. Cards are written to <work dir>/cards.json."""
import sys, json, numpy as np
from PIL import Image
M, W = sys.argv[1:3]; out = []; rng = np.random.default_rng(4)
for n, (m, mat, rad, cards) in enumerate((('tree_small_02', 'leaves', .42, 230), ('island_tree_01', 'leaves', .5, 260), ('island_tree_02', 'leaves', .45, 230))):
    g = json.load(open(f'{M}/{m}/{m}.gltf')); b = np.memmap(f'{M}/{m}/{m}.bin', 'u1', 'r'); mi = next(i for i, x in enumerate(g['materials']) if mat in x['name']); p = next(p for q in g['meshes'] for p in q['primitives'] if p['material'] == mi)
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = np.dtype(t).itemsize * c * a['count']; return np.frombuffer(b[o:o + s].tobytes(), t).reshape(-1, c)
    P, U, I = acc(p['attributes']['POSITION']), acc(p['attributes']['TEXCOORD_0']), acc(p['indices']).reshape(-1, 3); C = P[I].mean(1)
    # card centres: farthest-point spread over the leaves
    q = C[rng.choice(len(C), 6000, False)]; pick = [0]; d = np.linalg.norm(q - q[0], axis=1)
    while len(pick) < cards: i = int(d.argmax()); pick.append(i); d = np.minimum(d, np.linalg.norm(q - q[i], axis=1))
    # four dense clusters, seen from the side
    cen = q[pick]; dens = np.array([(np.linalg.norm(q - c, axis=1) < rad).sum() for c in cen]); best = []
    for i in np.argsort(-dens):
        if all(np.linalg.norm(cen[i] - cen[j]) > rad * 1.5 for j in best): best.append(i)
        if len(best) == 4: break
    for t, j in enumerate(best):
        dd = np.linalg.norm((C - cen[j]) * [1, 1, 1.0], axis=1); k = I[dd < rad * (.88 + .07 * np.sin(np.arctan2(C[:, 1] - cen[j][1], C[:, 0] - cen[j][0]) * 3 + t * 2) + .06 * np.sin(np.arctan2(C[:, 1] - cen[j][1], C[:, 0] - cen[j][0]) * 7 + t))]; print(m, t, len(k), dens[j]); np.concatenate([(P[k.ravel()] - cen[j]) / rad, U[k.ravel()]], 1).astype('<f4').tofile(f'{W}/leaf{n}_{t}.bin')
    out.append(dict(size=round(rad * 2, 3), mid=[round(float(x), 3) for x in C.mean(0)], at=[[round(float(x), 3) for x in c] for c in cen]))
    dif = Image.open(f'{M}/{m}/textures/{m}_leaves_diff_1k.jpg').convert('RGB'); al = Image.open(f'{M}/{m}/alpha.jpg').convert('L').resize(dif.size); dif.putalpha(al); dif.save(f'{W}/leaf{n}.png')
json.dump(out, open(f'{W}/cards.json', 'w'), separators=(',', ':'))

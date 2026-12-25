"""textures.py <Poly Haven dir> <leaf work dir> <out dir>: surface photos levelled to a light neutral mean (so the tints
in the code still decide the colour), sky photos cut at the horizon, and leaf sheets."""
import sys, json, shutil, numpy as np
from PIL import Image, ImageFilter
S, L, O = sys.argv[1:4]
def level(a, keep, flat=.6, mean=.80):
    """keep: how much of the photo's own colour stays; flat: how far broad blotches are evened out so repeats do not show"""
    big = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((8, 8), Image.BOX).resize((1024, 1024), Image.BICUBIC)).astype(float); m = a.mean((0, 1)); a = a * (1 + (m / np.maximum(big, 8) - 1) * flat); g = a.mean(2, keepdims=True); a = g + (a - g) * keep; a = a / a.mean((0, 1)) if keep < .5 else a / a.mean(); return np.clip(a * mean * 255, 0, 255)
for n, t, keep, nr, q in (('plaster', 'painted_plaster_wall', .3, 512, 80), ('road', 'asphalt_05', .2, 512, 78), ('paving', 'concrete_pavement_02', .3, 512, 80), ('grass', 'sparse_grass', .4, 512, 78), ('stone', 'red_plaster_weathered', .5, 512, 78), ('marble', 'marble_01', .5, 0, 80), ('terrazzo', 'terrazzo_tiles', .15, 0, 80), ('wood', 'wood_floor', .6, 0, 78), ('shutter', 'painted_metal_shutter', .2, 512, 78)):
    a = np.asarray(Image.open(f'{S}/t/{t}/diff.jpg').convert('RGB').resize((1024, 1024), 1)).astype(float)

    a = level(a, keep, .8 if n in ('road', 'grass', 'plaster') else .3, {'grass': .74, 'road': .72, 'plaster': .93, 'paving': .9}.get(n, .82)); Image.fromarray(a.astype(np.uint8)).resize((1024, 1024) if n in ('plaster', 'road', 'paving', 'grass') else (512, 512), 1).save(f'{O}/t_{n}.webp', quality=q, method=6)
    if nr: Image.open(f'{S}/t/{t}/nor.jpg').convert('RGB').resize((nr, nr), 1).save(f'{O}/n_{n}.webp', quality=82, method=6)
for n, f, cut in (('day', 'kloofendal_48d_partly_cloudy_puresky', 540), ('dusk', 'qwantani_sunset_puresky', 540)): Image.open(f'{S}/h/{f}.png').convert('RGB').crop((0, 0, 2048, cut)).save(f'{O}/sky_{n}.webp', quality=84, method=6)
for i in range(3):
    a = np.asarray(Image.open(f'{L}/sheet{i}.png')).astype(float); w = a[..., 3:] / 255; m = (a[..., :3] * w).sum((0, 1)) / w.sum(); im = Image.fromarray(np.concatenate([a[..., :3] * w + m * (1 - w), a[..., 3:]], 2).astype(np.uint8), 'RGBA'); print(i, m.astype(int), round(w.mean(), 2)); im.resize((1024, 1024)).save(f'{O}/leaves{i}.webp', quality=78, method=6, exact=True)
shutil.copy(f'{L}/cards.json', f'{O}/cards.json')

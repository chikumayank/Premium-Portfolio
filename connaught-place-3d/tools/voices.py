"""Records every line of talk.js and sound.js with Kokoro-82M (Apache-2.0, hexgrad; Hindi voices hf_alpha, hf_beta, hm_omega, hm_psi).
First: node -e "import('./talk.js').then(t=>console.log(JSON.stringify([...t.lines(),...t.cries()])))" > lines.json
Usage: voices.py <folder with kokoro.onnx, config.json, voices/> <lines.json> <work dir> <out dir> [part of n, e.g. 0/3 | pack]
Needs onnxruntime, phonemizer-fork, espeakng-loader and ffmpeg."""
import sys, os, json, re, hashlib, base64, subprocess
import numpy as np
K, LINES, W, OUT, PART = (sys.argv[1:] + ['0/1'])[:5]; L = json.load(open(LINES)); os.makedirs(W, exist_ok=True)
MAN = ['hm_omega:1', 'hm_omega:.7+hm_psi:.3', 'hm_omega:.78+am_fenrir:.22', 'hm_omega:.78+am_michael:.22']; FEM = ['hf_alpha:1', 'hf_beta:1', 'hf_alpha:.5+hf_beta:.5', 'hf_beta:.8+af_heart:.2']
PACE = dict(angry=1.1, sad=.88, scared=1.14, laugh=1.06, happy=1.04, worry=.98); num = lambda s: int(hashlib.md5(s.encode()).hexdigest(), 16)
def who(sex, by): return 'hm_psi:1' if sex == 'p' else (MAN[0] if by == 'uncle' else MAN[num(by) % 4]) if sex == 'm' else 'hf_alpha:1' if by == 'metro' else FEM[num(by) % 4]
name = lambda q: hashlib.md5((q[1] + q[0]).encode()).hexdigest()[:12]
if PART == 'pack':
    os.makedirs(OUT, exist_ok=True); packs = {}
    for q in L: packs.setdefault('player' if q[1] == 'p' else 'men' if q[1] == 'm' else 'women', []).append(q)
    for k, Q in packs.items():
        at = 0; idx = {}; B = []
        for q in Q: d = open(f'{W}/{name(q)}.mp3', 'rb').read(); d += bytes(-len(d) % 3); idx[q[0]] = [at, len(d)]; at += len(d); B.append(d)
        json.dump(dict(at=idx, data=base64.b64encode(b''.join(B)).decode()), open(f'{OUT}/{k}.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(k, len(Q), 'KB', os.path.getsize(f'{OUT}/{k}.json') >> 10)
    sys.exit()
import onnxruntime as ort, espeakng_loader
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
V = json.load(open(f'{K}/config.json'))['vocab']; o = ort.SessionOptions(); o.intra_op_num_threads = 1; net = ort.InferenceSession(f'{K}/kokoro.onnx', o, providers=['CPUExecutionProvider'])
G = EspeakBackend('hi', preserve_punctuation=True, with_stress=True, tie='^', language_switch='remove-flags')
def sounds(t):
    p = G.phonemize([t.replace('।', '.')])[0].strip()
    for a, b in [('a^ɪ', 'I'), ('a^ʊ', 'W'), ('d^z', 'ʣ'), ('d^ʒ', 'ʤ'), ('e^ɪ', 'A'), ('o^ʊ', 'O'), ('ə^ʊ', 'Q'), ('s^s', 'S'), ('t^s', 'ʦ'), ('t^ʃ', 'ʧ'), ('ɔ^ɪ', 'Y'), ('^', ''), ('g', 'ɡ')]: p = p.replace(a, b)
    return ''.join(c for c in p if c in V)
def say(t, mix, pace):
    ids = [0] + [V[c] for c in sounds(t)][:508] + [0]; v = sum(float(w) * np.fromfile(f'{K}/voices/{n}.bin', '<f4').reshape(-1, 1, 256)[len(ids) - 2] for n, w in (q.split(':') for q in mix.split('+')))
    a = net.run(None, dict(input_ids=np.array([ids], np.int64), style=v.astype(np.float32), speed=np.array([pace], np.float32)))[0].reshape(-1)
    i = np.where(np.abs(a) > .01)[0]; a = a[max(0, i[0] - 360):i[-1] + 1600]; r = np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)); a = np.tanh(a * .17 / r * 1.1) / 1.1; a[-600:] *= np.linspace(1, 0, 600); return a
a, n = map(int, PART.split('/'))
for i, q in enumerate(L):
    f = f'{W}/{name(q)}.mp3'
    if i % n != a or os.path.exists(f): continue
    w = say(q[0], who(q[1], q[2]), PACE.get(q[3], 1.)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-b:a', '32k', f], input=w.astype('<f4').tobytes(), check=True)
print('done', PART)

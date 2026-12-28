"""python3 sound.py مجلد_العمل سطر1.wav … سطر7.wav : توقيت الكلمات، ومزج التعليق مع أصوات الطبيعة (بلا موسيقى)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt, fftconvolve
from faster_whisper import WhisperModel
V, files = sys.argv[1], sys.argv[2:9]; R = 48000; rng = np.random.default_rng(5)
N = [5, 6, 8, 8, 9, 9, 6]; GAP = [.22, .22, .25, .25, .25, .25, .25]; DUR = 30.0
m = WhisperModel(os.environ.get('WM', 'wm'), device='cpu', compute_type='int8', cpu_threads=4)
band = lambda x, a, b: sosfilt(butter(2, [a, b], 'band', fs=R, output='sos'), x)
t, cues, W, parts = 0, [], [], []
for f, n, g in zip(files, N, GAP):
    y, _ = librosa.load(f, sr=R); iv = librosa.effects.split(y, top_db=38); keep = [y[max(0, iv[0][0] - 960):iv[0][1]]]  # تُقصّر الوقفات الداخلية ليبقى الإيقاع مشدودا
    for (p0, p1), (q0, q1) in zip(iv, iv[1:]):
        gap = y[p1:q0]; mx = int(.17 * R)
        if len(gap) > mx: h = mx // 2; r = np.linspace(0, 1, h); gap = np.concatenate([gap[:h] * (1 - r), gap[-h:] * r])
        keep += [gap, y[q0:q1]]
    y = np.concatenate(keep + [y[iv[-1][1]:iv[-1][1] + 2400]])
    b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', 'atempo=1.06', '-f', 'f32le', '-'], input=y.astype('f4').tobytes(), capture_output=True, check=True).stdout; y = np.frombuffer(b, 'f4').astype(float)
    fl = np.ones(len(y)); k = 480; fl[:k] = np.linspace(0, 1, k); fl[-k:] = np.linspace(1, 0, k); y = y * fl
    s, _ = m.transcribe(librosa.resample(y, orig_sr=R, target_sr=16000), language='ar', beam_size=3, word_timestamps=True)
    ws = [q for x in s for w in x.words for q in ([w.start, (w.start + w.end) / 2] if w.word.strip().startswith('وإنق') else [w.start])]; print(os.path.basename(f), len(ws), 'كلمة، المتوقع', n)
    if len(ws) != n: ws = list(np.linspace(0, len(y) / R * .92, n, endpoint=False))
    t += g; cues.append([round(t, 2), round(t + len(y) / R, 2)]); W.append([round(t + w, 2) for w in ws]); parts.append((t, y)); t += len(y) / R
dur = DUR; L = int(dur * R); vo = np.zeros(L); fx = np.zeros(L); T = np.arange(L) / R
print('نهاية الكلام', cues[-1][1])
for a, y in parts: vo[int(a * R):int(a * R) + len(y)] += y
c = [x[0] for x in cues]
# مواضع الضربات: [الزمن، القوة]، والقوة 1 فأكثر معها شرر
HIT = sorted([[W[0][0], .8], [W[0][2], .9], [W[0][4], .8], [W[1][0], .9], [W[1][2], .9], [W[1][3], 1], [W[1][4], 1.2], [W[2][0], .9], [W[2][3], .9], [W[2][5], .9], [W[3][3], 1.3],
  [W[3][5], .6], [W[3][6], .7], [W[4][2], 1.2], [W[4][6], .9], [W[5][0], 1.3], [W[5][6], 1], [W[5][8], .7], [W[6][0], 1], [W[6][3], .8], [W[6][5], 1.6]])
CUT = [c[1], W[1][4], c[2], W[2][3], W[2][5], c[3], c[4], W[4][3], c[5], c[6]]
dt = [round(float(x), 2) for x in np.linspace(c[5] + .35, W[5][8] + .1, 7)]
def put(x, a, g):
    i = int(a * R); 
    if 0 <= i < L: x = x[:L - i]; fx[i:i + len(x)] += x * g
env = lambda n, a, d: np.minimum(np.arange(n) / R / a, 1) * np.exp(-np.maximum(np.arange(n) / R - a, 0) / d)
ramp = lambda a, b: np.clip((T - a) / (b - a), 0, 1)
nz = lambda s: rng.normal(0, 1, int(s * R))
# دقات ساعة تقود الإيقاع، وهواء خفيف
fx += band(rng.normal(0, 1, L), 120, 700) * .008 * ramp(0, .3)
def tick(a, f, g):
    n = int(.05 * R); u = np.arange(n) / R; put((np.sin(2 * np.pi * f * u) + .6 * np.sin(2 * np.pi * f * 2.76 * u)) * env(n, .0006, .007) + band(nz(.05)[:n], 2500, 8000) * env(n, .0005, .004) * .8, a, g)
a = 0; q = 0
while a < dur - 1.2:
    tick(a, 2100 if q % 2 else 1600, (.10 if a < c[2] else .055) * (1.5 if q % 4 == 0 else 1)); a += .25; q += 1
def whoosh(a, g=.09, s=1.0):
    n = int(s * R); u = np.arange(n) / n; x = nz(s)[:n]; lo, hi = band(x, 200, 900), band(x, 900, 3200); put((lo * (1 - u) + hi * u) * np.sin(np.pi * u ** .8) ** 2, a - s * .55, g)
def drop(a, f=900, g=.10):
    n = int(.16 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(f * (1 + u * 9)) / R) * env(n, .004, .03), a, g)
def thud(a, g=.35):
    n = int(.4 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-u * 30)) / R) * env(n, .004, .08) + band(nz(.4)[:n], 200, 900) * env(n, .003, .03) * .3, a, g)
def rustle(a, g=.05): 
    n = int(.45 * R); put(band(nz(.45)[:n], 1800, 6500) * env(n, .05, .11) * (1 + .7 * np.sin(np.arange(n) / R * 2 * np.pi * 23)), a, g)
def hit(a, g):
    n = int(.9 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(46 + 95 * np.exp(-u * 22)) / R) * env(n, .003, .2) + band(nz(.9)[:n], 150, 1800) * env(n, .002, .05) * .5, a, g)
def riser(a, s=.7, g=.05):
    n = int(s * R); u = np.arange(n) / n; x = nz(s)[:n]; put((band(x, 500, 1500) * (1 - u) + band(x, 2000, 7000) * u) * u ** 2.5, a - s, g)
for x in CUT: whoosh(x - .02, .13, .6)
for a, g in HIT: hit(a - .03, .3 * g)
for x in (c[1], c[3], W[4][2], c[5], c[6], W[6][5]): riser(x - .04)
for i in range(10): drop(W[3][3] + i * .05, 700 + i * 45, .05)
for i in range(6): whoosh(W[4][3] + .1 + i * min(.36, (c[5] - .25 - W[4][3]) / 6.6), .06, .3)
for i, x in enumerate(dt): rustle(x, .06); drop(x, 620 + i * 60, .07)
drop(W[1][5] + .05, 900, .14)
# صوت المعلق: دفء خفيف وصدى قصير
v = sosfilt(butter(2, 75, 'high', fs=R, output='sos'), vo); v = v + band(v, 140, 320) * .18 + band(v, 2500, 5500) * .12
ir = rng.normal(0, 1, int(.5 * R)) * np.exp(-np.arange(int(.5 * R)) / R / .11); ir = band(ir, 300, 5000); ir /= np.sqrt((ir ** 2).sum())
v = v / np.abs(v).max() * .8; v = v + fftconvolve(v, ir)[:L] * .07
e = np.sqrt(sosfilt(butter(1, 4, fs=R, output='sos'), v ** 2).clip(0)); duck = 1 - .55 * np.clip(e / .08, 0, 1)
mix = v + fx * .8 * duck; mix *= 1 - ramp(dur - .9, dur); sf.write(V + '/mix.wav', mix / max(1, np.abs(mix).max() / .97), R)
print('نسبة الصوت إلى الخلفية dB', round(20 * np.log10(np.sqrt((v[e > .03] ** 2).mean()) / np.sqrt((((fx * .8 * duck)[e > .03]) ** 2).mean())), 1))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V + '/mix.wav', '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', V + '/audio.wav'], check=True)
open(V + '/data.js', 'w').write('const DATA=' + json.dumps(dict(cues=cues, w=W, hit=HIT, dt=dt, dur=dur, goal=json.load(open(V + '/goal.json')), svg=json.load(open(V + '/svg.json'))), ensure_ascii=False))
print('نهاية الكلام', cues[-1][1], 'من', dur)

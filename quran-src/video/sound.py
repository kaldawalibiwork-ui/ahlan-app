"""python3 sound.py مجلد_العمل سطر1.wav … سطر7.wav : توقيت الكلمات، ومزج التعليق مع أصوات الطبيعة (بلا موسيقى)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt, fftconvolve
from faster_whisper import WhisperModel
V, files = sys.argv[1], sys.argv[2:9]; R = 48000; rng = np.random.default_rng(5)
N = [4, 11, 9, 8, 7, 9, 2]; GAP = [.25, .28, .28, .28, .28, .30, .28]; DUR = 30.0
m = WhisperModel(os.environ.get('WM', 'wm'), device='cpu', compute_type='int8', cpu_threads=4)
band = lambda x, a, b: sosfilt(butter(2, [a, b], 'band', fs=R, output='sos'), x)
t, cues, W, parts = 0, [], [], []
for f, n, g in zip(files, N, GAP):
    y, _ = librosa.load(f, sr=R); iv = librosa.effects.split(y, top_db=38); keep = [y[max(0, iv[0][0] - 960):iv[0][1]]]  # تُقصّر الوقفات الداخلية ليبقى الإيقاع مشدودا
    for (p0, p1), (q0, q1) in zip(iv, iv[1:]):
        gap = y[p1:q0]; mx = int(.24 * R)
        if len(gap) > mx: h = int(.16 * R); r = np.linspace(0, 1, 1920); x = gap[:h].copy(); x[-1920:] *= 1 - r; z = gap[-(mx - h):].copy(); z[:1920] *= r; gap = np.concatenate([x, z])   # يبقى ذيل الحرف الأخير كاملا، كميم "وداوم"
        keep += [gap, y[q0:q1]]
    y = np.concatenate(keep + [y[iv[-1][1]:iv[-1][1] + 5280]])
    fl = np.ones(len(y)); k = 480; fl[:k] = np.linspace(0, 1, k); fl[-k:] = np.linspace(1, 0, k); y = y * fl
    s, _ = m.transcribe(librosa.resample(y, orig_sr=R, target_sr=16000), language='ar', beam_size=3, word_timestamps=True)
    ws = [q for x in s for w in x.words for q in ([w.start, (w.start + w.end) / 2] if w.word.strip().startswith('وإنق') else [w.start])]; print(os.path.basename(f), len(ws), 'كلمة، المتوقع', n)
    if len(ws) != n: ws = list(np.linspace(0, len(y) / R * .92, n, endpoint=False))
    t += g; cues.append([round(t, 2), round(t + len(y) / R - .06, 2)]); W.append([round(t + w, 2) for w in ws]); parts.append((t, y)); t += len(y) / R
dur = DUR; L = int(dur * R); vo = np.zeros(L); fx = np.zeros(L); T = np.arange(L) / R
print('نهاية الكلام', cues[-1][1])
for a, y in parts: vo[int(a * R):int(a * R) + len(y)] += y
c = [x[0] for x in cues]
CUT = [x - .12 for x in c[1:6]]                       # منتصف حركة الكاميرا بين المشاهد
dt = [round(float(x), 2) for x in np.linspace(c[5] + .45, W[5][8], 7)]   # زرعة لكل يوم
def put(x, a, g):
    i = int(a * R); 
    if 0 <= i < L: x = x[:L - i]; fx[i:i + len(x)] += x * g
env = lambda n, a, d: np.minimum(np.arange(n) / R / a, 1) * np.exp(-np.maximum(np.arange(n) / R - a, 0) / d)
ramp = lambda a, b: np.clip((T - a) / (b - a), 0, 1)
nz = lambda s: rng.normal(0, 1, int(s * R))
# هواء خفيف، وصراصير ليل ثم عصافير، ودقات ساعة في مشهد الوقت فقط
cr = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 17 * T) > .1) * (np.sin(2 * np.pi * .9 * T) > -.2); fx += band(cr, 3500, 5200) * .006 * ramp(0, .5) * (1 - ramp(CUT[0] - .4, CUT[0] + .5))
b = CUT[1]
while b < dur - 1:
    f0 = rng.uniform(2600, 4200)
    for j in range(rng.integers(2, 5)):
        n = int(R * rng.uniform(.06, .12)); u = np.arange(n) / n; ph = 2 * np.pi * np.cumsum(f0 * (1 + .22 * np.sin(np.pi * u * rng.uniform(1, 2.5)))) / R
        put(np.sin(ph) * np.sin(np.pi * u) ** 2, b + j * .15, rng.uniform(.006, .012))
    b += rng.uniform(1.3, 2.8)
fx += band(rng.normal(0, 1, L), 120, 700) * .008 * ramp(0, .3)
def tick(a, f, g):
    n = int(.05 * R); u = np.arange(n) / R; put((np.sin(2 * np.pi * f * u) + .6 * np.sin(2 * np.pi * f * 2.76 * u)) * env(n, .0006, .007) + band(nz(.05)[:n], 2500, 8000) * env(n, .0005, .004) * .8, a, g)
a = 0; q = 0
while a < dur - 1.2:
    tick(a, 2100 if q % 2 else 1600, (.05 if c[1] - .2 < a < CUT[1] else 0) * (1.4 if q % 4 == 0 else 1)); a += .25; q += 1
def whoosh(a, g=.09, s=1.0):
    n = int(s * R); u = np.arange(n) / n; x = nz(s)[:n]; lo, hi = band(x, 200, 900), band(x, 900, 3200); put((lo * (1 - u) + hi * u) * np.sin(np.pi * u ** .8) ** 2, a - s * .55, g)
def drop(a, f=900, g=.10):
    n = int(.16 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(f * (1 + u * 9)) / R) * env(n, .004, .03), a, g)
def thud(a, g=.35):
    n = int(.4 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-u * 30)) / R) * env(n, .004, .08) + band(nz(.4)[:n], 200, 900) * env(n, .003, .03) * .3, a, g)
def rustle(a, g=.05): 
    n = int(.45 * R); put(band(nz(.45)[:n], 1800, 6500) * env(n, .05, .11) * (1 + .7 * np.sin(np.arange(n) / R * 2 * np.pi * 23)), a, g)
def tok(a, g):
    n = int(.12 * R); u = np.arange(n) / R; put((np.sin(2 * np.pi * 780 * u) * env(n, .001, .018) + np.sin(2 * np.pi * 390 * u) * env(n, .001, .035)), a, g)
def flip(a, g):                                       # حفيف صفحة
    n = int(.2 * R); u = np.arange(n) / n; put(band(nz(.2)[:n], 900, 7000) * np.sin(np.pi * u ** .6) ** 2 * (1 + .5 * np.sin(u * 60)), a, g)
stop = W[0][2] + .1
for i in range(13): flip(max(0, stop * (1 - (1 - i / 12) ** .8) - .3), .05)
for x in CUT: whoosh(x + .05, .11, .8)
for x in (W[1][5], W[1][8], W[1][10]): tok(x, .16)
C3 = W[2][6] - .16
for x in [W[2][3]] + [C3 + .3 + i * max(.3, (CUT[2] - .42 - C3 - .3) / 4) for i in range(4)]: tok(x, .14)
for x in (W[2][4] - .1, W[2][6] - .1): whoosh(x, .05, .4)
for i in range(10): drop(W[3][3] + i * .045, 720 + i * 40, .035)
for i in range(4): whoosh(W[4][3] + .2 + i * .5, .05, .5)
for i, x in enumerate(dt): rustle(x, .05); drop(x, 640 + i * 45, .05)
whoosh(c[6] - .1, .07, .6); tok(c[6] + .2, .16)
# صوت المعلق: دفء خفيف وصدى قصير
v = sosfilt(butter(2, 75, 'high', fs=R, output='sos'), vo); v = v + band(v, 140, 320) * .18 + band(v, 2500, 5500) * .12
ir = rng.normal(0, 1, int(.5 * R)) * np.exp(-np.arange(int(.5 * R)) / R / .11); ir = band(ir, 300, 5000); ir /= np.sqrt((ir ** 2).sum())
v = v / np.abs(v).max() * .8; v = v + fftconvolve(v, ir)[:L] * .07
e = np.sqrt(sosfilt(butter(1, 4, fs=R, output='sos'), v ** 2).clip(0)); duck = 1 - .55 * np.clip(e / .08, 0, 1)
mix = v + fx * 1.9 * duck; mix *= 1 - ramp(dur - .9, dur); sf.write(V + '/mix.wav', mix / max(1, np.abs(mix).max() / .97), R)
print('نسبة الصوت إلى الخلفية dB', round(20 * np.log10(np.sqrt((v[e > .03] ** 2).mean()) / np.sqrt((((fx * 1.9 * duck)[e > .03]) ** 2).mean())), 1))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V + '/mix.wav', '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', V + '/audio.wav'], check=True)
open(V + '/data.js', 'w').write('const DATA=' + json.dumps(dict(cues=cues, w=W, dt=dt, dur=dur, pt=json.load(open(V + '/pt.json')), svg=json.load(open(V + '/svg.json'))), ensure_ascii=False))
print('نهاية الكلام', cues[-1][1], 'من', dur)

"""python3 sound.py مجلد_العمل سطر1.wav … سطر9.wav : توقيت الكلمات، ومزج التعليق مع أصوات الطبيعة (بلا موسيقى)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt, fftconvolve
from faster_whisper import WhisperModel
V, files = sys.argv[1], sys.argv[2:11]; R = 48000; rng = np.random.default_rng(5)
N = [5, 9, 9, 6, 6, 6, 9, 9, 2]; GAP = [.25, .4, .3, .3, .08, .08, .34, .36, .3]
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
X, XW = cues.pop(6), W.pop(6); DUR = float(np.ceil((t + 1.5) * 2) / 2)   # مشهد الإعدادات
dur = DUR; L = int(dur * R); vo = np.zeros(L); fx = np.zeros(L); T = np.arange(L) / R
for a, y in parts: vo[int(a * R):int(a * R) + len(y)] += y
st = [W[3][0], W[3][2], W[3][4], W[4][0], W[5][1], W[5][4]]   # تتلو، تفهم، النزول، التدبر، الحفظ، العمل
dt = [round(float(x), 2) for x in np.linspace(cues[6][0] + .3, W[6][8], 7)]   # زرعة لكل يوم
print('نهاية الكلام', cues[-1][1])

def put(x, a, g):
    i = int(a * R); 
    if 0 <= i < L: x = x[:L - i]; fx[i:i + len(x)] += x * g
env = lambda n, a, d: np.minimum(np.arange(n) / R / a, 1) * np.exp(-np.maximum(np.arange(n) / R - a, 0) / d)
ramp = lambda a, b: np.clip((T - a) / (b - a), 0, 1)
nz = lambda s: rng.normal(0, 1, int(s * R))
# هواء خفيف طوال الفيلم، وصراصير ليل في المشهد الأول، ثم عصافير من الفجر
fx += band(rng.normal(0, 1, L), 120, 700) * (.010 + .005 * np.sin(T * .9)) * ramp(0, 1)
cr = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 17 * T) > .1) * (np.sin(2 * np.pi * .9 * T) > -.2); fx += band(cr, 3500, 5200) * .006 * ramp(0, .8) * (1 - ramp(cues[1][0] - .9, cues[1][0] + .4))
b = cues[1][0]
while b < dur - 1:
    f0 = rng.uniform(2600, 4200)
    for j in range(rng.integers(2, 5)):
        n = int(R * rng.uniform(.06, .12)); u = np.arange(n) / n; ph = 2 * np.pi * np.cumsum(f0 * (1 + .22 * np.sin(np.pi * u * rng.uniform(1, 2.5)))) / R
        put(np.sin(ph) * np.sin(np.pi * u) ** 2, b + j * .15, rng.uniform(.006, .013))
    b += rng.uniform(1.1, 2.6)
def whoosh(a, g=.09, s=1.0):
    n = int(s * R); u = np.arange(n) / n; x = nz(s)[:n]; lo, hi = band(x, 200, 900), band(x, 900, 3200); put((lo * (1 - u) + hi * u) * np.sin(np.pi * u ** .8) ** 2, a - s * .55, g)
def drop(a, f=900, g=.10):
    n = int(.16 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(f * (1 + u * 9)) / R) * env(n, .004, .03), a, g)
def thud(a, g=.35):
    n = int(.4 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-u * 30)) / R) * env(n, .004, .08) + band(nz(.4)[:n], 200, 900) * env(n, .003, .03) * .3, a, g)
def rustle(a, g=.05): 
    n = int(.45 * R); put(band(nz(.45)[:n], 1800, 6500) * env(n, .05, .11) * (1 + .7 * np.sin(np.arange(n) / R * 2 * np.pi * 23)), a, g)
for c in (cues[1][0] - .1, cues[2][0] - .15, cues[3][0] - .1, cues[6][0], cues[7][0]): whoosh(c)
for i in range(10): drop(W[1][3] + i * .085, 700 + (i % 3) * 90, .035)
thud(cues[3][0] - .24)
for i, s in enumerate(st): rustle(s - .1); whoosh(s, .035, .5)
for i in range(4): drop(st[1] + .1 + i * .13, 800 + 130 * (i % 3), .09)
for i in range(7): rustle(dt[i], .045)
drop(cues[7][0] + .2, 600, .08)
def tok(a, g):
    n = int(.12 * R); u = np.arange(n) / R; put(np.sin(2 * np.pi * 780 * u) * env(n, .001, .018) + np.sin(2 * np.pi * 390 * u) * env(n, .001, .035), a, g)
for x in (W[2][6] - .1, W[2][7] + .05, W[2][8] + .12): tok(x, .10)          # تغيير الوقت
for x in [st[1] + .12, st[5] + .1, cues[7][0] + 1.05] + [cues[5][0] + .12 + i * .4 for i in range(1, 4)]: tok(x, .08)
for x in [XW[2] + i * .28 for i in range(4)] + [XW[4] + .1 + i * .4 for i in range(3)]: tok(x, .06)
whoosh(X[0] - .1)
for x in (XW[6] + .1, XW[7] - .1, XW[8] + .1): whoosh(x, .07, .6)
for i in range(12): put(band(nz(.2), 900, 7000) * np.sin(np.pi * np.linspace(0, 1, int(.2 * R)) ** .6) ** 2, max(0, (W[0][3] + .1) * (1 - (1 - i / 11) ** .8) - .35), .035)   # تقليب الصفحات
for i in range(3): whoosh(st[3] + (st[4] - st[3]) * (0, .36, .68)[i], .045, .5)
# صوت المعلق: دفء خفيف وصدى قصير
v = sosfilt(butter(2, 75, 'high', fs=R, output='sos'), vo); v = v + band(v, 140, 320) * .18 + band(v, 2500, 5500) * .12
ir = rng.normal(0, 1, int(.5 * R)) * np.exp(-np.arange(int(.5 * R)) / R / .11); ir = band(ir, 300, 5000); ir /= np.sqrt((ir ** 2).sum())
v = v / np.abs(v).max() * .8; v = v + fftconvolve(v, ir)[:L] * .07
e = np.sqrt(sosfilt(butter(1, 4, fs=R, output='sos'), v ** 2).clip(0)); duck = 1 - .45 * np.clip(e / .08, 0, 1)
mix = v + fx * 1.6 * duck; mix *= 1 - ramp(dur - .9, dur); sf.write(V + '/mix.wav', mix / max(1, np.abs(mix).max() / .97), R)
print('نسبة الصوت إلى الخلفية dB', round(20 * np.log10(np.sqrt((v[e > .03] ** 2).mean()) / np.sqrt((((fx * 1.6 * duck)[e > .03]) ** 2).mean())), 1))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V + '/mix.wav', '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', V + '/audio.wav'], check=True)
open(V + '/data.js', 'w').write('const DATA=' + json.dumps(dict(cues=cues, w=W, st=st, dt=dt, dur=dur, pt=json.load(open(V + '/pt.json')), x=X, xw=XW, svg2=json.load(open(V + '/svg2.json')), ver=json.load(open(V + '/ver.json')), svg=json.load(open(V + '/svg.json'))), ensure_ascii=False))
print(cues, st)

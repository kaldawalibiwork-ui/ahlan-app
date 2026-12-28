#!/usr/bin/env python3
"""يحوّل quran.html إلى www/index.html للتطبيق، ويفشل إن تغيّر شيء مما يعتمد عليه.

python3 make.py            يبني مجلد www
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'security'))
from check import set_hash  # noqa: E402

read = lambda *p: open(os.path.join(HERE, *p), encoding='utf-8').read()


def rep(s, a, b, n=1):
    if s.count(a) != n:
        sys.exit(f'توقعت {n} من هذا النص ووجدت {s.count(a)}: {a[:80]}')
    return s.replace(a, b)


def light_dark(css):
    """light-dark() لا تعرفها أجهزة ما قبل iOS 17.5، فنستبدلها بمتغيرين يعطيان النتيجة نفسها."""
    out, i, n = [], 0, 0
    while (j := css.find('light-dark(', i)) >= 0:
        k, d, cut = j + 11, 1, 0
        while d:
            c = css[k]
            d += (c == '(') - (c == ')')
            if c == ',' and d == 1 and not cut:
                cut = k
            k += 1
        out += [css[i:j], f'var(--L,{css[j + 11:cut].strip()}) var(--D,{css[cut + 1:k - 1].strip()})']
        i, n = k, n + 1
    print('light-dark:', n)
    return ''.join(out) + css[i:]


h = read('..', 'quran.html')
h = rep(h, 'content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"')
h = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', h)
h = rep(h, 'موقع تتعلم فيه آيات', 'تطبيق تتعلم فيه آيات')
h = rep(h, 'على هذا بُني الموقع', 'على هذا بُني التطبيق')
h = rep(h, 'تعرّف على الموقع ومزاياه', 'تعرّف على التطبيق ومزاياه')
h = rep(h, 'اسمح به في المتصفح، أو افتح ملف البرنامج مباشرة. ويمكنك', 'اسمح به لهذا التطبيق من إعدادات الجهاز. ويمكنك')
h = rep(h, 'تحتاج التلاوة إلى الإنترنت وإلى فتح ملف البرنامج نفسه في المتصفح. ويمكنك', 'تحتاج التلاوة إلى الإنترنت، وبقية الدرس تعمل بدونه. ويمكنك')
a, b = h.index('<style>'), h.index('</style>')
DARK = '--L: ;--D:initial'
css = light_dark(h[a:b]) + (
    '\n:root{--L:initial;--D: }@media(prefers-color-scheme:dark){:root{' + DARK + '}}'
    ':root[data-mode=day]{--L:initial;--D: }:root[data-mode=dark],:root[data-mode=night]{' + DARK + '}\n') + read('app.css')
h = h[:a] + css + h[b:]
if 'light-dark(' in h:
    sys.exit('بقيت light-dark خارج الأنماط')
h = rep(h, 'applyMode();draw();\n}\n</script>', read('app.js') + 'applyMode();draw();bars();\n}\n</script>')
h = set_hash(h)
os.makedirs(os.path.join(HERE, 'www'), exist_ok=True)
open(os.path.join(HERE, 'www', 'index.html'), 'w', encoding='utf-8').write(h)
open(os.path.join(HERE, 'www', 'old.html'), 'w', encoding='utf-8').write(read('old.html'))
print('www/index.html', len(h.encode()) // 1024, 'KB')

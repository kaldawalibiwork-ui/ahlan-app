#!/usr/bin/env python3
"""يجمع src/ في ملف واحد يعمل بضغطة: index.html و ahlan.html (متطابقان)."""
import base64, json, pathlib
R = pathlib.Path(__file__).parent; S = R / 'src'
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
rd = lambda *n: '\n'.join((S / x).read_text('utf-8').strip() for x in n)
face = lambda f, u: "@font-face{font-family:Alexandria;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}" % (b64(S / 'font' / f), u)
font = face('alexandria-arabic-wght-normal.woff2', 'U+0600-06FF,U+0750-077F,U+0870-088E,U+08A0-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFC') + face('alexandria-latin-wght-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2013-206F,U+20AC,U+2122,U+2191,U+2193,U+2212')
img = {p.stem: b64(p) for p in sorted((S / 'img').glob('*.webp'))}
out = {
    'icon': 'data:image/webp;base64,' + img['i-house'], 'font': font, 'css': rd('css/app.css'), 'img': json.dumps(img, separators=(',', ':')), 'lic': rd('LICENSES.txt'),
    'core': rd('js/data.js', 'js/core.js', 'js/lang.js', 'js/worker.js', 'js/guide.js'),
    'app': rd('vendor/qrcode.js', 'vendor/lz-string.js', 'js/link.js', 'js/command.js', 'js/home.js', 'js/files.js', 'js/editor.js', 'js/share.js', 'js/help.js', 'js/app.js'),
}
for k in ('core', 'app'):
    assert '</script' not in out[k].lower(), 'وسم إغلاق داخل ' + k
h = (S / 'index.html').read_text('utf-8')
for k, v in out.items(): h = h.replace('{{%s}}' % k, v)
for n in ('index.html', 'ahlan.html'): (R / n).write_text(h, 'utf-8')
print('ok', len(h.encode()) // 1024, 'KB', {k: len(v) // 1024 for k, v in out.items()})

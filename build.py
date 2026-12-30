#!/usr/bin/env python3
"""
يبني نسختين من نفس المصدر:
  1) ahlan.html و index.html  ملف واحد يفتح بضغطة من أي جهاز وبدون خادم. ومنه نسخة التطبيق mobile/www
  2) dist/                    نسخة الويب الخفيفة التي ينشرها Cloudflare مع الخادم server/worker.js
"""
import base64, hashlib, json, os, pathlib, shutil
R = pathlib.Path(__file__).resolve().parent; S = R / 'src'; D = R / 'dist'
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
rd = lambda *n: '\n'.join((S / x).read_text('utf-8').strip() for x in n)
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
RANGE = {'alexandria-arabic-wght-normal.woff2': 'U+0600-06FF,U+0750-077F,U+0870-088E,U+08A0-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFC', 'alexandria-latin-wght-normal.woff2': 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2013-206F,U+20AC,U+2122,U+2191,U+2193,U+2212'}
faces = lambda url: ''.join("@font-face{font-family:Alexandria;font-weight:100 900;font-display:swap;src:url(%s) format('woff2');unicode-range:%s}" % (url(f), u) for f, u in RANGE.items())
imgs = sorted((S / 'img').glob('*.webp'))
more = [r.split('\t') for r in (S / 'i18n/more.tsv').read_text('utf-8').splitlines() if r.strip()]
assert all(len(r) == 4 and all(r) for r in more), 'more.tsv'
SRC = {'css': rd('css/app.css'), 'lic': rd('LICENSES.txt'),
       'core': 'const MORE=' + js(more) + ';\n' + rd('js/data.js', 'js/core.js', 'js/lang.js', 'js/worker.js', 'js/guide.js'),
       'app': rd('vendor/qrcode.js', 'vendor/lz-string.js', 'js/link.js', 'js/cloud.js', 'js/account.js', 'js/command.js', 'js/home.js', 'js/house.js', 'js/files.js', 'js/editor.js', 'js/share.js', 'js/help.js', 'js/app.js')}
RUN = rd('js/app.js')
for k in ('core', 'app'): assert '</script' not in SRC[k].lower(), 'وسم إغلاق داخل ' + k
def fill(t, o):
    for k, v in o.items(): t = t.replace('{{%s}}' % k, v)
    assert '{{' not in t.split('<body')[0], 'خانة ناقصة'; return t

# ---------- 1) الملف الواحد. ضع AHLAN_SITE=https://عنوانك ليستفيد من الخادم أيضا ----------
site = os.environ.get('AHLAN_SITE', '').rstrip('/')
sha = lambda t: "'sha256-%s'" % base64.b64encode(hashlib.sha256(t.encode()).digest()).decode()
def single(cfg, extra='', css='', allow=''):
    core, app, style = SRC['core'], SRC['app'][:-len(RUN)] + extra + RUN, css or SRC['css']; assert '</script' not in extra.lower()
    # السكربتان ببصمتيهما فقط، وزر الطباعة في المستندات ببصمته. أي سكربت غيرها لا يعمل
    return fill((S / 'index.html').read_text('utf-8'), {'css': style, 'lic': SRC['lic'], 'core': core, 'app': app, 'hash': "%s %s 'unsafe-hashes' %s" % (sha(core), sha(app), sha('print()')), 'icon': 'data:image/webp;base64,' + b64(S / 'img/i-house.webp'), 'font': faces(lambda f: 'data:font/woff2;base64,' + b64(S / 'font' / f)), 'img': js({p.stem: b64(p) for p in imgs}), 'cfg': js(cfg), 'site': allow})
SPIN = R / 'pwa/house-360.bin'; spin = 'house-360.bin?v=' + hashlib.sha256(SPIN.read_bytes()).hexdigest()[:8]
one = single({**({'api': 1, 'site': site} if site else {}), 'spin': 'pwa/' + spin}, allow=' ' + site + ' ' + site.replace('http', 'ws', 1) if site else '')
for n in ('index.html', 'ahlan.html'): (R / n).write_text(one, 'utf-8')

# ---------- نسخة تطبيق الجوال: روابطها تفتح عند العامل من الموقع ----------
PAGES = 'https://kaldawalibiwork-ui.github.io/ahlan-app'; W = R / 'mobile/www'
W.mkdir(parents=True, exist_ok=True)
mcss = SRC['css'].replace('env(safe-area-inset-bottom)', 'var(--sb)').replace('env(safe-area-inset-top)', 'var(--st)') + '\n' + (R / 'mobile/app.css').read_text('utf-8').strip()
(W / 'index.html').write_text(single({'app': 1, 'site': PAGES, 'spin': spin}, (R / 'mobile/app.js').read_text('utf-8').strip() + '\n', mcss, ' capacitor:'), 'utf-8')
shutil.copy(R / 'mobile/old.html', W / 'old.html'); shutil.copy(SPIN, W / SPIN.name)

# ---------- 2) نسخة الويب ----------
shutil.rmtree(D, ignore_errors=True); [(D / x).mkdir(parents=True) for x in ('a', 'i', 'en', 'admin')]
def put(folder, name, data):
    data = data.encode() if isinstance(data, str) else data; stem, ext = name.rsplit('.', 1); u = '/%s/%s.%s.%s' % (folder, stem, hashlib.sha256(data).hexdigest()[:10], ext); (D / u[1:]).write_bytes(data); return u
img = {p.stem: put('i', p.name, p.read_bytes()) for p in imgs}
SPINU = put('i', SPIN.name, SPIN.read_bytes())
fonts = {f: put('a', f.split('-wght')[0] + '.woff2', (S / 'font' / f).read_bytes()) for f in RANGE}
u = {'core': put('a', 'core.js', SRC['core']), 'app': put('a', 'app.js', SRC['app']), 'css': put('a', 'app.css', SRC['css']), 'font': put('a', 'font.css', faces(lambda f: fonts[f])), 'lic': put('a', 'licenses.txt', SRC['lic'])}
T = {'ar': {'title': 'أهلا | بيتك يشرح نفسه للعامل بلغته', 'desc': 'صمم ملفا لبيتك مرة وحدة ويوصل للعاملة أو السائق بلغته بالصور والصوت. رابط واتساب أو باركود على الثلاجة، بدون تطبيق.', 'h': 'أنت تقولها بالعربي<br>وحنا نفهمهم', 'p': 'ما تحتاج تتعب وتشرح. صمم ملف لبيتك مرة وحدة ويوصل للعامل بلغته', 'b': 'صمم ملف بيتك', 'c': 'شوفه بعين العامل', 'dir': 'rtl', 'path': '/', 'og': '/og.jpg'},
     'en': {'title': 'Ahlan | Your home explains itself in their language', 'desc': 'Set up your home once and your maid, nanny or driver gets it in their language with pictures and voice. WhatsApp link or a QR code on the fridge, no app needed.', 'h': 'You say it your way<br>They get it in theirs', 'p': 'No more explaining. Make one file for your home and they read it in their language', 'b': 'Make your home file', 'c': 'See what they see', 'dir': 'ltr', 'path': '/en/', 'og': '/og-en.jpg'}}
web = (S / 'web/index.html').read_text('utf-8')
hero = lambda t: '<div id="seo"><main><section class="hero"><div class="wrap"><div class="hero-t"><h1>%(h)s</h1><p>%(p)s</p><div class="cta"><a class="btn big" href="#files">%(b)s</a></div></div><div class="villa"><img src="%(v)s" width="1300" height="1121" alt="" fetchpriority="high"></div></div></section></main></div>' % {**t, 'v': img['r-villa']}
def page(l, body, robots='index,follow'):
    t = T[l]; return fill(web, {'lang': l, 'dir': t['dir'], 'title': t['title'], 'desc': t['desc'], 'path': t['path'], 'og': t['og'], 'loc': {'ar': 'ar_SA', 'en': 'en_US'}[l], 'robots': robots, 'villa': img['r-villa'], 'farab': fonts['alexandria-arabic-wght-normal.woff2'], 'img': js(img), 'cfg': js({'api': 1, 'sw': 1, 'lang': l, 'spin': SPINU}), 'body': body, **{'u' + k: v for k, v in u.items()}})
(D / 'index.html').write_text(page('ar', hero(T['ar'])), 'utf-8'); (D / 'en/index.html').write_text(page('en', hero(T['en'])), 'utf-8')
shell = page('ar', '', 'noindex'); (D / 'shell.html').write_text(shell, 'utf-8'); (D / '404.html').write_text(shell, 'utf-8')
adm = {'ucss': u['css'], 'ufont': u['font'], 'uadmin': put('a', 'admin.js', (S / 'web/admin.js').read_bytes()), 'house': img['i-house']}
(D / 'admin/index.html').write_text(fill((S / 'web/admin.html').read_text('utf-8'), adm), 'utf-8')
for p in (S / 'web').iterdir():
    if p.suffix in ('.png', '.jpg', '.ico'): shutil.copy(p, D / p.name)
(D / 'manifest.webmanifest').write_text(js({'id': '/', 'name': 'أهلا', 'short_name': 'أهلا', 'description': T['ar']['desc'], 'lang': 'ar', 'dir': 'rtl', 'start_url': '/?app', 'scope': '/', 'display': 'standalone', 'background_color': '#CBE7FB', 'theme_color': '#CBE7FB', 'icons': [{'src': '/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': '/icon-mask.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}), 'utf-8')
pre = ['/', '/shell', *u.values(), fonts['alexandria-arabic-wght-normal.woff2'], fonts['alexandria-latin-wght-normal.woff2'], img['r-villa'], img['i-house'], img['i-list']]
ver = hashlib.sha256((js(pre) + shell + js(img)).encode()).hexdigest()[:10]
(D / 'sw.js').write_text((S / 'web/sw.js').read_text('utf-8').replace('{{ver}}', ver).replace('{{pre}}', js(pre)), 'utf-8')
PRINT = base64.b64encode(hashlib.sha256(b'print()').digest()).decode()
csp = "default-src 'self'; script-src 'self' 'unsafe-hashes' 'sha256-%s'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self' %%HOST%% https://translate.googleapis.com https://api.mymemory.translated.net; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" % PRINT
(D / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), geolocation=(), payment=(), microphone=(self)\n  Strict-Transport-Security: max-age=31536000\n  Cross-Origin-Opener-Policy: same-origin\n  Cross-Origin-Resource-Policy: same-origin\n  Content-Security-Policy: ' + csp.replace('%HOST% ', '') + '\n/a/*\n  Cache-Control: public, max-age=31536000, immutable\n/i/*\n  Cache-Control: public, max-age=31536000, immutable\n/admin/*\n  Cache-Control: no-store\n  X-Robots-Tag: noindex\n/sw.js\n  Cache-Control: no-cache\n', 'utf-8')
size = lambda *p: sum((D / x.lstrip('/')).stat().st_size for x in p) // 1024
print('ok  ملف واحد', len(one.encode()) // 1024, 'KB | الويب: كود', size(u['core'], u['app'], u['css']), 'KB، خط', size(*fonts.values()), 'KB، صور', sum(p.stat().st_size for p in imgs) // 1024, 'KB تنزل عند الحاجة فقط')

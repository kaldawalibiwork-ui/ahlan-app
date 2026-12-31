#!/usr/bin/env python3
"""يبني quran.html من مصادر منشورة، ويفشل إن لم يطابق أي اقتباس أصله حرفيًا.

الاستعمال:  python3 build.py <مجلد فارغ لتنزيل الحزم>
المدخلات:   lessons.txt (المنهج) + template.html (الواجهة)
"""
import base64, gzip, io, json, os, re, sqlite3, subprocess, sys, tarfile

HERE = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.abspath(sys.argv[1])
PKGS = {
    'tanzil': 'noobot-islam@0.1.2',                 # نص تنزيل العثماني (عبر alquran.cloud)
    'qul': 'quran-validator@1.3.0',                 # نص QUL، للمطابقة
    'minimal': '@muslims-community/quran@1.1.0',    # نص تنزيل المختصر، للمطابقة
    'muyassar': '@muslimjs/ar.muyassar@1.0.0',      # التفسير الميسر
    'hadith': 'hadith-collections@1.0.0',           # متون الأحاديث
    'bukhari': 'sahih-al-bukhari@3.1.7',            # نسخة ثانية من البخاري، للمطابقة فقط
    'muslim': 'sahih-muslim@1.1.2',                 # نسخة ثانية من مسلم، للمطابقة فقط
    'f_quran': '@fontsource/amiri-quran@5.3.1',
    'f_text': '@fontsource/amiri@5.2.8',
    'f_ui': '@fontsource-variable/alexandria@5.2.8',
    'f_disp': '@fontsource-variable/el-messiri@5.3.1',
}
GRADE = {   # درجات من الموسوعة الحديثية، الدرر السنية
    'd5055': 'صححه الألباني',
    'd1657': 'إسناده حسن عند الألباني',
    't3309': 'ذكر الترمذي اختلاف الرواة في إسناده',
    'i2223': 'صحّح إسناده ابن حجر، وحسّنه الألباني',
    'i2063': 'صححه الألباني',
}
PICS = 'quran-pics'     # مجلد اللوحات بالنسبة إلى quran.html
errors = []


def fetch():
    os.makedirs(VENDOR, exist_ok=True)
    for key, spec in PKGS.items():
        dest = os.path.join(VENDOR, key)
        if os.path.isdir(dest):
            continue
        name = subprocess.run(['npm', 'pack', spec, '--silent'], cwd=VENDOR, check=True,
                              capture_output=True, text=True).stdout.split()[-1]
        with tarfile.open(os.path.join(VENDOR, name)) as t:
            t.extractall(dest, filter='data')


def path(key, rel):
    return os.path.join(VENDOR, key, 'package', rel)


def load(key, rel):
    with open(path(key, rel), encoding='utf-8') as f:
        return json.load(f)


MARKS = re.compile('[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640\u200e\u200f\ufeff]')


def plain(s):
    """بلا تشكيل، مع إبقاء الحروف."""
    return re.sub(r'\s+', ' ', MARKS.sub('', s).replace('\u0670', '')).strip()


def skel(s):
    """هيكل صامت لمقارنة الرسوم المختلفة للنص نفسه."""
    s = plain(s).replace('ة', 'ه')
    return re.sub('[اأإآٱىيوؤئء ]', '', s)


def find_plain(hay, needle):
    """موضع نص بلا تشكيل داخل نص مشكول: (بداية، نهاية) في الأصل أو None."""
    chars, idx = [], []
    for i, c in enumerate(hay):
        if MARKS.match(c) or c == '\u0670':
            continue
        c = {'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا'}.get(c, c)
        if c == ' ' and chars and chars[-1] == ' ':
            continue
        chars.append(c)
        idx.append(i)
    n = re.sub('[أإآٱ]', 'ا', plain(needle))
    p = ''.join(chars).find(n)
    if p < 0:
        return None
    end = p + len(n)
    return idx[p], (idx[end] if end < len(idx) else len(hay))


def quran():
    t = {}
    for s in load('tanzil', 'dist/quran-alquran-cloud.json')['data']['surahs']:
        for a in s['ayahs']:
            x = a['text'].replace('\ufeff', '').strip()
            if a['numberInSurah'] == 1 and s['number'] not in (1, 9):
                x = x.split(' ', 4)[4]          # البسملة مدمجة في الآية الأولى في هذا المصدر
            t[s['number'], a['numberInSurah']] = x
    q = {(v['surah'], v['ayah']): v['text'] for v in load('qul', 'data/quran-verses.json')}
    m = {(s['id'], a['id']): a['text'] for s in load('minimal', 'dist/quran.json')['surahs'] for a in s['ayat']}
    return t, q, m


def pages():
    """سور كل صفحة من مصحف المدينة، لحساب ما أُنجز منه."""
    p = {}
    for s in load('tanzil', 'dist/quran-alquran-cloud.json')['data']['surahs']:
        for a in s['ayahs']:
            p.setdefault(a['page'], set()).add(s['number'])
    assert len(p) == 604
    return p


def tafsir():
    t = {}
    for s in load('muyassar', 'Data/ar.muyassar.json')['surahs']:
        for i, a in enumerate(s['ayahs'], 1):
            t[s['number'], i] = re.sub(r'\s+', ' ', a['text']).strip()
    return t


def hadiths():
    db = sqlite3.connect(path('hadith', 'data/hadith.db'))
    out = {}
    for c, n, *parts in db.execute('select c1,c4,c6,c7,c8 from hadith_content where c1 in (1,2,10,30,38)'):
        text = re.sub(r'\s+', ' ', re.sub('[\u200e\u200f]', '', ' '.join(p or '' for p in parts))).strip()
        out.setdefault(({1: 'b', 2: 'm', 10: 'd', 30: 't', 38: 'i'}[c], re.sub(r'\D', '', n or '')), []).append(text)
    second = {}
    for k, key, f in (('b', 'bukhari', 'data/bukhari.json.gz'), ('m', 'muslim', 'data/muslim.json.gz')):
        with gzip.open(path(key, f)) as g:
            second[k] = '\n'.join(skel(re.sub('[^\u0621-\u0670\u0671 ]', '', h['arabic'])) for h in json.load(g)['hadiths'])
    return out, second


def clean_hadith(t):
    t = re.sub(r'\s+([.،])', r'\1', t)
    t = re.sub(r'\{\s*', '﴿', t)
    t = re.sub(r'\(\s*', '﴿', t)
    t = re.sub(r'\s*\)', '﴾', t)
    t = re.sub(r'\s*\}', '﴾', t)
    t = re.sub(r'"\s*([^"]*?)\s*"', r'"\1"', t)
    return re.sub(r'\s+', ' ', t).strip(' .') + '.'


def cut_hadith(H, second, ref, start, end, where):
    for t in H.get((ref[0], ref[1:]), []):
        a = find_plain(t, start)
        if not a:
            continue
        body = t[a[0]:]
        cut = False
        if t[:a[0]].count('"') % 2:                 # البداية داخل تنصيص مفتوح
            body = '"' + body
            cut = len(skel(t[t[:a[0]].rindex('"'):a[0]])) > 0      # قبل البداية كلام من الحديث نفسه
        if end:
            b = find_plain(body, end)
            if not b:
                continue
            cut = cut or len(skel(body[b[1]:])) > 0
            body = body[:b[1]]
            body += ' }' * (body.count('{') - body.count('}')) + ' )' * (body.count('(') - body.count(')'))   # آية قُطع النص داخلها
            if body.count('"') % 2:
                body += '"'
        if body.count('"') % 2 and re.search(r'"[ .]*$', body):   # تنصيص ختامي بلا افتتاح في الأصل
            body = re.sub(r'"[ .]*$', '', body)
        if ref[0] in second:
            sk = skel(re.sub('[^\u0621-\u0670 ]', '', body))
            probe = [sk[i:i + 14] for i in range(0, max(1, len(sk) - 14), 14)]
            hit = sum(p in second[ref[0]] for p in probe) / len(probe)
            if hit < .8:
                errors.append(f'{where}: {ref} لا يطابق النسخة الثانية ({hit:.0%})')
        return clean_hadith(body), cut
    errors.append(f'{where}: لم يوجد {ref} يبدأ بـ "{start}"')
    return '', False


def best_word(word, words):
    w = plain(word)
    cand = [i for i, x in enumerate(words) if skel(x[2]) == skel(w)]
    if len(cand) > 1:
        full = [i for i in cand if re.sub('[أإآٱ]', 'ا', plain(words[i][2].replace('\u0670', 'ا'))) == re.sub('[أإآٱ]', 'ا', w)
                or re.sub('[أإآٱ]', 'ا', plain(words[i][2])) == re.sub('[أإآٱ]', 'ا', w)]
        cand = full or cand
    return cand[0] if cand else None


def main():
    fetch()
    T, Q, M = quran()
    assert len(T) == len(Q) == len(M) == 6236
    taf = tafsir()
    assert len(taf) == 6236
    H, second = hadiths()
    names = {s['id']: (s['name'], s['revelationType'], s['revelationOrder']) for s in load('minimal', 'dist/quran.json')['surahs']}

    lessons, cur, seen = [], None, []
    for line in open(os.path.join(HERE, 'lessons.txt'), encoding='utf-8'):
        line = line.strip()
        if not line:
            continue
        kind, rest = line[0], line[2:]
        if kind == 'L':
            ref, title = [x.strip() for x in rest.split('|')]
            s, r = ref.split()
            a, b = map(int, r.split('-'))
            s = int(s)
            cur = dict(s=s, a=a, b=b, t=title, v=[], m=[], g=[], h=[])
            lessons.append(cur)
            for n in range(a, b + 1):
                k = (s, n)
                seen.append(k)
                if not skel(T[k]) == skel(Q[k]) == skel(M[k]):
                    errors.append(f'{k}: اختلاف بين نسخ المصحف')
                cur['v'].append(T[k])
            # التفسير: الآيات التي جمعها المصدر في فقرة واحدة تظهر معًا
            n = a
            while n <= b:
                lo = hi = n
                while (s, lo - 1) in taf and taf[s, lo - 1] == taf[s, n]:
                    lo -= 1
                while (s, hi + 1) in taf and taf[s, hi + 1] == taf[s, n]:
                    hi += 1
                cur['m'].append([lo, hi, taf[s, n]])
                n = hi + 1
        elif kind == 'H':
            p = [x.strip() for x in rest.split('|')]
            text, cut = cut_hadith(H, second, p[0], p[3], p[4] if len(p) > 4 else None, cur['t'])
            cur['h'].append(dict(r=p[0], k=p[1], n=p[2], t=text, c=int(cut)))
        elif kind == 'G':
            words = [(i, j, w) for i, v in enumerate(cur['v']) for j, w in enumerate(v.split())]
            for g in rest.split(' ; '):
                w, gloss = [x.strip() for x in g.split(' = ')]
                w, _, at = w.partition('@')         # كلمة@آية عند تكرار الكلمة في المقطع
                k = best_word(w, [x if not at or x[0] == int(at) - cur['a'] else (0, 0, '') for x in words])
                if k is None:
                    errors.append(f"{cur['t']}: الكلمة {w} ليست في الآيات")
                    continue
                i, j, _ = words[k]
                n = cur['a'] + i
                src = next(m for m in cur['m'] if m[0] <= n <= m[1])
                f = find_plain(src[2], gloss)
                if not f:
                    errors.append(f"{cur['s']}:{n} {w}: المعنى ليس نصًا من الميسر: {gloss}")
                    continue
                cur['g'].append([i, j, src[2][f[0]:f[1]].strip(' ،.؛')])
            cur['g'].sort(key=lambda x: x[:2])
        elif kind == 'A':
            cur['act'] = rest
        elif kind == 'Q':
            cur['q'] = rest

    # العروض البصرية: كل تعليق نص حرفي من الميسر أو من الحديث
    photos, vis = {}, None
    for line in open(os.path.join(HERE, 'pics.txt'), encoding='utf-8'):
        key, alt = [x.strip() for x in line.split('|')]
        photos[key] = alt
    used = set()
    for line in open(os.path.join(HERE, 'scenes.txt'), encoding='utf-8'):
        if not line.strip():
            continue
        p = [x.strip() for x in line[2:].split('|')]
        if line[0] == 'V':
            s, a = map(int, p[0].split())
            cur = next(l for l in lessons if (l['s'], l['a']) == (s, a))
            vis = cur['vis'] = dict(t=p[1], f=[])
            continue
        key, ref, src, text = p
        lo, hi = (0, 0) if ref == '-' else (int(ref.split('-')[0]), int(ref.split('-')[-1]))
        used.add(key)
        if key not in photos:
            errors.append(f"{vis['t']}: لا صورة باسم {key}")
        if lo and (cur['s'], hi) not in T:
            errors.append(f"{vis['t']}: الآية {ref} ليست في السورة")
        hays = [m[2] for m in cur['m'] if m[0] <= lo and hi <= m[1] or m[0] in range(lo, hi + 1)] if src == 't' else \
               [h['t'] for h in cur['h'] if h['r'] == src]
        cap = next((h[f[0]:f[1]] for h in hays for f in [find_plain(h, text)] if f), None)
        if cap is None:
            errors.append(f"{vis['t']}: التعليق ليس نصًا من مصدره ({src}): {text}")
        vis['f'].append([key, lo, hi, src, (cap or '').strip(' ،.؛'),
                         ' '.join(f'{T[cur["s"], n]} \u06dd{str(n).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))}' for n in range(lo, hi + 1) if n)])

    # متى نزلت ولماذا وفضلها: الشرح من البرنامج، والحديث بلفظه من مصدره، وحكم الترمذي بلفظه من جامعه
    nz = {}
    for block in re.split(r'(?m)^N ', open(os.path.join(HERE, 'nuzul.txt'), encoding='utf-8').read())[1:]:
        head, *rows = block.strip().split('\n')
        s, *a = map(int, head.split())
        d = dict(nz.get((s, 0), {}))
        for row in rows:
            p = [x.strip() for x in row[2:].split('|')]
            v = [p[0]]
            if len(p) > 1:
                text, cut = cut_hadith(H, second, p[1], p[2], p[3] if len(p) > 3 else None, f'نزول {head}')
                g = GRADE.get(p[1], '')
                if p[1][0] == 't' and not g:
                    m = [m[0] for t in H.get(('t', p[1][1:]), []) for m in [re.search('حديث(?: (?:حسن|صحيح|غريب))+', plain(t))] if m]
                    g = f'قال الترمذي: {m[0]}' if m else 'رجّح الترمذي أنه مرسل'
                if p[1][0] in 'di' and not g:
                    errors.append(f'نزول {head}: {p[1]} بلا درجة')
                v += [p[1], text, int(cut), g]
            d[row[0]] = v
        if row_missing := {'م', 'س', 'ف'} - set(d):
            errors.append(f'نزول {head}: ينقصه {row_missing}')
        nz[s, a[0] if a else 0] = d
    for l in lessons:
        d = nz.get((l['s'], l['a'])) or nz.get((l['s'], 0))
        if not d:
            errors.append(f"{l['t']}: بلا خبر نزول")
            continue
        l['nz'] = [d[k] for k in 'مسف'] + [names[l['s']][2]]
    letter = dict(zip('tc', cut_hadith(H, second, 't2910', 'من قرأ حرفا', 'وميم حرف', 'فضل التلاوة')))

    # خواطر التدبر: صياغة من البرنامج، لا نص شرعي. يُتحقق من آيتها وصورتها، وتُطبع مواضع التنصيص لمراجعتها
    quotes = {k: [q, src] for k, q, src in ([x.strip() for x in l.split('|')] for l in open(os.path.join(HERE, 'quotes.txt'), encoding='utf-8'))}
    for block in re.split(r'(?m)^T ', open(os.path.join(HERE, 'tadabbur.txt'), encoding='utf-8').read())[1:]:
        head, *paras = block.strip().split('\n')
        ref, n, title, *keys = [x.strip() for x in head.split('|')]
        s, a = map(int, ref.split())
        cur = next(l for l in lessons if (l['s'], l['a']) == (s, a))
        cut = paras.index('--') if '--' in paras else 0
        if not cur['a'] <= int(n) <= cur['b'] or len(keys) != 2 or not set(keys) <= set(photos) or 'tad' in cur or not cut or paras[cut - 1][:2] != '= ' or paras[cut + 1][:2] != '^ ' or paras[-1][:2] != '~ ':
            errors.append(f'خاطرة {ref}: آية أو صورة أو بنية غير صحيحة، أو مكررة')
            continue
        inline = [x[2:] for x in paras if x[:2] == '@ ']
        bless = [x[2:] for x in paras if x[:2] == '> ']
        if len(set(keys + inline)) != len(keys + inline) or not set(inline) <= set(photos) or len(bless) != 1:
            errors.append(f'خاطرة {ref}: صورة مكررة أو مجهولة، أو بلا كلمة ختام')
            continue
        used.update(keys + inline)
        tok = lambda x: ' '.join(w for w in map(skel, x.replace('،', ' ').replace('الليل', 'اليل').split()) if w)
        here = tok(plain(' '.join(T[s, x] for x in range(cur['a'], cur['b'] + 1)).replace('\u0670', 'ا')))
        # ما بين علامتي التنصيص في الموعظة: إن كان من آيات الدرس عُرض بلون الآية
        ayah = lambda m: f'{{{m[1]}}}' if all(tok(x) and f' {tok(x)} ' in f' {here} ' for x in m[1].split('. ')) else m[0]
        waz = [re.sub('"([^"]+)"', ayah, x) for x in paras[cut + 2:-1] if x[:2] != '> ']
        story = [re.sub('"([^"]+)"', ayah, x) for x in paras[:cut]]
        cur['tad'] = [int(n), title, keys, story[:-1], waz, paras[-1][2:], quotes.get(ref), paras[cut + 1][2:], bless[0], story[-1][2:]]
        if '{' not in ''.join(story[:-1]):
            errors.append(f'خاطرة {ref}: القصة لا تصل إلى آية من آيات الدرس')
        if '-v' in sys.argv:
            for x in re.findall('"([^"]+)"', ' '.join(story + waz)):
                print('كلام', ref, x)
            for x in re.findall('{([^}]+)}', ' '.join(story + waz)):
                print('آية ', ref, x)
    errors.extend(f"{l['t']}: بلا خاطرة تدبر" for l in lessons if 'tad' not in l)

    first = min(s for s, _ in seen if s > 1)        # المنشور: الفاتحة، ثم من الناس رجوعًا إلى هذه السورة
    live = lambda s: s == 1 or s >= first
    want = [(s, a) for (s, a) in T if live(s)]
    if sorted(want) != sorted(seen):
        errors.append(f'تغطية ناقصة أو مكررة: {set(want) ^ set(seen)}')
    how = [dict(zip('tc', cut_hadith(H, second, r, st, en, 'المنهج'))) | dict(r=r, n=n) for r, n, st, en in (
        ('i61', 'جندب بن عبد الله', 'كنا مع النبي', None),
        ('b6464', 'عائشة', 'سددوا وقاربوا', None),
        ('b5027', 'عثمان بن عفان', 'خيركم من تعلم', 'وعلمه'))]
    if errors:
        print('\n'.join(errors))
        sys.exit(f'فشل البناء: {len(errors)} خطأ')

    data = dict(basmala=T[1, 1], how=how, letter=letter, lessons=lessons,
                surahs={s: [names[s][0], 'مكية' if names[s][1] == 'Meccan' else 'مدنية',
                            max(a for x, a in T if x == s)] for s in names if live(s)},
                pages=sum(all(live(s) for s in p) for p in pages().values()))
    if '-v' in sys.argv:
        for l in lessons:
            print('##', l['s'], l['a'], l['t'])
            print('  ', ' | '.join(f"{l['v'][i].split()[j]} = {g}" for i, j, g in l['g']))
            for h in l['h']:
                print('  ', h['r'], h['c'], h['t'][:4000 if len(h['t']) < 600 else 300])
    html = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
    used |= {k for k in photos if f"'{k}'" in html}
    data['alt'] = {k: photos[k] for k in sorted(used)}
    print('صور غير مستعملة:', set(photos) - used or 'لا شيء')
    webp = lambda k: base64.b64encode(open(os.path.join(HERE, '..', PICS, k + '.webp'), 'rb').read()).decode()
    # الموقع والتطبيق يحمّلان اللوحة عند ظهورها. والملف الواحد المستقل (out/) تُدمج فيه اللوحات كلها
    css = lambda one: '\n'.join(f'.p-{k}{{background-image:url({f"data:image/webp;base64,{webp(k)}" if one else f"{PICS}/{k}.webp"})}}' for k in sorted(used))
    font = lambda key, rel: base64.b64encode(open(path(key, rel), 'rb').read()).decode()
    for tag, val in {
        '/*DATA*/': json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'),
        '/*PHOTOS*/': css(False),
        '/*F_QURAN*/': font('f_quran', 'files/amiri-quran-arabic-400-normal.woff2'),
        '/*F_TEXT*/': font('f_text', 'files/amiri-arabic-400-normal.woff2'),
        '/*F_DISP*/': font('f_disp', 'files/el-messiri-arabic-wght-normal.woff2'),
        '/*F_UI*/': font('f_ui', 'files/alexandria-arabic-wght-normal.woff2'),
    }.items():
        assert html.count(tag) == 1, tag
        html = html.replace(tag, val)
    sys.path.insert(0, os.path.join(HERE, '..', 'security'))
    from check import set_hash, CSP
    html = set_hash(html)
    out = os.path.join(HERE, '..', 'quran.html')
    open(out, 'w', encoding='utf-8').write(html)
    # صفحة claude.ai لها سياستها، وتحقن سكربت المزامنة الذي تمنعه بصمتنا
    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    one = html.replace(css(False), css(True))
    assert one != html
    open(os.path.join(HERE, 'out', 'quran.html'), 'w', encoding='utf-8').write(one)
    open(os.path.join(HERE, 'out', 'quran-artifact.html'), 'w', encoding='utf-8').write(CSP.sub('', one, count=1))
    print(f'{len(lessons)} درسًا، {len(seen)} آية، {sum(len(l["g"]) for l in lessons)} كلمة، '
          f'{sum(len(l["h"]) for l in lessons)} حديثًا، {sum("vis" in l for l in lessons)} عرضًا ({sum(len(l["vis"]["f"]) for l in lessons if "vis" in l)} مشهدًا)، {len(used)} صورة، {len(html) // 1024} ك.ب')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""بصمة CSP للصفحات المستقلة. ahlan.html و index.html يبنيهما build.py. بقية الفحوص في tools/security-check.mjs

python3 security/check.py --fix   يحدّث البصمة بعد أي تعديل على السكربت، ثم يفحص
python3 security/check.py         يفحص فقط، ويخرج برمز 1 عند أي مخالفة
"""
import base64, hashlib, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAGES = ('lexus.html', 'quran.html', 'ahlan.html', 'index.html')
CSP = re.compile(r'<meta http-equiv="Content-Security-Policy" content="([^"]*)">')


def set_hash(html):
    """يضع في CSP بصمات سكربتات الصفحة كما هي الآن."""
    hs = []
    for attrs, body in re.findall(r'<script([^>]*)>(.*?)</script>', html, re.S):
        if 'type=' not in attrs:
            hs.append("'sha256-" + base64.b64encode(hashlib.sha256(body.encode()).digest()).decode() + "'")
    return re.sub(r"script-src (?:'sha256-[^']+' ?)+", lambda m: 'script-src ' + ' '.join(hs) + ' ' * m[0].endswith(' '), html, count=1)


def main():
    errs = []
    for f in PAGES:
        p = os.path.join(ROOT, f)
        h = open(p, encoding='utf-8').read()
        if '--fix' in sys.argv and (n := set_hash(h)) != h:
            open(p, 'w', encoding='utf-8').write(n)
            h = n
        m = CSP.search(h)
        if not m:
            errs.append(f'{f}: بلا سياسة CSP')
            continue
        d = {x.split()[0]: x.split()[1:] for x in m[1].split(';') if x.strip()}
        for k in ('default-src', 'base-uri', 'form-action'):
            if d.get(k) != ["'none'"]:
                errs.append(f"{f}: {k} ليست 'none'")
        if '*' in m[1] or 'unsafe-eval' in m[1] or "'unsafe-inline'" in d.get('script-src', []):
            errs.append(f'{f}: سياسة السكربت مفتوحة')
        if set_hash(h) != h:
            errs.append(f'{f}: بصمة CSP قديمة، شغّل --fix')
    print('\n'.join(errs) or 'سليم')
    return 1 if errs else 0


if __name__ == '__main__':
    sys.exit(main())

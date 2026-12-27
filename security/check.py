#!/usr/bin/env python3
"""فحص أمان المواقع. شغّله قبل كل رفع.

python3 security/check.py --fix   يحدّث بصمات CSP ثم يفحص
python3 security/check.py         يفحص فقط، ويخرج برمز 1 عند أي مخالفة
"""
import base64, hashlib, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# صفحات فيها onclick داخل HTML، فلا تصلح لها البصمة ويلزمها unsafe-inline
INLINE_OK = {'ahlan.html', 'index.html'}
HOSTS = {'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://translate.googleapis.com',
         'https://api.mymemory.translated.net', 'https://ntfy.sh', 'https://everyayah.com'}
SECRET = re.compile(rb'sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}'
                    rb'|github_pat_\w{40,}|xox[abpr]-[A-Za-z0-9-]{10,}|sb_secret_\w{20,}|-----BEGIN [A-Z ]*PRIVATE KEY'
                    rb'|eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.'
                    rb'|(?i:password|passwd|secret|api[_-]?key|access[_-]?token)["\']?\s*[:=]\s*["\'][^"\'\s$]{8,}["\']')
BAD_FILE = re.compile(r'(^|/)(\.env(\..+)?|.*\.(pem|key|p12|pfx|sql|sqlite|db|bak|old|log|map)|id_rsa.*|credentials.*)$', re.I)
CSP = re.compile(r'<meta http-equiv="Content-Security-Policy" content="([^"]*)">')


def set_hash(html):
    """يضع في CSP بصمات سكربتات الصفحة كما هي الآن."""
    hs = []
    for attrs, body in re.findall(r'<script([^>]*)>(.*?)</script>', html, re.S):
        if 'type=' not in attrs:
            hs.append("'sha256-" + base64.b64encode(hashlib.sha256(body.encode()).digest()).decode() + "'")
    return re.sub(r"script-src (?:'sha256-[^']+' ?)+", lambda m: 'script-src ' + ' '.join(hs), html, count=1)


def git(*a):
    return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, check=True).stdout


def main():
    errs = []
    files = git('ls-files', '-co', '--exclude-standard', '-z').decode().split('\0')[:-1]
    files = [f for f in files if os.path.exists(os.path.join(ROOT, f))]
    for f in files:
        if BAD_FILE.search(f):
            errs.append(f'{f}: ملف لا يجوز نشره')
        if f == 'security/check.py' or f.endswith('.webp'):
            continue
        if SECRET.search(open(os.path.join(ROOT, f), 'rb').read()):
            errs.append(f'{f}: نص يشبه مفتاحًا سريًّا')
    for f in [f for f in files if f.endswith('.html') and '/' not in f]:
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
        if d.get('default-src') != ["'none'"]:
            errs.append(f"{f}: default-src ليست 'none'")
        for k in ('base-uri', 'form-action'):
            if d.get(k) != ["'none'"]:
                errs.append(f"{f}: {k} ليست 'none'")
        if '*' in m[1] or 'unsafe-eval' in m[1]:
            errs.append(f'{f}: CSP فيها * أو unsafe-eval')
        if "'unsafe-inline'" in d.get('script-src', []) and f not in INLINE_OK:
            errs.append(f'{f}: unsafe-inline في script-src')
        if set_hash(h) != h:
            errs.append(f'{f}: بصمة CSP قديمة، شغّل --fix')
        for u in set(re.findall(r'https?://[^\s;]+', m[1])) - HOSTS:
            errs.append(f'{f}: نطاق غير معتمد في CSP: {u}')
        for s in re.findall(r'<script[^>]+src=["\']?(?:https?:)?//[^>]+', h):
            errs.append(f'{f}: سكربت خارجي: {s[:80]}')
        if re.search(r'^\s*debugger\b', h, re.M):
            errs.append(f'{f}: debugger')
        for a in re.findall(r'<a [^>]*target="_blank"[^>]*>', h):
            if 'noopener' not in a:
                errs.append(f'{f}: رابط بلا noopener: {a[:70]}')
    r = lambda n: open(os.path.join(ROOT, n), encoding='utf-8').read()
    if r('ahlan.html') != r('index.html'):
        errs.append('index.html لا يطابق ahlan.html')
    if CSP.search(r('ahlan.html'))[1] not in r('netlify.toml'):
        errs.append('netlify.toml: CSP لا تطابق ahlan.html')
    if '--history' in sys.argv:
        log = git('log', '--all', '-p', '--no-color', '--', '.', ':!*.webp', ':!security/check.py')
        for x in sorted({m[0][:12] for m in SECRET.finditer(log)}):
            errs.append(f'تاريخ Git: نص يشبه مفتاحًا يبدأ بـ {x!r}')
    print('\n'.join(errs) or 'سليم')
    return 1 if errs else 0


if __name__ == '__main__':
    sys.exit(main())

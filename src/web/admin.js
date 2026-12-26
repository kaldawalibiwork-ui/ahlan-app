/* لوحة صاحب الموقع: أرقام وأكواد. المفتاح يبقى في هذه النافذة فقط */
'use strict';
const $ = s => document.getElementById(s); let K = ''; try { K = sessionStorage.getItem('ak') || ''; } catch (e) { K = ''; }
const api = async (p, b) => { const r = await fetch('/api/admin/' + p, { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + K, ...(b ? { 'content-type': 'application/json' } : {}) }, body: b && JSON.stringify(b) }); if (!r.ok) throw new Error(r.status === 403 ? 'المفتاح غير صحيح' : r.status === 429 ? 'محاولات كثيرة انتظر دقيقة' : 'تعذر الاتصال'); return r.json(); };
const save = (name, rows) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
let list = [];
async function open() {
  const s = await api('stats'), t = s.t, days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() + 108e5 - (29 - i) * 864e5).toISOString().slice(0, 10)), v = days.map(d => (s.d[d] || {}).new || 0), m = Math.max(1, ...v), td = s.d[days[29]] || {};
  $('nums').replaceChildren(...[[t.new, 'ملف محفوظ على الخادم'], [t.acct, 'حساب'], [t.open, 'فتح من العمال'], [t.plus, 'تفعيل بريميوم'], [t.biz, 'تفعيل مكاتب'], [td.open, 'فتح اليوم']].map(x => { const d = document.createElement('div'), b = document.createElement('b'), z = document.createElement('small'); b.textContent = Number(x[0] || 0).toLocaleString('en-US'); z.textContent = x[1]; d.append(b, z); return d; }));
  $('ch').replaceChildren(...v.map((n, i) => { const e = document.createElement('i'); e.style.height = Math.round(n / m * 100) + '%'; e.title = days[i] + ': ' + n; return e; })); $('d0').textContent = days[0];
  list = []; for (let a = ''; ;) { const r = await api('contacts' + (a ? '?after=' + a : '')); list.push(...r.list); a = r.next; if (!a) break; } $('cn').textContent = list.length + ' شخص'; $('in').hidden = true; $('adm').hidden = false;
}
const go = () => open().then(() => { try { sessionStorage.setItem('ak', K); } catch (e) { /* محجوب */ } }).catch(e => { $('er').textContent = e.message; $('er').hidden = false; $('in').hidden = false; });
$('in').onsubmit = e => { e.preventDefault(); K = $('key').value.trim(); go(); }; if (K) go();
$('mk').onsubmit = async e => { e.preventDefault(); try { $('out').value = (await api('codes', { kind: $('kind').value, n: +$('n').value })).list.join('\n'); } catch (x) { $('out').value = x.message; } };
$('cp').onclick = () => { $('out').select(); navigator.clipboard.writeText($('out').value); };
$('dl').onclick = () => $('out').value && save('ahlan-codes.csv', ['code'].concat($('out').value.split('\n')));
$('ct').onclick = () => save('ahlan-contacts.csv', ['contact,date'].concat(list.map(x => '"' + String(x.c).replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '",' + new Date(x.at).toISOString().slice(0, 10))));

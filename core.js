/* Такси Комфорт — общая логика сайта и панели диспетчера.
   TK.call(действие, данные) работает в одном из режимов config.js:
   github — общие данные лежат в отдельном репозитории GitHub, сервер не нужен; пока он не подключён — показ;
   server — api.php на хостинге; demo — только показ в этом браузере. */
(function () {
'use strict';
const pad = n => String(n).padStart(2, '0');
const MON = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const WD = ['вс','пн','вт','ср','чт','пт','сб'];
const DIRS = [{ name: 'Лениногорск → Казань', short: 'Л → К' }, { name: 'Казань → Лениногорск', short: 'К → Л' }];
const parse = s => { const [a, b, c] = s.split('-').map(Number); return new Date(Date.UTC(a, b - 1, c)); };
const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const addMin = (t, m) => { const x = (mins(t) + m + 1440) % 1440; return pad(Math.floor(x / 60)) + ':' + pad(x % 60); };
/* время перевозчика — московское, даже если телефон в другом поясе */
let drift = 0;                                             // насколько врут часы телефона
const moscow = () => { const d = new Date(Date.now() + drift + 3 * 3600e3).toISOString(); return { date: d.slice(0, 10), time: d.slice(11, 16) }; };
const MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
/* бронировать можно до конца следующего месяца */
const horizon = d => { const [y, m] = d.split('-').map(Number); return new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10); };
const spanDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5) + 1;
/* месяц целиком, неделя с понедельника; дни вне [min; max] не нажимаются; mark(день) — подпись под числом */
function month(ym, sel, min, max, mark) {
  const [y, m] = ym.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (first.getUTCDay() + 6) % 7;
  const today = moscow().date, cells = []; for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let i = 1; i <= n; i++) { const d = ym + '-' + pad(i), off = d < min || d > max, w = parse(d).getUTCDay(), t = mark && !off ? mark(d) : ''; cells.push(`<button type="button" class="cd${w === 0 || w === 6 ? ' we' : ''}${d === today ? ' now' : ''}" data-cal="${d}" aria-pressed="${d === sel}" aria-label="${dlabel(d)}${d === today ? ', сегодня' : ''}" ${off ? 'disabled' : ''}>${i}${t ? `<i>${t}</i>` : ''}</button>`); }
  const shift = k => new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7), p = shift(-1), q = shift(1);
  return `<div class="cal"><div class="ch"><button type="button" data-cm="${p}" aria-label="Предыдущий месяц" ${p < min.slice(0, 7) ? 'disabled' : ''}>‹</button><b aria-live="polite">${MONTHS[m - 1]} ${y}</b><button type="button" data-cm="${q}" aria-label="Следующий месяц" ${q > max.slice(0, 7) ? 'disabled' : ''}>›</button></div><div class="cg cw" aria-hidden="true">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x => `<span>${x}</span>`).join('')}</div><div class="cg">${cells.join('')}</div></div>`;
}
/* текст заявки → число мест: имя и телефон панель не читает и не хранит */
function readRequest(t) {
  const raw = String(t || '').replace(/\r/g, ''), line = re => re.test(raw); t = raw.replace(/\s+/g, ' '); const now = moscow().date, r = { dir: /Лениногорск → Казань/i.test(t) ? 0 : /Казань → Лениногорск/i.test(t) ? 1 : -1 };
  const a = new RegExp('(\\d{1,2}) (' + MON.join('|') + ')', 'i').exec(t), b = /(рейс|выехать в|на месте к) (\d\d:\d\d)/i.exec(t), n = /Человек: (\d{1,2})/i.exec(t), c = /Заявка ([A-Z2-9]{4})/.exec(t);
  if (a) { const m = MON.indexOf(a[2].toLowerCase()) + 1, y = +now.slice(0, 4), d = k => k + '-' + pad(m) + '-' + pad(+a[1]); r.date = d(y) >= now ? d(y) : d(y + 1); if (r.date > horizon(now) || parse(r.date).toISOString().slice(0, 10) !== r.date) r.date = ''; }
  r.time = b && isTime(b[2]) ? b[2] : ''; r.flex = !!b && b[1].toLowerCase() !== 'рейс'; r.arr = !!b && /месте/i.test(b[1]); r.parcel = line(/^\s*Посылка\s*$/im); r.n = r.parcel ? 0 : n ? +n[1] : 0; r.code = c ? c[1] : '';
  r.air = (/Аэропорт: (вылет|прилёт) в (\d\d:\d\d)/i.exec(t) || []).slice(1).join(' '); r.kid = line(/^\s*(Нужно )?детское кресло\s*$/im); r.bag = line(/^\s*Большой багаж\s*$/im); r.ok = r.dir >= 0 && !!r.date && !!r.time && (r.parcel || (r.n > 0 && r.n <= 20)); return r;
}
const dlabel = s => { const d = parse(s); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ', ' + WD[d.getUTCDay()]; };
const pl = (n, a, b, c) => { const m = n % 10, h = n % 100; return n + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tel = p => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d; return d; };
const nice = p => { const d = tel(p); return d.length === 11 ? '+' + d[0] + ' ' + d.slice(1, 4) + ' ' + d.slice(4, 7) + '-' + d.slice(7, 9) + '-' + d.slice(9) : String(p || ''); };
const cap = c => c ? c.rows.reduce((a, b) => a + b, 0) : 0;

/* ================= встроенная копия сервера (режим demo) ================= */
const DB = 'tk-demo-v2', SES = 'tk-demo-user';
const DEMO_LOGIN = 'demo', DEMO_PASS = 'komfort2026';
const bad = (reason) => ({ ok: false, reason });
const txt = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const isDate = s => typeof s === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isDir = d => d === 0 || d === 1;
function defaults() {
  const ev = (a, b) => { const r = []; for (let h = a; h <= b; h += 2) r.push(pad(h) + ':00'); return r; };
  return {
    no: 0,
    set: { showCar: false, seatPick: false, showFree: false, times: [ev(4, 18), ev(6, 18)], wa: '79375882939', hours: 5, opName: '', opInn: '', opAddr: '', opOgrn: '', opHours: '', opPermit: '' },
    cars: [
      { id: 'alphard', name: 'Toyota Alphard', kind: 'Минивэн бизнес-класса', rows: [1, 3, 3], dark: false, photo: 'alphard', driver: '', phone: '', on: true },
      { id: 'carnival', name: 'Kia Carnival', kind: 'Семейный минивэн', rows: [1, 3, 3], dark: false, photo: 'carnival', driver: '', phone: '', on: true },
      { id: 'starex', name: 'Hyundai Grand Starex', kind: 'Вместительный минивэн', rows: [2, 3, 3], dark: true, photo: 'starex', driver: '', phone: '', on: true },
      { id: 'ford', name: 'Ford Tourneo Custom', kind: 'Пассажирский минивэн', rows: [2, 3, 3], dark: false, photo: 'ford', driver: '', phone: '', on: true },
      { id: 'camry', name: 'Toyota Camry', kind: 'Седан для небольшой компании', rows: [1, 3], dark: false, photo: 'camry', driver: '', phone: '', on: true }
    ],
    avail: {}, trips: {}, bk: []
  };
}
/* примеры для показа добавляются при входе в панель: посетитель сайта их не видит и мест они у него не занимают */
function seed(s) {
  s.seeded = true; const t = moscow().date, t1 = addDays(t, 1);
  ['Рамиль', 'Ильнур', 'Айдар', 'Марат', 'Динар'].forEach((d, i) => { if (!s.cars[i] || s.cars[i].driver) return; s.cars[i].driver = d; s.cars[i].phone = '7900000000' + (i + 1); });
  const add = (st, src, date, dir, time, n, name, x) => s.bk.push(Object.assign({ id: 'd' + (++s.no), no: s.no, ts: Date.now() - s.no * 6e5, st, src, kind: 'trip', date, dir, time, n, seats: [], name, phone: '790000000' + (10 + s.no), addr: '', to: '', kid: false, bag: false, note: '' }, x || {}));
  for (const d of [t, t1]) {
    add('ok', 'phone', d, 0, '08:00', 2, 'Гульнара', { addr: 'ул. Ленинградская, 12' });
    add('ok', 'site', d, 0, '08:00', 1, 'Тимур', { addr: 'ул. Гагарина, 5', bag: true });
    add('ok', 'phone', d, 1, '16:00', 3, 'Руслан', { addr: 'ж/д вокзал Казань-1' });
    add('ok', 'phone', d, 0, '18:00', 5, 'Азат', { addr: 'ул. Чайковского, 3' });
  }
  add('new', 'site', t1, 0, '08:00', 2, 'Лилия', { addr: 'ул. Кутузова, 8', kid: true });
  add('new', 'site', t1, 1, '18:00', 1, 'Булат', {});
  add('new', 'site', t1, 0, '13:00', 1, 'Резеда', { kind: 'flex', fk: 'arr' });
  if (!s.trips[t + '|0|08:00']) s.trips[t + '|0|08:00'] = { car: 'ford' };
  return s;
}
function load() { try { const j = JSON.parse(localStorage.getItem(DB)); if (j && j.set && j.cars) return j; } catch (e) {} return mem || (mem = defaults()); }
let mem = null;
function store(s) { mem = s; try { localStorage.setItem(DB, JSON.stringify(s)); } catch (e) {} }

const live = b => b.st === 'new' || b.st === 'ok';
const onTrip = (s, date, dir, time) => s.bk.filter(b => b.kind !== 'flex' && b.date === date && b.dir === dir && b.time === time);
const people = (list, o) => list.filter(live).reduce((a, b) => a + b.n, 0) + ((o && o.busy) || 0);
const carOf = (s, id) => s.cars.find(c => c.id === id) || null;
function timesOf(s, date, dir) {
  const t = new Set(s.set.times[dir]);
  for (const k in s.trips) { const [d, r, h] = k.split('|'); if (d === date && +r === dir && s.trips[k].extra) t.add(h); }
  for (const b of s.bk) if (b.kind !== 'flex' && b.date === date && b.dir === dir && live(b)) t.add(b.time);
  return [...t].sort();
}
/* вместимость: машина назначена — по ней, нет — по самой большой машине на линии */
const roof = (s, car) => car ? cap(car) : Math.max(0, ...s.cars.filter(c => c.on).map(cap));
/* занятые кресла: выбранные + «безымянные» пассажиры занимают места с конца салона */
function takenSeats(list, size, busy) {
  const set = new Set(); let loose = busy || 0;
  for (const b of list.filter(live)) { let k = 0; for (const x of b.seats || []) if (x <= size && !set.has(x)) { set.add(x); k++; } loose += Math.max(0, b.n - k); }
  for (let i = size; i > 0 && loose > 0; i--) if (!set.has(i)) { set.add(i); loose--; }
  return [...set].sort((a, b) => a - b);
}
function pubTrip(s, date, dir, time) {
  const o = s.trips[date + '|' + dir + '|' + time] || {}; if (o.off) return null;
  const car = carOf(s, o.car), list = onTrip(s, date, dir, time), n = people(list, o), size = roof(s, car), r = { t: time, delay: o.delay || 0, full: !!o.full || n >= size };
  if (car && s.set.showCar) r.car = car.id;
  if (car && (s.set.showFree || s.set.seatPick)) r.free = r.full ? 0 : size - n;
  if (car && s.set.seatPick) { r.rows = car.rows; r.dark = car.dark; r.taken = takenSeats(list, size, o.busy); }
  return r;
}
function pub(s) {
  const now = moscow(), days = [];
  for (let i = 0, l = spanDays(now.date, horizon(now.date)); i < l; i++) { const d = addDays(now.date, i); days.push({ date: d, trips: [0, 1].map(r => timesOf(s, d, r).map(t => pubTrip(s, d, r, t)).filter(Boolean)) }); }
  return { ok: true, now, set: { showCar: s.set.showCar, seatPick: s.set.seatPick, showFree: s.set.showFree, times: s.set.times, wa: s.set.wa, opName: s.set.opName, opInn: s.set.opInn, opAddr: s.set.opAddr, opOgrn: s.set.opOgrn || '', opHours: s.set.opHours || '', opPermit: s.set.opPermit || '' },
    cars: s.cars.filter(c => c.on).map(c => ({ id: c.id, name: c.name, kind: c.kind, rows: c.rows, dark: c.dark, photo: c.photo })), days };
}
/* проверка брони; admin=true — диспетчер может ставить сверх мест (панель предупредит) */
function cleanBk(s, x, admin) {
  const now = moscow(), kind = ['trip', 'flex', 'parcel'].includes(x.kind) ? x.kind : 'trip';
  if (!isDate(x.date) || !isDir(x.dir) || !isTime(x.time)) return bad('bad_trip');
  if (!admin && (x.date < now.date || x.date > horizon(now.date))) return bad('bad_trip');
  const n = kind === 'parcel' ? 0 : Math.floor(+x.n || 0);
  if (kind !== 'parcel' && (n < 1 || n > 20)) return bad('bad_n');
  const name = txt(x.name, 40), phone = tel(x.phone);
  if (!admin && !x.anon && (!name || phone.length < 11 || phone.length > 15)) return bad('contact');
  if (phone && (phone.length < 11 || phone.length > 15)) return bad('contact');
  let seats = [];
  if (kind === 'trip') {
    const key = x.date + '|' + x.dir + '|' + x.time, o = s.trips[key] || {}, car = carOf(s, o.car), list = onTrip(s, x.date, x.dir, x.time).filter(b => b.id !== x.id), size = roof(s, car);
    if (Array.isArray(x.seats)) seats = [...new Set(x.seats.map(Number))].filter(v => Number.isInteger(v) && v >= 1 && v <= size);
    if (seats.length > n) return bad('seats');
    if (!admin) {
      if (o.off || !timesOf(s, x.date, x.dir).includes(x.time)) return bad('bad_trip');
      if (x.date === now.date && mins(x.time) + (o.delay || 0) <= mins(now.time)) return bad('gone');
      if (o.full || people(list, o) + n > size) return bad('full');
      if (!s.set.seatPick || !car) seats = [];
      const tk = takenSeats(list, size, o.busy); if (seats.some(v => tk.includes(v))) return bad('seat_taken');
    }
  } else if (kind === 'flex' && !admin) {
    if (x.date === now.date && mins(x.time) <= mins(now.time)) return bad('past');
  } else if (kind === 'parcel' && !admin) {
    const o = s.trips[x.date + '|' + x.dir + '|' + x.time] || {};
    if (o.off || !timesOf(s, x.date, x.dir).includes(x.time)) return bad('bad_trip');
  }
  return { ok: true, b: { kind, date: x.date, dir: x.dir, time: x.time, fk: x.fk === 'arr' ? 'arr' : 'dep', n, seats, name, phone, addr: txt(x.addr, 120), to: txt(x.to, 160), kid: !!x.kid, bag: !!x.bag, note: txt(x.note, 200) } };
}
function adminDay(s, date) {
  return [0, 1].map(dir => timesOf(s, date, dir).map(t => {
    const o = s.trips[date + '|' + dir + '|' + t] || {}, list = onTrip(s, date, dir, t);
    return { key: date + '|' + dir + '|' + t, t, dir, car: carOf(s, o.car) ? o.car : '', off: !!o.off, full: !!o.full, extra: !!o.extra, delay: o.delay || 0, n: people(list, o), busy: o.busy || 0, bk: list.filter(live) };
  }));
}
function prune(s) {
  const old = addDays(moscow().date, -30);
  s.bk = s.bk.filter(b => b.date >= old);
  for (const k in s.trips) if (k.slice(0, 10) < old) delete s.trips[k];
  for (const k in s.avail) if (k < old) delete s.avail[k];
}
function demo(a, x) {
  x = x || {};
  let s = load(); const user = (() => { try { return sessionStorage.getItem(SES); } catch (e) { return demo.user; } })() || demo.user;
  const save = r => { prune(s); store(s); return r || { ok: true }; };
  if (a === 'pub') return pub(s);
  if (a === 'book') {
    if (!x.agree) return bad('agree');
    const r = cleanBk(s, x, false); if (!r.ok) return r;
    const b = Object.assign({ id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), no: ++s.no, ts: Date.now(), st: 'new', src: 'site' }, r.b); s.bk.push(b);
    return save({ ok: true, no: b.no });
  }
  if (a === 'me') return { ok: true, setup: true, user: user || '', owner: !!user, demo: { login: DEMO_LOGIN, pass: DEMO_PASS } };
  if (a === 'login') {
    if (x.login !== DEMO_LOGIN || x.pass !== DEMO_PASS) return bad('denied');
    if (!s.seeded) { seed(s); store(s); } demo.user = x.login; try { sessionStorage.setItem(SES, x.login); } catch (e) {} return { ok: true };
  }
  if (a === 'logout') { demo.user = ''; try { sessionStorage.removeItem(SES); } catch (e) {} return { ok: true }; }
  if (!user) return bad('auth');
  const r = apply(s, a, x, user); if (r.ok && MUT.has(a)) save(r); return r;
}
const MUT = new Set(['trip', 'avail', 'bk', 'bkdel', 'car', 'cardel', 'set']);
/* действия диспетчера над данными; s меняется на месте */
function apply(s, a, x, user) {
  const save = r => r || { ok: true };
  if (a === 'all') {
    if (!isDate(x.date)) return bad('bad_request');
    return { ok: true, now: moscow(), set: s.set, cars: s.cars, avail: s.avail[x.date] || [], day: adminDay(s, x.date), inbox: s.bk.filter(b => b.st === 'new').sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time)), user, owner: true };
  }
  if (a === 'trip') {
    const m = /^(\d{4}-\d\d-\d\d)\|([01])\|(\d\d:\d\d)$/.exec(x.key || ''); if (!m || !isDate(m[1]) || !isTime(m[3])) return bad('bad_trip');
    if (x.del) { if ((s.trips[x.key] || {}).busy || people(onTrip(s, m[1], +m[2], m[3])) || onTrip(s, m[1], +m[2], m[3]).some(live)) return bad('has_people'); delete s.trips[x.key]; return save(); }
    const o = Object.assign({}, s.trips[x.key]);
    if ('car' in x) { if (x.car && !carOf(s, x.car)) return bad('bad_car'); if (x.car) o.car = x.car; else delete o.car;
      const size = roof(s, carOf(s, o.car)); for (const b of onTrip(s, m[1], +m[2], m[3])) if ((b.seats || []).some(v => v > size)) b.seats = []; }
    for (const k of ['off', 'full', 'extra']) if (k in x) { if (x[k]) o[k] = true; else delete o[k]; }
    if ('delay' in x) { const d = Math.max(0, Math.min(600, Math.floor(+x.delay || 0))); if (d) o.delay = d; else delete o.delay; }
    if ('busyAdd' in x) { const n = Math.max(0, Math.min(30, (o.busy || 0) + Math.floor(+x.busyAdd || 0))); if (n) o.busy = n; else delete o.busy; }
    s.trips[x.key] = o; return save();
  }
  if (a === 'avail') { if (!isDate(x.date) || !Array.isArray(x.ids)) return bad('bad_request'); s.avail[x.date] = x.ids.filter(i => carOf(s, i)); return save(); }
  if (a === 'bk') {
    const old = x.id ? s.bk.find(b => b.id === x.id) : null; if (x.id && !old) return bad('not_found');
    const st = ['new', 'ok', 'no'].includes(x.st) ? x.st : old ? old.st : 'ok';
    const r = cleanBk(s, Object.assign({}, old || {}, x), true); if (!r.ok) return r;
    if (old) Object.assign(old, r.b, { st }); else s.bk.push(Object.assign({ id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), no: ++s.no, ts: Date.now(), st, src: 'phone' }, r.b));
    return save();
  }
  if (a === 'bkdel') { const i = s.bk.findIndex(b => b.id === x.id); if (i < 0) return bad('not_found'); s.bk.splice(i, 1); return save(); }
  if (a === 'car') {
    const c = x.car || {}, rows = Array.isArray(c.rows) ? c.rows.map(Number) : [];
    if (!txt(c.name, 40) || rows.length < 1 || rows.length > 6 || rows.some((v, i) => !Number.isInteger(v) || v < (i ? 1 : 0) || v > (i ? 4 : 2)) || rows.reduce((p, q) => p + q, 0) < 1) return bad('bad_car');
    const n = { name: txt(c.name, 40), kind: txt(c.kind, 60), rows, dark: !!c.dark, photo: /^[a-z0-9-]{0,30}$/.test(c.photo || '') ? c.photo || '' : '', driver: txt(c.driver, 40), phone: tel(c.phone).slice(0, 15), on: !!c.on };
    const old = c.id ? carOf(s, c.id) : null; if (c.id && !old) return bad('not_found');
    if (old) Object.assign(old, n); else { if (s.cars.length >= 60) return bad('limit'); s.cars.push(Object.assign({ id: /^c[a-z0-9]{4,12}$/.test(c.newId || '') ? c.newId : 'c' + Date.now().toString(36) }, n)); }
    return save();
  }
  if (a === 'cardel') { const i = s.cars.findIndex(c => c.id === x.id); if (i < 0) return bad('not_found'); s.cars.splice(i, 1); for (const k in s.trips) if (s.trips[k].car === x.id) delete s.trips[k].car; return save(); }
  if (a === 'set') {
    const p = x.set || {};
    for (const k of ['showCar', 'seatPick', 'showFree']) if (k in p) s.set[k] = !!p[k];
    if ('times' in p) { if (!Array.isArray(p.times) || p.times.length !== 2 || p.times.some(l => !Array.isArray(l) || l.length > 48 || l.some(t => !isTime(t)))) return bad('bad_times'); s.set.times = p.times.map(l => [...new Set(l)].sort()); }
    if ('wa' in p) { const w = tel(p.wa); if (w.length < 11 || w.length > 15) return bad('bad_phone'); s.set.wa = w; }
    if ('hours' in p) s.set.hours = Math.max(1, Math.min(24, Math.floor(+p.hours || 5)));
    for (const k of ['opName', 'opInn', 'opAddr', 'opOgrn', 'opHours', 'opPermit']) if (k in p) s.set[k] = txt(p[k], 160);
    return save();
  }
  if (a === 'users') return { ok: true, users: [{ login: DEMO_LOGIN, owner: true }] };
  if (a === 'useradd' || a === 'userdel' || a === 'pass') return bad('demo');
  return bad('bad_request');
}
/* ================= режим github =================
   data.json — настройки, машины (без водителей), рейсы и число занятых мест. Файл открытый: личных данных в нём нет.
   auth.json — ключ GitHub, зашифрованный логином и паролем. Без пароля он бесполезен.
   Правки копятся списком и уходят одним сохранением; если файл успели поменять с другого телефона, список применяется к свежей версии. */
const GH = Object.assign({ who: { name: 'sha7mil7-byte', email: 'sha7mil7-byte@users.noreply.github.com' }, owner: 'sha7mil7-byte', repo: 'taksi-komfort-data', branch: 'main', api: 'https://api.github.com', pages: 'https://sha7mil7-byte.github.io/taksi-komfort-data', raw: 'https://raw.githubusercontent.com/sha7mil7-byte/taksi-komfort-data/main' }, window.TK_GH || {});
const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => { let r = ''; for (const c of new Uint8Array(u)) r += String.fromCharCode(c); return btoa(r); };
const unb = t => Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0));
const ITER = 600000;
async function keyOf(login, pass, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(login.trim().toLowerCase() + '\n' + pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(login, pass, token) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), box: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(login, pass, salt, ITER), enc.encode(token))) }; }
async function unlock(login, pass, a) { try { return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb(a.iv) }, await keyOf(login, pass, unb(a.salt), Math.min(5e6, a.iter)), unb(a.box))); } catch (e) { return null; } }
/* чтение без ключа. null — файла нет, undefined — нет связи */
async function grab(url) { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const t0 = Date.now(), r = await fetch(url + '?v=' + t0, { cache: 'no-store', signal: c.signal }), h = Date.parse(r.headers.get('date') || ''); if (h && Date.now() - t0 < 5000) drift = Math.abs(h - Date.now()) > 120000 ? h - Date.now() : 0; return r.status === 404 ? null : r.ok ? await r.json() : undefined; } catch (e) { return undefined; } finally { clearTimeout(t); } }
async function openFile(name) {
  const l = await Promise.all([grab(GH.pages + '/' + name), grab(GH.raw + '/' + name)]), ok = l.filter(Boolean);
  if (ok.length) return ok.sort((p, q) => (q.ts || 0) - (p.ts || 0))[0];
  return l[0] === null || l[1] === null ? null : undefined;
}
async function api(method, name, token, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  let r; try { r = await fetch(`${GH.api}/repos/${GH.owner}/${GH.repo}/contents/${name}${method === 'GET' ? '?ref=' + GH.branch + '&t=' + Date.now() : ''}`, { method, cache: 'no-store', signal: c.signal, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined }); } catch (e) { clearTimeout(t); return { status: 0 }; }
  let j = null; try { j = await r.json(); } catch (e) {} clearTimeout(t);
  if (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test((j && j.message) || ''))) return { status: 429, j };   // лимит запросов, а не права ключа
  return { status: r.status, j };
}
const why = st => st === 0 ? 'network' : st === 401 ? 'key_dead' : st === 403 || st === 404 ? 'key_rights' : st === 429 ? 'too_often' : 'gh';
async function readFile(name, token) { const r = await api('GET', name, token); if (r.status === 404) return { ok: true, sha: undefined, data: null }; if (r.status !== 200) return bad(why(r.status)); try { return { ok: true, sha: r.j.sha, data: JSON.parse(dec.decode(unb(r.j.content))) }; } catch (e) { return bad('gh'); } }
const writeFile = (name, token, data, sha, message) => api('PUT', name, token, { message, branch: GH.branch, sha, author: GH.who, committer: GH.who, content: b64(enc.encode(JSON.stringify(data, null, 1))) });
/* в открытый файл уходит только это: без водителей, броней и телефонов пассажиров */
function strip(s) {
  const old = addDays(moscow().date, -2), keep = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => k.slice(0, 10) >= old && (Array.isArray(v) ? v.length : Object.keys(v).length)));
  return { v: 1, ts: Date.now(), set: s.set, cars: s.cars.map(({ driver, phone, ...c }) => c), avail: keep(s.avail), trips: keep(s.trips) };
}
/* чужому файлу не верим: недостающее берём из обычных настроек */
function wake(d) {
  const s = defaults(); if (!d || typeof d !== 'object') return s; d = JSON.parse(JSON.stringify(d));       // исходник не трогаем: правки накладываются каждый раз заново
  if (d.set) { const t = d.set.times; Object.assign(s.set, d.set); if (!(Array.isArray(t) && t.length === 2 && t.every(l => Array.isArray(l) && l.every(isTime)))) s.set.times = defaults().set.times; s.set.wa = tel(s.set.wa); if (s.set.wa.length < 11 || s.set.wa.length > 15) s.set.wa = defaults().set.wa; s.set.seatPick = false; }
  for (const k of ['showCar', 'showFree']) s.set[k] = s.set[k] === true; s.set.hours = Math.max(1, Math.min(24, Math.floor(+s.set.hours) || 5)); for (const k of ['opName', 'opInn', 'opAddr', 'opOgrn', 'opHours', 'opPermit']) s.set[k] = txt(s.set[k], 160);
  const id = v => typeof v === 'string' && /^[a-z0-9-]{1,30}$/.test(v), int = (v, m) => Math.max(0, Math.min(m, Math.floor(+v) || 0));
  if (Array.isArray(d.cars)) s.cars = d.cars.filter(c => c && id(c.id) && Array.isArray(c.rows) && c.rows.length && c.rows.length < 7 && c.rows.every(v => Number.isInteger(v) && v >= 0 && v < 5)).slice(0, 60).map(c => ({ id: c.id, name: txt(c.name, 40), kind: txt(c.kind, 60), rows: c.rows, dark: !!c.dark, photo: id(c.photo) ? c.photo : '', on: c.on !== false, driver: '', phone: '' }));
  { const seen = new Set(); for (const c of s.cars) { let k = 2; const base = c.id.slice(0, 26); while (seen.has(c.id)) c.id = base + '-' + k++; seen.add(c.id); } }   // одинаковые номера машин разводим
  if (d.avail && typeof d.avail === 'object') for (const k in d.avail) if (isDate(k) && Array.isArray(d.avail[k])) s.avail[k] = d.avail[k].filter(id);
  if (d.trips && typeof d.trips === 'object') for (const k in d.trips) { const m = k.split('|'), o = d.trips[k]; if (m.length !== 3 || !isDate(m[0]) || !/^[01]$/.test(m[1]) || !isTime(m[2]) || !o || typeof o !== 'object') continue; const n = {}; if (id(o.car)) n.car = o.car; for (const f of ['off', 'full', 'extra']) if (o[f]) n[f] = true; if (int(o.delay, 600)) n.delay = int(o.delay, 600); if (int(o.busy, 30)) n.busy = int(o.busy, 30); s.trips[k] = n; }
  return s;
}
const g = { base: null, at: 0, busy: null };
const ops = () => LS.get('tk-gh-ops') || [];
const drivers = () => LS.get('tk-gh-drivers') || {};
const withDrivers = s => { const d = drivers(); for (const c of s.cars) if (d[c.id]) Object.assign(c, d[c.id]); return s; };
function replay(data, list) { const s = wake(data), miss = []; for (const o of (list || ops())) { const r = apply(s, o.a, JSON.parse(JSON.stringify(o.x)), ''); if (!r.ok) miss.push(r.reason); } return { s, miss }; }
async function github(a, x) {
  x = x || {};
  if (a === 'pub' || a === 'book') {
    let d = await openFile('data.json'); const stale = d === undefined; if (d) LS.set('tk-gh-last', d); if (stale) d = LS.get('tk-gh-last');
    const s = wake(d); if (a === 'pub') return Object.assign(pub(s), { stale });
    const r = cleanBk(s, Object.assign({}, x, { anon: true }), false); return r.ok ? { ok: true, no: 0 } : r;       // только проверяем места; заявка никуда не отправляется и не хранится
  }
  let me = LS.get('tk-gh-me'); if (me && me.token && Date.now() - (me.at || 0) > 30 * 864e5) { if (me.at) { LS.set('tk-gh-me', null); me = null; } else LS.set('tk-gh-me', Object.assign(me, { at: Date.now() })); }
  if (a === 'me') {
    if (me && me.token) return { ok: true, setup: true, gh: true, user: me.login, owner: true };
    const au = await openFile('auth.json'); if (au === undefined) return bad('network');
    if (au) return { ok: true, setup: true, gh: true, user: '' };
    return Object.assign(demo('me'), { gh: false });
  }
  if (a === 'connect') {                                         // первый вход, забытый пароль или новый ключ
    const login = txt(x.login, 30).toLowerCase(), token = String(x.token || '').trim();
    if (!/^[a-z][a-z0-9_.-]{2,29}$/.test(login)) return bad('bad_login'); if (String(x.pass || '').length < 12) return bad('short12'); if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) return bad('key_form');
    const cur = await readFile('auth.json', token); if (!cur.ok) return cur;
    const w = await writeFile('auth.json', token, Object.assign(await lock(login, x.pass, token), { ts: Date.now() }), cur.sha, 'Update access'); if (w.status !== 200 && w.status !== 201) return bad(why(w.status));
    const d = await readFile('data.json', token); if (!d.ok) return d;
    if (!d.data) { const w2 = await writeFile('data.json', token, strip(defaults()), undefined, 'First data'); if (w2.status !== 201) return bad(why(w2.status)); }
    LS.set('tk-gh-me', { login, token, at: Date.now() }); g.base = null; return { ok: true };
  }
  if (a === 'login') {
    const au = await openFile('auth.json'); if (au === undefined) return bad('network'); if (!au) return demo('login', x);
    const token = await unlock(String(x.login || ''), String(x.pass || ''), au); if (!token) return bad('denied');
    const t = await readFile('data.json', token); if (!t.ok) return t;
    LS.set('tk-gh-me', { login: txt(x.login, 30).toLowerCase(), token, at: Date.now() }); g.base = null; return { ok: true };
  }
  if (a === 'logout') { LS.set('tk-gh-me', null); LS.set('tk-gh-ops', null); LS.set('tk-gh-base', null); g.base = null; return demo('logout'); }
  if (!me || !me.token) return demo(a, x);                        // не подключено — показ
  if (a === 'all') {
    if (!g.base || x.fresh || Date.now() - g.at > 15000) { const r = await readFile('data.json', me.token); if (!r.ok) { if (r.reason === 'key_dead') { LS.set('tk-gh-me', null); return bad('auth'); } if (!g.base) { const b = LS.get('tk-gh-base'); if (!b) return r; g.base = b; } g.off = true; } else { g.base = r.data || strip(defaults()); g.at = Date.now(); g.off = false; LS.set('tk-gh-base', g.base); } }   // без сети — последние известные данные (в них нет личного)
    const rs = replay(g.base).s, busy = {}; for (const k in rs.trips) if (rs.trips[k].busy && !rs.trips[k].off) { const d = k.slice(0, 10); busy[d] = (busy[d] || 0) + rs.trips[k].busy; }
    return Object.assign(apply(withDrivers(rs), 'all', x, me.login), { busy, pending: ops().length, saved: g.base.ts || 0, offline: !!g.off });
  }
  if (a === 'discard') { LS.set('tk-gh-ops', null); return { ok: true }; }
  if (a === 'publish') {
    if (g.busy) return g.busy;
    g.busy = (async () => {
      for (let i = 0; i < 4; i++) {
        const list = ops(), r = await readFile('data.json', me.token); if (!r.ok) return r;
        const was = new Set(Array.isArray(r.data && r.data.done) ? r.data.done : []), todo = list.filter(o => !o.id || !was.has(o.id));      // правки, которые уже дошли (ответ потерялся), второй раз не применяем
        if (!todo.length) { LS.set('tk-gh-ops', ops().slice(list.length)); g.base = r.data; g.at = Date.now(); g.off = false; return { ok: true, skipped: 0 }; }
        const { s, miss } = replay(r.data, todo), out = strip(s); out.done = [...was].concat(todo.map(o => o.id).filter(Boolean)).slice(-300);
        const w = await writeFile('data.json', me.token, out, r.sha, 'Update trips');
        if (w.status === 200 || w.status === 201) { LS.set('tk-gh-ops', ops().slice(list.length)); g.base = out; g.at = Date.now(); g.off = false; LS.set('tk-gh-base', out); return { ok: true, skipped: miss.length }; }
        if (w.status !== 409 && w.status !== 422) return bad(why(w.status));
        await new Promise(z => setTimeout(z, 300 + Math.random() * 500));          // файл только что сохранили с другого телефона
      }
      return bad('gh');
    })(); try { return await g.busy; } finally { g.busy = null; }
  }
  if (a === 'pass') {
    if (String(x.pass || '').length < 12) return bad('short12');
    const au = await readFile('auth.json', me.token); if (!au.ok) return au; if (!au.data || !await unlock(me.login, String(x.old || ''), au.data)) return bad('denied');
    const w = await writeFile('auth.json', me.token, Object.assign(await lock(me.login, x.pass, me.token), { ts: Date.now() }), au.sha, 'Update access'); return w.status === 200 ? { ok: true } : bad(why(w.status));
  }
  if (!MUT.has(a) || a === 'bk' || a === 'bkdel') return bad('bad_request');
  const s = replay(g.base).s, y = JSON.parse(JSON.stringify(x)); if (a === 'car' && y.car && !y.car.id) { y.car.newId = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  const r = apply(s, a, JSON.parse(JSON.stringify(y)), ''); if (!r.ok) return r;
  if (a === 'car') { const d = drivers(), id = y.car.id || y.car.newId; d[id] = { driver: txt(y.car.driver, 40), phone: tel(y.car.phone).slice(0, 15) }; LS.set('tk-gh-drivers', d); delete y.car.driver; delete y.car.phone; }   // водители — только в этом телефоне
  let l = ops(); const last = l[l.length - 1];
  if (!g.busy && last && last.a === 'trip' && a === 'trip' && last.x.key === y.key && !y.del && !last.x.del) { const sum = (last.x.busyAdd || 0) + (y.busyAdd || 0); Object.assign(last.x, y); if (sum) last.x.busyAdd = sum; else delete last.x.busyAdd; if (Object.keys(last.x).length === 1) l.pop(); } else l.push({ a, x: y, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) });
  LS.set('tk-gh-ops', l); return { ok: true };
}
async function call(a, data) {
  if (window.TK_MODE === 'github') return JSON.parse(JSON.stringify(await github(a, data)));
  if (window.TK_MODE !== 'server') return JSON.parse(JSON.stringify(demo(a, data)));
  try {
    const r = await fetch('api.php?a=' + encodeURIComponent(a), { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-TK': '1' }, body: JSON.stringify(data || {}) });
    return await r.json();
  } catch (e) { return bad('network'); }
}
const ERR = { short12: 'Пароль — не короче 12 символов. Лучше три-четыре слова подряд.', key_form: 'Это не похоже на ключ GitHub. Он начинается с github_pat_.', key_dead: 'Ключ GitHub закончился или удалён. Создайте новый.', key_rights: 'У ключа нет доступа. Проверьте, что выбран репозиторий taksi-komfort-data и право Contents: Read and write.', gh: 'GitHub сейчас не сохранил. Правки не потеряны, попробуйте ещё раз.', network: 'Нет связи. Проверьте интернет и повторите.', denied: 'Неверный логин или пароль.', wait: 'Слишком много попыток. Подождите 5 минут.', auth: 'Нужно войти заново.', full: 'На этот рейс столько мест уже нет. Выберите другое время.', gone: 'Этот рейс уже ушёл. Выберите другое время.', past: 'Это время сегодня уже прошло. Выберите другое время или завтрашний день.', seat_taken: 'Это место только что заняли. Выберите другое.', bad_trip: 'Этого рейса больше нет. Выберите другое время.', contact: 'Проверьте имя и телефон.', agree: 'Нужно согласие на обработку данных.', too_often: 'Слишком много заявок подряд. Позвоните нам.', bad_n: 'Проверьте, сколько человек едет.', bad_car: 'Проверьте название и места в машине.', bad_phone: 'Проверьте номер телефона.', bad_times: 'Проверьте время рейсов.', has_people: 'На рейсе есть люди. Сначала перенесите или удалите их.', short: 'Пароль — не короче 8 символов.', bad_login: 'Логин — от 3 букв или цифр, латиницей.', exists: 'Такой логин уже есть.', code: 'Неверный код установки.', demo: 'В показе это выключено. На настоящем сайте работает.', not_found: 'Запись уже удалена.', owner: 'Это может только владелец.', no_write: 'Сервер не может сохранить данные.' };
window.TK = { month, horizon, readRequest, MONTHS, call, demo, DIRS, moscow, addDays, addMin, mins, dlabel, pl, esc, tel, nice, cap, takenSeats, parse, WD, MON, err: r => ERR[r && r.reason] || 'Не получилось. Попробуйте ещё раз.', resetDemo() { mem = null; try { localStorage.removeItem(DB); } catch (e) {} } };
})();

/* Такси Комфорт — общая логика сайта и панели диспетчера.
   TK.call(действие, данные) ходит в api.php (режим server) или во встроенную копию сервера (режим demo). */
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
const moscow = () => { const d = new Date(Date.now() + 3 * 3600e3).toISOString(); return { date: d.slice(0, 10), time: d.slice(11, 16) }; };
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
    set: { showCar: false, seatPick: false, showFree: false, times: [ev(4, 20), ev(6, 20)], wa: '79375882939', hours: 5, opName: '', opInn: '', opAddr: '' },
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
    add('ok', 'phone', d, 0, '20:00', 5, 'Азат', { addr: 'ул. Чайковского, 3' });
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
const people = list => list.filter(live).reduce((a, b) => a + b.n, 0);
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
function takenSeats(list, size) {
  const set = new Set(); let loose = 0;
  for (const b of list.filter(live)) { let k = 0; for (const x of b.seats || []) if (x <= size && !set.has(x)) { set.add(x); k++; } loose += Math.max(0, b.n - k); }
  for (let i = size; i > 0 && loose > 0; i--) if (!set.has(i)) { set.add(i); loose--; }
  return [...set].sort((a, b) => a - b);
}
function pubTrip(s, date, dir, time) {
  const o = s.trips[date + '|' + dir + '|' + time] || {}; if (o.off) return null;
  const car = carOf(s, o.car), list = onTrip(s, date, dir, time), n = people(list), size = roof(s, car), r = { t: time, delay: o.delay || 0, full: !!o.full || n >= size };
  if (car && s.set.showCar) r.car = car.id;
  if (car && (s.set.showFree || s.set.seatPick)) r.free = r.full ? 0 : size - n;
  if (car && s.set.seatPick) { r.rows = car.rows; r.dark = car.dark; r.taken = takenSeats(list, size); }
  return r;
}
function pub(s) {
  const now = moscow(), days = [];
  for (let i = 0; i < 14; i++) { const d = addDays(now.date, i); days.push({ date: d, trips: [0, 1].map(r => timesOf(s, d, r).map(t => pubTrip(s, d, r, t)).filter(Boolean)) }); }
  return { ok: true, now, set: { showCar: s.set.showCar, seatPick: s.set.seatPick, showFree: s.set.showFree, times: s.set.times, wa: s.set.wa, opName: s.set.opName, opInn: s.set.opInn, opAddr: s.set.opAddr },
    cars: s.cars.filter(c => c.on).map(c => ({ id: c.id, name: c.name, kind: c.kind, rows: c.rows, dark: c.dark, photo: c.photo })), days };
}
/* проверка брони; admin=true — диспетчер может ставить сверх мест (панель предупредит) */
function cleanBk(s, x, admin) {
  const now = moscow(), kind = ['trip', 'flex', 'parcel'].includes(x.kind) ? x.kind : 'trip';
  if (!isDate(x.date) || !isDir(x.dir) || !isTime(x.time)) return bad('bad_trip');
  if (!admin && (x.date < now.date || x.date > addDays(now.date, 13))) return bad('bad_trip');
  const n = kind === 'parcel' ? 0 : Math.floor(+x.n || 0);
  if (kind !== 'parcel' && (n < 1 || n > 20)) return bad('bad_n');
  const name = txt(x.name, 40), phone = tel(x.phone);
  if (!admin && (!name || phone.length < 11 || phone.length > 15)) return bad('contact');
  if (phone && (phone.length < 11 || phone.length > 15)) return bad('contact');
  let seats = [];
  if (kind === 'trip') {
    const key = x.date + '|' + x.dir + '|' + x.time, o = s.trips[key] || {}, car = carOf(s, o.car), list = onTrip(s, x.date, x.dir, x.time).filter(b => b.id !== x.id), size = roof(s, car);
    if (Array.isArray(x.seats)) seats = [...new Set(x.seats.map(Number))].filter(v => Number.isInteger(v) && v >= 1 && v <= size);
    if (seats.length > n) return bad('seats');
    if (!admin) {
      if (o.off || !timesOf(s, x.date, x.dir).includes(x.time)) return bad('bad_trip');
      if (x.date === now.date && mins(x.time) + (o.delay || 0) <= mins(now.time)) return bad('gone');
      if (o.full || people(list) + n > size) return bad('full');
      if (!s.set.seatPick || !car) seats = [];
      const tk = takenSeats(list, size); if (seats.some(v => tk.includes(v))) return bad('seat_taken');
    }
  } else if (kind === 'parcel' && !admin) {
    const o = s.trips[x.date + '|' + x.dir + '|' + x.time] || {};
    if (o.off || !timesOf(s, x.date, x.dir).includes(x.time)) return bad('bad_trip');
  }
  return { ok: true, b: { kind, date: x.date, dir: x.dir, time: x.time, fk: x.fk === 'arr' ? 'arr' : 'dep', n, seats, name, phone, addr: txt(x.addr, 120), to: txt(x.to, 160), kid: !!x.kid, bag: !!x.bag, note: txt(x.note, 200) } };
}
function adminDay(s, date) {
  return [0, 1].map(dir => timesOf(s, date, dir).map(t => {
    const o = s.trips[date + '|' + dir + '|' + t] || {}, list = onTrip(s, date, dir, t);
    return { key: date + '|' + dir + '|' + t, t, dir, car: carOf(s, o.car) ? o.car : '', off: !!o.off, full: !!o.full, extra: !!o.extra, delay: o.delay || 0, n: people(list), bk: list.filter(live) };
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
  if (a === 'all') {
    if (!isDate(x.date)) return bad('bad_request');
    return { ok: true, now: moscow(), set: s.set, cars: s.cars, avail: s.avail[x.date] || [], day: adminDay(s, x.date), inbox: s.bk.filter(b => b.st === 'new').sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time)), user, owner: true };
  }
  if (a === 'trip') {
    const m = /^(\d{4}-\d\d-\d\d)\|([01])\|(\d\d:\d\d)$/.exec(x.key || ''); if (!m || !isDate(m[1]) || !isTime(m[3])) return bad('bad_trip');
    if (x.del) { if (people(onTrip(s, m[1], +m[2], m[3])) || onTrip(s, m[1], +m[2], m[3]).some(live)) return bad('has_people'); delete s.trips[x.key]; return save(); }
    const o = Object.assign({}, s.trips[x.key]);
    if ('car' in x) { if (x.car && !carOf(s, x.car)) return bad('bad_car'); if (x.car) o.car = x.car; else delete o.car;
      const size = roof(s, carOf(s, o.car)); for (const b of onTrip(s, m[1], +m[2], m[3])) if ((b.seats || []).some(v => v > size)) b.seats = []; }
    for (const k of ['off', 'full', 'extra']) if (k in x) { if (x[k]) o[k] = true; else delete o[k]; }
    if ('delay' in x) { const d = Math.max(0, Math.min(600, Math.floor(+x.delay || 0))); if (d) o.delay = d; else delete o.delay; }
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
    if (old) Object.assign(old, n); else { if (s.cars.length >= 60) return bad('limit'); s.cars.push(Object.assign({ id: 'c' + Date.now().toString(36) }, n)); }
    return save();
  }
  if (a === 'cardel') { const i = s.cars.findIndex(c => c.id === x.id); if (i < 0) return bad('not_found'); s.cars.splice(i, 1); for (const k in s.trips) if (s.trips[k].car === x.id) delete s.trips[k].car; return save(); }
  if (a === 'set') {
    const p = x.set || {};
    for (const k of ['showCar', 'seatPick', 'showFree']) if (k in p) s.set[k] = !!p[k];
    if ('times' in p) { if (!Array.isArray(p.times) || p.times.length !== 2 || p.times.some(l => !Array.isArray(l) || l.length > 48 || l.some(t => !isTime(t)))) return bad('bad_times'); s.set.times = p.times.map(l => [...new Set(l)].sort()); }
    if ('wa' in p) { const w = tel(p.wa); if (w.length < 11 || w.length > 15) return bad('bad_phone'); s.set.wa = w; }
    if ('hours' in p) s.set.hours = Math.max(1, Math.min(24, Math.floor(+p.hours || 5)));
    for (const k of ['opName', 'opInn', 'opAddr']) if (k in p) s.set[k] = txt(p[k], 160);
    return save();
  }
  if (a === 'users') return { ok: true, users: [{ login: DEMO_LOGIN, owner: true }] };
  if (a === 'useradd' || a === 'userdel' || a === 'pass') return bad('demo');
  return bad('bad_request');
}
async function call(a, data) {
  if (window.TK_MODE !== 'server') return JSON.parse(JSON.stringify(demo(a, data)));
  try {
    const r = await fetch('api.php?a=' + encodeURIComponent(a), { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-TK': '1' }, body: JSON.stringify(data || {}) });
    return await r.json();
  } catch (e) { return bad('network'); }
}
const ERR = { network: 'Нет связи с сервером. Проверьте интернет и повторите.', denied: 'Неверный логин или пароль.', wait: 'Слишком много попыток. Подождите 5 минут.', auth: 'Нужно войти заново.', full: 'На этот рейс столько мест уже нет. Выберите другое время.', gone: 'Этот рейс уже ушёл. Выберите другое время.', seat_taken: 'Это место только что заняли. Выберите другое.', bad_trip: 'Этого рейса больше нет. Выберите другое время.', contact: 'Проверьте имя и телефон.', agree: 'Нужно согласие на обработку данных.', too_often: 'Слишком много заявок подряд. Позвоните нам.', bad_n: 'Проверьте, сколько человек едет.', bad_car: 'Проверьте название и места в машине.', bad_phone: 'Проверьте номер телефона.', bad_times: 'Проверьте время рейсов.', has_people: 'На рейсе есть люди. Сначала перенесите или удалите их.', short: 'Пароль — не короче 8 символов.', bad_login: 'Логин — от 3 букв или цифр, латиницей.', exists: 'Такой логин уже есть.', code: 'Неверный код установки.', demo: 'В показе это выключено. На настоящем сайте работает.', not_found: 'Запись уже удалена.', owner: 'Это может только владелец.', no_write: 'Сервер не может сохранить данные.' };
window.TK = { call, demo, DIRS, moscow, addDays, addMin, mins, dlabel, pl, esc, tel, nice, cap, takenSeats, parse, WD, MON, err: r => ERR[r && r.reason] || 'Не получилось. Попробуйте ещё раз.', resetDemo() { mem = null; try { localStorage.removeItem(DB); } catch (e) {} } };
})();

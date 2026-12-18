{
if (top !== self && !(() => { try { return top.location.host === location.host; } catch (e) { return false; } })()) { document.body.textContent = ''; throw new Error('framed'); }        // панель нельзя встроить в чужую страницу
const { call, month, horizon, readRequest, DIRS, moscow, addDays, addMin, mins, dlabel, pl, esc, tel, nice, cap, parse, WD, err } = TK;
const $ = id => document.getElementById(id), app = $('app'), dlg = $('dlg');
if (typeof dlg.showModal !== 'function') {                         // старые iPhone (до iOS 15.4): окно без встроенной поддержки
  Object.defineProperty(dlg, 'open', { get: () => dlg.hasAttribute('open') });
  dlg.showModal = () => dlg.setAttribute('open', ''); dlg.close = () => dlg.removeAttribute('open');
}
const S = { tab: 'trips', date: '', dir: 0, open: '', d: null, me: null, sheet: null, users: null };
const ICON = { trips: '<path d="M4 6h16M4 12h16M4 18h10"/>', inbox: '<path d="M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5"/>', cars: '<path d="M3 16v-4l3-6h10l5 6v4zM3 12h18"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' };
const said = m => S.me.gh ? 'Готово. Осталось выложить на сайт' : m;
let tt; const toast = m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 2600); (dlg.open ? dlg : document.body).append(t); };
const car = id => S.d.cars.find(c => c.id === id);
const photo = c => c && c.photo ? `<img class="ph" src="${esc(c.photo)}-s.webp" alt="">` : '<span class="ph"></span>';
const isPast = t => S.date < S.d.now.date || (S.date === S.d.now.date && mins(t.t) + t.delay <= mins(S.d.now.time));
const dayName = d => d === S.d.now.date ? 'Сегодня' : d === addDays(S.d.now.date, 1) ? 'Завтра' : WD[parse(d).getUTCDay()];
const route = b => DIRS[b.dir].name;
const when = b => dlabel(b.date) + ', ' + b.time;
const digitsLink = (p, t) => 'https://wa.me/' + tel(p) + '?text=' + encodeURIComponent(t);

/* ---------- загрузка ---------- */
async function load(quiet) {
  const r = await call('all', { date: S.date });
  if (!r.ok) { if (r.reason === 'auth') { S.me.user = ''; stop(); return drawLogin(); } if (!quiet) toast(err(r)); return false; }
  if (S.date < r.now.date) { S.date = r.now.date; return load(quiet); }       // наступил новый день
  if (r.offline && !S.offShown) toast('Нет связи. Показаны последние данные, правки сохранятся в телефоне.'); S.offShown = r.offline;
  S.d = r; draw(); return true;
}
async function act(a, data, done) {                       // сохранить и перечитать
  const r = await call(a, data);
  if (!r.ok) { if (r.reason === 'auth') { dlg.close(); S.me.user = ''; stop(); drawLogin(); } toast(err(r)); return false; }
  await load(true); if (done) toast(done); return true;
}
let timer; const stop = () => clearInterval(timer);
const typing = () => dlg.open || /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName);
function poll() { stop(); timer = setInterval(() => { if (!document.hidden && !typing()) load(true); }, 20000); }
async function start() {
  S.me = await call('me'); $('demo').hidden = window.TK_MODE === 'server' || !!S.me.gh;
  if (!S.me.ok) { app.innerHTML = `<div class="empty">${esc(err(S.me))}</div>`; return; }
  if (!S.me.user) return drawLogin();
  const n = moscow(); S.date = n.time >= '18:00' ? addDays(n.date, 1) : n.date;      // вечером диспетчер собирает завтрашний день
  if (await load()) poll();
}

/* ---------- вход ---------- */
function drawLogin() {
  $('tabs').hidden = true; bar(); if (dlg.open) dlg.close(); const first = !S.me.setup, d = S.me.demo;
  app.innerHTML = `<form class="card login" id="lf"><h1>${first ? 'Первый вход' : 'Вход для диспетчера'}</h1>
  <p class="mut">${first ? 'Придумайте логин и пароль. Код установки лежит в файле «Как установить».' : 'Рейсы, машины и заявки «Такси Комфорт».'}</p>
  ${first ? '<label for="lc">Код установки</label><input id="lc" autocomplete="off" required>' : ''}
  <label for="ll">Логин</label><input id="ll" autocomplete="username" autocapitalize="none" spellcheck="false" required>
  <label for="lp">Пароль</label><input id="lp" type="password" autocomplete="${first ? 'new-password' : 'current-password'}" required>
  ${first ? '<p class="mut">Не короче 8 символов.</p>' : ''}
  <p class="msg" id="lm" role="alert"></p><button class="b r full" type="submit">${first ? 'Создать и войти' : 'Войти'}</button>
  ${d ? `<p class="mut">Для показа: логин <b>${esc(d.login)}</b>, пароль <b>${esc(d.pass)}</b>. ${window.TK_MODE === 'github' ? 'Чтобы изменения видели все, подключите панель.' : 'На настоящем сайте вы зададите свои.'}</p>` : ''}${window.TK_MODE === 'github' ? `<button type="button" class="b full" data-a="connect" style="margin-top:10px">${S.me.gh ? 'Забыли пароль или закончился ключ' : 'Подключить настоящую работу'}</button>` : ''}</form>`;
}
function drawConnect() {
  const again = S.me.gh;
  app.innerHTML = `<form class="card login" id="gf" style="max-width:560px;margin-top:20px"><h1>${again ? 'Новый ключ и пароль' : 'Подключить панель'}</h1>
  <p class="mut">Делается один раз, владельцем аккаунта GitHub. Ключ даёт панели право сохранять машины и рейсы. Больше ни к чему доступа у него нет.</p>
  <ol class="steps"><li><a href="https://github.com/settings/personal-access-tokens/new?name=taksi-komfort&description=Taksi+Komfort+panel&expires_in=365&contents=write" target="_blank" rel="noopener">Откройте создание ключа на GitHub</a> и войдите в свой аккаунт. GitHub попросит подтвердить вход кодом из почты.</li><li>Repository access: выберите <b>Only select repositories</b>, в списке — <b>taksi-komfort-data</b>. Только его.</li><li>Permissions: у строки <b>Contents</b> должно стоять <b>Read and write</b>.</li><li>Нажмите <b>Generate token</b>, скопируйте ключ и вставьте сюда.</li></ol>
  <label for="g1">1. Ключ GitHub</label><div class="inl"><input id="g1" type="password" autocomplete="off" required><button type="button" class="b y" data-a="gpaste">Вставить ключ</button></div>
  <label for="g2">2. Логин для входа в панель</label><input id="g2" autocomplete="username" autocapitalize="none" spellcheck="false" value="husraf" required>
  <label for="g3">3. Пароль</label><div class="inl"><input id="g3" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" minlength="12" required><button type="button" class="b y" data-a="ggen">Придумать пароль</button></div><p class="mut" id="gn">Можно и свой, от 12 символов. Сохраните логин и пароль: восстановить их нельзя.</p><button type="button" class="b sm" data-a="gsave" id="gs" hidden>Скопировать логин и пароль</button>
  <p class="msg" id="lm" role="alert"></p><button class="b r full" type="submit">Подключить</button><button type="button" class="b full" data-a="back" style="margin-top:8px">Назад</button></form>`;
}

/* правки копятся и уходят на сайт одним нажатием */
function bar() { const n = S.me && S.me.user && S.me.gh && S.d ? S.d.pending || 0 : 0; $('pub').hidden = !n; document.body.classList.toggle('haspub', !!n); if (n) $('pubt').textContent = 'Не на сайте: ' + pl(n, 'правка', 'правки', 'правок'); }
/* ---------- экраны ---------- */
function draw() {
  const n = S.d.inbox.length; document.title = (n ? '(' + n + ') ' : '') + 'Диспетчер — Такси Комфорт';
  $('tabs').hidden = false; bar(); const gh = S.me.gh; $('tabs').firstChild.style.gridTemplateColumns = gh ? 'repeat(3,1fr)' : '';
  $('tabs').firstChild.innerHTML = [['trips', 'Рейсы'], ['inbox', 'Заявки'], ['cars', 'Машины'], ['set', 'Настройки']].filter(t => !gh || t[0] !== 'inbox').map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab === k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${l}${k === 'inbox' && n ? `<i>${n}</i>` : ''}</button>`).join('');
  const x = document.querySelector('.days') ? document.querySelector('.days').scrollLeft : 0;
  ({ trips: drawTrips, inbox: drawInbox, cars: drawCars, set: drawSet })[S.tab]();
  if (document.querySelector('.days')) document.querySelector('.days').scrollLeft = x;
}
function drawTrips() {
  const D = S.d, t0 = D.now.date, av = D.avail, all = D.day[0].concat(D.day[1]).filter(t => !t.off && !isPast(t)), need = all.filter(t => t.n && !t.car).length;
  const line = D.cars.filter(c => c.on);
  app.innerHTML = `<div class="days" aria-label="День">${[0, 1, 2].map(i => { const d = addDays(t0, i); return `<button type="button" class="day" data-day="${d}" aria-pressed="${d === S.date}">${dayName(d)}<b>${parse(d).getUTCDate()}</b></button>`; }).join('')}<button type="button" class="day" data-a="cal" aria-pressed="${S.date > addDays(t0, 2)}">${S.date > addDays(t0, 2) ? dayName(S.date) : 'Другой'}<b>${S.date > addDays(t0, 2) ? parse(S.date).getUTCDate() : 'день'}</b></button></div>
  <p class="mut" style="margin:0 0 4px">${dlabel(S.date)}, время московское: ${D.now.time}</p>${S.me.gh ? '<button type="button" class="b y full" data-a="req" style="margin-top:8px">Добавить заявку из сообщения</button>' : ''}
  <section class="card"><h2>Кто едет ${S.date === t0 ? 'сегодня' : S.date === addDays(t0, 1) ? 'завтра' : dlabel(S.date)}</h2>
  <p class="mut">Обзвонили водителей — отметьте, кто выходит. ${av.length ? 'Отмечено: ' + av.length + '.' : 'Пока никто не отмечен.'}</p>
  <div class="who">${line.map(c => `<button type="button" class="chip" data-av="${esc(c.id)}" aria-pressed="${av.includes(c.id)}">${av.includes(c.id) ? '✓ ' : ''}${esc(c.name)}<small>${esc(c.driver || 'водитель не указан')} · ${pl(cap(c), 'место', 'места', 'мест')}</small></button>`).join('') || '<p class="mut">Добавьте машины во вкладке «Машины».</p>'}</div></section>
  ${need ? `<p class="mut warn" style="margin-top:12px">${pl(need, 'рейс', 'рейса', 'рейсов')} с пассажирами без машины.</p>` : ''}
  <div class="seg">${DIRS.map((d, i) => { const k = D.day[i].reduce((a, t) => a + t.n, 0); return `<button type="button" data-dir="${i}" aria-pressed="${S.dir === i}">${d.name}<br><small>${pl(k, 'пассажир', 'пассажира', 'пассажиров')}</small></button>`; }).join('')}</div>
  ${S.me.gh ? '' : ''}<div class="trips">${D.day[S.dir].map(tripCard).join('') || '<div class="empty">Рейсов нет.</div>'}</div>
  <button type="button" class="b full" data-a="extra" style="margin-top:12px">Добавить рейс в другое время</button>`;
}
function tripCard(t) {
  const c = car(t.car), size = cap(c), over = c && t.n > size, open = S.open === t.key, fresh = t.bk.filter(b => b.st === 'new').length, parcels = t.bk.filter(b => b.kind === 'parcel').length;
  const line = t.off ? 'Рейс отменён' : c ? esc(c.name) : 'Машина не назначена';
  const sub = t.off ? (t.n ? `<small class="over">Предупредите людей: ${t.n}</small>` : '') : over ? `<small class="over">Не хватает мест: ${t.n - size}</small>` : c ? `<small>${esc(c.driver || 'водитель не указан')}${t.full ? ' · набор закрыт' : ''}</small>` : t.n ? '<small class="warn">Нужна машина</small>' : t.full ? '<small>Набор закрыт</small>' : `<small>${S.me.gh ? 'Пока никто не записан' : 'Заявок пока нет'}</small>`;
  return `<article class="tr${t.off ? ' off' : ''}${isPast(t) ? ' past' : ''}"><button type="button" class="hd" data-open="${t.key}" aria-expanded="${open}"><span class="t">${t.delay ? addMin(t.t, t.delay) + '<s>' + t.t + '</s>' : t.t}</span><span class="c">${line}${sub}${fresh ? ` <span class="tag new">новых: ${fresh}</span>` : ''}${t.delay ? ` <span class="tag">+${t.delay} мин</span>` : ''}${parcels ? ` <span class="tag">посылок: ${parcels}</span>` : ''}</span><span class="n">${t.n}${c ? ' / ' + size : ''}<small>${c && !over ? 'свободно ' + (size - t.n) : 'человек'}</small></span></button>
  ${open ? `<div class="body"><div class="acts">${t.off ? '' : `<button type="button" class="b sm ${c ? '' : 'y'}" data-a="pickcar" data-k="${t.key}">${c ? 'Поменять машину' : 'Поставить машину'}</button>${S.me.gh ? '' : `<button type="button" class="b sm k" data-a="phone" data-k="${t.key}">Записать по телефону</button>`}`}${c && t.bk.length && !t.off ? `<button type="button" class="b sm" data-a="list" data-k="${t.key}">Список водителю</button>` : ''}</div>
  ${S.me.gh && !t.off ? `<div class="busy"><span>Занято мест</span><div class="cnt"><button type="button" data-busy="-1" data-k="${t.key}" aria-label="Меньше" ${t.busy ? '' : 'disabled'}>−</button><b>${t.busy}</b><button type="button" data-busy="1" data-k="${t.key}" aria-label="Больше">+</button></div></div>` : ''}${t.bk.length ? `<ul class="pp">${t.bk.map(b => person(b)).join('')}</ul>` : ''}
  <div class="acts">${t.off ? `<button type="button" class="b sm y" data-a="on" data-k="${t.key}">Вернуть рейс</button>` : `<button type="button" class="b sm" data-a="delay" data-k="${t.key}">Задержка</button><button type="button" class="b sm" data-a="full" data-k="${t.key}">${t.full ? 'Открыть набор' : 'Закрыть набор'}</button><button type="button" class="b sm" data-a="off" data-k="${t.key}">Отменить рейс</button>`}${t.extra && !t.n && !t.bk.length ? `<button type="button" class="b sm" data-a="tdel" data-k="${t.key}">Удалить рейс</button>` : ''}</div></div>` : ''}</article>`;
}
const facts = b => [b.seats.length ? 'места ' + b.seats.join(', ') : '', b.addr ? 'забрать: ' + b.addr : '', b.to ? 'передать: ' + b.to : '', b.kid ? 'детское кресло' : '', b.bag ? 'большой багаж' : '', b.note].filter(Boolean).map(esc).join(' · ');
function person(b) {
  return `<li><div><span class="nm">${esc(b.name || 'Без имени')}</span> — ${b.kind === 'parcel' ? 'посылка' : pl(b.n, 'человек', 'человека', 'человек')} ${b.st === 'new' ? '<span class="tag new">ждёт ответа</span>' : `<span class="tag">${b.src === 'site' ? 'с сайта' : 'по телефону'}</span>`}${facts(b) ? `<p>${facts(b)}</p>` : ''}</div>
  <div class="acts">${b.st === 'new' ? `<button type="button" class="b sm g" data-a="ok" data-id="${esc(b.id)}">Подтвердить</button>` : ''}${b.phone ? `<a class="b sm" href="tel:+${esc(tel(b.phone))}">${esc(nice(b.phone))}</a>` : ''}<button type="button" class="b sm" data-a="edit" data-id="${esc(b.id)}">Изменить</button></div></li>`;
}
function drawInbox() {
  const l = S.d.inbox;
  app.innerHTML = `<h1 style="font-size:28px">Новые заявки</h1><p class="mut">Подтвердите — человек попадёт в список рейса. Места за новыми заявками уже держатся.</p>
  ${l.length ? `<ul class="pp" style="margin-top:12px">${l.map(b => `<li style="background:#fff;border:1px solid var(--line)"><div><span class="nm">${esc(b.name || 'Без имени')}</span> — ${b.kind === 'parcel' ? 'посылка' : pl(b.n, 'человек', 'человека', 'человек')} <span class="tag">№ ${b.no}</span>
  <p><b>${route(b)}</b>, ${dlabel(b.date)}, ${b.kind === 'flex' ? `<b>${b.fk === 'arr' ? 'быть на месте к' : 'выехать около'} ${b.time}</b> <span class="tag new">своё время</span>` : `<b>${b.time}</b>`}</p>${facts(b) ? `<p>${facts(b)}</p>` : ''}</div>
  <div class="acts">${b.kind === 'flex' ? `<button type="button" class="b sm g" data-a="place" data-id="${esc(b.id)}">Поставить на рейс</button>` : `<button type="button" class="b sm g" data-a="ok" data-id="${esc(b.id)}">Подтвердить</button>`}<a class="b sm" href="tel:+${esc(tel(b.phone))}">${esc(nice(b.phone))}</a><button type="button" class="b sm" data-a="no" data-id="${esc(b.id)}">Отказать</button></div></li>`).join('')}</ul>` : '<div class="empty">Новых заявок нет. Как только кто-то оставит заявку на сайте, она появится здесь.</div>'}`;
}
function drawCars() {
  app.innerHTML = `<h1 style="font-size:28px">Машины</h1><p class="mut">Машина «не на линии» пропадает с сайта и из выбора на рейс.</p>
  ${S.d.cars.map(c => `<div class="card cr${c.on ? '' : ' no'}">${photo(c)}<div><b>${esc(c.name)}</b><p class="mut" style="margin:2px 0 0">${pl(cap(c), 'место', 'места', 'мест')} · ${esc(c.driver || 'водитель не указан')}${c.phone ? '<br><span style="white-space:nowrap">' + esc(nice(c.phone)) + '</span>' : ''}${c.on ? '' : '<br><b>Не на линии</b>'}</p></div><button type="button" class="b sm" data-a="car" data-id="${esc(c.id)}">Изменить</button></div>`).join('')}
  <button type="button" class="b y full" data-a="car" style="margin-top:12px">Добавить машину</button>`;
}
function drawSet() {
  const s = S.d.set, sw = (k, t, d) => `<label class="sw"><span>${t}<small>${d}</small></span><input type="checkbox" role="switch" data-sw="${k}" ${s[k] ? 'checked' : ''}></label>`;
  app.innerHTML = `<h1 style="font-size:28px">Настройки</h1>
  ${S.me.gh && !(s.opName && s.opInn && s.opOgrn && s.opAddr && s.opHours) ? '<section class="card need"><h2>Заполните сведения о перевозчике</h2><p class="mut">Без них сайт давать пассажирам рано: ИП, ИНН, ОГРНИП, адрес и режим работы. Поля ниже.</p></section>' : ''}<section class="card" data-app="панель" hidden><h2>Панель на телефоне</h2><p class="mut">Значок на экране телефона, открывается как приложение. Войти нужно будет один раз тем же логином и паролем.</p><div class="app-do" style="margin-top:10px"></div></section><section class="card"><h2>Что видят пассажиры</h2>
  ${sw('showCar', 'Марка машины у рейса', 'Выключено: машины меняются, поэтому на сайте только время. Автопарк виден всегда.')}
  ${sw('showFree', 'Сколько мест свободно', 'Показывается, когда на рейс поставлена машина.')}
  ${S.me.gh ? '' : sw('seatPick', 'Выбор места на схеме', 'Включайте, если записываете в панель всех, кто бронирует по телефону. Иначе места пересекутся.')}</section>
  <section class="card"><h2>Обычное расписание</h2><p class="mut">Действует на все дни. Разовый рейс добавляйте во вкладке «Рейсы».</p>
  ${DIRS.map((d, i) => `<h3 style="font-size:16px;margin-top:16px">${d.name}</h3><div class="tl">${s.times[i].map(t => `<button type="button" data-a="tmdel" data-i="${i}" data-t="${t}" aria-label="Убрать ${t}">${t}<span aria-hidden="true">×</span></button>`).join('')}</div><div class="addt"><input type="time" id="tm${i}" aria-label="Новое время, ${d.name}"><button type="button" class="b sm" data-a="tmadd" data-i="${i}">Добавить</button></div>`).join('')}</section>
  <form class="card" id="sf"><h2>Связь и данные</h2>
  <label for="s1">WhatsApp для заявок</label><input id="s1" type="tel" value="${esc(nice(s.wa))}">
  <label for="s2">Через сколько часов машина снова свободна</label><input id="s2" type="number" min="1" max="24" value="${s.hours}"><p class="mut">Панель предупредит, если одну машину ставят на два рейса подряд слишком близко.</p>
  <h3 style="margin-top:20px;font-size:17px">Сведения о перевозчике</h3><p class="mut">Закон о защите прав потребителей требует, чтобы пассажир знал, кто его везёт. Эти строки видны внизу сайта.</p>
  <label for="s3">Исполнитель</label><input id="s3" value="${esc(s.opName)}" placeholder="ИП Фамилия Имя Отчество">
  <div class="two"><div><label for="s4">ИНН</label><input id="s4" inputmode="numeric" value="${esc(s.opInn)}"></div><div><label for="s6">ОГРНИП</label><input id="s6" inputmode="numeric" value="${esc(s.opOgrn)}"></div></div>
  <label for="s5">Адрес</label><input id="s5" value="${esc(s.opAddr)}"><label for="s7">Режим работы</label><input id="s7" value="${esc(s.opHours)}" placeholder="Ежедневно, 04:00–22:00"><label for="s8">Кем зарегистрирован, разрешение или лицензия</label><input id="s8" value="${esc(s.opPermit)}" placeholder="Орган регистрации; номер разрешения такси">
  <button class="b k full" type="submit" style="margin-top:14px">Сохранить</button></form>
  <section class="card"><h2>Вход</h2><p class="mut">Вы вошли как <b>${esc(S.d.user)}</b>${S.d.owner ? ', владелец' : ''}.</p><div class="acts" style="margin-top:12px"><button type="button" class="b sm" data-a="pass">Сменить пароль</button>${S.d.owner && !S.me.gh ? '<button type="button" class="b sm" data-a="users">Логины коллег</button>' : ''}<button type="button" class="b sm" data-a="logout">Выйти</button></div>${S.me.gh ? '<p class="mut" style="margin-top:12px">Коллеги входят с тем же логином и паролем. Если пароль узнал посторонний, одной смены мало: удалите ключ на GitHub и подключите новый.</p>' : ''}</section>`;
}

/* ---------- календарь и заявки ---------- */
function calSheet(ym) { const t0 = S.d.now.date; sheet('Выберите день', `<p class="mut" style="margin-bottom:10px">Под числом — сколько мест занято.</p>${month(ym || S.date.slice(0, 7), S.date, t0, horizon(t0), d => (S.d.busy || {})[d] || '')}`); }
const seen = () => { try { return JSON.parse(localStorage.getItem('tk-gh-codes')) || []; } catch (e) { return []; } };
function reqSheet() { sheet('Заявка из сообщения', `<p class="mut">Скопируйте сообщение пассажира целиком и вставьте сюда. Панель возьмёт только рейс и число мест, имя и телефон она не сохраняет.</p><label for="rq">Сообщение</label><textarea id="rq" rows="7" autocomplete="off"></textarea><button type="button" class="b full" data-a="rpaste" style="margin-top:8px">Вставить скопированное</button><div id="rr" aria-live="polite"></div>`); }
function reqRead() {
  const r = readRequest($('rq').value), el = $('rr'); S.req = r; if (!$('rq').value.trim()) { el.innerHTML = ''; return; }
  if (!r.ok) { el.innerHTML = '<p class="msg">Не похоже на заявку с сайта. Если человек написал своими словами, откройте рейс и прибавьте места кнопкой «+».</p>'; return; }
  const times = S.d.set.times[r.dir], h = S.d.set.hours * 60, best = !r.flex ? r.time : r.arr ? times.filter(t => mins(t) + h <= mins(r.time)).pop() || times[0] : times.slice().sort((p, q) => Math.abs(mins(p) - mins(r.time)) - Math.abs(mins(q) - mins(r.time)))[0];
  el.innerHTML = `<div class="card" style="box-shadow:none"><b>${DIRS[r.dir].name}, ${dlabel(r.date)}</b><p class="mut">${r.flex ? (r.arr ? 'Просит быть на месте к ' : 'Просит выехать около ') + r.time : 'Рейс ' + r.time} · ${r.parcel ? 'посылка' : pl(r.n, 'человек', 'человека', 'человек')}${r.air ? ' · аэропорт, ' + esc(r.air) : ''}${r.kid ? ' · детское кресло' : ''}${r.bag ? ' · большой багаж' : ''}</p>${r.code && seen().includes(r.code) ? '<p class="mut over">Эту заявку вы уже добавляли.</p>' : ''}${r.flex ? `<label for="rt">Поставить на рейс</label><select id="rt">${times.map(t => `<option ${t === best ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div><button type="button" class="b g full" data-a="radd" style="margin-top:10px">${r.parcel ? 'Открыть рейс' : 'Добавить ' + pl(r.n, 'место', 'места', 'мест')}</button>`;
}
/* ---------- окна ---------- */
function sheet(title, html) { $('dt').textContent = title; $('dbody').innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
const trip = k => S.d.day[0].concat(S.d.day[1]).find(t => t.key === k);
/* Какую машину ставить: сначала те, кто выходит; самая маленькая из тех, куда помещаются все, — чтобы не гонять большую зря */
function choices(t) {
  const av = S.d.avail, all = S.d.day[0].concat(S.d.day[1]), h = S.d.set.hours * 60;
  const l = S.d.cars.filter(c => c.on || c.id === t.car).map(c => {
    const clash = all.filter(o => o.key !== t.key && !o.off && o.car === c.id && Math.abs(mins(o.t) - mins(t.t)) < h)[0];
    return { c, size: cap(c), fits: cap(c) >= t.n, out: !av.length || av.includes(c.id), clash };
  });
  l.sort((a, b) => (b.out - a.out) || (!!a.clash - !!b.clash) || (b.fits - a.fits) || (a.size - b.size));
  const best = t.n ? l.find(x => x.out && !x.clash && x.fits) : null;
  return { l, best };
}
function carSheet(k) {
  const t = trip(k), { l, best } = choices(t);
  sheet('Машина на ' + t.t, `<p class="mut">${route(t)}. ${t.n ? 'Едет ' + pl(t.n, 'человек', 'человека', 'человек') + '.' : 'Заявок пока нет.'}</p><div class="pick">${l.map(x => `<button type="button" data-set="${esc(x.c.id)}" data-k="${k}" class="${x === best ? 'best' : ''}" aria-pressed="${x.c.id === t.car}">${photo(x.c)}<span><b>${esc(x.c.name)}</b><small>${esc(x.c.driver || 'водитель не указан')}</small>${x === best ? `<small style="color:var(--ok);font-weight:700">${x.size - t.n ? 'Подходит лучше всех' : 'Ровно по местам'}</small>` : !x.fits ? `<small class="over">Не хватает мест: ${t.n - x.size}</small>` : x.clash ? `<small class="warn">Уже стоит на ${x.clash.t}, ${DIRS[x.clash.dir].short}</small>` : !x.out ? '<small class="warn">Не отмечен на этот день</small>' : ''}</span><span class="sz">${x.size}<small>${pl(x.size, 'место', 'места', 'мест').replace(/^\d+ /, '')}</small></span></button>`).join('')}</div>${t.car ? `<button type="button" class="b full" data-set="" data-k="${k}" style="margin-top:12px">Снять машину</button>` : ''}`);
}
function bkSheet(b, title) {                                  // запись по телефону или правка
  S.sheet = Object.assign({ kind: 'trip', n: 1, seats: [], name: '', phone: '', addr: '', to: '', note: '', kid: false, bag: false }, b);
  const x = S.sheet, times = [...new Set(S.d.set.times[x.dir].concat(S.d.day[x.dir].map(t => t.t), x.kind === 'flex' ? [] : [x.time]))].sort();
  sheet(title, `<form id="bf"><div class="two"><div><label for="b1">День</label><input id="b1" type="date" value="${x.date}" required></div><div><label for="b2">Время</label><select id="b2">${times.map(t => `<option ${t === x.time ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  <label for="b3">Куда</label><select id="b3">${DIRS.map((d, i) => `<option value="${i}" ${i === x.dir ? 'selected' : ''}>${d.name}</option>`).join('')}</select>
  ${x.kind === 'parcel' ? '<label for="b8">Кому передать</label><input id="b8" value="' + esc(x.to) + '">' : `<label>Сколько человек</label><div class="cnt"><button type="button" data-bn="-1" aria-label="Меньше">−</button><b id="bn">${x.n}</b><button type="button" data-bn="1" aria-label="Больше">+</button></div>`}
  <label for="b4">Имя</label><input id="b4" value="${esc(x.name)}" autocomplete="off"><label for="b5">Телефон</label><input id="b5" type="tel" value="${esc(x.phone ? nice(x.phone) : '')}" autocomplete="off"><label for="b6">Откуда забрать</label><input id="b6" value="${esc(x.addr)}" autocomplete="off"><label for="b7">Заметка</label><input id="b7" value="${esc(x.note)}" autocomplete="off">
  <p class="msg" id="bm" role="alert"></p><button class="b r full" type="submit">${x.id ? 'Сохранить' : 'Записать'}</button>${x.id ? `<button type="button" class="b full" data-a="bkdel" data-id="${esc(x.id)}" style="margin-top:8px">Удалить запись</button>` : ''}</form>`);
}
function delaySheet(k) { const t = trip(k); sheet('Задержка рейса ' + t.t, `<p class="mut">Новое время увидят на сайте. Сейчас: ${t.delay ? '+' + t.delay + ' мин' : 'без задержки'}.</p><div class="acts" style="margin-top:14px">${[0, 15, 30, 45, 60, 90, 120].map(m => `<button type="button" class="b ${m === t.delay ? 'k' : ''}" data-delay="${m}" data-k="${k}">${m ? '+' + m + ' мин' : 'Без задержки'}</button>`).join('')}</div>`); }
function listText(t) { const c = car(t.car); return [`Рейс ${DIRS[t.dir].name}, ${dlabel(S.date)}, ${t.delay ? addMin(t.t, t.delay) : t.t}`, `Машина: ${c.name}`, ''].concat(t.bk.map((b, i) => `${i + 1}. ${b.name || 'Без имени'}, ${b.kind === 'parcel' ? 'посылка' : b.n + ' чел.'}${b.phone ? ', ' + nice(b.phone) : ''}${b.addr ? ', забрать: ' + b.addr : ''}${b.to ? ', передать: ' + b.to : ''}${b.kid ? ', детское кресло' : ''}${b.bag ? ', большой багаж' : ''}${b.note ? ', ' + b.note : ''}`)).join('\n'); }
function listSheet(k) { const t = trip(k), c = car(t.car), x = listText(t); sheet('Список водителю', `<label for="lt">Готовый текст</label><textarea id="lt" rows="9" readonly>${esc(x)}</textarea><div class="acts" style="margin-top:12px">${c.phone ? `<a class="b g" href="${esc(digitsLink(c.phone, x))}" target="_blank" rel="noopener">Отправить в WhatsApp</a>` : ''}<button type="button" class="b" data-a="copy">Скопировать</button></div>${c.phone ? '' : '<p class="mut">Добавьте телефон водителя во вкладке «Машины», и список будет уходить ему в WhatsApp одним нажатием.</p>'}`); }
function okSheet(b) {
  const x = `Здравствуйте${b.name ? ', ' + b.name : ''}! «Такси Комфорт»: ${b.kind === 'parcel' ? 'посылку принимаем' : 'бронь подтверждена'}. ${route(b)}, ${when(b)}${b.kind === 'parcel' ? '' : ', ' + pl(b.n, 'человек', 'человека', 'человек')}. Водитель позвонит перед подачей. Оплата водителю в поездке.`;
  const t = b.date === S.date ? trip([b.date, b.dir, b.time].join('|')) : null, c = t && car(t.car), over = c ? t.n - cap(c) : 0;
  sheet('Подтверждено', `${over > 0 ? `<p class="mut over">На рейсе не хватает мест: ${over}. Поставьте машину побольше или перенесите людей.</p>` : ''}<p class="mut">${esc(b.name || 'Пассажир')} в списке рейса. Сообщите ему:</p><textarea id="lt" rows="5" readonly style="margin-top:10px">${esc(x)}</textarea><div class="acts" style="margin-top:12px">${b.phone ? `<a class="b g" href="${esc(digitsLink(b.phone, x))}" target="_blank" rel="noopener">Написать в WhatsApp</a><a class="b" href="tel:+${esc(tel(b.phone))}">Позвонить</a>` : ''}<button type="button" class="b" data-a="copy">Скопировать</button></div>`);
}
const LAY = [['1,3', '4 — седан'], ['1,2,3', '6 — два кресла во втором ряду'], ['1,3,3', '7 — минивэн'], ['2,3,3', '8 — минивэн, двое спереди'], ['2,3,3,3', '11 — большой минивэн'], ['2,3,3,4', '12 — микроавтобус']];
const PH = [['', 'Без фото'], ['alphard', 'Alphard, белый'], ['carnival', 'Carnival, белый'], ['starex', 'Starex, чёрный'], ['ford', 'Ford, белый'], ['camry', 'Camry, белая'], ['trajet', 'Trajet, бежевый']];
function carForm(id) {
  const c = id ? car(id) : { name: '', kind: '', rows: [1, 3, 3], driver: '', phone: '', on: true, photo: '', dark: false }, r = c.rows.join(','), lay = LAY.some(l => l[0] === r) ? LAY : LAY.concat([[r, cap(c) + ' — своя схема']]);
  sheet(id ? 'Машина' : 'Новая машина', `<form id="cf" data-id="${esc(id || '')}"><label for="c1">Название</label><input id="c1" value="${esc(c.name)}" placeholder="Например, Toyota Alphard" required><label for="c2">Места для пассажиров</label><select id="c2">${lay.map(l => `<option value="${l[0]}" ${l[0] === r ? 'selected' : ''}>${l[1]}</option>`).join('')}</select>
  <label for="c3">Водитель</label><input id="c3" value="${esc(c.driver)}"><label for="c4">Телефон водителя</label><input id="c4" type="tel" value="${esc(c.phone ? nice(c.phone) : '')}"><p class="mut">${S.me.gh ? 'Водитель хранится только в этом телефоне, на GitHub не уходит.' : 'Имя и телефон водителя видите только вы.'}</p>
  <label for="c5">Описание на сайте</label><input id="c5" value="${esc(c.kind)}"><label for="c6">Фото на сайте</label><select id="c6">${(PH.some(p => p[0] === (c.photo || '')) ? PH : PH.concat([[c.photo, c.photo]])).map(p => `<option value="${esc(p[0])}" ${p[0] === (c.photo || '') ? 'selected' : ''}>${esc(p[1])}</option>`).join('')}</select>
  <label class="sw" style="margin-top:10px"><span>На линии<small>Выключите, если машина в ремонте.</small></span><input type="checkbox" role="switch" id="c7" ${c.on ? 'checked' : ''}></label><p class="msg" id="bm" role="alert"></p><button class="b r full" type="submit">Сохранить</button>${id ? `<button type="button" class="b full" data-a="cardel" data-id="${esc(id)}" style="margin-top:8px">Удалить машину</button>` : ''}</form>`);
}
async function usersSheet() {
  const r = await call('users'); if (!r.ok) return toast(err(r));
  sheet('Логины коллег', `<p class="mut">Коллега видит рейсы, заявки и машины. Логины добавляете только вы.</p>${r.users.map(u => `<div class="sw" style="cursor:default;grid-template-columns:minmax(0,1fr) auto"><span>${esc(u.login)}<small>${u.owner ? 'владелец' : 'диспетчер'}</small></span>${u.owner ? '' : `<button type="button" class="b sm" data-a="userdel" data-id="${esc(u.login)}">Удалить</button>`}</div>`).join('')}<form id="uf"><label for="u1">Новый логин</label><input id="u1" autocapitalize="none" autocomplete="off" required><label for="u2">Пароль для него</label><input id="u2" type="password" autocomplete="new-password" required><p class="msg" id="bm" role="alert"></p><button class="b k full" type="submit">Добавить</button></form>`);
}
/* Опасное действие: вторым нажатием по той же кнопке */
function sure(b, q) { if (b.dataset.sure) return true; b.dataset.sure = 1; const t = b.textContent; b.textContent = q; b.classList.add('r'); setTimeout(() => { if (b.isConnected) { b.textContent = t; b.classList.remove('r'); delete b.dataset.sure; } }, 4000); return false; }
const v0 = id => $(id).value.trim();
const findBk = id => S.d.inbox.concat(...S.d.day.flat().map(t => t.bk)).find(b => b.id === id);

/* ---------- события ---------- */
dlg.addEventListener('close', () => { document.body.append($('toast')); S.sheet = null; });
document.addEventListener('click', async e => {
  const t = e.target; let b;
  if ((b = t.closest('[data-tab]'))) { S.tab = b.dataset.tab; scrollTo(0, 0); draw(); load(true); return; }
  if ((b = t.closest('[data-cm]')) && !b.disabled) { calSheet(b.dataset.cm); return; }
  if ((b = t.closest('[data-cal]')) && !b.disabled) { S.date = b.dataset.cal; S.open = ''; dlg.close(); load(); return; }
  if ((b = t.closest('[data-day]'))) { S.date = b.dataset.day; S.open = ''; load(); return; }
  if ((b = t.closest('[data-dir]'))) { S.dir = +b.dataset.dir; S.open = ''; draw(); return; }
  if ((b = t.closest('[data-open]'))) { S.open = S.open === b.dataset.open ? '' : b.dataset.open; draw(); return; }
  if ((b = t.closest('[data-av]'))) { const l = S.d.avail, id = b.dataset.av; act('avail', { date: S.date, ids: l.includes(id) ? l.filter(i => i !== id) : l.concat(id) }); return; }
  if ((b = t.closest('[data-set]'))) { const c = b.dataset.set; if (await act('trip', { key: b.dataset.k, car: c || null }, c ? 'Поставили: ' + car(c).name : 'Машину сняли')) dlg.close(); return; }
  if ((b = t.closest('[data-busy]'))) { act('trip', { key: b.dataset.k, busyAdd: +b.dataset.busy }); return; }
  if ((b = t.closest('[data-delay]'))) { if (await act('trip', { key: b.dataset.k, delay: +b.dataset.delay }, said('Время на сайте обновлено'))) dlg.close(); return; }
  if ((b = t.closest('[data-bn]'))) { S.sheet.n = Math.min(20, Math.max(1, S.sheet.n + +b.dataset.bn)); $('bn').textContent = S.sheet.n; return; }
  if (!(b = t.closest('[data-a]'))) { if (t === dlg) dlg.close(); return; }
  const a = b.dataset.a, k = b.dataset.k, id = b.dataset.id;
  if (a === 'close') dlg.close();
  else if (a === 'connect') drawConnect();
  else if (a === 'back') drawLogin();
  else if (a === 'cal') calSheet();
  else if (a === 'req') reqSheet();
  else if (a === 'rpaste') { try { $('rq').value = await navigator.clipboard.readText(); reqRead(); } catch (er) { $('rq').focus(); toast('Нажмите в поле и выберите «Вставить»'); } }
  else if (a === 'radd') {
    const r = S.req, time = r.flex ? $('rt').value : r.time, key = r.date + '|' + r.dir + '|' + time; b.disabled = true;
    S.date = r.date; S.dir = r.dir; S.tab = 'trips'; S.open = key; if (!await load(true)) { b.disabled = false; toast('Нет связи. Проверьте интернет и повторите.'); return; }
    if (!trip(key)) { b.disabled = false; toast('Такого рейса в этот день нет'); return; }
    if (trip(key).off) { b.disabled = false; toast('Этот рейс отменён'); return; }
    if (!r.parcel && !await act('trip', { key, busyAdd: r.n })) { b.disabled = false; return; }
    if (r.code) try { localStorage.setItem('tk-gh-codes', JSON.stringify(seen().concat(r.code).slice(-300))); } catch (er) {}
    const x = trip(key), c = car(x.car), over = c ? x.n - cap(c) : 0, m = `Здравствуйте! «Такси Комфорт»: ${r.parcel ? 'посылку принимаем' : 'бронь подтверждена'}. ${DIRS[r.dir].name}, ${dlabel(r.date)}, ${x.delay ? addMin(time, x.delay) : time}${r.parcel ? '' : ', ' + pl(r.n, 'человек', 'человека', 'человек')}. Водитель позвонит перед подачей. Оплата водителю в поездке.`;
    sheet(r.parcel ? 'Посылка на рейс' : 'Места добавлены', `${over > 0 ? `<p class="mut over">На рейсе не хватает мест: ${over}. Поставьте машину побольше.</p>` : ''}<p class="mut">Ответьте пассажиру:</p><textarea id="lt" rows="5" readonly style="margin-top:10px">${esc(m)}</textarea><div class="acts" style="margin-top:12px"><button type="button" class="b g" data-a="copy">Скопировать ответ</button><button type="button" class="b" data-a="req">Следующая заявка</button></div><p class="mut" style="margin-top:12px">Не забудьте «Выложить», чтобы места обновились на сайте.</p>`);
  }
  else if (a === 'gpaste') { let x = ''; try { x = (await navigator.clipboard.readText()).trim(); } catch (er) { $('g1').focus(); $('lm').textContent = 'Браузер не дал прочитать скопированное. Щёлкните в поле ключа и нажмите Cmd+V (на Windows Ctrl+V).'; return; } if (/^github_pat_\w{20,}$/.test(x)) { $('g1').value = x; $('lm').textContent = ''; toast('Ключ вставлен'); } else $('lm').textContent = 'Скопирован не ключ. На вкладке GitHub нажмите значок из двух квадратиков и вернитесь сюда.'; }
  else if (a === 'ggen') { const A = 'abcdefghjkmnpqrstuvwxyz23456789', o = []; while (o.length < 16) for (const c of crypto.getRandomValues(new Uint8Array(32))) if (c < 248 && o.length < 16) o.push(A[c % 31]); $('g3').value = o.join('').match(/.{4}/g).join('-'); $('gs').hidden = false; $('gn').textContent = 'Сохраните логин и пароль прямо сейчас: восстановить их нельзя.'; }
  else if (a === 'gsave') { try { await navigator.clipboard.writeText('Панель «Такси Комфорт»\n' + location.href.split('#')[0] + '\nЛогин: ' + v0('g2') + '\nПароль: ' + $('g3').value); b.textContent = 'Скопировано, вставьте в заметки'; } catch (er) { $('g3').select(); toast('Скопируйте пароль вручную'); } }
  else if (a === 'publish') { b.disabled = true; b.textContent = 'Выкладываю…'; const r = await call('publish'); b.disabled = false; b.textContent = 'Выложить'; await load(true); toast(r.ok ? (r.skipped ? 'Выложено, но часть правок не подошла: рейс или машину уже поменяли' : 'Готово. На сайте появится через 1–2 минуты') : err(r)); }
  else if (a === 'discard') { if (sure(b, 'Точно отменить?')) { await call('discard'); await load(true); toast('Правки отменены'); } }
  else if (a === 'reset') { TK.resetDemo(); location.reload(); }
  else if (a === 'pickcar') carSheet(k);
  else if (a === 'delay') delaySheet(k);
  else if (a === 'list') listSheet(k);
  else if (a === 'phone') { const x = trip(k); bkSheet({ date: S.date, dir: x.dir, time: x.t }, 'Запись по телефону'); }
  else if (a === 'edit') bkSheet(findBk(id), 'Изменить запись');
  else if (a === 'full') act('trip', { key: k, full: !trip(k).full }, trip(k).full ? 'Набор открыт' : said('Набор закрыт, на сайте «мест нет»'));
  else if (a === 'off') { if (sure(b, 'Точно отменить?')) act('trip', { key: k, off: true }, said('Рейс убран с сайта')); }
  else if (a === 'on') act('trip', { key: k, off: false }, said('Рейс снова на сайте'));
  else if (a === 'tdel') act('trip', { key: k, del: true }, 'Рейс удалён');
  else if (a === 'ok') { const x = findBk(id); if (await act('bk', { id, st: 'ok' })) okSheet(x); }
  else if (a === 'no') { if (sure(b, 'Точно отказать?')) act('bk', { id, st: 'no' }, 'Заявка отклонена, места свободны'); }
  else if (a === 'place') { const x = findBk(id); const near = S.d.set.times[x.dir].slice().sort((p, q) => Math.abs(mins(p) - mins(x.time)) - Math.abs(mins(q) - mins(x.time))); bkSheet(Object.assign({}, x, { kind: 'trip', st: 'ok', time: x.fk === 'arr' ? (S.d.set.times[x.dir].filter(h => mins(h) + S.d.set.hours * 60 <= mins(x.time)).pop() || S.d.set.times[x.dir][0]) : near[0], note: x.note || (x.fk === 'arr' ? 'просил быть на месте к ' : 'просил выехать около ') + x.time }), 'Поставить на рейс'); }
  else if (a === 'bkdel') { if (sure(b, 'Точно удалить?') && await act('bkdel', { id }, 'Запись удалена')) dlg.close(); }
  else if (a === 'copy') { const x = $('lt'); try { await navigator.clipboard.writeText(x.value); } catch (er) { x.select(); document.execCommand('copy'); } b.textContent = 'Скопировано'; }
  else if (a === 'extra') sheet('Рейс в другое время', `<form id="xf"><p class="mut">${DIRS[S.dir].name}, ${dlabel(S.date)}. Только на этот день.</p><label for="x1">Время</label><input id="x1" type="time" required><button class="b r full" type="submit" style="margin-top:14px">Добавить рейс</button></form>`);
  else if (a === 'car') carForm(id);
  else if (a === 'cardel') { if (sure(b, 'Точно удалить?') && await act('cardel', { id }, 'Машина удалена')) dlg.close(); }
  else if (a === 'tmdel') { if (sure(b, 'Убрать ' + b.dataset.t + '?')) { const i = +b.dataset.i; act('set', { set: { times: S.d.set.times.map((l, j) => j === i ? l.filter(h => h !== b.dataset.t) : l) } }, 'Расписание обновлено'); } }
  else if (a === 'tmadd') { const i = +b.dataset.i, v = $('tm' + i).value; if (v) act('set', { set: { times: S.d.set.times.map((l, j) => j === i ? l.concat(v) : l) } }, 'Расписание обновлено'); else toast('Сначала укажите время'); }
  else if (a === 'logout') { if (S.d.pending && !sure(b, 'Правки пропадут. Выйти?')) return; await call('logout'); S.me = await call('me'); stop(); drawLogin(); }
  else if (a === 'users') usersSheet();
  else if (a === 'userdel') { if (sure(b, 'Точно удалить?')) { const r = await call('userdel', { login: id }); toast(r.ok ? 'Логин удалён' : err(r)); usersSheet(); } }
  else if (a === 'pass') sheet('Сменить пароль', `<form id="pf"><label for="p1">Старый пароль</label><input id="p1" type="password" autocomplete="current-password" required><label for="p2">Новый пароль</label><input id="p2" type="password" autocomplete="new-password" required><p class="mut">${S.me.gh ? 'Не короче 12 символов. Новый пароль заработает на других телефонах через 1–2 минуты.' : 'Не короче 8 символов. На других телефонах придётся войти заново.'}</p><p class="msg" id="bm" role="alert"></p><button class="b r full" type="submit">Сменить</button></form>`);
});
document.addEventListener('input', e => { if (e.target.id === 'rq') reqRead(); });
document.addEventListener('change', e => { const k = e.target.dataset.sw; if (k) act('set', { set: { [k]: e.target.checked } }, said(e.target.checked ? 'Включено на сайте' : 'Выключено на сайте')); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, v = id => $(id).value.trim(), btn = f.querySelector('[type=submit]'); if (btn.disabled) return; btn.disabled = true;
  const send = async (a, d, m) => { const r = await call(a, d); if (!r.ok) { $('bm').textContent = err(r); return false; } await load(true); dlg.close(); if (m) toast(m); return true; };
  if (f.id === 'lf') {
    const first = !S.me.setup, r = await call(first ? 'setup' : 'login', { code: first ? v('lc') : '', login: v('ll'), pass: $('lp').value });
    if (r.ok) { btn.disabled = false; return start(); } $('lm').textContent = err(r);
  } else if (f.id === 'gf') {
    btn.textContent = 'Подключаю…'; const r = await call('connect', { token: $('g1').value, login: v('g2'), pass: $('g3').value }); btn.textContent = 'Подключить';
    if (r.ok) { await start(); toast('Панель подключена'); return; } $('lm').textContent = err(r);
  } else if (f.id === 'bf') {
    const x = S.sheet, nw = { date: v('b1'), dir: +$('b3').value, time: $('b2').value }, moved = x.id && (nw.date !== x.date || nw.dir !== x.dir || nw.time !== x.time), wasNew = x.id && (findBk(x.id) || {}).st === 'new' && x.st === 'ok';
    const d = Object.assign({ kind: x.kind, n: x.n, seats: moved || x.seats.length > x.n ? [] : x.seats, name: v('b4'), phone: v('b5'), addr: v('b6'), note: v('b7'), kid: x.kid, bag: x.bag, to: $('b8') ? v('b8') : x.to }, nw); if (x.id) { d.id = x.id; if (x.st) d.st = x.st; }
    if (await send('bk', d, x.id ? 'Сохранено' : 'Записали: ' + (d.name || 'пассажир')) && wasNew) okSheet(d);
  } else if (f.id === 'cf') {
    const id = f.dataset.id, old = id ? car(id) : {}; await send('car', { car: { id: id || undefined, name: v('c1'), rows: v('c2').split(',').map(Number), driver: v('c3'), phone: v('c4'), kind: v('c5'), photo: $('c6').value, dark: $('c6').value === 'starex' || (!!old.dark && $('c6').value === old.photo), on: $('c7').checked } }, 'Машина сохранена');
  } else if (f.id === 'xf') { if (await act('trip', { key: S.date + '|' + S.dir + '|' + v('x1'), extra: true }, 'Рейс добавлен')) dlg.close(); }
  else if (f.id === 'sf') await act('set', { set: { wa: v('s1'), hours: +v('s2'), opName: v('s3'), opInn: v('s4'), opAddr: v('s5'), opOgrn: v('s6'), opHours: v('s7'), opPermit: v('s8') } }, said('Сохранено'));
  else if (f.id === 'uf') { const r = await call('useradd', { login: v('u1'), pass: $('u2').value }); if (r.ok) { toast('Логин добавлен'); usersSheet(); } else $('bm').textContent = err(r); }
  else if (f.id === 'pf') await send('pass', { old: $('p1').value, pass: $('p2').value }, 'Пароль изменён');
  if (btn.isConnected) btn.disabled = false;
});
start();
}

{
const {call,month,horizon,DIRS,addDays,addMin,mins,dlabel,pl,esc,parse,err}=TK;
const $=id=>document.getElementById(id);
const PHONE='79375882939',TGP='79397376747',ph=p=>'+'+p[0]+' '+p.slice(1,4)+' '+p.slice(4,7)+'-'+p.slice(7,9)+'-'+p.slice(9);
let P=null;                                             // что отдал сервер: расписание, машины, настройки
const S={c:{airK:'out'},ym:'',dir:0,date:'',time:null,seats:[],n:1,mode:'seat',tmode:'sched',fkind:'dep',ftime:'08:00',done:null};
const trips=(date,dir)=>{const d=P.days.find(x=>x.date===date);return d?d.trips[dir].filter(t=>date>P.now.date||mins(t.t)+t.delay>mins(P.now.time)):[]};
const cur=()=>trips(S.date,S.dir).find(t=>t.t===S.time)||null;
const carById=id=>P.cars.find(c=>c.id===id);
function ensureTime(){const ok=d=>(trips(d,S.dir).find(t=>!t.full)||{}).t||null;S.time=ok(S.date);if(!S.time){const i=P.days.findIndex(x=>x.date===S.date);for(const d of P.days.slice(i+1)){const t=ok(d.date);if(t){S.date=d.date;S.time=t;break}}}}
/* cabin, top view, front of the car at the top */
function cabin(car,taken,sel,opt){
  opt=opt||{};const k=opt.k||'x',W=240,rows=[[0,...Array(car.rows[0]).fill(1)],...car.rows.slice(1).map(n=>Array(n).fill(1))];
  const H=150+rows.length*104,click=!opt.static,bg=car.dark?['#44474d','#16171a']:['#ffffff','#d4d3cc'];let num=0,s='';
  s+=`<defs><linearGradient id="b${k}" x1="0" x2="1"><stop offset="0" stop-color="${bg[1]}"/><stop offset=".22" stop-color="${bg[0]}"/><stop offset=".78" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient><linearGradient id="g${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9bfcd"/><stop offset="1" stop-color="#566c7c"/></linearGradient></defs>`;
  s+=`<ellipse cx="12" cy="104" rx="10" ry="7" fill="${bg[1]}" stroke="#111" stroke-width="1.5"/><ellipse cx="${W-12}" cy="104" rx="10" ry="7" fill="${bg[1]}" stroke="#111" stroke-width="1.5"/>`;
  s+=`<rect x="18" y="6" width="${W-36}" height="${H-12}" rx="58" fill="url(#b${k})" stroke="#111" stroke-width="2.5"/>`;
  s+=`<path d="M44 66 Q120 40 196 66 L188 96 Q120 82 52 96Z" fill="url(#g${k})" stroke="#111" stroke-width="1.5"/>`;
  s+=`<rect x="30" y="100" width="${W-60}" height="${H-150}" rx="20" fill="#2b2b2f"/>`;
  s+=`<path d="M58 ${H-34} Q120 ${H-22} 182 ${H-34} L178 ${H-46} Q120 ${H-36} 62 ${H-46}Z" fill="url(#g${k})" opacity=".85"/>`;
  rows.forEach((row,ri)=>{
    const y=114+ri*104,slots=ri===0?3:row.length,step=(W-80)/slots;
    row.forEach((_,ci)=>{
      const slot=ri===0?(ci===0?0:3-(row.length-1)+(ci-1)):ci,cx=40+step*(slot+.5),w=Math.min(54,step-8),x=cx-w/2;
      if(ri===0&&ci===0){s+=seatG(x,y,w,'drv',0)+`<circle cx="${cx}" cy="${y-6}" r="15" fill="none" stroke="#111" stroke-width="4"/><circle cx="${cx}" cy="${y-6}" r="4" fill="#111"/>`;return}
      num++;const tk=taken.has(num),se=sel.includes(num);
      s+=`<g class="seat${tk?' taken':''}"${click?` data-s="${num}" role="button" tabindex="${tk?-1:0}" aria-pressed="${se}" aria-label="Место ${num}${tk?', занято':''}"`:''}>${seatG(x,y,w,se?'sel':tk?'tk':'free',num)}</g>`;
    });
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Схема салона ${esc(car.name)}">${s}</svg>`;
}
function seatG(x,y,w,st,num){
  const c={free:['#efe2c8','#d6bf96','#111'],tk:['#7d7b76','#5f5d58','#ddd'],sel:['#e30613','#b8000f','#fff'],drv:['#3d3d42','#26262a','#ffd400']}[st],cx=x+w/2;
  let t=`<rect class="cu" x="${x}" y="${y}" width="${w}" height="56" rx="12" fill="${c[0]}"/><rect x="${x+4}" y="${y+5}" width="${w-8}" height="30" rx="8" fill="none" stroke="${c[1]}" stroke-width="1.5" stroke-dasharray="3 3"/><rect x="${x-2}" y="${y+42}" width="${w+4}" height="20" rx="8" fill="${c[1]}"/><rect x="${cx-11}" y="${y+60}" width="22" height="9" rx="4" fill="${c[1]}"/>`;
  if(st==='tk')t+=`<circle cx="${cx}" cy="${y+16}" r="7" fill="#4a4844"/><path d="M${cx-12} ${y+38} q12 -16 24 0" fill="#4a4844"/>`;
  else if(st==='drv')t+=`<text x="${cx}" y="${y+28}" text-anchor="middle" fill="${c[2]}" font-family="Montserrat,Arial" font-weight="800" font-size="11">вод.</text>`;
  else t+=`<text x="${cx}" y="${y+29}" text-anchor="middle" fill="${c[2]}" font-family="Montserrat,Arial" font-weight="900" font-size="19">${st==='sel'?'✓':num}</text>`;
  return t;
}


function renderBooking(){
  $('dir').innerHTML=DIRS.map((d,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===S.dir}">${d.name}</button>`).join('');
  $('tmode').innerHTML=`<button type="button" data-tm="sched" aria-pressed="${S.tmode==='sched'}">По расписанию</button><button type="button" data-tm="flex" aria-pressed="${S.tmode==='flex'}">Своё время</button>`;
  const now=P.now.date,t1=addDays(now,1);if(!S.ym)S.ym=S.date.slice(0,7);
  $('days').innerHTML=`<div class="quick"><button type="button" data-cal="${now}" aria-pressed="${S.date===now}">Сегодня</button><button type="button" data-cal="${t1}" aria-pressed="${S.date===t1}">Завтра</button></div>`+month(S.ym,S.date,now,horizon(now));
  $('tnote').hidden=S.tmode==='flex'&&!P.stale;$('tnote').textContent=(P.stale?'Нет связи: расписание может быть неточным, места уточняйте по телефону. ':'')+'Время московское. Машину на рейс назначаем накануне. На трассе бывают задержки: водитель позвонит перед подачей.';
  if(S.tmode==='flex'){
    $('trips').innerHTML=`<div class="flex"><div class="seg" id="fkind"><button type="button" data-fk="dep" aria-pressed="${S.fkind==='dep'}">Хочу выехать в</button><button type="button" data-fk="arr" aria-pressed="${S.fkind==='arr'}">Надо быть на месте к</button></div>
    <div class="ftime"><input id="ftime" type="time" value="${S.ftime}" aria-label="Время"><div class="qt">${[['Рано утром','05:00'],['Утром','08:00'],['Днём','13:00'],['Вечером','18:00']].map(([l,v])=>`<button type="button" data-qt="${v}" aria-pressed="${S.ftime===v}">${l}</button>`).join('')}</div></div>
    <p class="fnote">${S.fkind==='arr'?'Например, на поезд, самолёт или к врачу. Диспетчер подберёт рейс, чтобы вы успели, и перезвонит.':'Диспетчер подберёт ближайший рейс к этому времени и перезвонит.'}</p></div>`;
  }else{
    const l=trips(S.date,S.dir);
    $('trips').innerHTML=l.map(t=>{const c=t.car&&carById(t.car),sel=t.t===S.time,free=t.full?'Мест нет':'free' in t?'Свободно '+pl(t.free,'место','места','мест'):'Места есть';
      return `<button class="trip${c?'':' nc'}" type="button" data-t="${t.t}" aria-pressed="${sel}" ${t.full?'disabled':''}><span class="t">${t.delay?addMin(t.t,t.delay)+'<s>'+t.t+'</s>':t.t}</span>${c?(c.photo?`<img src="${esc(c.photo)}-s.webp" alt="" loading="lazy">`:'<span></span>'):''}<span>${c?`<span class="car">${esc(c.name)}</span><br>`:''}<span class="${c?'sub2':'st'}">${free}</span>${t.delay?`<br><span class="late">задержка ~${t.delay} мин</span>`:''}</span><span class="go1">${t.full?'':sel?'Выбрано':'Выбрать'}</span></button>`}).join('')||'<p class="gone">На этот день рейсов нет. Выберите другой день или «Своё время».</p>';
  }
  renderPanel();
}
/* Текст заявки. Фамилия, адреса и телефон живут только в памяти страницы: сайт их не сохраняет и не отправляет, сообщение отправляет сам человек. */
const label=b=>b.kind==='flex'?(b.fk==='arr'?'надо быть на месте к ':'хочу выехать в ')+b.time:'рейс '+b.time;
function reqText(b){const L=['Заявка '+b.code+' с сайта «Такси Комфорт»',DIRS[b.dir].name,dlabel(b.date)+', '+label(b),b.kind==='parcel'?'Посылка':'Человек: '+b.n+(b.seats.length?', места '+b.seats.join(', '):'')];
  if(b.kid)L.push('Нужно детское кресло');if(b.bag)L.push('Большой багаж');const c=b.c,pr=b.kind==='parcel';L.push('',(pr?'Отправитель: ':'Фамилия, имя: ')+c.cN,'Откуда забрать: '+c.cF,(pr?'Куда доставить: ':'Куда едет: ')+c.cT);if(c.air)L.push('Аэропорт: '+(c.airK==='in'?'прилёт':'вылет')+' в '+c.cAt);L.push('Телефон для связи: '+c.cP);return L.join('\n')}
const smsLink=x=>'sms:+'+PHONE+(/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(x);
function renderPanel(){
  const el=$('book'),kc={};['fKid','fBag'].forEach(id=>{if($(id))kc[id]=$(id).checked});
  if(S.done){const b=S.done,x=reqText(b),e=encodeURIComponent(x);
    el.innerHTML=`<div class="rt"><b>${b.time}</b><span>${DIRS[b.dir].name}, ${dlabel(b.date)}</span></div><div class="pbody"><div class="ticket"><h3>Отправьте диспетчеру</h3><p style="margin:0 0 10px">Проверьте текст и отправьте удобным способом. Бронь действует после ответа диспетчера.</p><textarea id="wtxt" rows="11" readonly aria-label="Текст заявки">${esc(x)}</textarea>
    <div class="ways"><button class="way main" type="button" data-max><span>Отправить в MAX<small>Текст скопируется, номер ${ph(PHONE)}</small></span><span aria-hidden="true">›</span></button>
    <a class="way" href="https://t.me/+${TGP}?text=${e}" target="_blank" rel="noopener"><span>Telegram<small>Откроется чат с готовым текстом</small></span><span aria-hidden="true">›</span></a>
    <a class="way" href="${esc(smsLink(x))}"><span>SMS<small>Работает без интернета</small></span><span aria-hidden="true">›</span></a>
    <a class="way" href="https://wa.me/${P.set.wa}?text=${e}" target="_blank" rel="noopener"><span>WhatsApp<small>Если он у вас открывается</small></span><span aria-hidden="true">›</span></a>
    <a class="way" href="tel:+${PHONE}"><span>Позвонить<small>${ph(PHONE)}</small></span><span aria-hidden="true">›</span></a></div>
    <p class="paynote" id="cpm" role="status"></p><p class="paynote">Без предоплаты: платите водителю в поездке.</p><button class="btn o" id="again" type="button">Выбрать другой рейс</button></div></div>`;updBar();return}
  const flex=S.tmode==='flex',t=cur(),parcel=!flex&&S.mode==='parcel',seat=!flex&&!parcel&&t&&t.rows;
  if(!flex&&!t){el.innerHTML='<div class="pbody"><h3 style="font-size:22px">Выберите время</h3><p>Или нажмите «Своё время».</p></div>';updBar();return}
  S.seats=seat?S.seats.filter(x=>!t.taken.includes(x)):[];
  const sel=[...S.seats].sort((a,b)=>a-b),max=t&&'free' in t&&!flex?Math.max(1,t.free):8;S.n=Math.min(S.n,max);
  el.innerHTML=`<div class="rt"><b>${flex?S.ftime:addMin(t.t,t.delay)}${flex?`<small>${S.fkind==='arr'?'быть на месте':'выехать'}</small>`:t.delay?`<small>задержка ~${t.delay} мин</small>`:''}</b><span>${DIRS[S.dir].name}, ${dlabel(S.date)}</span></div>
  <div class="pbody">${flex?'':`<div class="mode"><button type="button" data-m="seat" aria-pressed="${!parcel}">Еду сам</button><button type="button" data-m="parcel" aria-pressed="${parcel}">Отправляю посылку</button></div>`}
  ${seat?`<div class="cab"><div>${cabin({rows:t.rows,dark:t.dark,name:'машины'},new Set(t.taken),sel,{k:'b'})}</div><div><div class="sum">${sel.length?'Ваши места: <b>'+sel.join(', ')+'</b>':'<span class="pick">Нажмите на свободное кресло</span>'}<br>Свободно ${t.free}</div></div></div>`
   :parcel?'<p style="margin:0">Диспетчер договорится с вами, откуда забрать посылку и кому передать.</p>':`<label>Сколько человек</label><div class="cnt"><button type="button" data-n="-1" aria-label="Меньше">−</button><b>${S.n}</b><button type="button" data-n="1" aria-label="Больше">+</button></div>`}
  ${parcel?'':'<div class="opts"><label class="ck"><input type="checkbox" id="fKid"> Нужно детское кресло</label><label class="ck"><input type="checkbox" id="fBag"> Большой багаж</label></div>'}
  <div class="cf"><label for="cN">${parcel?'Фамилия, имя отправителя':'Фамилия, имя'}</label><input id="cN" autocomplete="name" maxlength="60">
  <label for="cF">Откуда забрать</label><input id="cF" maxlength="120" autocomplete="off" placeholder="Город, улица, дом">
  <label for="cT">${parcel?'Куда доставить':'Куда едете'}</label><input id="cT" maxlength="120" autocomplete="off" placeholder="Адрес или аэропорт">
  ${parcel?'':`<label class="ck air"><input type="checkbox" id="air" ${S.c.air?'checked':''}> Еду в аэропорт или из аэропорта</label>${S.c.air?`<div class="mode"><button type="button" data-air="out" aria-pressed="${S.c.airK!=='in'}">Вылет</button><button type="button" data-air="in" aria-pressed="${S.c.airK==='in'}">Прилёт</button></div><label for="cAt">Время ${S.c.airK==='in'?'прилёта':'вылета'}</label><input id="cAt" type="time">`:''}`}
  <label for="cP">Телефон для связи</label><input id="cP" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="+7 900 000-00-00"></div>
  <button class="btn r go" id="go" type="button" ${seat&&!sel.length?'disabled':''}>${seat&&!sel.length?'Сначала выберите кресло':'Составить заявку'}</button><div class="err" id="err" role="alert"></div><p class="paynote">Сайт ничего не сохраняет и никуда не отправляет: эти данные попадут только в сообщение, которое вы отправите сами. Без предоплаты: платите водителю в поездке.</p></div>`;
  for(const id in kc)if($(id))$(id).checked=kc[id];
  for(const id of ['cN','cF','cT','cAt','cP'])if($(id))$(id).value=S.c[id]||'';
  updBar();
}
function updBar(){const a=$('mb1'),on=!S.done&&S.touched&&(S.tmode==='flex'||S.time);a.textContent=S.done?'К сообщению':on?(S.tmode==='flex'?S.ftime:S.time)+' → дальше':'Выбрать рейс';a.href=on||S.done?'#book':'#booking';a.dataset.go=on||S.done?'1':''}
function renderOrg(){const o=P.set;if(!o.opName)return;$('org').textContent=[o.opName,o.opInn&&'ИНН '+o.opInn,o.opOgrn&&'ОГРНИП '+o.opOgrn,o.opAddr,o.opHours&&'Режим работы: '+o.opHours,o.opPermit].filter(Boolean).join(' · ')}
function renderFleet(){const g=new Map;for(const c of P.cars){const k=c.name.replace(/\s*(№|#)\s*\d+$/,'');if(!g.has(k))g.set(k,Object.assign({},c,{name:k,count:0}));g.get(k).count++}const L=[...g.values()];$('cars').innerHTML=L.map((c,i)=>{const n=TK.cap(c),big=i===0&&L.length%3===2;
  return `<article class="carc${big?' big':''}">${c.photo?`<div class="ph"><img src="${esc(c.photo)}${big?'':'-s'}.webp" alt="${esc(c.name)} на трассе" loading="lazy"></div>`:`<div class="ph np"><span>${esc(c.name)}</span></div>`}<div class="in"><div><h3>${esc(c.name)}</h3>${c.count>1?`<div class="kind">В парке: ${c.count}</div>`:''}<div class="kind">${esc(c.kind)}</div><div class="seats"><b>${n}</b><span>${pl(n,'пассажирское место','пассажирских места','пассажирских мест').replace(/^\d+ /,'')}</span></div></div>${cabin(c,new Set(),[],{static:true,k:'f'+i})}</div></article>`}).join('')}
function renderStatic(){const T=P.set.times,all=T[0].concat(T[1]).sort();[0,1].forEach(i=>$('t'+i).innerHTML=T[i].map(t=>`<span>${t}</span>`).join(''));
  $('stN').textContent=pl(all.length,'рейс','рейса','рейсов');if(all.length)$('stT').textContent=all[0].replace(/^0/,'')+'–'+all[all.length-1].replace(/^0/,'');
  document.querySelectorAll('#contacts a[href^="https://wa.me/"]').forEach(a=>{a.href='https://wa.me/'+P.set.wa});renderFleet();renderOrg()}
const smooth=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
const toPanel=()=>{if(innerWidth<900)$('book').scrollIntoView({block:'start',behavior:smooth()})};
const reset=()=>{S.seats=[];S.done=null;ensureTime();S.ym=S.date.slice(0,7);renderBooking()};
async function refresh(){const r=await call('pub');if(!r.ok)return false;P=r;if(!P.days.some(d=>d.date===S.date)){S.date=P.now.date;S.ym=''}if(S.tmode==='sched'&&!S.done&&!(cur()&&!cur().full))ensureTime();return true}
document.addEventListener('click',async e=>{const t=e.target;let b;if(!P)return;
  if((b=t.closest('#dir button'))){S.dir=+b.dataset.i;reset();return}
  if((b=t.closest('#tmode button'))){S.tmode=b.dataset.tm;S.touched=S.tmode==='flex';S.seats=[];S.done=null;if(S.tmode==='sched')ensureTime();renderBooking();return}
  if((b=t.closest('#fkind button'))){S.fkind=b.dataset.fk;S.done=null;renderBooking();return}
  if((b=t.closest('.qt button'))){S.ftime=b.dataset.qt;S.done=null;renderBooking();return}
  if((b=t.closest('.cnt button'))){const tr=S.tmode==='flex'?null:cur(),max=tr&&'free' in tr?Math.max(1,tr.free):8;S.n=Math.min(max,Math.max(1,S.n+ +b.dataset.n));document.querySelector('.cnt b').textContent=S.n;return}
  if((b=t.closest('#days [data-cm]'))&&!b.disabled){S.ym=b.dataset.cm;renderBooking();const n=document.querySelector('#days .ch b');n&&n.scrollIntoView({block:'nearest'});return}
  if((b=t.closest('#days [data-cal]'))&&!b.disabled){S.date=b.dataset.cal;S.ym=S.date.slice(0,7);S.seats=[];S.done=null;S.time=(trips(S.date,S.dir).find(x=>!x.full)||{}).t||null;renderBooking();return}
  if((b=t.closest('.trip'))&&!b.disabled){S.time=b.dataset.t;S.touched=true;S.seats=[];S.done=null;renderBooking();toPanel();return}
  if((b=t.closest('[data-air]'))){S.c.airK=b.dataset.air;renderPanel();$('cAt').focus();return}
  if((b=t.closest('.mode button'))){S.mode=b.dataset.m;S.seats=[];renderPanel();return}
  if((b=t.closest('#book .seat'))&&!b.classList.contains('taken')){const n=+b.dataset.s;if(S.seats.includes(n))S.seats=S.seats.filter(s=>s!==n);else if(S.seats.length<cur().free)S.seats=[...S.seats,n];renderPanel();return}
  if(t.closest('[data-parcel]')){S.tmode='sched';S.mode='parcel';S.touched=true;reset();return}
  if((b=t.closest('#mb1'))&&b.dataset.go==='1'){e.preventDefault();$('book').scrollIntoView({block:'start',behavior:smooth()});return}
  if(t.closest('#again')){await refresh();S.n=1;reset();return}
  if(t.closest('[data-max]')){const ta=$('wtxt'),say=m=>{$('cpm').textContent=m},ok=()=>say('Текст скопирован. Откройте MAX, найдите '+ph(PHONE)+' и вставьте сообщение.'),fb=()=>{ta.select();let c=false;try{c=document.execCommand('copy')}catch(x){}c?ok():say('Выделите текст в поле выше, скопируйте и отправьте в MAX на '+ph(PHONE)+'.')};if(navigator.clipboard)navigator.clipboard.writeText(ta.value).then(ok,fb);else fb();return}
  if((b=t.closest('#go'))&&!b.disabled)submit(b);
});
const code=()=>{const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';return[...crypto.getRandomValues(new Uint8Array(4))].map(x=>A[x%31]).join('')};
function contact(parcel){const c=S.c,v=id=>(c[id]||'').trim().replace(/\s+/g,' '),need=(id,ok,m)=>{if(ok)return false;$('err').textContent=m;$(id).focus();return true};
  if(need('cN',v('cN').length>=2,'Напишите фамилию и имя.')||need('cF',v('cF').length>=3,'Напишите, откуда вас забрать.')||need('cT',v('cT').length>=3,parcel?'Напишите, куда доставить посылку.':'Напишите, куда вы едете.'))return null;
  const air=!parcel&&!!c.air;if(air&&need('cAt',TK.isTime?TK.isTime(c.cAt||''):/^\d\d:\d\d$/.test(c.cAt||''),'Укажите время '+(c.airK==='in'?'прилёта':'вылета')+'.'))return null;
  const p=TK.tel(c.cP);if(need('cP',p.length>=11&&p.length<=15,'Проверьте телефон для связи.'))return null;
  return{cN:v('cN'),cF:v('cF'),cT:v('cT'),air,airK:c.airK,cAt:air?c.cAt:'',cP:p.length===11&&p[0]==='7'?TK.nice(p):'+'+p}}
async function submit(btn){
  const flex=S.tmode==='flex',parcel=!flex&&S.mode==='parcel',ct=contact(parcel);if(!ct)return;
  const x={kind:flex?'flex':parcel?'parcel':'trip',date:S.date,dir:S.dir,time:flex?S.ftime:S.time,fk:S.fkind,n:parcel?0:S.seats.length||S.n,seats:[...S.seats].sort((a,b)=>a-b),kid:!!($('fKid')&&$('fKid').checked),bag:!!($('fBag')&&$('fBag').checked),c:ct};
  btn.disabled=true;btn.textContent='Проверяем места…';const r=await call('book',x);                    // проверка мест по открытому расписанию; сама заявка с устройства не уходит
  if(!r.ok&&r.reason!=='network'){const m=err(r),was=S.time;if(['full','gone','seat_taken','bad_trip'].includes(r.reason)){await refresh();S.seats=[];ensureTime();S.ym=S.date.slice(0,7)}renderBooking();$('err').textContent=m+(S.time&&S.time!==was?' Сейчас выбрано '+S.time+'.':'');return}
  S.done=Object.assign(x,{code:code()});S.seats=[];S.mode='seat';renderBooking();$('book').scrollIntoView({block:'start',behavior:smooth()});
}
document.addEventListener('change',e=>{if(e.target.id==='ftime'&&e.target.value){S.ftime=e.target.value;S.done=null;renderPanel();document.querySelectorAll('.qt button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.qt===S.ftime))}if(e.target.id==='air'){S.c.air=e.target.checked;renderPanel();if(S.c.air)$('cAt').focus()}});
document.addEventListener('input',e=>{const id=e.target.id;if(['cN','cF','cT','cAt','cP'].includes(id)){S.c[id]=e.target.value;if($('err'))$('err').textContent=''}});
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('#book .seat');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&P&&!S.done&&await refresh())renderBooking()});
setInterval(async()=>{if(!document.hidden&&P&&!S.done&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#book input,#book textarea,#ftime'))&&await refresh())renderBooking()},120000);
(async()=>{const r=await call('pub');
  if(!r.ok){$('trips').innerHTML='<p class="gone">Расписание сейчас не загрузилось. Позвоните или напишите нам, запишем сразу.</p>';$('book').innerHTML='<div class="pbody"><h3 style="font-size:22px">Запишем по телефону</h3><div class="send"><a class="btn o" href="tel:+79375882939">+7 937 588-29-39</a></div></div>';return}
  P=r;S.date=P.now.date;ensureTime();renderStatic();renderBooking();
  if(/^#[a-z]+$/.test(location.hash)){const el=document.querySelector(location.hash);if(el)setTimeout(()=>el.scrollIntoView(),60)}})();
}

/* сведения о перевозчике из настроек панели */
TK.call('pub').then(r => {
  const o = r.ok ? r.set : {}; if (!o.opName) return;
  const op = document.getElementById('op'), tel = op.lastElementChild;
  op.replaceChildren();
  for (const [k, v] of [['Исполнитель', o.opName], ['ИНН', o.opInn], ['ОГРНИП', o.opOgrn], ['Адрес', o.opAddr], ['Режим работы', o.opHours], ['Регистрация, разрешения', o.opPermit]]) if (v) { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = k; d.textContent = v; op.append(t, d); }
  const t = document.createElement('dt'); t.textContent = 'Телефон'; op.append(t, tel);
});

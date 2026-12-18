/* Страница установки: показывает нужную инструкцию под телефон и браузер. */
(() => {
  const $ = id => document.getElementById(id), ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const inApp = /Telegram|WhatsApp|Instagram|FBAN|FBAV|FB_IAB|VKClient|vkclient|OKApp|Viber|Line\//i.test(ua) || (ios && !/Safari\//.test(ua)) || (android && /; wv\)/.test(ua));
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const url = location.origin + location.pathname;
  let ask = null, os = ios ? 'ios' : android ? 'and' : '';
  const show = (...ids) => { for (const s of ['s-done', 's-ok', 's-btn', 's-inapp', 's-ios', 's-and', 's-pc']) $(s).hidden = !ids.includes(s); };
  function render() {
    if (standalone) {
      // iPhone открывает значок прямо на этой странице — сразу ведём в приложение.
      if (ios) { const go = document.querySelector('#s-done a'); if (go) { location.replace(go.href); return; } }
      // Android: ссылку панели может перехватить пассажирское приложение — тогда показываем обычную инструкцию.
      if (!(android && /admin/.test(location.pathname))) return show('s-done');
    }
    if (ask) return show('s-btn');
    if (inApp && (ios || android)) {
      $('u').textContent = url;
      $('inapp-steps').innerHTML = ios
        ? '<li><span>Нажмите <b>⋯</b> или значок компаса вверху или внизу экрана и выберите <b>«Открыть в Safari»</b>.</span></li><li><span>Если такого пункта нет — скопируйте ссылку кнопкой ниже, откройте <b>Safari</b> и вставьте её в адресную строку.</span></li>'
        : '<li><span>Нажмите <b>⋮</b> вверху справа и выберите <b>«Открыть в браузере»</b> или <b>«Открыть в Chrome»</b>.</span></li><li><span>Если такого пункта нет — скопируйте ссылку кнопкой ниже, откройте <b>Chrome</b> и вставьте её в адресную строку.</span></li>';
      return show('s-inapp');
    }
    if (os === 'ios') return show('s-ios');
    if (os === 'and') return show('s-and');
    show('s-pc');
  }
  $('pick').hidden = !!(ios || android);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; render(); });
  addEventListener('appinstalled', () => { ask = null; show('s-ok'); });
  $('go').addEventListener('click', async () => { if (!ask) return; const a = ask; ask = null; a.prompt(); let r = {}; try { r = await a.userChoice; } catch (x) {} if (r.outcome === 'accepted') show('s-ok'); else render(); });
  $('cp').addEventListener('click', () => { const ok = () => { $('cpm').textContent = 'Ссылка скопирована.'; }, sel = () => { const r = document.createRange(); r.selectNodeContents($('u')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $('cpm').textContent = 'Ссылка выделена — нажмите «Скопировать».'; }; if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, sel); else sel(); });
  $('pick').addEventListener('click', e => { const b = e.target.closest('[data-os]'); if (!b) return; os = b.dataset.os; for (const x of $('pick').children) x.setAttribute('aria-pressed', x === b); render(); });
  render();
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();

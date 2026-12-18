/* Установка на телефон. Блок с атрибутом data-app сам показывает кнопку или подсказку. */
(() => {
  let ask = null;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    mobile = ios || /Android/.test(ua), done = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function paint() {
    for (const el of document.querySelectorAll('[data-app]')) {
      const name = el.dataset.app, box = el.querySelector('.app-do') || el;
      if (done()) { el.hidden = true; continue; }
      el.hidden = false;
      if (ask) box.innerHTML = '<button type="button" class="app-btn" data-install>Установить ' + name + '</button>';
      else if (ios) box.innerHTML = '<p class="app-tip">В Safari нажмите <b>«Поделиться»</b> (квадрат со стрелкой) и выберите <b>«На экран Домой»</b>.</p>';
      else if (mobile) box.innerHTML = '<p class="app-tip">Откройте меню браузера <b>⋮</b> и выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</p>';
      else el.hidden = true;
    }
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; paint(); });
  addEventListener('appinstalled', () => { ask = null; paint(); });
  document.addEventListener('click', async e => {
    if (!e.target.closest('[data-install]') || !ask) return;
    const a = ask; ask = null; a.prompt(); try { await a.userChoice; } catch (x) {} paint();
  });
  new MutationObserver(() => { if (document.querySelector('[data-app]:not([data-p])')) { document.querySelectorAll('[data-app]').forEach(x => x.dataset.p = 1); paint(); } }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', paint);
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();

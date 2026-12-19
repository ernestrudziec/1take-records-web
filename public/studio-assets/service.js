(() => {
  'use strict';
  const url = new URL(location.href);
  let language = url.searchParams.get('lang');
  if (!['en','pl'].includes(language)) {
    try { language = localStorage.getItem('1take.lang'); } catch { /* Offline or private session. */ }
  }
  if (!['en','pl'].includes(language)) language = navigator.language.startsWith('pl') ? 'pl' : 'en';
  document.documentElement.lang = language;
  for (const section of document.querySelectorAll('body [lang]')) section.hidden = section.lang !== language;
  document.title = document.querySelector('article:not([hidden]) h1').textContent + ' · 1take Studio';
  for (const link of document.querySelectorAll('a[data-lang]')) {
    if (link.dataset.lang === language) link.setAttribute('aria-current','page');
    link.addEventListener('click', () => {
      try { localStorage.setItem('1take.lang', link.dataset.lang); } catch { /* Optional. */ }
    });
  }
  for (const link of document.querySelectorAll('a[data-studio]')) {
    const href = link.getAttribute('href');
    const [page, hash] = href.split('#');
    link.setAttribute('href', page.split('?')[0] + '?lang=' + language + (hash ? '#' + hash : ''));
  }
  const print = document.querySelector('[data-print]');
  if (print) {
    print.hidden = false;
    print.addEventListener('click', () => window.print());
  }
})();

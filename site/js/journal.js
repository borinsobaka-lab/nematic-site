/* Журнал: фильтры, поиск и «Показать ещё» на странице журнала ([data-journal]), «Скопировать ссылку» в статье.
   Все карточки уже в странице — сеть не нужна. Условия живут в адресе (?type=&topic=&q=): ссылкой на рубрику можно поделиться,
   «назад» возвращает прошлый выбор. Метки рекламы в адресе не трогаем. */
(() => {
  const root = document.querySelector('[data-journal]'); if (!root) return;
  const $ = s => root.querySelector(s), size = +root.dataset.journal;
  const cards = [...root.querySelectorAll('[data-feed] > .jcard')], tabs = [...root.querySelectorAll('.jbar__types .tab')];
  const topic = $('input[name="jtopic"]'), opts = [...root.querySelectorAll('.select__opt')], search = $('#jsearch');
  const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const label = Object.fromEntries(opts.map(o => [o.dataset.value, o.textContent]));
  // Ищем по тому, что человек видит на карточке, и по названиям тем
  const index = cards.map(c => norm([c.textContent, ...c.dataset.topics.split(' ').map(t => label[t] || '')].join(' ')));
  let state = { type: '', topic: '', q: '' }, shown = size;

  const read = () => {
    const q = new URLSearchParams(location.search), type = q.get('type') || '', t = q.get('topic') || '';
    state = { type: tabs.some(b => b.dataset.jtype === type) ? type : '', topic: t !== 'all' && label[t] ? t : '', q: (q.get('q') || '').trim() };
    search.value = state.q;
  };
  const write = push => {
    const q = new URLSearchParams(location.search);
    Object.entries(state).forEach(([k, v]) => v ? q.set(k, v) : q.delete(k));
    const url = location.pathname + (q.size ? '?' + q : '') + location.hash;
    history[push ? 'pushState' : 'replaceState'](null, '', url);
  };
  const draw = () => {
    const words = norm(state.q).split(' ').filter(Boolean), on = !!(state.type || state.topic || words.length);
    // Без условий свежие статьи уже показаны вверху страницы — в ленте их не повторяем; с условиями ищем по всем
    const list = cards.filter((c, i) => on
      ? (!state.type || c.dataset.jtype === state.type) && (!state.topic || c.dataset.topics.split(' ').includes(state.topic)) && words.every(w => index[i].includes(w))
      : !('top' in c.dataset));
    const open = new Set(list.slice(0, shown));
    cards.forEach(c => { c.hidden = !open.has(c); });
    tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.jtype === state.type)));
    const t = state.topic || 'all';
    topic.value = t; $('.select__value').textContent = label[t];
    opts.forEach(o => o.setAttribute('aria-selected', String(o.dataset.value === t)));
    $('.jfound').hidden = !on || !list.length; $('.jempty').hidden = !!list.length; $('.jmore').hidden = list.length <= shown;
    $('[data-found]').textContent = on ? L(`Найдено материалов: ${list.length}`, `Articles found: ${list.length}`) : '';
  };
  const set = (patch, push = true) => { Object.assign(state, patch); shown = size; write(push); draw(); };

  tabs.forEach(b => b.addEventListener('click', () => set({ type: b.dataset.jtype })));
  topic.addEventListener('change', () => set({ topic: topic.value === 'all' ? '' : topic.value }));
  search.addEventListener('input', () => set({ q: search.value.trim() }, false));
  root.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', () => { search.value = ''; set({ type: '', topic: '', q: '' }); tabs[0].focus(); }));
  $('[data-more]').addEventListener('click', () => {
    const first = cards.filter(c => !c.hidden).length; shown += size; draw();
    cards.filter(c => !c.hidden)[first]?.querySelector('a').focus({ preventScroll: true });
  });
  addEventListener('popstate', () => { read(); shown = size; draw(); });
  read(); draw();
})();

(() => {
  document.querySelectorAll('[data-copy-link]').forEach(b => {
    const text = b.querySelector('span'), was = text.textContent;
    let timer;
    b.addEventListener('click', async () => {
      const url = document.querySelector('link[rel="canonical"]')?.href || location.href;
      try { await navigator.clipboard.writeText(url); text.textContent = L('Ссылка скопирована', 'Link copied'); }
      catch (e) { text.textContent = L('Скопируйте адрес из строки браузера', 'Copy the address from the browser bar'); }
      clearTimeout(timer); timer = setTimeout(() => { text.textContent = was; }, 2500);
    });
  });
})();

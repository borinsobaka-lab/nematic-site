/* Сайт Nematic: мелочи поверх design-system/js/components.js. */
(() => {
  // Лента функций [data-fscroll]: текущим становится пункт, который пересёк середину экрана.
  // Наблюдатель дизайн-системы ловит только узкую полосу посередине и при быстрой прокрутке
  // пропускает средние пункты (оставались активными только первый и последний) — считаем по прокрутке.
  document.querySelectorAll('[data-fscroll]').forEach(root => {
    const items = [...root.querySelectorAll('.fscroll__item')];
    const panels = [...root.querySelectorAll('.fscroll__panel')];
    let cur = -1, raf = 0;
    const set = n => {
      if (n === cur) return; cur = n;
      items.forEach((it, k) => it.setAttribute('aria-current', k === n ? 'true' : 'false'));
      panels.forEach((p, k) => { p.classList.toggle('is-active', k === n); p.setAttribute('aria-hidden', k === n ? 'false' : 'true'); });
    };
    const pick = () => {
      raf = 0;
      const mid = innerHeight / 2;
      let n = 0;
      items.forEach((it, k) => { if (it.getBoundingClientRect().top <= mid) n = k; });
      set(n);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(pick); }, { passive: true });
    addEventListener('resize', pick);
    items.forEach((it, k) => { const h = it.querySelector('.fscroll__head'); if (h) h.addEventListener('click', () => { cur = -1; set(k); }); });
    pick();
  });

  // Тема заявки из адреса: contacts.html?topic=agency
  const map = { events: 'Мероприятие', learning: 'Обучение сотрудников', studio: 'Видео, сценарий или квест', dev: 'Своя система', agency: 'Для агентства' };
  const t = map[new URLSearchParams(location.search).get('topic')];
  if (!t) return;
  document.querySelectorAll('.select[data-select]').forEach(sel => {
    const input = sel.querySelector('input[name="topic"]'); if (!input) return;
    const btn = sel.querySelector('.select__btn');
    input.value = t; btn.dataset.empty = 'false';
    sel.querySelector('.select__value').textContent = t;
    sel.querySelectorAll('.select__opt').forEach(o => o.setAttribute('aria-selected', o.dataset.value === t));
  });
})();

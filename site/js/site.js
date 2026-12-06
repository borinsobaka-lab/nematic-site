/* Сайт Nematic: мелочи поверх design-system/js/components.js. */
(() => {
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

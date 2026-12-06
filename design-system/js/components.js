/* =====================================================================
   NEMATIC DESIGN SYSTEM — BEHAVIOUR  v1.0
   Без зависимостей. Все компоненты подключаются через data-атрибуты,
   поэтому любая новая страница получает поведение, просто подключив файл
   в конце <body>. API: window.NM.toast(text), NM.openModal(id), NM.closeModal(id), NM.icon(name, opts)
   v1.1: [data-billing], [data-expand], .range, [data-pressable] (события nm:billing, nm:pick)
   v1.2: [data-spy] (якорная панель, оглавление), [data-countdown], [data-sticky-bar], [data-pagination] (событие nm:page)
   ===================================================================== */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ICON_CHECK = '<svg class="icon"><use href="#i-check"/></svg>';

  /* ---------- Toast ---------- */
  let host = $('.toast-host');
  if (!host) { host = document.createElement('div'); host.className = 'toast-host'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
  function toast(text, ms = 2200) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = ICON_CHECK + '<span></span>';
    t.querySelector('span').textContent = text;
    host.appendChild(t);
    setTimeout(() => { t.classList.add('is-leaving'); t.addEventListener('animationend', () => t.remove(), { once: true }); }, ms);
  }

  /* ---------- v1.5 Иконки: NM.icon('home') → Outline; NM.icon('home', { state: true }) → пара Outline/Bold Duotone,
     которая сама переключается по aria-selected / aria-current / aria-pressed предка; { active: true } — сразу Bold Duotone ---------- */
  const icon = (name, o = {}) => {
    const cls = 'icon' + (o.size ? ' icon--' + o.size : '') + (o.active ? ' icon--active' : '');
    const pair = o.state || o.active;
    return `<svg class="${cls}" aria-hidden="true">` + (pair
      ? `<use class="icon__off" href="#i-${name}"/><use class="icon__on" href="#i-${name}-a"/>`
      : `<use href="#i-${name}"/>`) + '</svg>';
  };

  /* ---------- v1.5 Боковое меню: <nav class="side-nav" data-side-nav> — клик делает пункт текущим (aria-current="page") ---------- */
  $$('[data-side-nav]').forEach(nav => nav.addEventListener('click', e => {
    const item = e.target.closest('.side-nav__item'); if (!item) return;
    if (item.getAttribute('href') === '#' || item.tagName === 'BUTTON') e.preventDefault();
    $$('.side-nav__item', nav).forEach(x => x.removeAttribute('aria-current'));
    item.setAttribute('aria-current', 'page');
  }));

  /* ---------- Копирование ---------- */
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-copy]');
    if (!el) return;
    e.preventDefault();
    const value = el.getAttribute('data-copy');
    try { await navigator.clipboard.writeText(value); toast('Скопировано: ' + (el.dataset.copyLabel || value)); }
    catch { toast('Не удалось скопировать — выделите текст вручную'); }
  });

  /* ---------- Анонс-полоса ---------- */
  $$('[data-announce-close]').forEach(b => b.addEventListener('click', () => b.closest('.announce').classList.add('is-hidden')));

  /* ---------- Шапка: состояние при прокрутке ---------- */
  const header = $('.header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Мега-меню ---------- */
  const triggers = $$('[data-mega]');
  const backdrop = $('.mega-backdrop');
  let openId = null, closeTimer = null, openTimer = null;
  function openMega(id) {
    clearTimeout(closeTimer);
    if (openId === id) return;
    closeMega();
    const panel = document.getElementById(id); if (!panel) return;
    panel.classList.add('is-open');
    triggers.filter(t => t.dataset.mega === id).forEach(t => t.setAttribute('aria-expanded', 'true'));
    header && header.classList.add('is-open');
    backdrop && backdrop.classList.add('is-open');
    openId = id;
  }
  function closeMega() {
    if (!openId) return;
    const panel = document.getElementById(openId);
    panel && panel.classList.remove('is-open');
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    header && header.classList.remove('is-open');
    backdrop && backdrop.classList.remove('is-open');
    openId = null;
  }
  triggers.forEach(t => {
    t.setAttribute('aria-expanded', 'false');
    t.addEventListener('click', (e) => { e.preventDefault(); openId === t.dataset.mega ? closeMega() : openMega(t.dataset.mega); });
    if (finePointer) {
      t.addEventListener('mouseenter', () => { clearTimeout(openTimer); openTimer = setTimeout(() => openMega(t.dataset.mega), openId ? 0 : 120); });
      t.addEventListener('mouseleave', () => { clearTimeout(openTimer); closeTimer = setTimeout(() => closeMega(), 200); });
    }
  });
  $$('.mega').forEach(p => {
    if (!finePointer) return;
    p.addEventListener('mouseenter', () => clearTimeout(closeTimer));
    p.addEventListener('mouseleave', () => { closeTimer = setTimeout(() => closeMega(), 200); });
  });
  backdrop && backdrop.addEventListener('click', () => closeMega());
  // Боковые категории внутри мега-меню
  $$('[data-mega-tabs]').forEach(root => {
    const items = $$('.mega__side-item', root);
    const select = (it) => {
      items.forEach(i => { const on = i === it; i.setAttribute('aria-selected', on); const p = document.getElementById(i.getAttribute('aria-controls')); if (p) p.hidden = !on; });
    };
    items.forEach(it => { it.addEventListener('click', () => select(it)); if (finePointer) it.addEventListener('mouseenter', () => select(it)); });
  });

  /* ---------- Мобильное меню (drawer) ---------- */
  $$('[data-drawer-open]').forEach(b => b.addEventListener('click', () => {
    const d = document.getElementById(b.dataset.drawerOpen); if (!d) return;
    d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    const f = d.querySelector('button, a'); f && f.focus();
  }));
  $$('[data-drawer-close]').forEach(b => b.addEventListener('click', () => {
    const d = b.closest('.drawer'); d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }));

  /* ---------- Табы (underline / pill / segmented) ---------- */
  $$('[data-tabs]').forEach(list => {
    const tabs = $$('[role="tab"]', list);
    const activate = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
      list.dispatchEvent(new CustomEvent('nm:tab', { detail: { tab } }));
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(t));
      t.addEventListener('keydown', (e) => {
        const v = list.getAttribute('aria-orientation') === 'vertical';
        const d = e.key === (v ? 'ArrowDown' : 'ArrowRight') ? 1 : e.key === (v ? 'ArrowUp' : 'ArrowLeft') ? -1 : 0;
        if (d) { e.preventDefault(); activate(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* ---------- Аккордеон ---------- */
  $$('[data-accordion]').forEach(acc => {
    const single = acc.dataset.accordion === 'single';
    $$('.acc-trigger', acc).forEach(btn => btn.addEventListener('click', () => {
      const item = btn.closest('.acc-item');
      const willOpen = !item.classList.contains('is-open');
      if (single) $$('.acc-item', acc).forEach(i => { i.classList.remove('is-open'); $('.acc-trigger', i).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    }));
  });

  /* ---------- Кастомный select ---------- */
  $$('[data-select]').forEach(sel => {
    const btn = $('.select__btn', sel), list = $('.select__list', sel), opts = $$('.select__opt', sel);
    const input = $('input[type="hidden"]', sel);
    const label = $('.select__value', sel);
    let focus = -1;
    const open = () => { $$('.select.is-open').forEach(s => s !== sel && s.classList.remove('is-open')); sel.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
    const close = () => { sel.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); opts.forEach(o => o.classList.remove('is-focus')); focus = -1; };
    const choose = (o) => {
      opts.forEach(x => x.setAttribute('aria-selected', x === o));
      label.textContent = o.textContent.trim(); btn.dataset.empty = 'false';
      if (input) { input.value = o.dataset.value || o.textContent.trim(); input.dispatchEvent(new Event('change', { bubbles: true })); }
      sel.closest('.field')?.classList.remove('is-invalid');
      close(); btn.focus();
    };
    btn.addEventListener('click', () => sel.classList.contains('is-open') ? close() : open());
    opts.forEach(o => o.addEventListener('click', () => choose(o)));
    sel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return close();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!sel.classList.contains('is-open')) open();
        focus = (focus + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
        opts.forEach((o, i) => o.classList.toggle('is-focus', i === focus)); opts[focus].scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'Enter' && focus > -1) { e.preventDefault(); choose(opts[focus]); }
    });
    document.addEventListener('click', (e) => { if (!sel.contains(e.target)) close(); });
  });

  /* ---------- Карусель ---------- */
  $$('[data-carousel]').forEach(root => {
    const track = $('.carousel__track', root);
    const prev = $('[data-prev]', root.parentElement.closest('section') || root);
    const next = $('[data-next]', root.parentElement.closest('section') || root);
    const step = () => (track.firstElementChild?.getBoundingClientRect().width || 300) + 24;
    const update = () => {
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
    };
    prev && prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next && next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    track.tabIndex = 0;
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: 'smooth' }); }
    });
    window.addEventListener('resize', update); update();
  });

  /* ---------- Герой со сменой слайдов ---------- */
  $$('[data-hero]').forEach(root => {
    const tabs = $$('.hero-tab', root);
    const slides = $$('[data-slide]', root);
    const dur = parseInt(root.dataset.hero, 10) || 6000;
    root.style.setProperty('--hero-dur', dur + 'ms');
    let i = 0, timer;
    const go = (n) => {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach(t => t.setAttribute('aria-selected', 'false'));
      slides.forEach((s, k) => { s.hidden = k !== i; });
      void root.offsetWidth; // перезапуск полосы прогресса
      tabs[i].setAttribute('aria-selected', 'true');
      clearTimeout(timer);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setTimeout(() => go(i + 1), dur);
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => go(k)));
    go(0);
  });

  /* ---------- Модальные окна ---------- */
  let lastFocus = null;
  function openModal(id) {
    const m = document.getElementById(id); if (!m) return;
    lastFocus = document.activeElement;
    m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    setTimeout(() => (m.querySelector('[autofocus], input, button') || m).focus(), 50);
  }
  function closeModal(m) {
    if (typeof m === 'string') m = document.getElementById(m);
    if (!m) return;
    m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    lastFocus && lastFocus.focus();
  }
  $$('[data-modal-open]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.modalOpen)));
  $$('.modal').forEach(m => {
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-modal-close]')) closeModal(m); });
  });

  /* ---------- Cookie-баннер (демо) ---------- */
  $$('[data-cookie-open]').forEach(b => b.addEventListener('click', () => $('.cookie')?.classList.add('is-open')));
  $$('[data-cookie-close]').forEach(b => b.addEventListener('click', () => { b.closest('.cookie').classList.remove('is-open'); if (b.dataset.cookieClose) toast(b.dataset.cookieClose); }));

  /* ---------- Escape закрывает всё ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeMega();
    $$('.modal.is-open').forEach(closeModal);
    $$('.drawer.is-open').forEach(d => { d.classList.remove('is-open'); document.body.style.overflow = ''; });
  });

  /* ---------- Кнопки с состоянием загрузки (демо) ---------- */
  $$('[data-loading-demo]').forEach(b => b.addEventListener('click', () => {
    b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true');
    setTimeout(() => { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); toast(b.dataset.loadingDemo || 'Готово'); }, 1400);
  }));

  /* ---------- Чипы-фильтры ---------- */
  $$('[data-chips]').forEach(group => {
    const multi = group.dataset.chips === 'multi';
    $$('.chip', group).forEach(c => c.addEventListener('click', () => {
      if (!multi) $$('.chip', group).forEach(x => x.setAttribute('aria-pressed', 'false'));
      c.setAttribute('aria-pressed', multi ? String(c.getAttribute('aria-pressed') !== 'true') : 'true');
      group.dispatchEvent(new CustomEvent('nm:chips', { detail: { values: $$('.chip[aria-pressed="true"]', group).map(x => x.dataset.value) } }));
    }));
  });

  /* ---------- Валидация форм ---------- */
  $$('form[data-validate]').forEach(form => {
    form.setAttribute('novalidate', '');
    const check = (field) => {
      const ctl = $('input:not([type="hidden"]), textarea, input[type="hidden"]', field);
      if (!ctl) return true;
      let ok = true;
      const v = (ctl.value || '').trim();
      if (field.dataset.required !== undefined && !v) ok = false;
      if (ok && ctl.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) ok = false;
      if (ok && ctl.type === 'checkbox' && field.dataset.required !== undefined) ok = ctl.checked;
      field.classList.toggle('is-invalid', !ok);
      return ok;
    };
    $$('.field', form).forEach(f => {
      const ctl = $('input, textarea', f);
      ctl && ctl.addEventListener('blur', () => f.dataset.touched && check(f));
      ctl && ctl.addEventListener('input', () => { f.dataset.touched = '1'; if (f.classList.contains('is-invalid')) check(f); });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = $$('.field', form);
      const bad = fields.filter(f => !check(f));
      if (bad.length) { const c = $('input, textarea, .select__btn', bad[0]); c && c.focus(); return; }
      const btn = $('[type="submit"]', form);
      btn.classList.add('is-loading');
      setTimeout(() => {
        btn.classList.remove('is-loading');
        form.reset();
        $$('.select', form).forEach(s => { const b = $('.select__btn', s); b.dataset.empty = 'true'; $('.select__value', s).textContent = b.dataset.placeholder || 'Выберите'; $$('.select__opt', s).forEach(o => o.setAttribute('aria-selected', 'false')); });
        fields.forEach(f => delete f.dataset.touched);
        toast(form.dataset.validate || 'Форма отправлена (демо)');
      }, 1200);
    });
  });

  /* ---------- Бегущая лента: дублируем содержимое ---------- */
  $$('[data-marquee]').forEach(m => { const t = $('.marquee__track', m); t.innerHTML += t.innerHTML; $$('.marquee__item', t).slice(t.children.length / 2).forEach(x => x.setAttribute('aria-hidden', 'true')); });

  /* ---------- Появление при прокрутке ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else { $$('.reveal').forEach(el => el.classList.add('is-visible')); }

  /* ---------- v1.1 Переключатель периода оплаты ----------
     <div class="seg-toggle" data-billing="#plans"><button data-period="month">…</button><button data-period="year" aria-pressed="true">…</button></div>
     В области: [data-price data-month="990" data-year="790"] — меняет текст; [data-period-only="year"] — видно только в этом периоде. */
  $$('[data-billing]').forEach(group => {
    const scope = (group.dataset.billing && $(group.dataset.billing)) || document;
    const set = (period) => {
      $$('[data-period]', group).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.period === period)));
      $$('[data-price]', scope).forEach(el => {
        const v = el.dataset[period]; if (v == null || el.textContent === v) return;
        el.classList.add('is-swapping');
        setTimeout(() => { el.textContent = v; el.classList.remove('is-swapping'); }, 120);
      });
      $$('[data-period-only]', scope).forEach(el => { el.hidden = el.dataset.periodOnly !== period; });
      group.dispatchEvent(new CustomEvent('nm:billing', { bubbles: true, detail: { period } }));
    };
    $$('[data-period]', group).forEach(b => b.addEventListener('click', () => set(b.dataset.period)));
    const cur = $('[data-period][aria-pressed="true"]', group) || $('[data-period]', group);
    if (cur) set(cur.dataset.period);
  });

  /* ---------- v1.1 Раскрывающийся блок ----------
     <button class="btn btn--tonal" data-expand="compare" aria-expanded="false" data-label-open="Свернуть">Сравнить…</button> + <div id="compare" class="expand" hidden> */
  $$('[data-expand]').forEach(btn => {
    const panel = document.getElementById(btn.dataset.expand); if (!panel) return;
    const label = btn.querySelector('span') || btn; const closed = label.textContent;
    btn.setAttribute('aria-controls', panel.id);
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
      if (btn.dataset.labelOpen) label.textContent = open ? btn.dataset.labelOpen : closed;
    });
  });

  /* ---------- v1.1 Ползунок: заливка до бегунка + вывод значения в [data-range-out="id"] ---------- */
  $$('input.range').forEach(r => {
    const out = $$('[data-range-out="' + r.id + '"]');
    const upd = () => { const min = +r.min || 0, max = +r.max || 100; r.style.setProperty('--fill', ((r.value - min) / (max - min) * 100) + '%'); out.forEach(o => o.textContent = r.value); };
    r.addEventListener('input', upd); upd();
  });

  /* ---------- v1.1 Нажимаемые плитки (aria-pressed) ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-pressable]'); if (!t) return;
    const on = t.getAttribute('aria-pressed') !== 'true';
    t.setAttribute('aria-pressed', String(on));
    t.dispatchEvent(new CustomEvent('nm:pick', { bubbles: true, detail: { on } }));
  });

  /* ---------- v1.2 Подсветка текущего раздела: <nav class="anchor-bar|toc" data-spy> со ссылками href="#id" ----------
     Текущий — последний раздел, чей верх выше линии 35 % высоты окна. Считается по scroll (надёжно при прыжках по якорям). */
  const spies = $$('[data-spy]').map(nav => {
    const links = $$('a[href^="#"]', nav);
    return { links, secs: links.map(a => document.getElementById(a.getAttribute('href').slice(1))) };
  });
  const runSpy = () => spies.forEach(({ links, secs }) => {
    const line = innerHeight * .35; let cur = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) cur = i; });
    const last = secs[secs.length - 1];
    if (last && last.getBoundingClientRect().bottom < 0) cur = -1;
    links.forEach((a, i) => a.classList.toggle('is-current', i === cur));
  });

  /* ---------- v1.2 Обратный отсчёт: <div data-countdown="2026-12-12T18:00:00+03:00"> с [data-cd="d|h|m|s"] ---------- */
  $$('[data-countdown]').forEach(box => {
    const end = new Date(box.dataset.countdown).getTime(); if (isNaN(end)) return;
    const cells = { d: $('[data-cd="d"]', box), h: $('[data-cd="h"]', box), m: $('[data-cd="m"]', box), s: $('[data-cd="s"]', box) };
    const pad = n => String(n).padStart(2, '0');
    const tick = () => {
      let t = Math.max(0, Math.floor((end - Date.now()) / 1000));
      const v = { d: Math.floor(t / 86400), h: Math.floor(t / 3600) % 24, m: Math.floor(t / 60) % 60, s: t % 60 };
      for (const k in cells) if (cells[k]) cells[k].textContent = pad(v[k]);
      if (t === 0) clearInterval(iv);
    };
    const iv = setInterval(tick, 1000); tick();
  });

  /* ---------- v1.2 Липкая нижняя полоса: появляется, когда #id (data-sticky-bar) ушёл вверх за край окна ---------- */
  const bars = $$('[data-sticky-bar]').map(bar => ({ bar, anchor: document.getElementById(bar.dataset.stickyBar) })).filter(x => x.anchor);
  const runBars = () => bars.forEach(({ bar, anchor }) => bar.classList.toggle('is-visible', anchor.getBoundingClientRect().bottom < 0));
  if (spies.length || bars.length) {
    let raf = 0;
    const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; runSpy(); runBars(); }); };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  }

  /* ---------- v1.2 Пагинация: <nav class="pagination" data-pagination> с кнопками-номерами и [data-step="-1|1"] ---------- */
  $$('[data-pagination]').forEach(pg => {
    const nums = $$('button:not([data-step])', pg);
    const go = (i) => {
      i = Math.max(0, Math.min(nums.length - 1, i));
      nums.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      $$('[data-step]', pg).forEach(b => { b.disabled = (b.dataset.step === '-1' && i === 0) || (b.dataset.step === '1' && i === nums.length - 1); });
      pg.dispatchEvent(new CustomEvent('nm:page', { bubbles: true, detail: { page: i + 1 } }));
    };
    const cur = () => nums.findIndex(b => b.getAttribute('aria-current') === 'page');
    nums.forEach((b, i) => b.addEventListener('click', () => go(i)));
    $$('[data-step]', pg).forEach(b => b.addEventListener('click', () => go(cur() + +b.dataset.step)));
    go(Math.max(0, cur()));
  });

  window.NM = { toast, openModal, closeModal, icon };
})();

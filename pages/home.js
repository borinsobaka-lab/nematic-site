/* =========================================================================
   Главная — первый экран: плавающие карточки и круг-раскрытие по направлениям.
   Карточки — заглушки. Чтобы заменить на макеты продуктов, поменяйте
   функции в CARD (или верните из них <img>), позиции — в BASE_SLOTS / REVEAL_SLOTS.
   ========================================================================= */
(function () {
  'use strict';

  var hx = document.querySelector('[data-hx]');
  if (!hx) return;

  var SPRITE = '../design-system/icons/solar-sprite.svg';
  var PHOTO = '../design-system/brand/photos/';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var noHover = window.matchMedia('(hover: none)').matches;

  /* ---------- Направления (тема круга) ---------- */
  var THEMES = [
    {
      id: 'events', dir: 0, glow: 'rgba(230, 60, 110, .45)',
      kicker: 'Nematic Мероприятия', t1: 'Технологии', t2: 'для мероприятий',
      lead: 'Приложение мероприятия под вашим брендом: программа, нетворкинг, интерактивы и ИИ-помощник.',
      cards: [
        ['photo', 'photo-01.jpg', 'Форум · 2 400 участников'],
        ['poll', 'Какой доклад продлить?', [['Про ИИ в ивентах', 64], ['Нетворкинг', 22], ['Кейсы', 14]], '#e63c6e'],
        ['list', 'calendar', 'Программа', ['10:00 Открытие', '11:30 Панель про ИИ'], '#9b3fd0'],
        ['chat', 'Ближайшая сессия про нетворкинг — в 14:30, зал B.'],
        ['badge', 'Регистрация на площадке', 'Анна К. · Спикер'],
        ['stat', 'Вовлечённость', '87%', [40, 62, 48, 80, 70, 92], '#ff5a4a']
      ]
    },
    {
      id: 'learning', dir: 1, glow: 'rgba(60, 199, 154, .45)',
      kicker: 'Nematic Обучение · ранний доступ', t1: 'Платформа', t2: 'для развития сотрудников',
      lead: 'Академия, база знаний и ввод в должность в одном месте. Курс из документа собирает ИИ.',
      cards: [
        ['progress', 'Курс из документа', 'Готов на 72%', 72, '#18a090'],
        ['photo', 'photo-02.jpg', 'Тренинг для руководителей'],
        ['list', 'list-check', 'Ввод в должность', ['Знакомство с командой', 'Доступы и роли'], '#18a090'],
        ['chat', 'Отпуск оформляется в разделе «Мои заявки» — вот инструкция.'],
        ['hero', 'book', 'Академия', 'linear-gradient(135deg, #0b72b5, #3cc79a)'],
        ['stat', 'Завершили курс', '940', [30, 45, 52, 60, 74, 88], '#0b72b5']
      ]
    },
    {
      id: 'studio', dir: 2, glow: 'rgba(155, 63, 208, .55)',
      kicker: 'Nematic Студия', t1: 'Видео и квесты', t2: 'для вовлечения людей',
      lead: 'Ролики, сценарии и игровые программы, которые запоминают сотрудники и гости.',
      cards: [
        ['play', 'Ролик открытия · 01:24'],
        ['photo', 'photo-03.jpg', 'Съёмка Студии'],
        ['list', 'map-point', 'Сценарий квеста', ['5 точек на площадке', 'Финал на главной сцене'], '#9b3fd0'],
        ['hero', 'star', 'Игровая программа', 'linear-gradient(135deg, #2c3ec8, #9b3fd0 55%, #ffa3b8)'],
        ['stat', 'Команды в квесте', '32', [20, 38, 55, 48, 70, 84], '#9b3fd0'],
        ['progress', 'Монтаж ролика', 'Финальная версия', 90, '#e63c6e']
      ]
    },
    {
      id: 'dev', dir: 3, glow: 'rgba(255, 255, 255, .28)',
      kicker: 'Nematic Разработка', t1: 'Свои системы', t2: 'для роста бизнеса',
      lead: 'Порталы, CRM и интеграции с 1С — от небольших сервисов до корпоративных систем.',
      cards: [
        ['chart', 'Заявки за квартал', '+18%'],
        ['code'],
        ['list', 'layers', 'Интеграции', ['1С ↔ CRM синхронизировано', 'Рекламные кабинеты'], '#2c3ec8'],
        ['hero', 'database', 'Данные в России', 'linear-gradient(135deg, #0e0f15, #2c3ec8)'],
        ['stat', 'Заявки', '1 284', [35, 50, 44, 66, 72, 90], '#2c3ec8'],
        ['progress', 'Релиз портала', 'Спринт 6 из 7', 84, '#18a090']
      ]
    }
  ];

  /* Карточки вокруг заголовка на тёмном фоне — смесь всех направлений */
  var BASE_CARDS = [
    ['poll', 'Голосование в зале', [['Да', 72], ['Нет', 28]], '#e63c6e'],
    ['photo', 'photo-01.jpg', 'Конференция · зал A'],
    ['chat', 'Где пройдёт панель про ИИ?'],
    ['progress', 'Курс «Продажи 2.0»', 'Пройдено 68%', 68, '#3cc79a'],
    ['hero', 'calendar', 'Программа', 'var(--grad-brand-btn)'],
    ['stat', 'Участники', '12 480', [30, 46, 40, 64, 58, 82], '#0b72b5'],
    ['play', 'Ролик Студии'],
    ['list', 'layers', 'Интеграции', ['1С ↔ CRM', 'Портал сотрудников'], '#2c3ec8'],
    ['badge', 'Бейдж участника', 'Илья М. · Гость'],
    ['photo', 'photo-02.jpg', 'Тренинг']
  ];

  /* x, y — центр карточки в % экрана; w — ширина; rot — наклон; d — глубина параллакса; o — прозрачность; m — скрыть на телефоне */
  var BASE_SLOTS = [
    { x: 10, y: 26, w: 172, rot: -4, d: 1.4, m: 'hide' },
    { x: 27, y: 10, w: 150, rot: 3, d: .8, o: .7, m: 'hide' },
    { x: 8, y: 60, w: 184, rot: 3, d: 1.6, m: 'hide' },
    { x: 22, y: 88, w: 176, rot: -3, d: 1.1 },
    { x: 42, y: 98, w: 120, rot: 2, d: .6, o: .5 },
    { x: 90, y: 24, w: 176, rot: 4, d: 1.3, m: 'hide' },
    { x: 73, y: 10, w: 160, rot: -3, d: .8, o: .7, m: 'hide' },
    { x: 92, y: 60, w: 176, rot: -2, d: 1.5, m: 'hide' },
    { x: 79, y: 89, w: 176, rot: 3, d: 1.2 },
    { x: 60, y: 99, w: 150, rot: -2, d: .7, o: .5 }
  ];
  var REVEAL_SLOTS = [
    { x: 30, y: 15, w: 176, rot: -4, d: 1.2 },
    { x: 12, y: 50, w: 180, rot: 3, d: 1.5, m: 'hide' },
    { x: 71, y: 14, w: 180, rot: 4, d: 1.1 },
    { x: 88, y: 50, w: 176, rot: -3, d: 1.5, m: 'hide' },
    { x: 27, y: 88, w: 160, rot: 2, d: 1 },
    { x: 73, y: 89, w: 170, rot: -2, d: 1 }
  ];

  /* ---------- Шаблоны карточек ---------- */
  function icon(name) { return '<svg class="icon" aria-hidden="true"><use href="' + SPRITE + '#i-' + name + '"/></svg>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var CARD = {
    photo: function (a) {
      return '<div class="c c--media"><img class="c__photo" src="' + PHOTO + a[1] + '" alt="" loading="lazy"><span class="c__cap">' + esc(a[2]) + '</span></div>';
    },
    poll: function (a) {
      var rows = a[2].map(function (r) {
        return '<div class="c__row"><span>' + esc(r[0]) + '</span><span class="c__label">' + r[1] + '%</span></div><div class="c__track"><i style="--p:' + r[1] + '"></i></div>';
      }).join('');
      return '<div class="c" style="--acc:' + a[3] + '"><span class="c__label">' + icon('chart') + 'Опрос</span><span class="c__title">' + esc(a[1]) + '</span>' + rows + '</div>';
    },
    list: function (a) {
      var rows = a[3].map(function (r) {
        return '<div class="c__row"><span>' + esc(r) + '</span><span class="c__label">' + icon('check-circle') + '</span></div>';
      }).join('');
      return '<div class="c" style="--acc:' + a[4] + '"><div class="c__row" style="justify-content:flex-start;gap:10px"><span class="c__tile">' + icon(a[1]) + '</span><span class="c__title">' + esc(a[2]) + '</span></div>' + rows + '</div>';
    },
    chat: function (a) {
      return '<div class="c"><div class="c__row" style="justify-content:flex-start;gap:8px"><span class="c__orb"></span><span class="c__title">ИИ-помощник</span></div><div class="c__bubble">' + esc(a[1]) + '</div><div class="c__skel c__skel--s"></div></div>';
    },
    badge: function (a) {
      return '<div class="c"><span class="c__label">' + icon('user') + esc(a[1]) + '</span><div class="c__row"><span class="c__qr"></span><span style="text-align:right"><span class="c__title" style="display:block">' + esc(a[2]) + '</span><span class="c__label" style="justify-content:flex-end">' + icon('check-circle') + 'Отмечен</span></span></div></div>';
    },
    stat: function (a) {
      var bars = a[3].map(function (h) { return '<i style="--h:' + h + '"></i>'; }).join('');
      return '<div class="c" style="--acc:' + a[4] + '"><span class="c__label">' + esc(a[1]) + '</span><span class="c__num">' + esc(a[2]) + '</span><div class="c__bars">' + bars + '</div></div>';
    },
    progress: function (a) {
      return '<div class="c" style="--acc:' + a[4] + '"><span class="c__label">' + icon('notebook') + esc(a[1]) + '</span><span class="c__title">' + esc(a[2]) + '</span><div class="c__track"><i style="--p:' + a[3] + '"></i></div><div class="c__skel c__skel--m"></div></div>';
    },
    hero: function (a) {
      return '<div class="c c--hero" style="--acc-bg:' + a[3] + '">' + icon(a[1]) + '<span class="c__title">' + esc(a[2]) + '</span></div>';
    },
    play: function (a) {
      return '<div class="c c--play"><span class="c__pbtn">' + icon('play') + '</span><span class="c__cap" style="bottom:auto;top:10px">' + esc(a[1]) + '</span><span class="c__timeline"><i></i></span></div>';
    },
    chart: function (a) {
      return '<div class="c" style="--acc:#2c3ec8"><div class="c__row"><span class="c__label">' + icon('graph-up') + esc(a[1]) + '</span><span class="c__title" style="color:#1a9e55">' + esc(a[2]) + '</span></div>' +
        '<svg class="c__chart" viewBox="0 0 160 56" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3ec8" stop-opacity=".25"/><stop offset="1" stop-color="#2c3ec8" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="M0 46 L20 40 L40 43 L60 30 L80 33 L100 22 L120 25 L140 12 L160 8 L160 56 L0 56Z" fill="url(#hxg)"/><path d="M0 46 L20 40 L40 43 L60 30 L80 33 L100 22 L120 25 L140 12 L160 8" fill="none" stroke="#2c3ec8" stroke-width="2"/></svg></div>';
    },
    code: function () {
      return '<div class="c"><span class="c__label">' + icon('code') + 'sync.ts</span><div class="c__code"><b>await</b> crm.push(deals)\n<b>const</b> ok = <em>"1С → CRM"</em>\nlog(<em>"готово"</em>, ok)</div></div>';
    }
  };

  function cardHTML(data, slot, i) {
    var style = '--x:' + slot.x + ';--y:' + slot.y + ';--w:' + slot.w + 'px;--rot:' + (slot.rot || 0) + 'deg;--d:' + (slot.d || 1) +
      ';--o:' + (slot.o || 1) + ';--i:' + i + ';--fd:' + (7 + (i * 1.7) % 5).toFixed(1) + 's;--fdel:-' + (i * 1.3).toFixed(1) + 's';
    return '<div class="hx-card"' + (slot.m ? ' data-m="' + slot.m + '"' : '') + ' style="' + style + '"><div class="hx-card__in">' + CARD[data[0]](data) + '</div></div>';
  }

  var baseCards = hx.querySelector('[data-hx-cards]');
  var revealCards = hx.querySelector('[data-hx-rcards]');
  var reveal = hx.querySelector('[data-hx-reveal]');
  var btn = hx.querySelector('[data-hx-btn]');

  baseCards.innerHTML = BASE_CARDS.map(function (c, i) { return cardHTML(c, BASE_SLOTS[i], i); }).join('');

  /* ---------- Тема круга ---------- */
  var themeIdx = -1;
  var R = {};
  ['kicker', 't1', 't2', 'lead', 'dirs'].forEach(function (k) { R[k] = reveal.querySelector('[data-r="' + k + '"]'); });

  function applyTheme(i) {
    themeIdx = i;
    var t = THEMES[i];
    reveal.setAttribute('data-theme', t.id);
    hx.style.setProperty('--glow', t.glow);
    R.kicker.textContent = t.kicker;
    R.t1.textContent = t.t1;
    R.t2.textContent = t.t2;
    R.lead.textContent = t.lead;
    Array.prototype.forEach.call(R.dirs.children, function (li, n) { li.classList.toggle('is-on', n === t.dir); });
    revealCards.innerHTML = t.cards.map(function (c, n) { return cardHTML(c, REVEAL_SLOTS[n], n); }).join('');
    hx.classList.remove('is-in');
    void revealCards.offsetWidth;                         // перезапуск появления карточек
    hx.classList.add('is-in');
  }

  /* Картинки всех тем заранее, чтобы в круге не было пустых рамок */
  THEMES.forEach(function (t) { t.cards.forEach(function (c) { if (c[0] === 'photo') { var im = new Image(); im.src = PHOTO + c[1]; } }); });

  /* ---------- Анимация круга (пружина, можно прервать в любой момент) ---------- */
  var r = 0, tr = 0, cx = 0, cy = 0, tcx = 0, tcy = 0, raf = 0, last = 0;

  function maxR() {
    var w = hx.clientWidth, h = hx.clientHeight;
    return Math.max(Math.min(h * 0.6, w * 0.46), Math.min(w, h) * 0.62, 300);
  }
  function local(e) {
    var b = hx.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }
  function paint() {
    hx.style.setProperty('--r', r.toFixed(1) + 'px');
    hx.style.setProperty('--cx', cx.toFixed(1) + 'px');
    hx.style.setProperty('--cy', cy.toFixed(1) + 'px');
  }
  function tick(now) {
    var dt = Math.min(64, now - (last || now)); last = now;
    var f = dt / 16.67;
    var kr = 1 - Math.pow(1 - (tr > r ? 0.085 : 0.16), f);
    var kc = 1 - Math.pow(1 - 0.12, f);
    r += (tr - r) * kr;
    cx += (tcx - cx) * kc;
    cy += (tcy - cy) * kc;
    if (Math.abs(tr - r) < 0.4) r = tr;
    paint();
    if (r === 0 && tr === 0) {
      hx.classList.remove('is-open', 'is-in');
      raf = 0; last = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf) raf = requestAnimationFrame(tick); }

  function open(x, y) {
    var full = maxR();
    if (r < full * 0.35) {                                // круг почти закрыт — показываем следующее направление
      applyTheme((themeIdx + 1) % THEMES.length);
      if (r < 1) { cx = x; cy = y; }
    }
    tcx = x; tcy = y; tr = full;
    hx.classList.add('is-open');
    btn.classList.add('is-on');
    if (reduce) { r = tr; cx = x; cy = y; paint(); return; }
    run();
  }
  function close(x, y) {
    if (x != null) { tcx = x; tcy = y; }
    tr = 0;
    btn.classList.remove('is-on');
    if (reduce) { r = 0; paint(); hx.classList.remove('is-open', 'is-in'); return; }
    run();
  }
  function btnCenter() {
    var b = btn.getBoundingClientRect(), h = hx.getBoundingClientRect();
    return { x: b.left + b.width / 2 - h.left, y: b.top + b.height / 2 - h.top };
  }

  /* Мышь и перо */
  var hovering = false;
  btn.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'touch') return;
    hovering = true;
    var p = local(e); open(p.x, p.y);
  });
  btn.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'touch') return;
    hovering = false;
    var p = local(e); close(p.x, p.y);
  });

  /* Центр круга мягко следует за курсором; карточки — лёгкий параллакс */
  var parallaxTargets = [baseCards, revealCards];
  hx.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var p = local(e);
    if (hovering) { tcx = p.x; tcy = p.y; run(); }
    if (reduce) return;
    var mx = ((p.x / hx.clientWidth) - 0.5) * -18, my = ((p.y / hx.clientHeight) - 0.5) * -14;
    parallaxTargets.forEach(function (el) { el.style.setProperty('--mx', mx.toFixed(2)); el.style.setProperty('--my', my.toFixed(2)); });
  });

  /* Клавиатура */
  btn.addEventListener('focus', function () { if (btn.matches(':focus-visible')) { var c = btnCenter(); open(c.x, c.y); } });
  btn.addEventListener('blur', function () { if (!hovering) close(); });

  /* Клик — к списку направлений, подсвечиваем показанное */
  btn.addEventListener('click', function (e) {
    var target = document.getElementById('directions');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', '#directions');
    if (themeIdx >= 0 && hx.classList.contains('is-open')) {
      var card = target.querySelector('.dir[data-theme="' + THEMES[themeIdx].id + '"]');
      if (card) {
        card.classList.add('is-hl');
        setTimeout(function () { card.classList.remove('is-hl'); }, 2200);
      }
    }
    if (noHover) close();
  });

  /* Сенсорные экраны: наведения нет — круг сам показывает направления по очереди */
  if (noHover && !reduce) {
    var timer = 0, visible = true;
    var cycle = function () {
      if (!visible) return;
      var c = btnCenter();
      open(c.x, c.y);
      timer = setTimeout(function () {
        close(c.x, c.y);
        timer = setTimeout(cycle, 1400);
      }, 2600);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        clearTimeout(timer);
        if (visible) timer = setTimeout(cycle, 1200); else close();
      }, { threshold: 0.4 }).observe(hx);
    } else {
      timer = setTimeout(cycle, 1200);
    }
  }

  /* Стартовый центр — кнопка */
  function size() {
    hx.style.setProperty('--hx-w', hx.clientWidth + 'px');
    hx.style.setProperty('--hx-h', hx.clientHeight + 'px');
  }
  size();
  var c0 = btnCenter(); cx = tcx = c0.x; cy = tcy = c0.y; paint();
  window.addEventListener('resize', function () { size(); if (tr > 0) { tr = maxR(); run(); } });
})();

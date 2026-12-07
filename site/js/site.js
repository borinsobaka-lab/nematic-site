/* Сайт Nematic: мелочи поверх design-system/js/components.js. */
(() => {
  // Лента функций [data-fscroll]: текущим становится пункт под курсором мыши, а без него — пункт, пересёкший середину экрана.
  // Наблюдатель дизайн-системы ловит только узкую полосу посередине и при быстрой прокрутке
  // пропускает средние пункты (оставались активными только первый и последний) — считаем по прокрутке.
  document.querySelectorAll('[data-fscroll]').forEach(root => {
    const items = [...root.querySelectorAll('.fscroll__item')];
    const panels = [...root.querySelectorAll('.fscroll__panel')];
    const list = root.querySelector('.fscroll__list');
    let raf = 0, px = -1, py = -1;
    // Сверяем с DOM, а не с запомненным номером: наблюдатель дизайн-системы переключает пункты сам.
    const set = n => {
      items.forEach((it, k) => it.setAttribute('aria-current', k === n ? 'true' : 'false'));
      panels.forEach((p, k) => { p.classList.toggle('is-active', k === n); p.setAttribute('aria-hidden', k === n ? 'false' : 'true'); });
    };
    // Пункт под курсором мыши главнее середины экрана; при прокрутке под курсор подъезжает другой — берём его.
    const hovered = () => {
      if (px < 0) return -1;
      const el = document.elementFromPoint(px, py);
      const it = el && el.closest('.fscroll__item');
      return it && list.contains(it) ? items.indexOf(it) : -1;
    };
    const pick = () => {
      raf = 0;
      const h = hovered();
      if (h >= 0) return set(h);
      const mid = innerHeight / 2;
      let n = 0;
      items.forEach((it, k) => { if (it.getBoundingClientRect().top <= mid) n = k; });
      set(n);
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(pick); };
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    list.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; later(); });
    list.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; px = py = -1; later(); });
    items.forEach((it, k) => { const h = it.querySelector('.fscroll__head'); if (h) h.addEventListener('click', () => set(k)); });
    pick();
  });

  // Тема заявки из адреса: contacts.html?topic=agency
  const map = { demo: 'Демо продуктов', events: 'Мероприятие', learning: 'Обучение сотрудников', studio: 'Видео, игра или обучающий контент', dev: 'Своя система', agency: 'Для агентства' };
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

// Калькулятор стоимости [data-price-calc] — та же логика, что лист «Расчёт» в таблице ценообразования:
// приложение + доплата за участников сверх 500 + мини-сервисы (отдельно 49 000 или разделом приложения 9 900) — умножаются
// на число мероприятий, и на них действует скидка за пакет; квест на iPad, ИИ, услуги и поддержка идут без скидки.
(() => {
  const f = document.querySelector('[data-price-calc]'); if (!f) return;
  // Цены приходят из сборки (site/src/pricing.py) — те же, что написаны на странице
  const P = JSON.parse(f.dataset.priceCalc);
  const APP = { none: 0, ...P.app }, APP_NAME = { basic: 'Приложение «Базовое»', full: 'Приложение «Полное»' };
  const rub = n => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₽';
  const disc = n => (P.disc.find(([from]) => n >= from) || [0, 0])[1];   // [[от N, %], …] по убыванию N
  const DISC_MIN = P.disc[P.disc.length - 1];
  const people = f.querySelector('[data-calc-people]');
  const segVal = name => f.querySelector(`[data-calc-seg="${name}"] [aria-pressed="true"]`).dataset.value;
  const setSeg = (name, v) => f.querySelectorAll(`[data-calc-seg="${name}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === v)));
  const qtyVal = el => +el.querySelector('output').textContent;
  const evEl = f.querySelector('[data-calc-events]');
  const word = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
  const UNITS = { 'час': ['час', 'часа', 'часов'], 'месяц': ['месяц', 'месяца', 'месяцев'], 'смена': ['смена', 'смены', 'смен'], 'день': ['день', 'дня', 'дней'] };
  const row = (t, v, cls = '') => `<div class="calc__row${cls}"><span>${t}</span><b>${v}</b></div>`;

  const calc = () => {
    const ev = qtyVal(evEl), ppl = +people.value, app = segVal('app'), d = disc(ev);
    // «В приложении» без приложения не бывает — переводим в «Отдельно» и запираем кнопку
    f.querySelectorAll('[data-calc-svc]').forEach(l => {
      const b = l.querySelector('[data-value="app"]'); b.disabled = app === 'none';
      if (app === 'none' && segVal('svc-' + l.dataset.calcSvc) === 'app') setSeg('svc-' + l.dataset.calcSvc, 'solo');
    });
    const prod = [], other = [];
    if (app !== 'none') {
      prod.push([APP_NAME[app], APP[app]]);
      const extra = Math.ceil((ppl - P.base) / P.step) * P.fee;
      if (extra > 0) prod.push([`Участники сверх ${P.base}`, extra]);
    }
    f.querySelectorAll('[data-calc-svc]').forEach(l => {
      const v = segVal('svc-' + l.dataset.calcSvc);
      if (v === 'solo') prod.push([l.dataset.label, P.solo]);
      if (v === 'app') prod.push([l.dataset.label + ' · раздел', P.inApp]);
    });
    if (f.querySelector('[data-calc-check="ipad"]').checked) other.push(['Квест на iPad', P.ipad * ev]);
    if (f.querySelector('[data-calc-check="ai"]').checked) other.push([`ИИ-функции, ${ppl.toLocaleString('ru-RU')} участников`, P.ai * ppl * ev]);
    f.querySelectorAll('[data-calc-qty]').forEach(q => { const n = qtyVal(q); if (n) other.push([`${q.dataset.label}: ${n} ${word(n, ...UNITS[q.dataset.unit])}`, n * +q.dataset.price]); });

    const prodSum = prod.reduce((s, [, v]) => s + v, 0) * ev;
    const off = Math.round(prodSum * d / 100);
    const total = prodSum - off + other.reduce((s, [, v]) => s + v, 0);
    let html = prod.map(([t, v]) => row(t, ev > 1 ? `${ev} × ${rub(v)}` : rub(v))).join('');
    if (off) html += row(`Скидка за пакет, ${d} %`, '−' + rub(off), ' calc__row--off');
    html += other.map(([t, v]) => row(t, rub(v))).join('');
    if (!prod.length && !other.length) html = '<div class="calc__row"><span>Выберите приложение или мини-сервис</span></div>';
    f.querySelector('[data-calc-rows]').innerHTML = html;
    f.querySelector('[data-calc-total]').textContent = rub(total);
    f.querySelector('[data-calc-total2]').textContent = rub(total);
    f.querySelector('[data-calc-title]').textContent = ev > 1 ? `Итого за ${ev} ${word(ev, 'мероприятие', 'мероприятия', 'мероприятий')}` : 'Итого за 1 мероприятие';
    f.querySelectorAll('[data-range-out="calc-people"]').forEach(o => o.textContent = ppl.toLocaleString('ru-RU'));
    const hint = f.querySelector('[data-calc-disc]');
    if (hint) hint.textContent = d ? `Скидка ${d} %` : `Ещё ${DISC_MIN[0] - ev} — и скидка ${DISC_MIN[1]} %`;
  };

  f.addEventListener('click', e => {
    const b = e.target.closest('[data-calc-seg] button');
    if (b && !b.disabled) { setSeg(b.parentElement.dataset.calcSeg, b.dataset.value); return calc(); }
    const s = e.target.closest('.qty button');
    if (s) {
      const q = s.parentElement, o = q.querySelector('output'), st = +q.dataset.step || 1;
      o.textContent = Math.min(+q.dataset.max || 999, Math.max(+q.dataset.min || 0, +o.textContent + st * +s.dataset.d));
      calc();
    }
  });
  f.addEventListener('input', calc);
  f.addEventListener('change', calc);
  calc();
})();

(() => {
  // Фактическая высота закреплённой полосы → --ann (шапка и липкие блоки стоят под ней).
  const ann = document.querySelector('.announce');
  if (ann && 'ResizeObserver' in window) new ResizeObserver(() => {
    if (!ann.classList.contains('is-hidden')) document.documentElement.style.setProperty('--ann', ann.offsetHeight + 'px');
    else document.documentElement.style.removeProperty('--ann');
  }).observe(ann);
  // Полоса объявления: крестик прячет её до конца визита (вкладки), при следующем заходе она снова видна.
  document.querySelectorAll('[data-announce-close]').forEach(b => b.addEventListener('click', () => {
    try { sessionStorage.setItem('nm-announce-off', '1'); } catch (e) { /* приватный режим — прячем только на этой странице */ }
  }));
})();

// Бегущие полоски по сетке точек [data-beams]: короткие светящиеся штрихи идут по рядам и столбцам точек .bg-dots
// (шаг 20 px, точка в центре клетки) и подсвечивают точки, мимо которых проходят. Холст рисуется, только пока блок
// на экране; при «уменьшить движение» эффекта нет.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const STEP = 20, OFF = 10;
  const COLORS = ['155,63,208', '230,60,110', '60,140,255', '255,176,32', '24,160,144'];
  document.querySelectorAll('[data-beams]').forEach(sec => {
    const cv = document.createElement('canvas'); cv.className = 'beams'; cv.setAttribute('aria-hidden', 'true');
    sec.prepend(cv);
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, beams = [], raf = 0, last = 0, on = false;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); w = sec.clientWidth; h = sec.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = () => {
      const horiz = Math.random() < .6, dir = Math.random() < .5 ? 1 : -1;
      const len = 80 + Math.random() * 140, speed = 90 + Math.random() * 140;
      const line = horiz ? OFF + STEP * Math.floor(Math.random() * (h / STEP)) : OFF + STEP * Math.floor(Math.random() * (w / STEP));
      const span = horiz ? w : h;
      return { horiz, dir, len, speed, line, pos: dir > 0 ? -len : span + len, span, c: COLORS[Math.floor(Math.random() * COLORS.length)] };
    };
    const draw = b => {
      const head = b.pos, tail = b.pos - b.dir * b.len;
      const [x1, y1, x2, y2] = b.horiz ? [tail, b.line, head, b.line] : [b.line, tail, b.line, head];
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, `rgba(${b.c},0)`); g.addColorStop(1, `rgba(${b.c},.45)`);
      ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      // подсвеченные точки по пути
      const lo = Math.min(head, tail), hi = Math.max(head, tail);
      for (let p = OFF + STEP * Math.ceil((lo - OFF) / STEP); p <= hi; p += STEP) {
        const a = 1 - Math.abs(head - p) / b.len;
        ctx.fillStyle = `rgba(${b.c},${(a * .5).toFixed(3)})`;
        ctx.beginPath(); b.horiz ? ctx.arc(p, b.line, 1.6, 0, 7) : ctx.arc(b.line, p, 1.6, 0, 7); ctx.fill();
      }
      ctx.fillStyle = `rgba(${b.c},.6)`; ctx.shadowColor = `rgba(${b.c},.5)`; ctx.shadowBlur = 6;
      ctx.beginPath(); b.horiz ? ctx.arc(head, b.line, 2, 0, 7) : ctx.arc(b.line, head, 2, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
    };
    const tick = t => {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      ctx.clearRect(0, 0, w, h);
      const want = Math.max(2, Math.round(w * h / 260000));
      while (beams.length < want) { const b = spawn(); b.pos += b.dir * Math.random() * b.span * .6; beams.push(b); }
      beams = beams.filter(b => { b.pos += b.dir * b.speed * dt; draw(b); return b.dir > 0 ? b.pos - b.len < b.span : b.pos + b.len > 0; });
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    new ResizeObserver(size).observe(sec); size();
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    }).observe(sec);
  });
})();

/* Ленты экранов телефона (.screens): стрелки листают на экран вперёд-назад, у краёв гаснут;
   всё помещается — .is-fit прячет стрелки. Скрытая панель таба получает размеры при показе — ResizeObserver. */
(() => {
  document.querySelectorAll('.screens').forEach(root => {
    const track = root.querySelector('.screens__track');
    const prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]');
    const step = () => (track.querySelector('.screen')?.getBoundingClientRect().width || 240) + 24;
    const update = () => {
      root.classList.toggle('is-fit', track.scrollWidth <= track.clientWidth + 4);
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); track.scrollBy({ left: d * step(), behavior: 'smooth' }); }
    });
    track.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(track);
  });
})();

/* Подвал: на компьютере колонки раскрыты всегда, на телефоне — раскрывающиеся списки, все свёрнуты.
   Без скрипта все колонки раскрыты (open в разметке). На компьютере клик по заголовку не сворачивает колонку. */
(() => {
  const accs = [...document.querySelectorAll('.footer__acc')];
  if (!accs.length) return;
  const mq = matchMedia('(max-width: 767px)');
  const apply = () => accs.forEach(d => { d.open = !mq.matches; });
  accs.forEach(d => d.querySelector('summary').addEventListener('click', e => {
    if (!mq.matches && !e.target.closest('a')) e.preventDefault();
  }));
  mq.addEventListener('change', apply); apply();
})();

/* Тёмный первый экран главной [data-nm-hero]: шапка над ним, набор заголовка и дуга карточек с искрами.
   Дуга и искры идут в цикле кадров, который стоит, пока экран не виден или вкладка свёрнута; свет двигает CSS.
   При «меньше движения» всё стоит на месте, а фразы заголовка сменяются без набора. */
(() => {
  const hero = document.querySelector('[data-nm-hero]');
  if (!hero) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Шапка светлеет, когда тёмный экран уехал под неё.
  const header = document.querySelector('.header');
  if (header) {
    const past = () => header.classList.toggle('is-past-hero', hero.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom);
    addEventListener('scroll', past, { passive: true }); addEventListener('resize', past); past();
  }

  // Вторая строка заголовка: фраза набирается, стоит, стирается — и следующая.
  const type = hero.querySelector('[data-nm-type]');
  if (type) {
    const phrases = type.dataset.nmType.split('|'), box = type.parentElement;
    let n = 0, len = phrases[0].length, dir = -1;
    const tick = () => {
      if (calm) { n = (n + 1) % phrases.length; type.textContent = phrases[n]; return setTimeout(tick, 3200); }
      if (dir < 0 && len === 0) { n = (n + 1) % phrases.length; dir = 1; return setTimeout(tick, 320); }
      len += dir; type.textContent = phrases[n].slice(0, len);
      box.classList.toggle('is-typing', len > 0 && len < phrases[n].length);
      if (dir > 0 && len === phrases[n].length) { dir = -1; return setTimeout(tick, 2100); }
      setTimeout(tick, dir > 0 ? 58 + Math.random() * 46 : 26);
    };
    setTimeout(tick, calm ? 3200 : 2100);
  }

  // ---- Дуга карточек: вогнутая, центральная выдвинута вперёд. Карточки стоят REST секунд — их успевают рассмотреть, —
  // потом дуга за MOVE секунд сдвигается на шаг вправо. Карточку, которая въезжает в центр, «проявляет» сноп искр
  // у левого края центрального места (--k от 0 до 1): как искры из-под резца, а не ровная линия.
  const REST = 2.8, MOVE = 1.15;
  const cards = [...hero.querySelectorAll('.nm-card')];
  let W = 0, cw = 0, step = 0, total = 0, R = 1500, pos = 0, phase = 0, moving = false;
  const measure = () => {
    W = hero.clientWidth;
    if (!cards.length) return;
    cw = cards[0].offsetWidth; step = cw * 1.14; total = step * cards.length; R = Math.max(800, Math.min(1500, W * .8));
    sizeScan();
  };
  const orbit = () => {
    for (let i = 0; i < cards.length; i++) {
      const el = cards[i];
      const X = ((i * step + pos * step + total / 2) % total + total) % total - total / 2;
      const a = X / R, near = Math.max(0, 1 - Math.abs(X) / step), lift = near * near * (3 - 2 * near) * 110;
      el.style.transform = `translate3d(${(R * Math.sin(a)).toFixed(1)}px,0,${(R * (1 - Math.cos(a)) + lift).toFixed(1)}px) rotateY(${(-a).toFixed(4)}rad)`;
      const k = Math.min(1, Math.max(0, X / cw + 1)).toFixed(3);
      if (el._k !== k) { el._k = k; el.style.setProperty('--k', k); }
      const z = Math.abs(X) < step * .5 ? 2 : 1, focus = z === 2 && !moving;
      if (el._z !== z) { el._z = z; el.style.zIndex = z; }
      if (el._f !== focus) { el._f = focus; el.classList.toggle('is-focus', focus); }
    }
  };

  // ---- Искры. Холст маленький, только вокруг места «проявления». Частица — светящаяся точка с коротким следом,
  // складывается с соседями по яркости (lighter); летит в основном влево, на ещё не проявленную сторону, и падает.
  const scan = hero.querySelector('.nm-orbit__scan'), sc = scan.getContext('2d');
  const root = getComputedStyle(document.documentElement);
  const hues = ['--white', '--pink-200', '--pink-200', '--amber-400', '--berry-500'].map(v => {
    const h = root.getPropertyValue(v).trim().replace('#', ''), f = h.length === 3 ? h.replace(/./g, '$&$&') : h;
    return [0, 2, 4].map(n => parseInt(f.slice(n, n + 2), 16)).join(',');
  });
  const dots = hues.map(c => {                 // готовые светящиеся точки: рисовать картинкой дешевле, чем градиент на каждую искру
    const d = document.createElement('canvas'); d.width = d.height = 64;
    const g = d.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(255,255,255,1)`); gr.addColorStop(.18, `rgba(${c},.9)`); gr.addColorStop(.5, `rgba(${c},.22)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return d;
  });
  let SW = 0, SH = 0, bits = [], heat = 0;
  function sizeScan() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    SW = scan.clientWidth; SH = scan.clientHeight;
    scan.width = SW * dpr; scan.height = SH * dpr; sc.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const sparks = dt => {
    heat += ((moving ? 1 : 0) - heat) * Math.min(1, dt * (moving ? 14 : 5));
    if (heat < .01 && !bits.length) { if (scan._dirty) { sc.clearRect(0, 0, SW, SH); scan._dirty = false; } return; }
    scan._dirty = true;
    const x0 = SW / 2, top = SH - cw * 4 / 3 - 32, bot = SH - 32;      // место «проявления»: по высоте карточки
    if (moving) for (let n = 0; n < 5; n++) {
      const left = Math.random() < .78, sp = 90 + Math.random() * Math.random() * 560, an = (Math.random() - .5) * 1.5;
      bits.push({ x: x0, y: top + Math.random() * (bot - top), vx: (left ? -1 : 1) * Math.cos(an) * sp * (left ? 1 : .45), vy: Math.sin(an) * sp - 60,
        t: 0, life: .28 + Math.random() * .75, s: .7 + Math.random() * 1.9, c: Math.random() * hues.length | 0 });
    }
    sc.clearRect(0, 0, SW, SH);
    sc.globalCompositeOperation = 'lighter';
    if (heat > .01) {                            // сама кромка: тонкая, дрожит по яркости, гаснет вместе с искрами
      const f = heat * (.75 + Math.random() * .25), g = sc.createLinearGradient(0, top - 12, 0, bot + 12);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.12, `rgba(255,255,255,${f})`); g.addColorStop(.88, `rgba(255,255,255,${f})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      sc.fillStyle = g; sc.fillRect(x0 - .75, top - 12, 1.5, bot - top + 24);
      const w = 70, h = sc.createLinearGradient(x0 - w, 0, x0 + w, 0);
      h.addColorStop(0, `rgba(${hues[4]},0)`); h.addColorStop(.5, `rgba(${hues[1]},${.34 * f})`); h.addColorStop(1, `rgba(${hues[4]},0)`);
      sc.fillStyle = h; sc.fillRect(x0 - w, top, 2 * w, bot - top);
    }
    sc.lineCap = 'round';
    bits = bits.filter(b => {
      b.t += dt; if (b.t >= b.life) return false;
      const px = b.x, py = b.y;
      b.vy += 720 * dt; b.vx *= 1 - 1.4 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const q = 1 - b.t / b.life, al = q * q;
      sc.strokeStyle = `rgba(${hues[b.c]},${(al * .9).toFixed(3)})`; sc.lineWidth = b.s * (.5 + q * .5);
      sc.beginPath(); sc.moveTo(px - b.vx * dt * 1.6, py - b.vy * dt * 1.6); sc.lineTo(b.x, b.y); sc.stroke();
      const d = b.s * (5 + 7 * q); sc.globalAlpha = al; sc.drawImage(dots[b.c], b.x - d / 2, b.y - d / 2, d, d); sc.globalAlpha = 1;
      return true;
    });
    sc.globalCompositeOperation = 'source-over';
  };

  // ---- Цикл кадров
  let raf = 0, last = 0, seen = true, from = 0;
  const frame = now => {
    raf = 0;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    phase += dt;
    if (!moving && phase >= REST) { moving = true; phase = 0; from = pos; }
    if (moving) {
      const u = Math.min(1, phase / MOVE), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      pos = from + e;
      if (u >= 1) { moving = false; phase = 0; pos = Math.round(pos) % cards.length; }
    }
    orbit(); sparks(dt);
    run();
  };
  const run = () => { if (!raf && seen && !document.hidden && !calm) raf = requestAnimationFrame(frame); };

  measure(); orbit();
  if (!calm) { phase = REST - .9; run(); }      // первый сдвиг — почти сразу, чтобы движение было видно с порога
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); orbit(); }, 120); });
  new IntersectionObserver(es => { seen = es[0].isIntersecting; last = 0; run(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { last = 0; run(); });
})();

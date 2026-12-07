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

/* Тёмный первый экран главной [data-nm-hero]: шапка над ним, набор заголовка, поле молекул и дуга карточек.
   Всё движение — в одном цикле кадров, который стоит, пока экран не виден или вкладка свёрнута.
   При «меньше движения» рисуется один неподвижный кадр, а фразы заголовка сменяются без набора. */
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

  // ---- Поле молекул нематика: палочки без порядка в положении, но с общим направлением (директором).
  // Директор плавно течёт волнами, вблизи курсора молекулы закручиваются вокруг него, как под внешним полем.
  // В начале — «фазовый переход»: случайные направления за полторы секунды выстраиваются в общее.
  const cv = hero.querySelector('.nm-hero__field'), ctx = cv.getContext('2d');
  const root = getComputedStyle(document.documentElement);
  const rgb = name => { const h = root.getPropertyValue(name).trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const stops = ['--azure-400', '--violet-500', '--berry-500', '--scarlet-400', '--amber-400'].map(rgb);
  const tint = u => {
    const f = Math.min(.9999, Math.max(0, u)) * (stops.length - 1), i = f | 0, k = f - i, a = stops[i], b = stops[i + 1];
    return `${a[0] + (b[0] - a[0]) * k | 0},${a[1] + (b[1] - a[1]) * k | 0},${a[2] + (b[2] - a[2]) * k | 0}`;
  };
  const BASE = -62 * Math.PI / 180;            // наклон молекул логотипа
  let W = 0, H = 0, rods = [], orbitTop = 0;
  const ptr = { x: -9999, y: -9999, tx: -9999, ty: -9999, on: 0 };
  const layout = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S = W < 700 ? 36 : 46;
    rods = [];
    for (let y = S / 2; y < H; y += S) for (let x = S / 2; x < W + S; x += S) {
      rods.push({ x: x + (Math.random() - .5) * S * .7, y: y + (Math.random() - .5) * S * .7, l: 6 + Math.random() * 7,
        w: 1.6 + Math.random() * 1.4, p: Math.random() * 6.283, r: Math.random() * Math.PI });
    }
    const orbit = hero.querySelector('.nm-orbit');
    orbitTop = orbit ? orbit.offsetTop : H;
    measure();
  };
  const field = (t, order) => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    const R2 = 2 * 230 * 230;
    for (const r of rods) {
      const x = r.x + Math.sin(t * .31 + r.p) * 5, y = r.y + Math.cos(t * .27 + r.p) * 5;
      let a = BASE + .5 * (Math.sin(x * .0023 + t * .23) + Math.sin(y * .0036 - t * .19 + x * .0011));
      // Молекула безголовая (θ и θ+π — одно и то же), поэтому направления смешиваются по удвоенному углу.
      let cx = Math.cos(2 * a), sx = Math.sin(2 * a), near = 0;
      if (ptr.on > .01) {
        const dx = x - ptr.x, dy = y - ptr.y;
        near = Math.exp(-(dx * dx + dy * dy) / R2) * ptr.on;
        const q = 2 * (Math.atan2(dy, dx) + Math.PI / 2);
        cx += (Math.cos(q) - cx) * near; sx += (Math.sin(q) - sx) * near;
      }
      if (order < 1) { cx = Math.cos(2 * r.r) * (1 - order) + cx * order; sx = Math.sin(2 * r.r) * (1 - order) + sx * order; }
      a = Math.atan2(sx, cx) / 2;
      const wave = .5 + .5 * Math.sin(x * .0042 - t * .62 + y * .0021 + r.p * .2);
      const side = .22 + .78 * Math.min(1, Math.pow(Math.abs(x - W / 2) / (W * .44), 1.6));   // по центру, под текстом, тише
      const low = y > orbitTop ? .45 : 1;                                                    // под карточками — тоже
      const alpha = (.09 + .46 * wave * wave * wave) * side * low + near * .55;
      const c = Math.cos(a) * r.l, s = Math.sin(a) * r.l;
      ctx.strokeStyle = `rgba(${tint(x / W + .08 * Math.sin(t * .15))},${Math.min(1, alpha).toFixed(3)})`;
      ctx.lineWidth = r.w + near * 1.2;
      ctx.beginPath(); ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s); ctx.stroke();
    }
  };

  // ---- Дуга карточек: вогнутая, едет слева направо; луч посередине «проявляет» карточку (--k от 0 до 1).
  const cards = [...hero.querySelectorAll('.nm-card')];
  let cw = 0, step = 0, total = 0, R = 2000, offset = 0;
  function measure() {
    if (!cards.length) return;
    cw = cards[0].offsetWidth; step = cw * 1.12; total = step * cards.length; R = Math.max(1500, W * 1.35);
  }
  const orbit = () => {
    const f0 = W < 700 ? -cw * .2 : cw * .32;  // с этого места карточка «в фокусе» — ровно одна за раз; на телефоне раньше, чтобы подпись не уезжала за край
    for (let i = 0; i < cards.length; i++) {
      const el = cards[i];
      const X = ((i * step + offset + total / 2) % total + total) % total - total / 2;
      const a = X / R, fx = X - f0, focus = fx >= 0 && fx < step;
      const lift = Math.max(0, 1 - Math.abs(fx - step * .45) / (step * .8)) * 60;
      el.style.transform = `translate3d(${(R * Math.sin(a)).toFixed(1)}px,${(-lift * .12).toFixed(1)}px,${(R * (1 - Math.cos(a)) + lift).toFixed(1)}px) rotateY(${(-a).toFixed(4)}rad)`;
      const k = Math.min(1, Math.max(0, X / cw + .5)).toFixed(3);
      if (el._k !== k) { el._k = k; el.style.setProperty('--k', k); }
      if (el._f !== focus) { el._f = focus; el.classList.toggle('is-focus', focus); }
    }
  };

  // ---- Цикл кадров
  let raf = 0, last = 0, t0 = 0, seen = true;
  const frame = now => {
    raf = 0;
    if (!t0) t0 = now;
    const dt = Math.min(.05, (now - (last || now)) / 1000), t = (now - t0) / 1000; last = now;
    ptr.x += (ptr.tx - ptr.x) * .12; ptr.y += (ptr.ty - ptr.y) * .12;
    const e = Math.min(1, t / 1.6);
    field(t, e * e * (3 - 2 * e));
    offset += dt * 44; orbit();
    run();
  };
  const run = () => { if (!raf && seen && !document.hidden && !calm) raf = requestAnimationFrame(frame); };
  const still = () => { field(0, 1); offset = cw * .7; orbit(); };

  layout();
  if (calm) still(); else run();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (calm) still(); }, 120); });
  new IntersectionObserver(es => { seen = es[0].isIntersecting; last = 0; run(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { last = 0; run(); });
  if (!calm) {
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const b = hero.getBoundingClientRect();
      ptr.tx = e.clientX - b.left; ptr.ty = e.clientY - b.top;
      if (!ptr.on) { ptr.x = ptr.tx; ptr.y = ptr.ty; }
      ptr.on = 1;
      hero.style.setProperty('--px', ((ptr.tx / b.width - .5) * -2).toFixed(3));
      hero.style.setProperty('--py', ((ptr.ty / b.height - .5) * -2).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { ptr.on = 0; });
  }
})();

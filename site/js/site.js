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

// Знаки кода по сетке точек [data-beams]: то тут, то там на месте точек .bg-dots (шаг 20 px) проявляются цифры,
// буквы и короткие фрагменты кода. Знаки сначала перебираются, как при наборе, потом встают на место, держатся
// и гаснут. Холст рисуется, только пока блок на экране; при «уменьшить движение» эффекта нет.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const STEP = 20, OFF = 10;
  const COLORS = ['155,63,208', '230,60,110', '60,140,255', '255,176,32', '24,160,144', '255,255,255'];
  const WORDS = ['0', '1', '7', 'A', 'F', 'x', '{ }', '</>', '01', '1010', '0x1F', 'fn()', 'AI', '=>', '&&', '[ ]', 'if', 'let', '404', '200',
    'null', 'true', 'git', 'sql', 'api', '#', ';', '%', '::', '++', 'ok', 'id', 'await', 'json', 'λ', 'Σ'];
  const POOL = '0123456789ABCDEFabcdef{}[]<>/=+*#;:%$&|_';
  const rnd = n => Math.floor(Math.random() * n);
  document.querySelectorAll('[data-beams]').forEach(sec => {
    const cv = document.createElement('canvas'); cv.className = 'beams'; cv.setAttribute('aria-hidden', 'true');
    sec.prepend(cv);
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, items = [], raf = 0, last = 0, on = false, acc = 0;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); w = sec.clientWidth; h = sec.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // Знаки не появляются под заголовком и карточками: там они спорят с текстом или скрыты
    let busy = [];
    const measure = () => {
      const r0 = sec.getBoundingClientRect();
      busy = [...sec.querySelectorAll('.container > *')].map(el => {
        const r = el.getBoundingClientRect();
        return [r.left - r0.left - 16, r.top - r0.top - 12, r.right - r0.left + 16, r.bottom - r0.top + 12];
      });
    };
    const spawn = (now) => {
      const text = WORDS[rnd(WORDS.length)];
      const cols = Math.floor(w / STEP), rows = Math.floor(h / STEP);
      let x = 0, y = 0;
      for (let n = 0; n < 12; n++) {
        x = OFF + rnd(Math.max(1, cols - text.length)) * STEP; y = OFF + rnd(rows) * STEP;
        const x2 = x + text.length * STEP * .5;
        if (!busy.some(([l, t, r, b]) => x2 > l && x < r && y > t && y < b)) break;
        if (n === 11) return null;
      }
      return { text, x, y, t0: now, life: 2600 + Math.random() * 2600,
        c: COLORS[rnd(COLORS.length)], peak: .32 + Math.random() * .3, size: 12 + rnd(2) * 2 };
    };
    const draw = (it, now) => {
      const age = now - it.t0, k = age / it.life;
      const alpha = it.peak * Math.min(1, age / 300) * Math.min(1, (it.life - age) / 700);
      if (alpha <= 0) return;
      ctx.font = `500 ${it.size}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
      ctx.fillStyle = `rgba(${it.c},${alpha.toFixed(3)})`;
      if (it.c !== '255,255,255') { ctx.shadowColor = `rgba(${it.c},${(alpha * .8).toFixed(3)})`; ctx.shadowBlur = 8; }
      for (let i = 0; i < it.text.length; i++) {
        const ch = it.text[i];
        if (ch === ' ') continue;
        const show = age - i * 70;                    // знаки проявляются по одному, как при наборе
        if (show < 0) continue;
        const settled = show > 260 && k < .86;         // перебор при появлении и перед исчезновением
        ctx.fillText(settled ? ch : POOL[rnd(POOL.length)], it.x + i * STEP * .5, it.y);
      }
      ctx.shadowBlur = 0;
    };
    const tick = t => {
      const dt = Math.min(50, t - (last || t)); last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const want = Math.max(4, Math.round(w * h / 70000));
      acc += dt;
      if (items.length < want && acc > 140) { const it = spawn(t); if (it) items.push(it); acc = 0; }
      items = items.filter(it => t - it.t0 < it.life);
      items.forEach(it => draw(it, t));
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    new ResizeObserver(() => { size(); measure(); }).observe(sec); size();
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) measure();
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

// Первый экран главной: «нематик» [data-hero3d]. Шар из палочек-молекул жидкого кристалла: имя компании — это
// нематическая фаза, где молекулы текут, как жидкость, но держат общее направление. В покое поле закручено
// спиралью вдоль оси шара и медленно проворачивается, молекулы чуть дрожат. Цвет палочки — её наклон на экране,
// как текстура жидкого кристалла в поляризованном свете, только в градиенте бренда (палочка симметрична, поэтому
// градиент взят по кругу с периодом в пол-оборота). Курсор закручивает молекулы вихрем, перетаскивание вращает
// шар с инерцией, щелчок — «фазовый переход»: от точки щелчка расходится волна, все молекулы выстраиваются в одну
// сторону и шар становится одного цвета, потом снова плавится. Рисуется на canvas 2D и только пока виден; при
// «уменьшить движение» шар стоит и откликается только на руку.
(() => {
  const box = document.querySelector('[data-hero3d]');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 768;
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // молекулы — узлы решётки внутри шара со случайным сдвигом, чтобы не читались ряды
  const N = small ? 7 : 9, S = 2 / N, L = S * .78;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rods = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (let k = 0; k <= N; k++) {
    const p = [-1 + i * S, -1 + j * S, -1 + k * S].map(c => c + (rnd() - .5) * S * .75);
    if (Math.hypot(p[0], p[1], p[2]) > 1.02) continue;
    rods.push({ p, a: nrm([rnd() - .5, rnd() - .5, rnd() - .5]), ph: rnd() * 6.283, z: 0, sx: 0, sy: 0 });
  }
  // градиент бренда по кругу: синий → фиолетовый → малиновый → коралловый → жёлтый → синий
  const STOPS = [[44, 62, 200], [155, 63, 208], [230, 60, 110], [255, 90, 74], [255, 176, 32], [44, 62, 200]];
  const grad = (u) => {
    u = ((u % 1) + 1) % 1 * (STOPS.length - 1);
    const i = Math.floor(u), f = u - i, a = STOPS[i], b = STOPS[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  const BG = [12, 13, 28];
  // поворот шара: матрица 3×3 (объект → вид), вращается вокруг осей экрана
  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const turn = (ax, ang) => {
    const [x, y, z] = ax, c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    const R = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
    const o = new Array(9);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) o[r * 3 + q] = R[r * 3] * M[q] + R[r * 3 + 1] * M[3 + q] + R[r * 3 + 2] * M[6 + q];
    // Грама — Шмидта, чтобы матрица не «поплыла» за тысячи кадров
    const a = nrm([o[0], o[3], o[6]]), b0 = [o[1], o[4], o[7]], d = dot(a, b0), b = nrm([b0[0] - a[0] * d, b0[1] - a[1] * d, b0[2] - a[2] * d]);
    const c3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    M = [a[0], b[0], c3[0], a[1], b[1], c3[1], a[2], b[2], c3[2]];
  };
  const toView = (v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  const toObj = (v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];
  turn([1, 0, 0], .45); turn([0, 0, 1], -.2);

  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  // рука: наведение, перетаскивание с инерцией, щелчок
  const ptr = { x: 0, y: 0, in: false, down: false, moved: 0, lx: 0, ly: 0 };
  let hov = 0, vx = 0, vy = 0, lastUse = -1e4, pulse = null, wake = () => {};
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerenter', () => { ptr.in = true; wake(); });
  canvas.addEventListener('pointerleave', () => { ptr.in = false; });
  canvas.addEventListener('pointerdown', (e) => {
    [ptr.x, ptr.y] = local(e); ptr.lx = ptr.x; ptr.ly = ptr.y; ptr.down = true; ptr.moved = 0; ptr.in = true;
    canvas.setPointerCapture(e.pointerId); box.classList.add('is-drag', 'is-used'); wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    [ptr.x, ptr.y] = local(e); ptr.in = true; wake();
    if (!ptr.down) return;
    const dx = ptr.x - ptr.lx, dy = ptr.y - ptr.ly; ptr.lx = ptr.x; ptr.ly = ptr.y; ptr.moved += Math.abs(dx) + Math.abs(dy);
    const k = 3.2 / Math.max(W, 1);
    turn([0, 1, 0], dx * k); turn([1, 0, 0], dy * k); vx = dx * k; vy = dy * k; lastUse = performance.now();
  });
  const up = (e) => {
    if (!ptr.down) return;
    ptr.down = false; box.classList.remove('is-drag'); lastUse = performance.now();
    if (e.type === 'pointerup' && ptr.moved < 6) {
      // фазовый переход: направление — случайный наклон на экране, то есть случайный цвет градиента
      const ang = rnd() * Math.PI;
      pulse = { t0: performance.now(), x: ptr.x, y: ptr.y, d: toObj([Math.cos(ang), Math.sin(ang), 0]) };
    }
    if (e.pointerType !== 'mouse') ptr.in = false;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  let prev = performance.now(), clock = 0;
  const draw = (now) => {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (!still) clock += dt;
    const t = clock;
    // вращение: инерция после броска, потом медленное собственное вокруг вертикали
    if (!ptr.down) {
      vx *= Math.pow(.05, dt); vy *= Math.pow(.05, dt);
      const idle = still ? 0 : Math.min(1, (now - lastUse) / 1500) * .16 * dt;
      turn([0, 1, 0], vx + idle); turn([1, 0, 0], vy);
    }
    hov += ((ptr.in && !ptr.down ? 1 : 0) - hov) * Math.min(1, dt * 4);
    const size = Math.min(W, H), unit = size * .4, cx = W / 2, cy = H / 2, cam = 3.4, R2 = (unit * .55) ** 2;
    // фазовый переход: фронт идёт от точки щелчка, держится, потом молекулы плавятся
    let po = null;
    if (pulse) {
      const s = (now - pulse.t0) / 1000;
      if (s > 4.2) pulse = null;
      else po = { front: s * unit * 2.4, melt: s < 2.6 ? 1 : 1 - (s - 2.6) / 1.6 };
    }
    const ease = 1 - Math.exp(-dt * 6);
    for (const r of rods) {
      const v = toView(r.p), kz = cam / (cam - v[2]);
      r.z = v[2]; r.k = kz; r.sx = cx + v[0] * unit * kz; r.sy = cy - v[1] * unit * kz;
      // поле в покое: спираль вдоль оси шара плюс тепловая дрожь
      const phi = 2.6 * r.p[1] + t * .35;
      let g = nrm([Math.cos(phi) + .17 * Math.sin(t * .9 + r.ph), .18 * Math.sin(t * .7 + r.ph * 1.7), Math.sin(phi) + .17 * Math.cos(t * .8 + r.ph * 1.3)]);
      if (hov > .01) {
        const dx = r.sx - ptr.x, dy = r.sy - ptr.y, d2 = dx * dx + dy * dy, h = hov * Math.exp(-d2 / R2);
        if (h > .01) {
          let sw = toObj(nrm([-dy, -dx, .35 * Math.sqrt(d2) / unit]));
          if (dot(sw, g) < 0) sw = [-sw[0], -sw[1], -sw[2]];
          g = nrm([g[0] + (sw[0] - g[0]) * h, g[1] + (sw[1] - g[1]) * h, g[2] + (sw[2] - g[2]) * h]);
        }
      }
      if (po) {
        const d = Math.hypot(r.sx - pulse.x, r.sy - pulse.y), o = Math.max(0, Math.min(1, (po.front - d) / (unit * .5))) * po.melt;
        if (o > 0) {
          let D = pulse.d; if (dot(D, g) < 0) D = [-D[0], -D[1], -D[2]];
          g = nrm([g[0] + (D[0] - g[0]) * o, g[1] + (D[1] - g[1]) * o, g[2] + (D[2] - g[2]) * o]);
        }
      }
      // палочка симметрична: поворачивается к ближнему из двух концов цели
      if (dot(g, r.a) < 0) g = [-g[0], -g[1], -g[2]];
      r.a = nrm([r.a[0] + (g[0] - r.a[0]) * ease, r.a[1] + (g[1] - r.a[1]) * ease, r.a[2] + (g[2] - r.a[2]) * ease]);
    }
    const order = rods.slice().sort((a, b) => a.z - b.z);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
    for (const r of order) {
      const a = toView(r.a), hl = L * .5 * unit * r.k;
      const ax = a[0] * hl, ay = -a[1] * hl;
      const u = Math.atan2(ay, ax) / Math.PI + .12;
      const fade = .3 + .7 * (r.z + 1) / 2, c = grad(u);
      const col = c.map((x, i) => Math.round(BG[i] + (x - BG[i]) * fade));
      const w = unit * .034 * r.k;
      ctx.strokeStyle = `rgb(${col[0]},${col[1]},${col[2]})`; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(r.sx - ax, r.sy - ay); ctx.lineTo(r.sx + ax, r.sy + ay); ctx.stroke();
      if (r.z > -.3) {
        // блик сверху-слева: палочка читается объёмной капсулой
        const o = w * .22, lw = col.map(x => Math.round(x + (255 - x) * .5));
        ctx.strokeStyle = `rgba(${lw[0]},${lw[1]},${lw[2]},${(.25 + .6 * fade).toFixed(2)})`; ctx.lineWidth = w * .32;
        ctx.beginPath(); ctx.moveTo(r.sx - ax * .8 - o, r.sy - ay * .8 - o); ctx.lineTo(r.sx + ax * .8 - o, r.sy + ay * .8 - o); ctx.stroke();
      }
    }
  };
  resize();
  new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(canvas);
  // кадр нужен, пока шар виден и что-то движется; при «уменьшить движение» — только пока его трогают
  let raf = 0, visible = true;
  const busy = () => !still || ptr.down || ptr.in || hov > .01 || pulse || Math.abs(vx) + Math.abs(vy) > 1e-4;
  const loop = (now) => { draw(now); raf = visible && !document.hidden && busy() ? requestAnimationFrame(loop) : 0; };
  wake = () => { if (!raf && visible && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(box);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  draw(performance.now());
})();

// Переход к тёмному фону волнами [data-waves] (lib.wave_band). Слои сзади вперёд: три полупрозрачные волны
// фирменного градиента (всё насыщеннее), сплошная тёмная и тонкая цветная линия по её гребню. Волна — сумма
// синусов с разной скоростью, поэтому рисунок не повторяется; там, где над полосой курсор, волны сильнее дрожат.
// 'up' рисуется зеркально. Кадр ~30/с, только на
// экране; при «уменьшить движение» — один неподвижный кадр.
(() => {
  const els = document.querySelectorAll('[data-waves]');
  if (!els.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DARK = '#0e0f15';
  const STOPS = ['#2c3ec8', '#9b3fd0', '#e63c6e', '#ff5a4a', '#ffb020'];

  // [доля высоты, амплитуды (px), волновые числа, скорости, фаза]
  const LAYERS = [
    { base: .36, amp: [18, 10, 5], k: [1.3, 2.9, 6.1], sp: [.22, -.31, .5], ph: 0, kind: 'grad', alpha: .16 },
    { base: .48, amp: [16, 9, 4], k: [1.7, 3.6, 7.3], sp: [-.27, .36, -.45], ph: 2.1, kind: 'grad', alpha: .3 },
    { base: .6, amp: [14, 8, 4], k: [1.1, 2.4, 5.2], sp: [.18, -.24, .38], ph: 4.2, kind: 'grad', alpha: .55 },
    { base: .7, amp: [13, 7, 3], k: [1.5, 3.1, 6.6], sp: [-.2, .28, -.4], ph: 1.3, kind: 'dark', alpha: 1 },
  ];
  const pointer = { x: -1e4, y: -1e4 };
  window.addEventListener('pointermove', ev => { pointer.x = ev.clientX; pointer.y = ev.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
  els.forEach((box) => {
    const kind = box.dataset.waves;
    const canvas = box.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    // Полоса прозрачная и заходит на светлый соседний раздел (над подвалом — на последний раздел страницы),
    // а тот получает столько же отступа: под волнами виден его настоящий фон — цвет, градиент или картинка,
    // и белой подложки на стыке не бывает. Содержимое раздела волна не перекрывает.
    let nb = kind === 'down' ? box.previousElementSibling : box.nextElementSibling;
    if (nb && nb.tagName === 'MAIN') nb = nb.lastElementChild;
    const side = kind === 'down' ? 'Bottom' : 'Top';
    const pad0 = nb ? parseFloat(getComputedStyle(nb)['padding' + side]) || 0 : 0;
    // заходить можно только на раздел; если сосед — меню разделов страницы (.anchor-bar), полоса стоит рядом
    // и берёт его цвет
    if (nb && nb.tagName !== 'SECTION') {
      const c = getComputedStyle(nb).backgroundColor;
      box.style.background = c && !/rgba\(.*,\s*0\)$/.test(c) && c !== 'transparent' ? c : getComputedStyle(document.body).backgroundColor;
      nb = null;
    }
    const overlap = () => {
      if (!nb) return;
      const h = box.clientHeight;
      box.style[kind === 'down' ? 'marginTop' : 'marginBottom'] = -h + 'px';
      nb.style['padding' + side] = pad0 + h + 'px';
    };
    overlap();
    let W = 0, H = 0, grad = null;
    // Дрожь у курсора: hx — где она (плавно следует за курсором), e — сила (растёт, пока курсор над полосой,
    // и быстро гаснет, когда ушёл; резкое движение мыши добавляет силы)
    let hx = -1e4, e = 0, lastMx = null;
    const setup = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = box.clientWidth; H = box.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      grad = ctx.createLinearGradient(0, 0, W, 0);
      STOPS.forEach((c, i) => grad.addColorStop(i / (STOPS.length - 1), c));
    };
    const yAt = (L, x, t) => {
      // на узком экране волн меньше, иначе они сжимаются в острые пики
      const u = x / Math.max(W, 1) * Math.PI * 2 * Math.max(.45, Math.min(1, W / 1100));
      const d = (x - hx) / 130, env = e * Math.exp(-d * d);
      const jit = env > .002 ? env * (5 * Math.sin(x * .07 - t * 8 + L.ph * 3) + 2.2 * Math.sin(x * .13 + t * 14 + L.ph * 5) + 1.4 * Math.sin(t * 22 + L.ph * 7)) : 0;
      return jit + L.base * H + L.amp[0] * Math.sin(u * L.k[0] + t * L.sp[0] + L.ph)
        + L.amp[1] * Math.sin(u * L.k[1] + t * L.sp[1] + L.ph * 1.7) + L.amp[2] * Math.sin(u * L.k[2] + t * L.sp[2] + L.ph * 2.3);
    };
    const path = (L, t) => {
      ctx.beginPath(); ctx.moveTo(0, H + 2);
      for (let x = 0; x <= W + 4; x += 4) ctx.lineTo(x, yAt(L, x, t));
      ctx.lineTo(W + 8, H + 2); ctx.closePath();
    };
    const draw = (now) => {
      const t = now / 1000;
      const r = canvas.getBoundingClientRect();
      const inside = pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top - 20 && pointer.y <= r.bottom + 20;
      if (inside) {
        const mx = pointer.x - r.left;
        hx = hx < -1e3 ? mx : hx + (mx - hx) * .25;
        const speed = lastMx === null ? 0 : Math.min(1, Math.abs(mx - lastMx) / 60);
        e = Math.min(1.15, e + (1 - e) * .1 + speed * .12);
        lastMx = mx;
      } else { e *= .9; lastMx = null; }
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (kind === 'up') { ctx.translate(0, H); ctx.scale(1, -1); }
      LAYERS.forEach((L) => {
        path(L, t);
        ctx.globalAlpha = L.alpha;
        ctx.fillStyle = L.kind === 'grad' ? grad : DARK;
        ctx.fill();
      });
      // цветная линия по гребню тёмной волны и её мягкое свечение
      const front = LAYERS[LAYERS.length - 1];
      ctx.beginPath();
      for (let x = 0; x <= W + 4; x += 4) { const y = yAt(front, x, t) - 1; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = grad;
      ctx.globalAlpha = .25; ctx.lineWidth = 8; ctx.stroke();
      ctx.globalAlpha = .95; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
    };
    setup(); draw(performance.now());
    new ResizeObserver(() => { if (box.clientWidth !== W || box.clientHeight !== H) { overlap(); setup(); draw(performance.now()); } }).observe(box);
    if (still) return;
    let raf = 0, last = 0, on = false;
    const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; draw(now); };
    new IntersectionObserver(([en]) => {
      on = en.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(loop);
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    }).observe(box);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
      else if (!document.hidden && on && !raf) raf = requestAnimationFrame(loop);
    });
  });
})();

// Акцентная кнопка: при наведении из-за краёв чёрной кнопки выглядывают волны фирменного градиента
// (.btn--primary, кроме светлых на цветном фоне). Вокруг кнопки — три волнистых контура разной прозрачности:
// контур самой кнопки (её точная форма), отодвинутый наружу на величину, которая колеблется вдоль края и во времени. Холст создаётся при первом
// наведении, рисуется только пока волны видны; при «уменьшить движение» и на сенсорных экранах эффекта нет.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  const PAD = 11;
  const STOPS = ['#2c3ec8', '#9b3fd0', '#e63c6e', '#ff5a4a', '#ffb020'];
  const LAYERS = [
    // Волны выглядывают из-за кнопки на 2–8 px: шире они наезжали на соседние элементы
    { base: 6, amp: [1.8, 1], k: [3, 7], sp: [2.2, -3.1], ph: 0, alpha: .24 },
    { base: 4, amp: [1.4, .8], k: [4, 9], sp: [-2.8, 3.6], ph: 2, alpha: .45 },
    { base: 2, amp: [1, .6], k: [5, 11], sp: [3.3, -4.2], ph: 4, alpha: .88 },
  ];
  // Контур кнопки в координатах холста: прямоугольник с углами-суперэллипсами (n = 4 — corner-shape: squircle,
  // n = 2 — обычное скругление), равномерно по длине, у каждой точки — нормаль наружу.
  const outline = (w, h, r, n) => {
    const raw = [], m = 24, p = 2 / n;
    const corner = (cx, cy, a0) => {
      for (let j = 0; j <= m; j++) {
        const a = a0 + j / m * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
        raw.push([cx + r * Math.sign(c) * Math.abs(c) ** p, cy + r * Math.sign(s) * Math.abs(s) ** p]);
      }
    };
    const x0 = PAD, y0 = PAD;
    corner(x0 + w - r, y0 + r, -Math.PI / 2); corner(x0 + w - r, y0 + h - r, 0);
    corner(x0 + r, y0 + h - r, Math.PI / 2); corner(x0 + r, y0 + r, Math.PI);
    const len = [0];
    for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const P = len[raw.length], N = Math.max(80, Math.round(P / 3)), pts = [];
    for (let k = 0, i = 0; k < N; k++) {
      const s = k / N * P; while (len[i + 1] < s) i++;
      const a = raw[i], b = raw[(i + 1) % raw.length], f = (s - len[i]) / ((len[i + 1] - len[i]) || 1);
      pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return pts.map((q, k) => {
      const a = pts[(k - 1 + N) % N], b = pts[(k + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [q[0], q[1], dy / l, -dx / l];
    });
  };
  const run = (btn) => {
    if (btn.closest('.vivid')) return;
    let st = btn._waves;
    if (!st) {
      const c = document.createElement('canvas');
      c.className = 'btn-waves'; c.setAttribute('aria-hidden', 'true');
      btn.prepend(c);
      st = btn._waves = { c, ctx: c.getContext('2d'), e: 0, hover: false, raf: 0, w: 0, h: 0 };
    }
    st.hover = true;
    // размер берём заново при каждом наведении: кнопка могла поменять ширину
    const w = btn.offsetWidth, h = btn.offsetHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const bw = parseFloat(getComputedStyle(btn).borderLeftWidth) || 0;
    Object.assign(st.c.style, { left: -PAD - bw + 'px', top: -PAD - bw + 'px', width: w + PAD * 2 + 'px', height: h + PAD * 2 + 'px' });
    if (st.w !== w || st.h !== h) {
      st.w = w; st.h = h;
      st.c.width = Math.round((w + PAD * 2) * dpr); st.c.height = Math.round((h + PAD * 2) * dpr);
      st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cs = getComputedStyle(btn);
      const rr = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2);
      // форма углов: squircle = superellipse(2), показатель кривой — 2^K; round (или нет поддержки) — 2
      const shape = cs.cornerShape || cs.getPropertyValue('corner-shape') || '';
      const se = /superellipse\(([-\d.]+)\)/.exec(shape);
      const n = se ? Math.min(64, Math.max(2, 2 ** parseFloat(se[1]))) : shape.includes('squircle') ? 4 : 2;
      st.pts = outline(w, h, rr, n);
      st.grad = st.ctx.createLinearGradient(PAD, 0, PAD + w, 0);
      STOPS.forEach((s, i) => st.grad.addColorStop(i / (STOPS.length - 1), s));
    }
    if (!st.raf) st.raf = requestAnimationFrame(t => frame(st, t));
  };
  const frame = (st, now) => {
    st.e += ((st.hover ? 1 : 0) - st.e) * (st.hover ? .12 : .1);
    const { ctx, w, h, e } = st, t = now / 1000;
    ctx.clearRect(0, 0, w + PAD * 2, h + PAD * 2);
    if (!st.hover && e < .01) { st.raf = 0; return; }
    // контур кнопки (st.pts — точки с нормалями наружу) отодвигаем наружу на колеблющуюся величину
    const pts = st.pts, N = pts.length;
    ctx.fillStyle = st.grad;
    LAYERS.forEach((Ly) => {
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const q = pts[i % N], u = (i % N) / N * Math.PI * 2;
        const d = e * (Ly.base + Ly.amp[0] * Math.sin(u * Ly.k[0] + t * Ly.sp[0] + Ly.ph) + Ly.amp[1] * Math.sin(u * Ly.k[1] + t * Ly.sp[1] + Ly.ph * 1.7));
        i ? ctx.lineTo(q[0] + q[2] * d, q[1] + q[3] * d) : ctx.moveTo(q[0] + q[2] * d, q[1] + q[3] * d);
      }
      ctx.closePath();
      ctx.globalAlpha = Ly.alpha; ctx.fill();
    });
    // вырезаем саму кнопку точно по её форме: внутри остаётся её чёрный фон, уголки не перекрываются
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    st.raf = requestAnimationFrame(t2 => frame(st, t2));
  };
  document.addEventListener('pointerover', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const btn = ev.target.closest?.('.btn--primary');
    if (btn && !btn.contains(ev.relatedTarget)) run(btn);
  });
  document.addEventListener('pointerout', (ev) => {
    const btn = ev.target.closest?.('.btn--primary');
    if (btn && btn._waves && !btn.contains(ev.relatedTarget)) btn._waves.hover = false;
  });
})();

/* Бенто «Какие задачи решаем»: сцены свёрстаны в пикселях и масштабируются под ширину плашки (--k).
   Широкая сцена на телефоне не мельчит ниже .72 — её правый край уходит за плашку. Анимации идут,
   только пока сетка на экране. */
(() => {
  document.querySelectorAll('[data-bento]').forEach((el) => {
    const arts = [...el.querySelectorAll('[data-stage]')];
    const fit = () => arts.forEach((a) => {
      const w = parseFloat(a.dataset.stage);
      a.style.setProperty('--k', Math.min(1.15, Math.max(w > 500 ? .72 : .5, a.clientWidth / w)).toFixed(4));
    });
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(el); else addEventListener('resize', fit);
    if (!('IntersectionObserver' in window)) return;
    el.classList.add('is-paused');
    new IntersectionObserver(([en]) => el.classList.toggle('is-paused', !en.isIntersecting), { rootMargin: '80px' }).observe(el);
  });
})();


/* Шапка над тёмным первым экраном прозрачная или тёмная; белой становится, когда первый экран
   (с волнами под ним) уехал из-под неё. Страница без тёмного первого экрана — белая шапка сразу. */
(() => {
  const h = document.querySelector('.header');
  if (!h) return;
  const hero = document.querySelector('main > .hero-dark:first-child');
  const wave = hero && hero.nextElementSibling && hero.nextElementSibling.classList.contains('wave-band') ? hero.nextElementSibling : null;
  const update = () => {
    let light = true;
    if (hero) {
      const r = (wave || hero).getBoundingClientRect();
      const edge = wave ? r.top + r.height / 2 : r.bottom;
      light = edge <= h.getBoundingClientRect().bottom;
    }
    h.classList.toggle('is-light', light);
  };
  update();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
})();

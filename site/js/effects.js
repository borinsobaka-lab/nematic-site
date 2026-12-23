/* Живые фоны и сцены: код по точкам, волны, волны кнопок, набор заголовка, след курсора, окна сцен, полоски.
   Подключается после site.js (L и EN — оттуда). Всё рисуется, только пока видно, а холсты заводятся при первом
   приближении: раньше каждый мерил страницу сразу при загрузке, и телефон тратил на это десятые доли секунды. */

// Кадры frame(время), только пока el на экране (null — кадров нет, при «уменьшить движение»); near() — один раз, перед первым показом; enter() — при каждом показе
const whileVisible = (el, frame, { near, enter } = {}) => {
  let raf = 0, on = false, ready = false;
  const loop = t => { frame(t); raf = on ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(es => {
    on = es[es.length - 1].isIntersecting;
    if (!on) return;
    if (!ready) { ready = true; if (near) near(); }
    if (enter) enter();
    if (frame && !raf) raf = requestAnimationFrame(loop);
  }, { rootMargin: '64px 0px' }).observe(el);
};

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
    let w = 0, h = 0, dpr = 1, items = [], last = 0, acc = 0;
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
    // Точки под курсором: в круге вокруг него точки фона разгораются цветами бренда, подрастают и чуть
    // расступаются; курсор ушёл — круг плавно гаснет. Только для мыши: на тач-экранах водить нечем.
    const R = 150, ptr = { x: 0, y: 0, tx: 0, ty: 0, k: 0, on: false };
    sec.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = sec.getBoundingClientRect();
      ptr.tx = e.clientX - r.left; ptr.ty = e.clientY - r.top;
      if (!ptr.on && ptr.k < .01) { ptr.x = ptr.tx; ptr.y = ptr.ty; }
      ptr.on = true;
    });
    sec.addEventListener('pointerleave', () => { ptr.on = false; });
    const DOT = [[155, 63, 208], [230, 60, 110], [255, 140, 60]];
    const dots = () => {
      ptr.k += ((ptr.on ? 1 : 0) - ptr.k) * .08;
      ptr.x += (ptr.tx - ptr.x) * .18; ptr.y += (ptr.ty - ptr.y) * .18;
      if (ptr.k < .01) return;
      const i0 = Math.max(0, Math.floor((ptr.x - R) / STEP)), i1 = Math.ceil((ptr.x + R) / STEP);
      const j0 = Math.max(0, Math.floor((ptr.y - R) / STEP)), j1 = Math.ceil((ptr.y + R) / STEP);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const x = OFF + i * STEP, y = OFF + j * STEP, dx = x - ptr.x, dy = y - ptr.y, d = Math.hypot(dx, dy);
        if (d >= R) continue;
        let f = 1 - d / R; f = f * f * (3 - 2 * f) * ptr.k;
        const push = f * 5 / (d || 1);
        const u = Math.min(1, Math.max(0, (x - ptr.x + R) / (2 * R))) * 2, c0 = DOT[Math.floor(u) % 3], c1 = DOT[Math.min(2, Math.floor(u) + 1)], m = u % 1;
        const c = c0.map((v, n) => Math.round(v + (c1[n] - v) * m));
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(.15 + f * .8).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x + dx * push, y + dy * push, 1 + f * 2, 0, 6.2832); ctx.fill();
      }
    };
    const tick = t => {
      const dt = Math.min(50, t - (last || t)); last = t;
      ctx.clearRect(0, 0, w, h);
      dots();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const want = Math.max(4, Math.round(w * h / 70000));
      acc += dt;
      if (items.length < want && acc > 140) { const it = spawn(t); if (it) items.push(it); acc = 0; }
      items = items.filter(it => t - it.t0 < it.life);
      items.forEach(it => draw(it, t));
    };
    // Сначала все замеры, потом размер холста: запись между ними заставляла браузер раскладывать страницу дважды
    whileVisible(sec, tick, { near: () => new ResizeObserver(() => { measure(); size(); }).observe(sec), enter: () => { last = 0; } });
  });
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
    // Полоса внутри окрашенного первого экрана (.wave-band--in): над тёмным гребнем виден сам экран, а под ним
    // полоса закрашивает светлым цветом следующего блока — тёмную волну не рисуем, градиентные — только под гребнем
    const inner = box.classList.contains('wave-band--in');
    let light = '';
    if (inner) {
      const nx = box.parentElement.nextElementSibling;
      const c = nx && getComputedStyle(nx).backgroundColor;
      // полупрозрачный фон (у меню разделов он матовый) над тёмным экраном дал бы серый — берём его цвет без прозрачности
      const m = c && c.match(/rgba?\(([^)]+)\)/), ch = m ? m[1].split(',').map(Number) : null;
      light = ch && (ch.length < 4 || ch[3] > 0) ? `rgb(${ch[0]}, ${ch[1]}, ${ch[2]})` : '#fff';
    }
    let nb = inner ? null : kind === 'down' ? box.previousElementSibling : box.nextElementSibling;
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
    let H0 = 0;
    const overlap = () => {
      const h = H0 = box.clientHeight;
      if (!nb) return;
      box.style[kind === 'down' ? 'marginTop' : 'marginBottom'] = -h + 'px';
      nb.style['padding' + side] = pad0 + h + 'px';
    };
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
      const front0 = LAYERS[LAYERS.length - 1];
      if (inner) {
        // область по другую сторону тёмного гребня: светлый фон, и в ней же — полупрозрачные волны
        ctx.beginPath(); ctx.moveTo(0, -2);
        for (let x = 0; x <= W + 4; x += 4) ctx.lineTo(x, yAt(front0, x, t));
        ctx.lineTo(W + 8, -2); ctx.closePath();
        ctx.fillStyle = light; ctx.fill(); ctx.clip();
      }
      LAYERS.forEach((L) => {
        if (inner && L.kind === 'dark') return;
        path(L, t);
        ctx.globalAlpha = L.alpha;
        ctx.fillStyle = L.kind === 'grad' ? grad : DARK;
        ctx.fill();
      });
      if (inner) { ctx.restore(); ctx.save(); if (kind === 'up') { ctx.translate(0, H); ctx.scale(1, -1); } }
      // цветная линия по гребню тёмной волны и её мягкое свечение
      const front = front0;
      ctx.beginPath();
      for (let x = 0; x <= W + 4; x += 4) { const y = yAt(front, x, t) - 1; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = grad;
      ctx.globalAlpha = .25; ctx.lineWidth = 8; ctx.stroke();
      ctx.globalAlpha = .95; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
    };
    let last = 0, ready = false;
    const redraw = () => { setup(); draw(performance.now()); };
    // Первый вызов приходит до первой отрисовки: отступ соседу ставится здесь, когда размеры уже посчитаны
    new ResizeObserver(() => {
      if (box.clientHeight !== H0) overlap();
      if (ready && (box.clientWidth !== W || box.clientHeight !== H)) redraw();
    }).observe(box);
    whileVisible(box, still ? null : now => { if (now - last < 33) return; last = now; draw(now); }, { near: () => { ready = true; redraw(); } });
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
    // Ниже и мягче (владелец 09.12.2026): три полупрозрачных слоя, как у волн-разделителей между экранами
    { base: 4.2, amp: [1.3, .7], k: [3, 7], sp: [2.2, -3.1], ph: 0, alpha: .16 },
    { base: 3, amp: [1, .6], k: [4, 9], sp: [-2.8, 3.6], ph: 2, alpha: .3 },
    { base: 2, amp: [.7, .4], k: [5, 11], sp: [3.3, -4.2], ph: 4, alpha: .6 },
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
    // вырезаем саму кнопку по её форме, но на 1,5 px внутрь: волны чуть заходят под край кнопки. Вырез точно по краю
    // оставлял между чёрным и цветом светлый шов сглаживания — на светлом фоне он читался белой рамкой.
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0] - q[2] * 1.5, q[1] - q[3] * 1.5) : ctx.moveTo(q[0] - q[2] * 1.5, q[1] - q[3] * 1.5)); ctx.closePath(); ctx.fill();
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

// Заголовок главной [data-type]: вторая строка печатает фразы направлений по буквам, держит, стирает и берёт
// следующую. Пока идёт набор, курсор не мигает (класс is-typing). При «уменьшить движение» остаётся первая фраза.
(() => {
  const h = document.querySelector('[data-type]');
  if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = h.querySelector('[data-phrases]'), list = el.dataset.phrases.split('|');
  h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim().split(list[0])[0] + list.join(', '));
  let i = 0, n = list[0].length, dir = -1;
  const step = () => {
    const t = list[i];
    if (dir < 0 && n === 0) { i = (i + 1) % list.length; dir = 1; return setTimeout(step, 350); }
    if (dir > 0 && n === list[i].length) { dir = -1; h.classList.remove('is-typing'); return setTimeout(step, 2200); }
    n += dir; el.textContent = list[i].slice(0, n); h.classList.add('is-typing');
    setTimeout(step, dir > 0 ? 55 + Math.random() * 50 : 28);
  };
  setTimeout(() => { h.classList.remove('is-typing'); step(); }, 2600);
})();

// Пиксельный след курсора на светлых плашках (образец владельца, 09.12.2026): под курсором проявляется сетка
// мелких квадратов, рваная по краю, и гаснет следом за ним. Только плашки поставщиков ИИ (.prov, .prov-card);
// на тёмных экранах не включается. Холст рисуется, только пока есть что гасить.
// Без курсора след сам «скачет» в правом верхнем углу плашки, как будто туда наведён курсор (просьба владельца
// 09.12.2026), — плашки живые сразу; навели мышь — след идёт за ней, увели — возвращается в угол.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const mouse = matchMedia('(hover: hover)').matches;
  const STEP = 6, SQ = 3.5, R = 78;
  // Цвета поставщика (решение владельца 09.12.2026): у Сбера — зелёные, у Яндекса — красно-оранжевые;
  // каждой клетке достаётся один из двух оттенков, поэтому поле пёстрое, а не однотонное
  const TONES = { sber: ['33, 160, 56', '72, 196, 96'], yandex: ['252, 63, 29', '255, 140, 26'], other: ['66, 104, 240', '66, 104, 240'] };
  // Эксклюзивно для плашек поставщиков ИИ (решение владельца 09.12.2026): «Сбер» и «Яндекс» на главной и карточки
  // GigaChat и YandexGPT на «ИИ в продуктах»; с ячеек бенто-сеток снят
  const els = [...document.querySelectorAll('.prov, .prov-card')]
    .filter(el => !el.closest('.on-dark, .hero-dark, .section--inset:not(.section--soft), .footer'));
  els.forEach(el => {
    el.classList.add('pix-hover');
    const txt = el.textContent, tone = TONES[/Сбер|Sber|GigaChat/.test(txt) ? 'sber' : /Яндекс|Yandex/.test(txt) ? 'yandex' : 'other'];
    let cv, ctx, cols, rows, v, noise, w, h, dpr, raf = 0, mx = -1e3, my = -1e3, on = false, seen = false;
    const ph = Math.random() * 6.3;
    const setup = () => {
      const r = el.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; cols = Math.ceil(w / STEP); rows = Math.ceil(h / STEP);
      if (!cv) { cv = document.createElement('canvas'); cv.className = 'pix-hover__cv'; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv); ctx = cv.getContext('2d'); }
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      v = new Float32Array(cols * rows); noise = new Float32Array(cols * rows).map(Math.random);
    };
    const frame = t => {
      raf = 0; if (!cv) return; ctx.clearRect(0, 0, w, h); let live = false;
      // Скачет короткими перебежками: плавная восьмёрка плюс рывок раз в ~1,2 с
      const k = t / 1000 + ph, hop = Math.floor(k / 1.2);
      const gx = w - 58 + 26 * Math.sin(k * 1.3) + 14 * Math.sin(hop * 2.7), gy = Math.min(44, h * .28) + 16 * Math.sin(k * 2.1 + 1) + 8 * Math.cos(hop * 1.9);
      const ox = (STEP - SQ) / 2;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x, cx = x * STEP + STEP / 2, cy = y * STEP + STEP / 2;
        let a = v[i] * .9;
        // Точка следа: курсор, а без него — «призрак», который бродит в правом верхнем углу
        const px = on ? mx : gx, py = on ? my : gy, R0 = on ? R : Math.min(R * .8, h * .45);
        if (on || seen) {
          // Рваный край: радиус для каждой клетки свой и чуть дышит во времени
          const d = Math.hypot(cx - px, cy - py), rr = R0 * (.55 + .45 * noise[i]) * (.9 + .1 * Math.sin(t / 240 + noise[i] * 6.3));
          if (d < rr) a = Math.max(a, 1 - d / rr);
        }
        v[i] = a < .02 ? 0 : a;
        if (!v[i]) continue;
        live = true;
        // Дизеринг: клетка видна, если её шум ниже силы следа — к краю квадраты редеют
        if (noise[(i * 7919) % noise.length] > v[i] * 1.15) continue;
        ctx.fillStyle = `rgba(${tone[noise[(i * 31) % noise.length] < .5 ? 0 : 1]}, ${(.12 + .5 * v[i]) * (.55 + .45 * noise[i])})`;
        ctx.fillRect(x * STEP + ox, y * STEP + ox, SQ, SQ);
      }
      if (live || on || seen) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen && !cv) setup(); if (seen) kick(); }).observe(el);
    addEventListener('resize', () => { if (cv && Math.abs(el.getBoundingClientRect().width - w) > 1) setup(); });
    if (!mouse) return;
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; on = true; kick(); });
    el.addEventListener('pointermove', e => { if (!cv) return; const r = el.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    el.addEventListener('pointerleave', () => { on = false; kick(); });
  });
})();

/* Живые окна сцен без своей демонстрации (data-demo): шаги «Процесса работы», «Запуска мероприятия», первые экраны
   продуктов, «Решения» (решение владельца 09.12.2026): у каждого окна свой цикл —
   подсвечиваются этапы, прототипы меняются местами, растут шкалы и релизы. Идёт, только пока окно на экране;
   при «уменьшить движение» окна стоят как свёрстаны. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const TICK = 2200;
  const setMeter = (m, pct, txt) => { m.querySelector('.mini-meter__track i').style.width = pct + '%'; if (txt) m.querySelector('.mini-meter__top b').textContent = txt; };
  const players = [];
  document.querySelectorAll('.stage:not([data-demo]):not(.rebrand__stage) .stage__window').forEach(w => {
    const chips = w.querySelectorAll('.mini-chips span'), wire = w.querySelectorAll('.mini-wire span'),
      flow = w.querySelectorAll('.mini-flow > span'), bars = w.querySelectorAll('.mini-bars i'),
      meters = w.querySelectorAll('.mini-meter'), title = w.querySelector('.mini-head')?.textContent || '';
    let step;
    if (chips.length) step = n => chips.forEach((c, i) => c.classList.toggle('is-hot', i === n % chips.length));
    else if (wire.length) step = n => wire.forEach((c, i) => {
      const slot = (i + n) % wire.length;
      c.style.transform = `translateX(calc(${slot - i} * (100% + 8px)))${slot === 1 ? ' translateY(-6px)' : ''}`;
      c.classList.toggle('is-hot', slot === 1);
    });
    else if (flow.length) step = n => flow.forEach((c, i) => c.classList.toggle('is-ping', i === n % flow.length));
    else if (bars.length) {
      const base = [...bars].map(b => parseFloat(b.style.height));
      step = n => bars.forEach((b, i) => {
        const k = n % 6, h = Math.min(100, base[i] * (0.72 + k * 0.07) + (i === bars.length - 1 && k === 5 ? 6 : 0));
        b.style.height = h.toFixed(0) + '%'; b.classList.toggle('is-new', i === bars.length - 1 && k === 5);
      });
    } else if (meters.length === 1 && /\d (из|of) \d/.test(meters[0].textContent)) step = n => { const done = 10 + n % 6; setMeter(meters[0], Math.round(done / 15 * 100), `${done} ${L('из', 'of')} 15`); };
    else if (meters.length === 1) { const w0 = parseFloat(meters[0].querySelector('.mini-meter__track i').style.width) || 60; step = n => setMeter(meters[0], Math.min(100, Math.round(w0 * (0.6 + (n % 5) * 0.1)))); }
    else if (meters.length > 1 && /\d/.test(meters[0].querySelector('.mini-meter__top b').textContent)) {
      // Оценки в баллах: сами числа стоят, живёт только шкала
      const base = [...meters].map(m => parseFloat(m.querySelector('.mini-meter__track i').style.width) || 60);
      step = n => meters.forEach((m, i) => setMeter(m, Math.round(base[i] * [1, .82, .9, .96][(n + i) % 4])));
    } else if (meters.length > 1) {
      const STATE = { 'работает': 'operational', 'обучение': 'training', 'перенос данных': 'data migration' };
      const S = [[[100, 'работает'], [40, 'перенос данных'], [10, 'перенос данных']], [[100, 'работает'], [60, 'обучение'], [25, 'перенос данных']],
        [[100, 'работает'], [80, 'обучение'], [45, 'перенос данных']], [[100, 'работает'], [100, 'работает'], [60, 'обучение']],
        [[100, 'работает'], [100, 'работает'], [85, 'обучение']], [[100, 'работает'], [100, 'работает'], [100, 'работает']]];
      step = n => S[n % S.length].forEach(([p, t], i) => meters[i] && setMeter(meters[i], p, L(t, STATE[t])));
    }
    if (!step) {
      const tiles = w.querySelectorAll('.mini-tiles span'), sw = w.querySelectorAll('.mini-swatches i'), nums = w.querySelectorAll('.mini-row b');
      if (tiles.length) {
        // Прогон площадки: «6/6» досчитывает с 3/6, словесная плитка стоит; готовые плитки разом подсвечиваются
        const vals = [...tiles].map(t => t.querySelector('b').textContent);
        step = n => tiles.forEach((t, i) => {
          const k = n % 4, v = vals[i], m = v.match(/^(\d+)\/(\d+)$/), b = t.querySelector('b');
          if (m) b.textContent = `${Math.max(0, +m[2] - 3 + Math.min(k, 3))}/${m[2]}`;
          t.classList.toggle('is-hot', k === 3);
        });
      } else if (sw.length) step = n => sw.forEach((c, i) => { c.style.color = getComputedStyle(c).backgroundColor; c.classList.toggle('is-hot', i === n % sw.length); });
      else if (w.querySelector('.mini-switch')) {
        // Переключатели: по одному щёлкают туда и обратно
        const sws = w.querySelectorAll('.mini-switch');
        step = n => sws[Math.floor(n / 2) % sws.length].classList.toggle('is-on', n % 2 === 1);
      } else if (w.querySelector('.mini-check')) {
        // Список отметок: пункты отмечаются по очереди, потом всё сначала
        const cs = w.querySelectorAll('.mini-check');
        step = n => { const k = n % (cs.length + 2); cs.forEach((c, i) => c.classList.toggle('is-wait', i >= k)); };
      } else if (w.querySelector('.chain__item')) {
        const it = w.querySelectorAll('.chain__item');
        step = n => it.forEach((c, i) => c.classList.toggle('is-hot', i === n % it.length));
      } else if (w.querySelector('.mini-rank')) {
        // Рейтинг: баллы растут, у лидера быстрее
        const vs = w.querySelectorAll('.mini-rank .chip-value'), base = [...vs].map(v => +v.textContent.replace(/\D/g, ''));
        step = n => vs.forEach((v, i) => { v.textContent = String(base[i] + (n % 10) * (12 - i * 3)); });
      } else if (nums.length) {
        // Идёт мероприятие: счётчики растут, а не стоят
        const base = [...nums].map(b => +b.textContent.replace(/\D/g, ''));
        step = n => nums.forEach((b, i) => { b.textContent = (base[i] + (n % 12) * (7 + i * 5)).toLocaleString('ru-RU'); });
      }
    }
    if (!step) return;
    w.classList.add('is-live');
    const pl = { step, n: 0, on: false };
    players.push(pl);
    new IntersectionObserver(([e]) => { pl.on = e.isIntersecting; }, { rootMargin: '0px' }).observe(w);
  });
  if (players.length) setInterval(() => players.forEach(p => { if (p.on && !document.hidden) p.step(++p.n); }), TICK);
})();

// Бегущие полоски по сетке точек [data-runners] (плашки безопасности на главной, просьба владельца 09.12.2026):
// короткие светящиеся штрихи идут по рядам и столбцам точек фона (шаг 18 px, точка в центре клетки) и подсвечивают
// точки на пути — как данные по сети. Цвет — бирюза плашки и белый. Рисуется, только пока плашка на экране;
// при «уменьшить движение» эффекта нет.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const STEP = 18, OFF = 9, COLORS = ['120,240,220', '255,255,255', '60,210,190'];
  document.querySelectorAll('[data-runners]').forEach(box => {
    const cv = document.createElement('canvas'); cv.className = 'runners'; cv.setAttribute('aria-hidden', 'true');
    box.prepend(cv);
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, beams = [], last = 0, gap = 0;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2); w = box.clientWidth; h = box.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // Полоски живут только в правой верхней четверти плашки (просьба владельца 09.12.2026): x от w/2, y до h/2
    const spawn = () => {
      const horiz = Math.random() < .6, dir = Math.random() < .5 ? 1 : -1;
      const len = 60 + Math.random() * 90, speed = 70 + Math.random() * 90;
      const x0 = w / 2, y1 = h / 2;
      const [from, to] = horiz ? [x0, w] : [0, y1];
      const line = horiz ? OFF + STEP * Math.floor(Math.random() * (y1 / STEP))
                         : OFF + STEP * Math.ceil((x0 - OFF) / STEP) + STEP * Math.floor(Math.random() * ((w - x0) / STEP));
      return { horiz, dir, len, speed, line, from, to, pos: dir > 0 ? from - len : to + len, c: COLORS[Math.floor(Math.random() * COLORS.length)] };
    };
    const draw = b => {
      const head = b.pos, tail = b.pos - b.dir * b.len;
      const [x1, y1, x2, y2] = b.horiz ? [tail, b.line, head, b.line] : [b.line, tail, b.line, head];
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, `rgba(${b.c},0)`); g.addColorStop(1, `rgba(${b.c},.75)`);
      ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const lo = Math.min(head, tail), hi = Math.max(head, tail);
      for (let p = OFF + STEP * Math.ceil((lo - OFF) / STEP); p <= hi; p += STEP) {
        ctx.fillStyle = `rgba(${b.c},${((1 - Math.abs(head - p) / b.len) * .8).toFixed(3)})`;
        ctx.beginPath(); b.horiz ? ctx.arc(p, b.line, 1.5, 0, 7) : ctx.arc(b.line, p, 1.5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = `rgba(${b.c},.95)`; ctx.shadowColor = `rgba(${b.c},.7)`; ctx.shadowBlur = 10;
      ctx.beginPath(); b.horiz ? ctx.arc(head, b.line, 2, 0, 7) : ctx.arc(b.line, head, 2, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
    };
    const tick = t => {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect(w / 2, 0, w / 2, h / 2); ctx.clip();
      // Реже: не больше двух полосок разом, новая — с паузой
      gap -= dt;
      // пустой четверти не бывает: если полосок нет, новая сразу выходит из середины пути
      if (!beams.length) { const b = spawn(); b.pos += b.dir * (b.len + Math.random() * (b.to - b.from) * .5); beams.push(b); gap = .4 + Math.random() * .8; }
      else if (beams.length < 2 && gap <= 0) { beams.push(spawn()); gap = .4 + Math.random() * .8; }
      beams = beams.filter(b => { b.pos += b.dir * b.speed * dt; draw(b); return b.dir > 0 ? b.pos - b.len < b.to : b.pos + b.len > b.from; });
      ctx.restore();
    };
    whileVisible(box, tick, { near: () => { size(); addEventListener('resize', size); }, enter: () => { last = 0; } });
  });
})();

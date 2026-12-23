/* Сайт Nematic: мелочи поверх design-system/js/components.js. */
// Язык страницы: английская версия собрана отдельно (/en/…), а строки, которые рисуют скрипты, лежат здесь парами
const EN = document.documentElement.lang === 'en', L = (ru, en) => EN ? en : ru;
const nInt = n => n.toLocaleString(EN ? 'en-US' : 'ru-RU');
if (EN && window.NM) Object.assign(NM.messages, {
  required: 'Please fill in this field', requiredSelect: 'Please choose an option', requiredCheck: 'Please tick the box to continue',
  emailAt: 'The address is missing “@”', email: 'Check the address — for example, name@company.com', tel: 'Enter 10 digits after +7 — for example, 900 000-00-00',
  minlength: 'At least {min} characters — currently {n}', maxlength: 'No more than {max} characters — currently {n}',
  range: 'Enter a number from {min} to {max}', min: 'No less than {min}', max: 'No more than {max}', number: 'Enter a number',
  pattern: 'Check the format', match: 'Doesn’t match the “{label}” field', summary: 'Fields to correct before sending the form: {n}',
  server: 'Couldn’t send the form. Check your connection and try again — what you entered has been saved.' });
// Контекст заявки: показывает строку «По заявке» в форме и кладёт тот же текст в скрытое поле context.
// text — простой текст (может прийти из адреса, поэтому только textContent); html — разметка калькулятора, собранная на странице
window.leadContext = (form, text, html) => {
  const box = form.querySelector('[data-lead-ctx]'); if (!box) return;
  const out = box.querySelector('[data-lead-ctx-text]');
  if (html) out.innerHTML = html; else out.textContent = text;
  box.querySelector('input[name="context"]').value = text;
  box.hidden = !text;
};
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
  const map = { demo: 'Демо продуктов', events: 'Мероприятие', learning: 'Обучение сотрудников', studio: 'Видео, игра или обучающий контент', dev: 'Своя система', agency: 'Для агентства', other: 'Другое' };
  const q = new URLSearchParams(location.search);
  const t = map[q.get('topic')];
  if (t) document.querySelectorAll('.select[data-select]').forEach(sel => {
    const input = sel.querySelector('input[name="topic"]'); if (!input) return;
    const btn = sel.querySelector('.select__btn');
    input.value = t; btn.dataset.empty = 'false';
    // Значение темы уходит менеджеру и на обеих версиях русское, человек видит подпись пункта
    sel.querySelectorAll('.select__opt').forEach(o => {
      const on = o.dataset.value === t; o.setAttribute('aria-selected', on);
      if (on) sel.querySelector('.select__value').textContent = o.textContent;
    });
  });
  // Контекст заявки — строка «По заявке» над полями: с чем человек пришёл (?about=, ссылка с data-lead, калькулятор)
  if (q.get('about')) document.querySelectorAll('form.form-card').forEach(f => window.leadContext(f, q.get('about')));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-lead]'); if (!a) return;
    const f = document.querySelector(`${a.getAttribute('href')} form.form-card`);
    if (f) window.leadContext(f, a.dataset.lead);
  });
  // Основная кнопка шапки ведёт к форме этой страницы, если она есть: читающий про квест попадёт в заявку о квесте
  if (document.querySelector('#request form.form-card'))
    document.querySelectorAll('[data-to-request]').forEach(a => a.setAttribute('href', '#request'));
})();

// Калькулятор стоимости [data-price-calc] — та же логика, что лист «Расчёт» в таблице ценообразования:
// приложение + доплата за участников сверх 500 + мини-сервисы (отдельно 49 000 или разделом приложения 9 900) — умножаются
// на число мероприятий, и на них действует скидка за пакет; квест на iPad, ИИ, услуги и поддержка идут без скидки.
(() => {
  const f = document.querySelector('[data-price-calc]'); if (!f) return;
  // Цены приходят из сборки (site/src/pricing.py) — те же, что написаны на странице
  const P = JSON.parse(f.dataset.priceCalc);
  const APP = { none: 0, ...P.app }, APP_NAME = { basic: L('Приложение «Базовое»', '“Basic” app'), full: L('Приложение «Полное»', '“Full” app') };
  const rub = n => EN ? '₽' + nInt(Math.round(n)) : nInt(Math.round(n)).replace(/\s/g, ' ') + ' ₽';
  const disc = n => (P.disc.find(([from]) => n >= from) || [0, 0])[1];   // [[от N, %], …] по убыванию N
  const DISC_MIN = P.disc[P.disc.length - 1];
  const people = f.querySelector('[data-calc-people]');
  const segVal = name => f.querySelector(`[data-calc-seg="${name}"] [aria-pressed="true"]`).dataset.value;
  const setSeg = (name, v) => f.querySelectorAll(`[data-calc-seg="${name}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === v)));
  const qtyVal = el => +el.querySelector('output').textContent;
  const evEl = f.querySelector('[data-calc-events]');
  const word = (n, a, b, c) => { if (EN) return n === 1 ? a : c; const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
  const UNITS = { 'час': ['час', 'часа', 'часов'], 'месяц': ['месяц', 'месяца', 'месяцев'], 'смена': ['смена', 'смены', 'смен'], 'день': ['день', 'дня', 'дней'],
    hour: ['hour', '', 'hours'], month: ['month', '', 'months'], shift: ['shift', '', 'shifts'], day: ['day', '', 'days'] };
  const events = n => `${n} ${EN ? word(n, 'event', '', 'events') : word(n, 'мероприятие', 'мероприятия', 'мероприятий')}`;
  const row = (t, v, cls = '') => `<div class="calc__row${cls}"><span>${t}</span><b>${v}</b></div>`;
  let last = null;   // последний расчёт — для заявки «Запросить предложение по расчёту»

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
      if (extra > 0) prod.push([L(`Участники сверх ${P.base}`, `Participants over ${P.base}`), extra]);
    }
    f.querySelectorAll('[data-calc-svc]').forEach(l => {
      const v = segVal('svc-' + l.dataset.calcSvc);
      if (v === 'solo') prod.push([l.dataset.label, P.solo]);
      if (v === 'app') prod.push([l.dataset.label + L(' · раздел', ' · app section'), P.inApp]);
    });
    if (f.querySelector('[data-calc-check="ipad"]').checked) other.push([L('Квест на iPad', 'iPad quest'), P.ipad * ev]);
    if (f.querySelector('[data-calc-check="ai"]').checked) other.push([L(`ИИ-функции, ${nInt(ppl)} участников`, `AI features, ${nInt(ppl)} participants`), P.ai * ppl * ev]);
    f.querySelectorAll('[data-calc-qty]').forEach(q => { const n = qtyVal(q); if (n) other.push([`${q.dataset.label}: ${n} ${word(n, ...UNITS[q.dataset.unit])}`, n * +q.dataset.price]); });

    const prodSum = prod.reduce((s, [, v]) => s + v, 0) * ev;
    const off = Math.round(prodSum * d / 100);
    const total = prodSum - off + other.reduce((s, [, v]) => s + v, 0);
    let html = prod.map(([t, v]) => row(t, ev > 1 ? `${ev} × ${rub(v)}` : rub(v))).join('');
    if (off) html += row(L(`Скидка за пакет, ${d} %`, `Package discount, ${d}%`), '−' + rub(off), ' calc__row--off');
    html += other.map(([t, v]) => row(t, rub(v))).join('');
    if (!prod.length && !other.length) html = `<div class="calc__row"><span>${L('Выберите приложение или мини-сервис', 'Choose the app or a mini-service')}</span></div>`;
    last = { ev, ppl, total, off, d, items: [...prod.map(([t]) => t), ...other.map(([t]) => t)] };
    f.querySelector('[data-calc-rows]').innerHTML = html;
    f.querySelector('[data-calc-total]').textContent = rub(total);
    f.querySelector('[data-calc-total2]').textContent = rub(total);
    f.querySelector('[data-calc-title]').textContent = L('Итого за ', 'Total for ') + events(ev);
    f.querySelectorAll('[data-range-out="calc-people"]').forEach(o => o.textContent = nInt(ppl));
    const hint = f.querySelector('[data-calc-disc]');
    if (hint) hint.textContent = d ? L(`Скидка ${d} %`, `${d}% discount`)
      : L(`Ещё ${DISC_MIN[0] - ev} — и скидка ${DISC_MIN[1]} %`, `Add ${DISC_MIN[0] - ev} more for a ${DISC_MIN[1]}% discount`);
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

  // Со страницы продукта (events.html?calc=map#calc) калькулятор открывается с этим продуктом —
  // в том виде, что крупно в полосе цены продукта: мини-сервис разделом приложения
  const pre = new URLSearchParams(location.search).get('calc');
  const line = pre && f.querySelector(`[data-calc-svc="${CSS.escape(pre)}"]`);
  if (line) setSeg('svc-' + pre, 'app');
  const hl = line || (pre === 'app' ? f.querySelector('[data-calc-seg="app"]').closest('.calc-step') : null);
  if (hl) hl.classList.add('calc-hl');
  calc();

  // «Запросить предложение по расчёту»: состав и сумма уходят в заявку и видны над её полями
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  f.querySelector('[data-calc-lead]').addEventListener('click', () => {
    const form = document.querySelector('#request form.form-card'); if (!form || !last) return;
    const head = L(`Расчёт: ${events(last.ev)}, до ${nInt(last.ppl)} участников`, `Estimate: ${events(last.ev)}, up to ${nInt(last.ppl)} participants`);
    const items = last.items.length ? last.items : [L('Состав не выбран', 'Nothing selected')];
    const sum = L('Итого ', 'Total ') + rub(last.total) + (last.off ? L(`, со скидкой ${last.d} %`, `, including a ${last.d}% discount`) : '');
    window.leadContext(form, [head, ...items, sum].join('; '),
      `<b>${esc(head)}</b><ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><b>${esc(sum)}</b>`);
  });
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
    const items = [...track.children];
    let pad = 0, shown = -1, wait = false;
    // Экраны в ленте бывают разной ширины: листаем к началу соседнего, а не на одну и ту же длину
    const at = el => el.offsetLeft - pad;
    const go = d => {
      const x = track.scrollLeft, to = d > 0 ? items.find(el => at(el) > x + 8) : items.findLast(el => at(el) < x - 8);
      track.scrollTo({ left: to ? at(to) : d > 0 ? track.scrollWidth : 0, behavior: 'smooth' });
    };
    // Кнопки тем над лентой примеров квестов: ведут к обложке своей темы, подсвечена та, что сейчас на экране
    const jumps = root.previousElementSibling ? [...root.previousElementSibling.querySelectorAll('[data-screens-to]')] : [];
    const starts = jumps.map(b => track.querySelector(`[data-theme-start="${b.dataset.screensTo}"]`));
    jumps.forEach((b, i) => b.addEventListener('click', () => track.scrollTo({ left: at(starts[i]), behavior: 'smooth' })));
    const update = () => {
      root.classList.toggle('is-fit', track.scrollWidth <= track.clientWidth + 4);
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
      const now = starts.findLastIndex(el => at(el) < track.scrollLeft + track.clientWidth / 3);
      if (jumps.length && now !== shown) {
        shown = now;
        jumps.forEach((b, i) => i === Math.max(now, 0) ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      }
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); go(d); }
    });
    track.addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(() => { wait = false; update(); }); } }, { passive: true });
    new ResizeObserver(() => { pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0; update(); }).observe(track);
    // Картинки ленты грузим все сразу, когда до неё ещё полтора экрана. С обычной ленивой загрузкой браузер брал
    // каждую, только когда она уже показалась из-за края, — рамка въезжала пустой, а экран дорисовывался потом
    const near = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      near.disconnect();
      track.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
    }, { rootMargin: '150% 0px' });
    near.observe(root);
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
      raf = 0; ctx.clearRect(0, 0, w, h); let live = false;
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
    setup();
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) kick(); }).observe(el);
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
    else if (meters.length > 1) {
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


// Первый экран страницы «ИИ в продуктах» (возвращён владельцем 09.12.2026): живое существо [data-hero3d] из жидкого
// кристалла (имя Nematic — нематическая фаза жидкого кристалла). Был «магический шар»; волны внутри остались, а форма
// теперь живая (просьба владельца 22.12.2026): тело — пять капель, слитых в одно целое, они плавают, вытягиваются и
// втягиваются, тело дышит. Движение капель считает скрипт, шейдер получает их готовыми (uB: центр и радиус), находит
// поверхность шагами по полю расстояний и копит объём за ней: светящиеся ленты в цветах бренда, которые
// тянутся вслед за формой, искры и тёплое ядро. Тело тянется к курсору, перетаскивание вращает его с инерцией, от щелчка
// оно сжимается и пружинит, а из центра идёт волна света. Рисуется, только пока видно; при «уменьшить движение» —
// один кадр и отклик только на руку. Без WebGL остаётся свечение под ним.
(() => {
  const box = document.querySelector('[data-hero3d]');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { canvas.remove(); return; }
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 uRes;uniform float uT;uniform mat3 uR;uniform vec2 uM;uniform float uMs;uniform float uW;uniform vec4 uB[5];
const float F=2.45,CAM=3.2,RAD=1.4,K=.18,PAD=1.2;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 grad(float u){u=fract(u);
  vec3 c0=vec3(.22,.26,1.),c1=vec3(.62,.22,1.),c2=vec3(1.,.2,.55),c3=vec3(1.,.42,.22),c4=vec3(1.,.72,.2);
  vec3 c=mix(c0,c1,smoothstep(0.,.2,u));c=mix(c,c2,smoothstep(.2,.42,u));c=mix(c,c3,smoothstep(.42,.6,u));
  c=mix(c,c4,smoothstep(.6,.75,u));return mix(c,c0,smoothstep(.82,1.,u));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// тело: плавное слияние капель; расстояние до поверхности, внутри меньше нуля
float body(vec3 p){float s=0.;
  for(int i=0;i<5;i++)s+=exp((uB[i].w-length(p-uB[i].xyz))/K);
  return -K*log(s);}
// объём жидкого кристалла: pw — точка в мире внутри тела, dp — глубина под поверхностью
vec3 vol(vec3 pw,float dp){
  // узор привязан к форме: где тело вытянулось, ленты тянутся вместе с ним
  vec3 p=uR*pw;p*=mix(1.,1./max(length(p)+dp,.35),.65);float r=length(p);
  vec2 sp=pw.xy*F/(CAM-pw.z);float hv=uMs*exp(-dot(sp-uM,sp-uM)*5.);
  float wave=uW<2.?exp(-pow((r-uW*.9)*6.,2.))*(1.-uW*.5):0.;
  p.xz*=rot(p.y*2.4+uT*.3+hv*2.2);
  vec3 q=p*1.7+vec3(0.,uT*.12,0.);
  q+=(vec3(noise(q*1.2+uT*.15),noise(q*1.2+9.1-uT*.1),noise(q*1.2+17.3))-.5)*(1.1+hv*1.5+wave*2.);
  float n=noise(q*1.9)*.65+noise(q*4.)*.35;
  float sheet=exp(-abs(n-.5)*(38.-hv*14.));
  float fall=smoothstep(0.,.32,dp);
  vec3 c=grad(atan(p.z,p.x)*.159+p.y*.35+n*.5+uT*.04)*sheet*fall*1.6;
  c+=vec3(1.,.7,.5)*exp(-r*r*14.)*.25;
  vec3 g=q*6.;vec3 id=floor(g);float h=hash(id);
  float sp2=pow(max(0.,1.-length(fract(g)-.5)*3.),10.)*step(.9,h)*(.5+.5*sin(uT*2.5+h*60.));
  c+=vec3(1.)*sp2*fall*2.2;
  c+=grad(r+uT*.1)*wave*1.6;
  c*=1.+hv*.8;
  return c;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y)*PAD;
  vec3 ro=vec3(0.,0.,CAM),rd=normalize(vec3(uv,-F));
  float b=dot(ro,rd),c=dot(ro,ro)-RAD*RAD,h=b*b-c;
  if(h<0.){gl_FragColor=vec4(0.);return;}
  // до поверхности — шагами по полю расстояний
  h=sqrt(h);float t=-b-h,t1=-b+h;float s=1.;
  for(int i=0;i<28;i++){s=body(ro+rd*t);if(s<.003||t>t1)break;t+=max(s,.004);}
  if(s>.02||t>t1){gl_FragColor=vec4(0.);return;}
  vec3 p=ro+rd*t,rr=rd; // без преломления: на складках между отростками оно давало резкие швы
  float tb=dot(p,rr),tl=-tb+sqrt(max(tb*tb-dot(p,p)+RAD*RAD,0.));
  vec3 acc=vec3(0.);float deep=0.;const int N=44;float dt=tl/float(N);
  float jt=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453+uT*.618);
  for(int i=0;i<N;i++){vec3 q=p+rr*(float(i)+jt)*dt;float dp=-body(q);
    if(dp>0.){deep=max(deep,dp);acc+=vol(q,dp)*dt;}}
  vec3 col=acc*.68;
  // без обводки, ореола и бликов (решение владельца 09.12.2026): к краю, где тело тонкое, оно растворяется в фоне
  float ed=smoothstep(.015,.2,deep);
  float flash=uW<2.?exp(-uW*3.)*.6:0.;col+=grad(.3+uT*.05)*min(deep*1.4,1.)*flash;
  col=pow(aces(col),vec3(1./2.2));
  float a=clamp(.25+dot(col,vec3(.33))*1.6,0.,1.)*ed;
  gl_FragColor=vec4(col*ed,a);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('hero3d', e); canvas.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uT = U('uT'), uR = U('uR'), uM = U('uM'), uMs = U('uMs'), uW = U('uW'), uB = U('uB[0]');

  // объём тяжёлый: чёткость не выше 1×, а если кадры тормозят — разрешение снижается само (туманности это не видно)
  // PAD — запас холста вокруг тела (тот же в шейдере и в .hero-3d__canvas): сфера RAD, дальше которой шейдер не рисует,
  // видна радиусом 1,19 — с запасом 1,2 край холста не режет тело, как бы оно ни вытянулось
  const PAD = 1.2;
  let scale = 1, slow = 0;
  const resize = () => {
    // на крупном холсте точек не больше, чем было на прежнем (700 px): работа видеокарты не растёт
    const dpr = Math.min(window.devicePixelRatio || 1, 1, 760 * PAD / Math.max(canvas.clientWidth, 1)) * scale;
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // рука: тело тянется к курсору, перетаскивание вращает, щелчок — сжатие и волна света из центра
  const m = { x: 0, y: 0, s: 0, in: false };
  let yaw = 0, pitch = 0, vx = 0, vy = 0, down = false, moved = 0, lx = 0, ly = 0, waveAt = -1e9, wake = () => {};
  const toUv = (e) => {
    const r = canvas.getBoundingClientRect(), k = Math.min(r.width, r.height) / PAD;
    return [(e.clientX - r.left - r.width / 2) * 2 / k, -(e.clientY - r.top - r.height / 2) * 2 / k];
  };
  canvas.addEventListener('pointermove', (e) => {
    [m.x, m.y] = toUv(e); m.in = true; wake();
    if (!down) return;
    const r = canvas.getBoundingClientRect(), dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    const k = 4 * PAD / Math.max(r.width, 1); yaw += dx * k; pitch += dy * k; vx = dx * k; vy = dy * k;
  });
  canvas.addEventListener('pointerleave', () => { m.in = false; });
  canvas.addEventListener('pointerdown', (e) => {
    down = true; moved = 0; lx = e.clientX; ly = e.clientY; vx = vy = 0; [m.x, m.y] = toUv(e); m.in = true;
    canvas.setPointerCapture(e.pointerId); box.classList.add('is-drag', 'is-used'); wake();
  });
  const up = (e) => {
    if (!down) return;
    down = false; box.classList.remove('is-drag');
    if (e.type === 'pointerup' && moved < 6) { waveAt = performance.now(); sqV = -2.6; }
    if (e.pointerType !== 'mouse') m.in = false;
    wake();
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // Капли тела: ядро, три «отростка» и та, что тянется к курсору. У каждой свой ритм из несоизмеримых синусов —
  // движение не повторяется. Дальше ~1,2 от центра тело не выходит, иначе его обрежет сфера RAD в шейдере.
  const blobs = new Float32Array(20), reach = [0, 0, 0];
  let sq = 0, sqV = 0;
  const shape = (t, dt, R) => {
    sqV += (-90 * sq - 7 * sqV) * dt; sq += sqV * dt;
    const breath = 1 + Math.sin(t * .9) * .03 + Math.sin(t * .37) * .025, k = breath * (1 + sq);
    const put = (i, x, y, z, r) => blobs.set([x * k, y * k, z * k, r * breath * (1 + sq * .5)], i * 4);
    put(0, Math.sin(t * .31) * .08, Math.sin(t * .27 + 1) * .08, 0, .54 + Math.sin(t * .53) * .06);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + t * .17 + Math.sin(t * .37 + i * 1.9) * .6, e = Math.sin(t * .29 + i * 2.4) * .6;
      const out = .5 + .5 * Math.sin(t * (.62 + i * .13) + i * 2.1);
      const d = .36 + .44 * out, ce = Math.cos(e) * d, x = Math.cos(a) * ce, y = Math.sin(a) * ce, z = Math.sin(e) * d;
      // объект → мир (обратная к R), чтобы отростки вращались вместе с телом
      put(i + 1, R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z, .5 - .1 * out);
    }
    const mx = m.x * CAM_F, my = m.y * CAM_F, ml = Math.max(1, Math.hypot(mx, my) / .8), f = Math.min(1, dt * 2.6);
    const w = [Math.sin(t * .51 + 2) * .6, Math.cos(t * .43) * .6, Math.sin(t * .21) * .35];
    const to = m.in ? [mx / ml, my / ml, .2] : w;
    for (let i = 0; i < 3; i++) reach[i] += (to[i] - reach[i]) * f;
    put(4, reach[0], reach[1], reach[2], .36);
  };
  const CAM_F = 3.2 / 2.45; // из координат холста в мир на глубине центра тела

  let clock = 8, prev = performance.now();
  const draw = (now) => {
    resize();
    const raw = (now - prev) / 1000, dt = Math.min(.05, raw); prev = now;
    if (raw > .034 && raw < .5) { if (++slow > 20 && scale > .55) { scale *= .85; slow = 0; } } else slow = Math.max(0, slow - 1);
    if (!still) clock += dt;
    if (!down) { yaw += vx; pitch += vy; vx *= Math.pow(.05, dt); vy *= Math.pow(.05, dt); pitch *= Math.pow(.5, dt); }
    m.s += ((m.in ? 1 : 0) - m.s) * Math.min(1, dt * 3);
    const Y = yaw + (still ? 0 : clock * .12), P = pitch + .25;
    const cy = Math.cos(-Y), sy = Math.sin(-Y), cx = Math.cos(-P), sx = Math.sin(-P);
    // мир → объект: Rx(-P)·Ry(-Y), по столбцам
    const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    shape(clock, dt, R); gl.uniform4fv(uB, blobs);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, clock);
    gl.uniformMatrix3fv(uR, false, new Float32Array(R));
    gl.uniform2f(uM, m.x, m.y); gl.uniform1f(uMs, m.s);
    gl.uniform1f(uW, (now - waveAt) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let raf = 0, visible = true;
  const busy = (now) => !still || down || m.in || m.s > .01 || Math.abs(vx) + Math.abs(vy) > 1e-4 || Math.abs(pitch) > 1e-3 || now - waveAt < 2000;
  const loop = (now) => { draw(now); raf = visible && !document.hidden && busy(now) ? requestAnimationFrame(loop) : 0; };
  wake = () => { if (!raf && visible && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(canvas); // не box: холст ниже блока, и на краю экрана существо бы замерло
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  new ResizeObserver(() => draw(performance.now())).observe(canvas);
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
    let w = 0, h = 0, beams = [], raf = 0, last = 0, on = false, gap = 0;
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
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    }).observe(box);
  });
})();

// Телефон с кодом страны [data-tel] (просьба владельца 09.12.2026). Код редактируется прямо в «таблетке» слева,
// флаг подбирается по коду (+7 — Россия, неизвестный код — значок глобуса). Для +7 номер оформляется маской
// (999) 123-45-67 и проверяется как 10 цифр, для остальных кодов — цифры, от 5 до 15.
(() => {
  document.querySelectorAll('[data-tel]').forEach(box => {
    const cc = box.querySelector('.tel__ccv'), flagBox = box.querySelector('.tel__flag'), num = box.querySelector('.tel__num');
    const codes = {}; box.dataset.codes.split(',').forEach(x => { const [k, v] = x.split(':'); if (!(k in codes)) codes[k] = v; });
    const flagOf = c => (box.querySelector(`template[data-flag="${codes[c] || 'none'}"]`) || {}).innerHTML || '';
    const mask7 = d => {
      d = d.slice(0, 10); if (!d) return '';
      if (d.length < 3) return '(' + d;
      let s = '(' + d.slice(0, 3) + ') ' + d.slice(3, 6); if (d.length > 6) s += '-' + d.slice(6, 8); if (d.length > 8) s += '-' + d.slice(8, 10);
      return s;
    };
    let shown = '7';
    const apply = () => {
      const d = cc.value.replace(/\D/g, '').slice(0, 4);
      cc.value = '+' + d; cc.style.width = `${cc.value.length * .62 + .1}em`;
      if (d !== shown) { shown = d; flagBox.innerHTML = flagOf(d); }
      const ru = d === '7';
      if (ru) { num.type = 'tel'; num.removeAttribute('pattern'); num.placeholder = '(999) 123-45-67'; }
      else { num.type = 'text'; num.inputMode = 'tel'; num.setAttribute('pattern', '[0-9 ()-]*[0-9][0-9 ()-]*'); num.placeholder = L('Номер телефона', 'Phone number'); }
    };
    cc.addEventListener('input', apply); apply();
    // после отправки форма очищается и код снова +7 — флаг и маска должны вернуться вместе с ним
    if (cc.form) cc.form.addEventListener('reset', () => setTimeout(apply));
    // При входе в код цифры сразу выделены: набранный код заменяет прежний, «+» остаётся
    let fresh = false;
    cc.addEventListener('focus', () => { fresh = true; cc.setSelectionRange(1, cc.value.length); });
    cc.addEventListener('mouseup', e => { if (fresh) { e.preventDefault(); cc.setSelectionRange(1, cc.value.length); } fresh = false; });
    cc.addEventListener('keydown', e => {
      if ((e.key === 'Backspace' && cc.selectionStart <= 1 && cc.selectionEnd <= 1) || (e.key === 'ArrowLeft' && cc.selectionStart <= 1)) e.preventDefault();
      if (e.key === 'Enter') { e.preventDefault(); num.focus(); }
    });
    cc.addEventListener('blur', () => { if (cc.value === '+') { cc.value = '+7'; apply(); } num.dispatchEvent(new Event('input', { bubbles: true })); });
    num.addEventListener('input', e => {
      if (shown !== '7' || !e.isTrusted) return;
      let d = num.value.replace(/\D/g, '');
      if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1);      // вставили номер целиком с 8 или 7
      const end = num.selectionStart === num.value.length;
      num.value = mask7(d);
      if (end) num.setSelectionRange(num.value.length, num.value.length);
    });
  });
})();

// Заявки и подписка [data-lead-send]: уходят на приёмник (data-endpoint, российский сервер, дальше группа Telegram).
// Приёмник ждёт один способ связи и непустое описание — телефон, тема и состав калькулятора складываются в описание.
(() => {
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];
  let utm = {};
  // Метки рекламы есть только в адресе первой страницы, а форму отправляют часто с третьей — держим до конца визита
  try {
    const q = new URLSearchParams(location.search);
    KEYS.forEach(k => { if (q.get(k)) utm[k] = q.get(k).slice(0, 200); });
    if (Object.keys(utm).length) sessionStorage.setItem('nm-utm', JSON.stringify(utm));
    else utm = JSON.parse(sessionStorage.getItem('nm-utm') || '{}');
  } catch (e) { /* хранилище закрыто — заявка уйдёт без меток */ }

  const goal = name => { const id = +document.documentElement.dataset.metrika; if (id && window.ym) window.ym(id, 'reachGoal', name); };
  document.addEventListener('click', e => { const a = e.target.closest('[data-goal]'); if (a) goal(a.dataset.goal); });

  document.querySelectorAll('form[data-lead-send]').forEach(form => {
    const sub = form.dataset.leadSend === 'subscribe';
    form.dataset.failText = L(`Не удалось отправить. Попробуйте ещё раз или напишите на ${form.dataset.mail} — введённое сохранено.`,
      `Couldn’t send your request. Try again or write to ${form.dataset.mail} — what you entered has been saved.`);
    const val = n => (form.elements[n]?.value || '').trim();
    form.nmSend = async () => {
      form.querySelector('.form-sent')?.remove(); // ответ на прошлую заявку, к новой не относится
      const phone = val('phone') ? `${val('phone_code')} ${val('phone')}` : '';
      const lines = sub ? ['Подписка на рассылку'] : [
        val('topic') && `Направление: ${val('topic')}`, phone && `Телефон: ${phone}`,
        val('context') && `По заявке: ${val('context')}`, EN && 'Язык: английская версия сайта', val('message')].filter(Boolean);
      const r = await fetch(form.dataset.endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: sub ? 'Подписка на рассылку' : val('name').padEnd(2, '.'), company: val('company'),
          contactMethod: 'email', contact: val('email'), comment: lines.join('\n').slice(0, 2000),
          consent: form.elements.consent.checked, marketing: sub, website: val('website'),
          source: sub ? 'Nematic, подвал' : 'Nematic', page: location.pathname, utm }),
      });
      return r.ok;
    };
    form.addEventListener('nm:sent', () => {
      goal(sub ? 'subscribe' : 'lead_form_submit');
      if (sub) return;
      // reset() не трогает скрытые поля: список показывал «Выберите», а вторая заявка ушла бы с прежним направлением
      if (form.elements.topic) form.elements.topic.value = '';
      let ok = form.querySelector('.form-sent');
      if (!ok) { ok = document.createElement('div'); ok.className = 'alert alert--success form-sent'; ok.setAttribute('role', 'status'); form.querySelector('[type="submit"]').after(ok); }
      ok.textContent = L('Заявка отправлена. Ответим в течение рабочего дня.', 'Request sent. We’ll reply within one business day.');
    });
  });
})();

// Яндекс Метрика: счётчик грузится только после согласия на cookie. Номер — seo.py, METRIKA_ID; пусто — нет ни
// счётчика, ни баннера: спрашивать согласие не на что.
(() => {
  const id = +document.documentElement.dataset.metrika; if (!id) return;
  const KEY = 'nm-cookie';
  const load = () => {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = Date.now();
    const s = document.createElement('script'); s.async = true; s.src = `https://mc.yandex.ru/metrika/tag.js?id=${id}`; document.head.append(s);
    window.ym(id, 'init', { ssr: true, webvisor: true, clickmap: true, ecommerce: 'dataLayer', referrer: document.referrer, url: location.href, accurateTrackBounce: true, trackLinks: true });
  };
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };   // хранилище закрыто — спросим в следующий визит
  let box = null;
  const ask = () => {
    if (box) return;
    box = document.createElement('div'); box.className = 'cookie'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', L('Сообщение о cookie', 'Cookie notice'));
    box.innerHTML = `<p class="cookie__text">${L('Мы используем <a href="/policy/#cookies">cookie</a>, чтобы сайт стал лучше для вас', 'We use <a href="/en/policy/#cookies">cookies</a> to make the website better for you')}</p><div class="cookie__foot"><button type="button" class="btn btn--ghost-dark btn--sm" data-v="no">${L('Только постоянные', 'Essential only')}</button><button type="button" class="btn btn--secondary btn--sm" data-v="yes">${L('Разрешаю все', 'Allow all')}</button></div><button type="button" class="cookie__x" data-v="" aria-label="${L('Закрыть', 'Close')}"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>`;
    document.body.append(box); requestAnimationFrame(() => box && box.classList.add('is-open'));
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      // Крестик — не согласие: в первый раз это «только постоянные», из «Настроек cookie» прежнее решение не меняется
      const v = b.dataset.v || saved() || 'no', was = !!window.ym, yes = v === 'yes';
      try { localStorage.setItem(KEY, v); } catch (err) { /* без хранилища решение живёт до ухода со страницы */ }
      box.remove(); box = null;
      if (yes && !was) load();
      if (!yes && was) location.reload();   // уже запущенный счётчик из страницы не вынуть — открываем её без него
    });
  };
  document.querySelectorAll('[data-cookie-settings]').forEach(b => b.addEventListener('click', ask));
  if (saved() === 'yes') load(); else if (saved() !== 'no') ask();
})();

// Кнопка со списком: чат [data-chat] и язык [data-lang]. Закрывают повторное нажатие, Esc, нажатие мимо и выбор
[['[data-chat]', '.chat__btn', '.chat__item'], ['[data-lang]', '.lang__btn', '.lang__item']].forEach(([root, button, item]) => {
  const chat = document.querySelector(root); if (!chat) return;
  const btn = chat.querySelector(button);
  const set = on => { chat.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', String(on)); };
  const isOpen = () => chat.classList.contains('is-open');
  btn.addEventListener('click', () => set(!isOpen()));
  document.addEventListener('click', e => { if (isOpen() && (!chat.contains(e.target) || e.target.closest(item))) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { if (chat.contains(document.activeElement)) btn.focus(); set(false); } });
  chat.addEventListener('focusout', e => { if (e.relatedTarget && !chat.contains(e.relatedTarget)) set(false); });
});

// Переключение языка оставляет человека там же: якорь и параметры адреса переходят на другую версию.
// Кроме about — это готовый текст на прежнем языке
document.querySelectorAll('.lang__item').forEach(a => a.addEventListener('click', () => {
  const q = new URLSearchParams(location.search); q.delete('about');
  a.search = q; a.hash = location.hash;
}));

// Телефон: точки под лентой карточек (.m-row). Выше 767px лента — обычная сетка, точки скрыты стилями
document.querySelectorAll('.m-row').forEach(row => {
  const items = [...row.children]; if (items.length < 2) return;
  const dots = document.createElement('div'); dots.className = 'm-dots'; dots.setAttribute('aria-hidden', 'true');
  dots.innerHTML = items.map((_, k) => `<i${k ? '' : ' class="is-on"'}></i>`).join('');
  row.after(dots);
  let cur = 0, wait = false;
  const sync = () => {
    wait = false;
    const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4, x = row.getBoundingClientRect().left;
    let k = items.length - 1;
    if (!end) { let best = Infinity; items.forEach((el, n) => { const d = Math.abs(el.getBoundingClientRect().left - x); if (d < best) { best = d; k = n; } }); }
    if (k === cur) return;
    dots.children[cur].classList.remove('is-on'); dots.children[k].classList.add('is-on'); cur = k;
  };
  row.addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(sync); } }, { passive: true });
});

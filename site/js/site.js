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

// Чат (lib.chat_widget): облачко над кнопкой печатает и стирает вопросы по очереди; нажатие открывает мини-чат.
// Макет: сообщения никуда не уходят, и ответ говорит об этом прямо.
(() => {
  const root = document.querySelector('[data-chat]');
  if (!root) return;
  const btn = root.querySelector('[data-chat-open]');
  const panel = root.querySelector('.chat__panel');
  const hint = root.querySelector('[data-chat-hint]');
  const typed = root.querySelector('[data-chat-typed]');
  const log = root.querySelector('[data-chat-log]');
  const form = root.querySelector('[data-chat-form]');
  const input = form.querySelector('input');
  const qs = [...root.querySelectorAll('[data-chat-q]')].map(b => b.textContent);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Печать вопросов: набрать → подержать → стереть → следующий
  let timer = null, qi = 0;
  const wait = ms => new Promise(r => { timer = setTimeout(r, ms); });
  async function loop() {
    for (;;) {
      const q = qs[qi++ % qs.length];
      if (still) { typed.textContent = q; await wait(3500); continue; }
      for (let i = 1; i <= q.length; i++) { typed.textContent = q.slice(0, i); await wait(38 + Math.random() * 40); }
      await wait(2200);
      for (let i = q.length; i >= 0; i--) { typed.textContent = q.slice(0, i); await wait(16); }
      await wait(350);
    }
  }
  setTimeout(() => { if (root.classList.contains('is-open') || hint.classList.contains('is-gone')) return; hint.classList.add('is-shown'); loop(); }, 2500);
  const hideHint = () => { hint.classList.add('is-gone'); clearTimeout(timer); };
  root.querySelector('[data-chat-hint-close]').addEventListener('click', e => { e.stopPropagation(); hideHint(); });

  const open = (on) => {
    root.classList.toggle('is-open', on);
    panel.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Закрыть чат' : 'Открыть чат: задайте вопрос');
    if (on) { hideHint(); setTimeout(() => input.focus({ preventScroll: true }), 50); }
  };
  btn.addEventListener('click', () => open(!root.classList.contains('is-open')));
  hint.addEventListener('click', () => open(true));
  root.querySelector('[data-chat-close]').addEventListener('click', () => { open(false); btn.focus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('is-open')) { open(false); btn.focus(); } });

  const add = (text, me) => {
    const p = document.createElement('p');
    p.className = 'chat__msg' + (me ? ' chat__msg--me' : '');
    p.textContent = text;
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
    return p;
  };
  let answered = false;
  const ask = (text) => {
    text = text.trim();
    if (!text) return;
    root.querySelector('[data-chat-chips]')?.remove();
    add(text, true);
    const t = add('', false);
    t.innerHTML = '<span class="chat__typing"><i></i><i></i><i></i></span>';
    setTimeout(() => {
      t.textContent = answered ? 'Записали и этот вопрос.'
        : 'Спасибо за вопрос! Чат пока работает как макет — сообщения никуда не уходят. Чтобы мы ответили, оставьте заявку на странице «Контакты».';
      if (!answered) { const a = document.createElement('a'); a.className = 'chat__chip'; a.href = 'contacts.html'; a.textContent = 'Перейти к заявке →'; a.style.alignSelf = 'flex-start'; log.appendChild(a); }
      answered = true;
      log.scrollTop = log.scrollHeight;
    }, 900);
  };
  root.querySelectorAll('[data-chat-q]').forEach(b => b.addEventListener('click', () => ask(b.textContent)));
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); input.value = ''; });
})();

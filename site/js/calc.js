/* Калькулятор стоимости. Грузится только на странице с ним (lib.SCRIPTS), после site.js: L, EN и nInt — оттуда. */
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

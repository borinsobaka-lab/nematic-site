/* Сайт Nematic: то, что нужно каждой странице, — поверх design-system/js/components.js.
   Рядом effects.js (живые фоны и сцены), calc.js (калькулятор), hero3d.js (существо первого экрана);
   какой файл на какой странице — lib.SCRIPTS. */
// Язык страницы: английская версия собрана отдельно (/en/…), а строки, которые рисуют скрипты, лежат здесь парами
const EN = document.documentElement.lang === 'en', L = (ru, en) => EN ? en : ru;
// fn — не чаще раза в кадр, сколько бы раз ни позвали: для прокрутки и изменения размера окна
const perFrame = fn => { let raf = 0; return () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(); }); }; };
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
    let px = -1, py = -1;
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
      const h = hovered();
      if (h >= 0) return set(h);
      const mid = innerHeight / 2;
      let n = 0;
      items.forEach((it, k) => { if (it.getBoundingClientRect().top <= mid) n = k; });
      set(n);
    };
    const later = perFrame(pick);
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

/* Ленты экранов телефона (.screens): стрелки листают на экран вперёд-назад, у краёв гаснут;
   всё помещается — .is-fit прячет стрелки. Скрытая панель таба получает размеры при показе — ResizeObserver. */
(() => {
  document.querySelectorAll('.screens').forEach(root => {
    const track = root.querySelector('.screens__track');
    const prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]');
    const items = [...track.children];
    let pad = 0, shown = -1;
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
      const x = track.scrollLeft, w = track.clientWidth, full = track.scrollWidth;   // замеры — до записи
      const now = starts.findLastIndex(el => at(el) < x + w / 3);
      root.classList.toggle('is-fit', full <= w + 4);
      prev.disabled = x < 4;
      next.disabled = x + w > full - 4;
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
    track.addEventListener('scroll', perFrame(update), { passive: true });
    new ResizeObserver(() => { pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0; update(); }).observe(track);
    // Картинки грузим заранее: до ленты ещё полэкрана, а в самой ленте — на две её ширины вперёд. С обычной ленивой
    // загрузкой браузер брал каждую, только когда она показалась из-за края, — рамка въезжала пустой; а все сразу —
    // это до двух мегабайт на странице квестов ещё до первой прокрутки
    const near = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      near.disconnect();
      const ahead = new IntersectionObserver(fs => fs.forEach(f => {
        if (!f.isIntersecting) return;
        ahead.unobserve(f.target);
        f.target.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
      }), { root: track, rootMargin: '0px 200%' });
      items.forEach(el => ahead.observe(el));
    }, { rootMargin: '50% 0px' });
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

/* Бесконечные CSS-анимации идут, только пока их раздел на экране (.is-off — site.css). Их на странице до сотни, и
   без этого браузер пересчитывал и перерисовывал невидимые разделы 60 раз в секунду всё время, пока страница открыта. */
(() => {
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '120px 0px' });
  document.querySelectorAll('main > *, .footer').forEach(el => io.observe(el));
})();

/* Разделы ниже экрана не раскладываются, пока до них не дошли (.cv — site.css), и браузер знает их высоту лишь примерно.
   После загрузки, в свободное время, показываем каждый на один кадр: высота запоминается, и прокрутка к якорю попадает точно.
   Нажали на якорь раньше или повернули телефон — раскладываем всё сразу, как на обычной странице. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('cv')) return;
  const all = () => root.classList.remove('cv');
  if (!CSS.supports('content-visibility', 'auto') || !window.requestIdleCallback) return all();
  const queue = [...document.querySelectorAll('main > .section ~ .section, .footer')];
  const next = () => {
    const el = queue.shift(); if (!el) return;
    el.style.contentVisibility = 'visible';
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.contentVisibility = ''; requestIdleCallback(next, { timeout: 500 }); }));
  };
  addEventListener('load', () => requestIdleCallback(next, { timeout: 1000 }));
  document.addEventListener('click', e => { if (queue.length && e.target.closest('a[href*="#"]')) all(); }, true);
  const w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w) all(); });   // высота меняется и от панели адреса — её не считаем
})();

/* Бенто «Какие задачи решаем»: сцены свёрстаны в пикселях и масштабируются под ширину плашки (--k).
   Широкая сцена на телефоне не мельчит ниже .72 — её правый край уходит за плашку. */
(() => {
  document.querySelectorAll('[data-bento]').forEach((el) => {
    const arts = [...el.querySelectorAll('[data-stage]')];
    const fit = () => {
      const widths = arts.map(a => a.clientWidth);   // сначала замеры, потом запись
      arts.forEach((a, i) => {
        const w = parseFloat(a.dataset.stage);
        a.style.setProperty('--k', Math.min(1.15, Math.max(w > 500 ? .72 : .5, widths[i] / w)).toFixed(4));
      });
    };
    new ResizeObserver(fit).observe(el);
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
  const later = perFrame(update);
  update();
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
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
      if (d.length <= 3) return '(' + d;   // «) » — только с четвёртой цифрой: иначе Backspace не мог стереть код города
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
      else { num.type = 'text'; num.inputMode = 'tel'; num.setAttribute('pattern', '(?:[ \\(\\)\\-]*[0-9]){5,15}[ \\(\\)\\-]*'); num.placeholder = L('Номер телефона', 'Phone number'); }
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
      if (!e.isTrusted) return;
      let d = num.value.replace(/\D/g, '');
      // Вставили номер целиком с кодом другой страны: код — в свою «таблетку», остальное — номер. Раньше маска +7
      // обрезала его до десяти цифр, и менеджеру уходил правдоподобный, но чужой номер. Только при явном «+» или «00»:
      // лишние цифры без них — это добавочный. «+8 999…» — тоже российский: кодов +8 и +89 не бывает
      const intl = num.value.match(/^\s*(?:\+|00)\s*(\d+)/);
      if (intl && d.length > 6) {
        if (num.value.trim().startsWith('00')) d = d.slice(2);
        if (d[0] !== '7' && !d.startsWith('89') && intl[1] !== '8') {
          // Страны нет в списке — берём первую группу цифр: «+65 9123 4567» → +65; слитно — три цифры, номер целиком тот же
          const code = [4, 3, 2, 1].map(n => d.slice(0, n)).find(c => c in codes) || (intl[1].length <= 3 ? intl[1] : d.slice(0, 3));
          cc.value = '+' + code; num.value = d.slice(code.length);
          return apply();
        }
      }
      if (shown !== '7') return;
      if (d.length >= 11 && /^[78]/.test(d)) d = d.slice(1);      // вставили номер целиком с 8 или 7, бывает и с добавочным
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
  let cur = 0;
  const sync = () => {
    const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4, x = row.getBoundingClientRect().left;
    let k = items.length - 1;
    if (!end) { let best = Infinity; items.forEach((el, n) => { const d = Math.abs(el.getBoundingClientRect().left - x); if (d < best) { best = d; k = n; } }); }
    if (k === cur) return;
    dots.children[cur].classList.remove('is-on'); dots.children[k].classList.add('is-on'); cur = k;
  };
  row.addEventListener('scroll', perFrame(sync), { passive: true });
});

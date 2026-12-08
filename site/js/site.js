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

// Первый экран главной: 3D-фигура [data-hero3d]. Считается в шейдере (raymarching по полям расстояний) и всё время
// перетекает из формы в форму: капли → скрученный тор → решётчатая сфера → скрученный куб. Цвет — градиент бренда
// по нормали, с бликом и светлой кромкой. Курсор слегка наклоняет фигуру. Рисуется, только пока видна;
// при «уменьшить движение» — один неподвижный кадр.
(() => {
  const box = document.querySelector('[data-hero3d]');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { canvas.remove(); return; }
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 uRes;uniform float uT;uniform vec2 uM;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float box2(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float box3(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float blobs(vec3 p,float t){float d=1e3;for(int i=0;i<5;i++){float f=float(i);
  vec3 c=vec3(sin(t*.7+f*1.3),cos(t*.9+f*2.1),sin(t*.6+f*.7))*.5;d=smin(d,length(p-c)-.4,.45);}return d;}
float torus(vec3 p,float t){float a=atan(p.z,p.x);vec2 q=vec2(length(p.xz)-.78,p.y);q*=rot(a*1.5+t*.8);return box2(q,vec2(.17,.17))-.09;}
float lattice(vec3 p,float t){float k=4.6;vec3 q=p*k+vec3(0.,t*.6,0.);
  float g=abs(dot(sin(q),cos(q.yzx)))/k-.045;return max(length(p)-1.,g*.8);}
float cube(vec3 p,float t){p.xz*=rot(p.y*(1.4+.6*sin(t*.5)));return box3(p,vec3(.52))-.16;}
float shape(int i,vec3 p,float t){if(i==0)return blobs(p,t);if(i==1)return torus(p,t);if(i==2)return lattice(p,t);return cube(p,t);}
float map(vec3 p){float t=uT;
  p.yz*=rot(uM.y*.5+.25*sin(t*.23));p.xz*=rot(t*.25+uM.x*.7);p.xy*=rot(.3*sin(t*.17));
  float ph=t/7.;float fi=floor(ph);float fr=smoothstep(.62,1.,fract(ph));
  int a=int(mod(fi,4.));int b=int(mod(fi+1.,4.));
  float d=mix(shape(a,p,t),shape(b,p,t),fr);
  d+=.025*sin(p.x*7.+t)*sin(p.y*7.+t*1.3)*sin(p.z*7.-t*.8);
  return d;}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
vec3 grad(float u){u=fract(u);
  vec3 c0=vec3(.173,.243,.784),c1=vec3(.608,.247,.816),c2=vec3(.902,.235,.431),c3=vec3(1.,.353,.29),c4=vec3(1.,.69,.125);
  vec3 c=mix(c0,c1,smoothstep(0.,.2,u));c=mix(c,c2,smoothstep(.2,.42,u));c=mix(c,c3,smoothstep(.42,.6,u));
  c=mix(c,c4,smoothstep(.6,.74,u));c=mix(c,c0,smoothstep(.8,1.,u));return c;}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
  vec3 ro=vec3(0.,0.,2.75),rd=normalize(vec3(uv,-1.75));
  float t=0.,md=1e3;bool hit=false;
  for(int i=0;i<90;i++){vec3 p=ro+rd*t;float d=map(p);md=min(md,d);if(d<.001){hit=true;break;}t+=d*.75;if(t>6.)break;}
  if(!hit){gl_FragColor=vec4(0.);return;}
  vec3 p=ro+rd*t,n=nrm(p),l=normalize(vec3(.5,.8,.6));
  float u=.5+.32*n.y+.18*n.x+.06*uT;
  vec3 base=grad(u);
  float dif=.68+.32*max(dot(n,l),0.);
  float spec=pow(max(dot(reflect(-l,n),-rd),0.),40.);
  float fre=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 col=base*dif+vec3(1.)*spec*.55+mix(vec3(1.),grad(u+.3),.4)*fre*.6;
  float ao=clamp(map(p+n*.12)/.12,0.,1.);col*=.82+.18*ao;col=mix(col,vec3(1.),.06);
  gl_FragColor=vec4(col,1.);}`;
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
  const uRes = gl.getUniformLocation(prog, 'uRes'), uT = gl.getUniformLocation(prog, 'uT'), uM = gl.getUniformLocation(prog, 'uM');

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 768 ? 1 : 1.5);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now() - 2000;
  const draw = (now) => {
    resize();
    mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, still ? 3 : (now - start) / 1000);
    gl.uniform2f(uM, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  if (still) { draw(0); new ResizeObserver(() => draw(0)).observe(canvas); return; }
  let raf = 0, visible = true;
  const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf && !document.hidden) raf = requestAnimationFrame(loop);
    if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(box);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
    else if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop);
  });
})();

// Поле из букв и цифр [data-glyphs] (lib.glyph_band, первый экран главной). Сетка моноширинных знаков: строки
// складываются из слов наших продуктов, знаки мерцают и перебираются, у курсора поле сгущается в тёмные плашки.
// field — редкие знаки по первому экрану; down/up — полоса-переход: сверху (снизу) светлый фон, к тёмному краю
// знаки густеют, собираются в плашки и сливаются в сплошной тёмный цвет. Рисуется ~30 кадров/с и только на экране;
// при «уменьшить движение» — один неподвижный кадр.
(() => {
  const els = document.querySelectorAll('[data-glyphs]');
  if (!els.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORDS = ['NEMATIC', 'ИИ', 'МЕРОПРИЯТИЯ', 'ОБУЧЕНИЕ', 'КОНТЕНТ', 'РАЗРАБОТКА', 'API', 'QR', '2026', 'ЗАПУСК', 'ПРОГРАММА',
    'СПИКЕРЫ', 'ГОЛОСОВАНИЕ', 'РЕГИСТРАЦИЯ', 'КВЕСТ', 'БЕЙДЖ', 'КАРТА', 'ТРАНСЛЯЦИЯ', 'ТРЕНАЖЁР', 'КУРС', 'СЦЕНАРИЙ', 'ВИДЕО',
    'БАЗА ЗНАНИЙ', 'TELEGRAM', 'MAX', 'POSTGRES', 'NEXT.JS', '1С', 'CRM', '200 OK', 'BUILD', 'PUBLISH', 'DEPLOY', 'LOAD',
    'v1.7', '16:9', 'ЭФИР', 'ЧАТ-БОТ', 'ВЕБХУК', 'ДАШБОРД', 'ОТЧЁТ', '100 000', '116 ЯЗЫКОВ', 'SSO', 'PWA', 'iPAD'];
  const RAND = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·:./-';
  const DARK = '#0e0f15';
  const FONT = '500 11px ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const vnoise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + s) * (1 - u) + hash(i + 1 + s) * u; };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const line = (n) => { let s = ''; while (s.length < n) s += WORDS[Math.floor(Math.random() * WORDS.length)] + (Math.random() < .3 ? '  ' : ' · '); return s; };
  const mouse = { x: -1e4, y: -1e4 };
  window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });

  const bgOf = (el) => {
    for (let n = el; n; n = n.lastElementChild) {
      const c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
      if (n === el && el.tagName !== 'MAIN') break;
    }
    return getComputedStyle(document.body).backgroundColor || '#fff';
  };

  els.forEach((box) => {
    const kind = box.dataset.glyphs;
    const canvas = box.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, cw = 7, ch = 15, cols = 0, rows = 0, grid = [], light = '#fff';
    if (kind !== 'field') {
      // полоса у плиты стоит в её полях (12 px) — на фоне страницы; полоса над подвалом продолжает последний блок
      const nb = kind === 'down' ? box.previousElementSibling : box.nextElementSibling;
      light = box.classList.contains('glyph-band--inset') ? getComputedStyle(document.body).backgroundColor : (nb ? bgOf(nb) : light);
      box.style.background = light;
    }
    const setup = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = box.clientWidth; H = box.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      cw = Math.ceil(ctx.measureText('M').width + 1.5); ch = 16;
      cols = Math.ceil(W / cw) + 1; rows = Math.ceil(H / ch);
      grid = [];
      for (let r = 0; r < rows; r++) {
        const txt = line(cols + 20), off = Math.floor(Math.random() * 10);
        for (let c = 0; c < cols; c++) grid.push({ base: txt[c + off], ch: txt[c + off], r: Math.random(), ph: Math.random() * 6.28, until: 0 });
      }
    };
    const draw = (now) => {
      const t = now / 1000;
      const rect = canvas.getBoundingClientRect();
      const mx = mouse.x - rect.left, my = mouse.y - rect.top;
      ctx.clearRect(0, 0, W, H);
      for (let r = 0; r < rows; r++) {
        // y — доля пути от светлого края к тёмному
        const yy = (r + .5) / rows, y = kind === 'up' ? 1 - yy : yy;
        for (let c = 0; c < cols; c++) {
          const g = grid[r * cols + c];
          const x = c * cw, py = r * ch;
          const dx = x + cw / 2 - mx, dy = py + ch / 2 - my;
          const k = Math.exp(-(dx * dx + dy * dy) / (kind === 'field' ? 15000 : 11000));
          // перебор знаков: редко сам по себе, часто у курсора
          if (!still) {
            if (now > g.until && Math.random() < .0015 + k * .12) { g.ch = RAND[Math.floor(Math.random() * RAND.length)]; g.until = now + 120 + Math.random() * 500; }
            else if (now > g.until && g.ch !== g.base) g.ch = g.base;
          }
          const flick = .16 * Math.sin(t * .9 + g.ph);
          // плашки — горизонтальные отрезки: шум вдоль строки, медленно плывёт
          const run = vnoise(c / 5 + t * (r % 2 ? .25 : -.2), r * 17.3);
          let pText, pInv;
          if (kind === 'field') {
            const xf = c / cols;
            pText = .012 + .05 * smooth(.35, 1, xf) * vnoise(c / 14 + t * .08, r * 7.1) + .75 * k;
            pInv = .62 * k;
          } else {
            pText = .05 + .7 * smooth(0, .75, y) + .6 * k;
            pInv = smooth(.3, 1.02, y) * 1.05 + .45 * k - .1;
          }
          const inv = run < pInv && (kind !== 'field' || g.r < .8);
          const solid = kind !== 'field' && y > .93;
          if (inv && kind === 'field') {
            // на первом экране плашки светлые: под ними заголовок и текст, тёмный блок съел бы буквы
            ctx.fillStyle = 'rgba(14,15,21,.07)'; ctx.fillRect(x, py, cw + .5, ch + .5);
            if (g.r < pText) { ctx.fillStyle = 'rgba(14,15,21,.7)'; ctx.fillText(g.ch, x + cw / 2, py + ch / 2 + .5); }
          } else if (inv || solid) {
            ctx.fillStyle = DARK; ctx.fillRect(x, py, cw + .5, ch + .5);
            const deep = kind === 'field' ? 0 : smooth(.6, 1, y);
            const a = g.r < pText ? (deep > .5 ? .22 + .12 * (1 - deep) : .92) : 0;
            if (a > 0) { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillText(g.ch, x + cw / 2, py + ch / 2 + .5); }
          } else if (g.r + flick < pText) {
            const a = kind === 'field' ? .3 + .45 * k : .42;
            ctx.fillStyle = `rgba(14,15,21,${a})`; ctx.fillText(g.ch, x + cw / 2, py + ch / 2 + .5);
          }
        }
      }
    };
    setup();
    new ResizeObserver(() => { if (box.clientWidth !== W || box.clientHeight !== H) { setup(); draw(performance.now()); } }).observe(box);
    if (still) { draw(0); return; }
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

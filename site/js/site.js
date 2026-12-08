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

// Первый экран главной: «магический шар» [data-hero3d] — стеклянная сфера с жидким кристаллом внутри (имя Nematic —
// нематическая фаза жидкого кристалла). Шейдер: стекло считается точно (пересечение луча со сферой), преломляет
// взгляд внутрь, отражает студийные софтбоксы и переливается радужной плёнкой у края, как мыльный пузырь. Внутри —
// объём: светящиеся ленты кристалла, закрученные спиралью по оси шара (холестерик), вихрятся шумом и текут, в цветах
// бренда, с мерцающими искрами и тёплым ядром. Курсор закручивает жидкость в своём месте, перетаскивание вращает
// шар с инерцией, щелчок пускает из центра волну света. Рисуется, только пока виден; при «уменьшить движение» —
// один кадр и отклик только на руку. Без WebGL остаётся свечение под шаром.
(() => {
  const box = document.querySelector('[data-hero3d]');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { canvas.remove(); return; }
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 uRes;uniform float uT;uniform mat3 uR;uniform vec2 uM;uniform float uMs;uniform float uW;
const float F=2.45,CAM=3.6,RAD=1.;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 grad(float u){u=fract(u);
  vec3 c0=vec3(.22,.26,1.),c1=vec3(.62,.22,1.),c2=vec3(1.,.2,.55),c3=vec3(1.,.42,.22),c4=vec3(1.,.72,.2);
  vec3 c=mix(c0,c1,smoothstep(0.,.2,u));c=mix(c,c2,smoothstep(.2,.42,u));c=mix(c,c3,smoothstep(.42,.6,u));
  c=mix(c,c4,smoothstep(.6,.75,u));return mix(c,c0,smoothstep(.82,1.,u));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// объём жидкого кристалла: p — точка в мире внутри шара
vec3 vol(vec3 pw){
  vec3 p=uR*pw;float r=length(p);
  vec2 sp=pw.xy*F/(CAM-pw.z);float hv=uMs*exp(-dot(sp-uM,sp-uM)*5.);
  float wave=uW<2.?exp(-pow((r-uW*.9)*6.,2.))*(1.-uW*.5):0.;
  p.xz*=rot(p.y*2.4+uT*.3+hv*2.2);
  vec3 q=p*1.7+vec3(0.,uT*.12,0.);
  q+=(vec3(noise(q*1.2+uT*.15),noise(q*1.2+9.1-uT*.1),noise(q*1.2+17.3))-.5)*(1.1+hv*1.5+wave*2.);
  float n=noise(q*1.9)*.65+noise(q*4.)*.35;
  float sheet=exp(-abs(n-.5)*(38.-hv*14.));
  float fall=smoothstep(1.,.6,r);
  vec3 c=grad(atan(p.z,p.x)*.159+p.y*.35+n*.5+uT*.04)*sheet*fall*1.6;
  c+=vec3(1.,.7,.5)*exp(-r*r*14.)*.25;
  vec3 g=q*6.;vec3 id=floor(g);float h=hash(id);
  float sp2=pow(max(0.,1.-length(fract(g)-.5)*3.),10.)*step(.9,h)*(.5+.5*sin(uT*2.5+h*60.));
  c+=vec3(1.)*sp2*fall*2.2;
  c+=grad(r+uT*.1)*wave*1.6;
  c*=1.+hv*.8;
  return c;}
float sbox(vec3 d,vec3 c,vec2 s){c=normalize(c);vec3 t1=normalize(cross(c,vec3(0.,1.,.001)));vec3 t2=cross(t1,c);float z=dot(d,c);if(z<=0.)return 0.;
  vec2 q=abs(vec2(dot(d,t1),dot(d,t2))/z);return smoothstep(s.x,s.x*.6,q.x)*smoothstep(s.y,s.y*.6,q.y);}
vec3 env(vec3 d){vec3 c=vec3(.01,.01,.025);
  c+=vec3(1.)*3.*pow(max(dot(d,normalize(vec3(-.5,.6,.65))),0.),90.);
  c+=vec3(1.)*.5*pow(max(dot(d,normalize(vec3(-.5,.6,.65))),0.),12.);
  c+=vec3(1.,.6,.5)*1.4*sbox(d,vec3(1.,.1,-.1),vec2(.05,.8));
  c+=vec3(.5,.5,1.)*.7*sbox(d,vec3(-.9,-.3,.2),vec2(.04,.7));
  return c;}
vec3 film(float c){return .5+.5*cos(6.2831*(vec3(0.,.33,.67)+c*1.6+uT*.03));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
  vec3 ro=vec3(0.,0.,CAM),rd=normalize(vec3(uv,-F));
  float b=dot(ro,rd),c=dot(ro,ro)-RAD*RAD,h=b*b-c;
  // мягкий край: насколько луч проходит внутри круга шара (в пикселях)
  float dist=length(cross(ro,rd));float px=2./min(uRes.x,uRes.y)*CAM/F;
  float cov=clamp((RAD-dist)/px+.5,0.,1.);
  float hk=exp(-max(dist-RAD,0.)*9.)*.2;vec3 halo=grad(.15+uv.x*.25+uT*.02)*hk;
  if(h<0.||cov<=0.){gl_FragColor=vec4(halo,hk);return;}
  h=sqrt(max(h,0.));float t0=-b-h;
  vec3 p=ro+rd*t0,n=normalize(p),v=-rd;
  float nv=max(dot(n,v),0.),fr=.03+.97*pow(1.-nv,5.);
  vec3 rr=refract(rd,n,1./1.22);
  float tb=dot(p,rr),tl=-2.*tb;
  vec3 acc=vec3(0.);const int N=36;float dt=tl/float(N);
  float jt=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453+uT*.618);
  for(int i=0;i<N;i++){vec3 q=p+rr*(float(i)+jt)*dt;acc+=vol(q)*dt;}
  acc*=.62;
  vec3 pe=p+rr*tl,ne=-normalize(pe);
  vec3 col=acc*(1.-fr);
  col+=env(reflect(rd,n))*mix(fr,1.,.12)*mix(vec3(1.),film(nv),.45)*1.4;
  col+=film(nv*1.3+.2)*pow(1.-nv,5.)*.35;
  float flash=uW<2.?exp(-uW*3.)*.6:0.;col+=grad(.3+uT*.05)*pow(1.-nv,2.)*flash;
  col=pow(aces(col),vec3(1./2.2));
  float a=clamp(.7+fr+dot(col,vec3(.33))*.6,0.,1.);
  gl_FragColor=vec4(col*cov+halo*(1.-cov),a*cov+(1.-cov)*hk);}`;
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
  const uRes = U('uRes'), uT = U('uT'), uR = U('uR'), uM = U('uM'), uMs = U('uMs'), uW = U('uW');

  // объём тяжёлый: чёткость не выше 1×, а если кадры тормозят — разрешение снижается само (туманности это не видно)
  let scale = 1, slow = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1) * scale;
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // рука: курсор над шаром закручивает жидкость, перетаскивание вращает, щелчок — волна света из центра
  const m = { x: 0, y: 0, s: 0, in: false };
  let yaw = 0, pitch = 0, vx = 0, vy = 0, down = false, moved = 0, lx = 0, ly = 0, waveAt = -1e9, wake = () => {};
  const toUv = (e) => {
    const r = canvas.getBoundingClientRect(), k = Math.min(r.width, r.height);
    return [(e.clientX - r.left - r.width / 2) * 2 / k, -(e.clientY - r.top - r.height / 2) * 2 / k];
  };
  canvas.addEventListener('pointermove', (e) => {
    [m.x, m.y] = toUv(e); m.in = true; wake();
    if (!down) return;
    const r = canvas.getBoundingClientRect(), dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    const k = 4 / Math.max(r.width, 1); yaw += dx * k; pitch += dy * k; vx = dx * k; vy = dy * k;
  });
  canvas.addEventListener('pointerleave', () => { m.in = false; });
  canvas.addEventListener('pointerdown', (e) => {
    down = true; moved = 0; lx = e.clientX; ly = e.clientY; vx = vy = 0; [m.x, m.y] = toUv(e); m.in = true;
    canvas.setPointerCapture(e.pointerId); box.classList.add('is-drag', 'is-used'); wake();
  });
  const up = (e) => {
    if (!down) return;
    down = false; box.classList.remove('is-drag');
    if (e.type === 'pointerup' && moved < 6) waveAt = performance.now();
    if (e.pointerType !== 'mouse') m.in = false;
    wake();
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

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
  }).observe(box);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  new ResizeObserver(() => draw(performance.now())).observe(canvas);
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

/* Живое существо первого экрана. Грузится только на странице с ним (lib.SCRIPTS). */
// Первый экран страницы «ИИ в продуктах» (возвращён владельцем 09.12.2026): живое существо [data-hero3d] из жидкого
// кристалла (имя Nematic — нематическая фаза жидкого кристалла). Был «магический шар»; волны внутри остались, а форма
// теперь живая (просьба владельца 22.12.2026): тело — пять капель, слитых в одно целое, они плавают, вытягиваются и
// втягиваются, тело дышит. Движение капель считает скрипт, шейдер получает их готовыми (uB: центр и радиус), находит
// поверхность шагами по полю расстояний и копит объём за ней: светящиеся ленты в цветах бренда, которые
// тянутся вслед за формой, искры и тёплое ядро. Тело тянется к курсору, перетаскивание вращает его с инерцией, от щелчка
// оно сжимается и пружинит, а из центра идёт волна света. Рисуется, только пока видно; при «уменьшить движение» —
// один кадр и отклик только на руку. Без WebGL остаётся свечение под ним.
const hero3d = () => {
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
  // Шейдер собирается в видеодрайвере сотни миллисекунд. Спросить о готовности раньше времени — значит ждать его с
  // застывшей страницей, поэтому сначала узнаём у расширения, готов ли он; нет расширения — ждём как раньше
  const lazy = gl.getExtension('KHR_parallel_shader_compile');
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  });
  gl.linkProgram(prog);
  const whenReady = () => {
    if (lazy && !gl.isContextLost() && !gl.getProgramParameter(prog, lazy.COMPLETION_STATUS_KHR)) return setTimeout(whenReady, 30);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) return start();
    console.warn('hero3d', gl.getProgramInfoLog(prog), ...gl.getAttachedShaders(prog).map(s => gl.getShaderInfoLog(s))); canvas.remove();
  };
  const start = () => {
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
    canvas.classList.add('is-ready');
  };
  whenReady();
};
// Существо — украшение: сначала текст, картинки и отклик на касания, потом оно (появляется плавно, .is-ready)
const hero3dLater = () => window.requestIdleCallback ? requestIdleCallback(hero3d, { timeout: 800 }) : setTimeout(hero3d, 100);
if (document.readyState === 'complete') hero3dLater(); else addEventListener('load', hero3dLater);

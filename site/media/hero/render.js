// Рисует молекулы первого экрана в картинки: node render.js <jobs.json> <tokens.css>. Запускает site/src/hero_art.py.
// Вид молекулы задан здесь и только здесь: вдоль капсулы — кусок фирменного градиента (h — какой, 0…100),
// поперёк — блик сверху и тень снизу, вокруг — свечение; b — размытие «вне фокуса». Картинка вдвое крупнее показа.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [jobsFile, tokens] = process.argv.slice(2);
  const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2 });
  await p.setContent(`<!DOCTYPE html><style>${fs.readFileSync(tokens, 'utf8')}
    html, body { margin: 0; background: transparent; }
    #box { position: absolute; left: 0; top: 0; display: grid; place-items: center; }
    #mol { border-radius: 999px;
      background:
        radial-gradient(60% 46% at 30% 8%, rgba(255, 255, 255, .78), rgba(255, 255, 255, 0) 70%),
        linear-gradient(180deg, rgba(255, 255, 255, .34) 0%, rgba(255, 255, 255, 0) 34%, rgba(14, 15, 21, 0) 56%, rgba(14, 15, 21, .5) 100%),
        var(--grad-ai) var(--h) 50% / 240% 100%;
      box-shadow: inset 0 calc(var(--w) * .012) calc(var(--w) * .02) rgba(255, 255, 255, .6), inset 0 calc(var(--w) * -.03) calc(var(--w) * .05) color-mix(in srgb, var(--ink-900) 46%, transparent),
        0 0 calc(var(--w) * .34) color-mix(in srgb, var(--berry-500) 42%, transparent), 0 calc(var(--w) * .1) calc(var(--w) * .22) color-mix(in srgb, var(--violet-500) 38%, transparent); }
  </style><div id="box"><div id="mol"></div></div>`);
  for (const j of jobs) {
    const W = j.w + 2 * j.pad, H = Math.round(j.w * .25) + 2 * j.pad;
    await p.setViewportSize({ width: W, height: H });
    await p.evaluate(({ j, W, H }) => {
      const box = document.getElementById('box'), mol = document.getElementById('mol');
      box.style.cssText = `width:${W}px;height:${H}px`;
      mol.style.cssText = `--w:${j.w}px;--h:${j.h}%;width:${j.w}px;height:${Math.round(j.w * .25)}px;filter:blur(${j.b}px)`;
    }, { j, W, H });
    await p.screenshot({ path: j.out, omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
  }
  await b.close();
})();

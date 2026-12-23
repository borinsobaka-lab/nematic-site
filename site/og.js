// Карточки для соцсетей 1200×630 по заголовкам страниц: node site/og.js (нужен playwright). Результат — site/media/og/*.jpg.
// Запускать руками после смены H1 или новой страницы; картинки лежат в репозитории, публикация их не рисует.
const { execSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), out = path.join(__dirname, 'media/og');
const TINT = { events: '#6a4bff,#2f8bff', learning: '#12b5a5,#2f8bff', studio: '#ff7a45,#e0489a', development: '#2f8bff,#12b5a5' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
  execSync(`python3 site/build.py --dist ${dir}/d`, { cwd: root });
  const b64 = f => fs.readFileSync(path.join(root, f)).toString('base64');
  const font = b64('design-system/fonts/inter.woff2'), logo = b64('design-system/brand/logo/logo-horizontal-inverse.svg');
  const pages = JSON.parse(execSync(`python3 -c "import sys,json;sys.path.insert(0,'site/src');import seo;print(json.dumps(seo.PAGES))"`, { cwd: root }));
  const b = await chromium.launch();
  const jobs = ['', 'en/'].flatMap(lang => Object.entries(pages).filter(([f]) => f !== 'policy.html').map(p => [lang, ...p]));
  fs.mkdirSync(path.join(out, 'en/journal'), { recursive: true }); fs.mkdirSync(path.join(out, 'journal'), { recursive: true });
  const only = process.argv[2];      // node site/og.js journal — только карточки, чьё имя начинается так
  await Promise.all(jobs.filter(j => !only || j[2][3].startsWith(only)).map(async ([lang, f, [url, , , og]]) => {
    const html = fs.readFileSync(path.join(dir, 'd', lang, url, 'index.html'), 'utf8');
    const strip = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const h1 = f === 'index.html' ? (lang ? 'AI-powered services for events, learning and business' : 'ИИ-сервисы для мероприятий, обучения и бизнеса')
      : f === 'contacts.html' ? (lang ? 'Tell us about your project' : 'Расскажите о вашей задаче') : strip(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]);
    const [a, c] = (TINT[og.split('-')[0]] || '#6a4bff,#e0489a').split(',');
    // У статьи журнала фон — её обложка, затемнённая слева под текст
    const cover = og.startsWith('journal/') ? `linear-gradient(90deg,#0e0f15 30%,rgba(14,15,21,.72) 62%,rgba(14,15,21,.2)),url(data:image/webp;base64,${b64(`site/media/${og}/cover.webp`)}) right/auto 125% no-repeat,#0e0f15` : '';
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.setContent(`<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font});font-weight:400 900}
      body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between;color:#fff;font-family:I;
      background:radial-gradient(700px 520px at 100% 100%,${a}cc,transparent),radial-gradient(520px 420px at 62% 118%,${c}aa,transparent),#0e0f15}
      ${cover && `body{background:${cover}}`}
      h1{margin:0;font-size:${cover ? 54 : h1.length > 52 ? 66 : 78}px;line-height:1.1;font-weight:700;letter-spacing:-.025em;max-width:${cover ? 760 : 980}px;text-wrap:balance}</style>
      <img src="data:image/svg+xml;base64,${logo}" style="height:52px;width:max-content"><h1>${h1}</h1><div style="font-size:30px;opacity:.8">nematic.ru</div>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, lang, og + '.jpg'), type: 'jpeg', quality: 86 });
  }));
  await b.close(); fs.rmSync(dir, { recursive: true });
})();

#!/usr/bin/env python3
"""Проверка собранной папки сайта: python3 site/check.py DIR. Падает — публиковать нельзя.

Поисковая разметка ломается молча: страница открывается как обычно, а позиции теряются неделями. Поэтому адреса,
заголовки, ссылки, якоря, микроразметка и заглушки сверяются на каждой сборке.
"""
import json, re, sys
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent / 'src'))
import seo  # noqa: E402

D = Path(sys.argv[1]).resolve()
errs = []


def bad(where, what):
    errs.append(f'{where}: {what}')


def file_of(path):
    return D / path.strip('/') / 'index.html' if path.endswith('/') else D / path.lstrip('/')


html = {p: file_of(p).read_text() for p in seo.all_paths()}
NOT_FOUND = ('/404.html', '/en/404.html')
html |= {p: file_of(p).read_text() for p in NOT_FOUND}
ids = {p: set(re.findall(r'\bid="([^"]+)"', h)) for p, h in html.items()}
ids['/icons.svg'] = set(re.findall(r'\bid="([^"]+)"', (D / 'icons.svg').read_text()))
titles, descs = {}, {}

for path, h in html.items():
    for word in ('Это макет', 'Уточняется', 'href="#"', 'shot--empty', 'screen--empty', 'fonts.googleapis'):
        if word in h:
            bad(path, f'осталась заглушка «{word}»')
    if h.count('<h1') != 1:
        bad(path, f'заголовков H1: {h.count("<h1")}')
    if m := [i for i in re.findall(r'<img\b[^>]*>', h) if 'alt=' not in i]:
        bad(path, f'картинка без alt: {m[0][:120]}')
    if m := [i for i in re.findall(r'<img\b[^>]*>', h) if ' width=' not in i or ' height=' not in i]:
        bad(path, f'картинка без размеров: {m[0][:120]}')
    if h.index('<h1') > 160_000:
        bad(path, 'перед заголовком H1 больше 160 тыс. знаков — спрайт или меню разрослись')
    # ссылки, файлы и якоря
    own = set(re.findall(r'<symbol id="([^"]+)"', h))
    if m := [u for u in re.findall(r'<use\b[^>]*href="#([^"]+)"', h) if u not in own]:
        bad(path, f'иконки нет в странице: {m[0]}')
    srcset = [c.split()[0] for s in re.findall(r'\bsrcset="([^"]+)"', h) for c in s.split(', ')]
    for ref in re.findall(r'\b(?:href|src)="([^"]+)"', h) + srcset:
        if ref.startswith(('http', 'mailto:', 'tel:', 'data:')) or re.match(r'#(i-|logo|p-|sec-)', ref):
            continue
        u = urlsplit(ref)
        target = u.path or path
        if not target.startswith('/'):
            bad(path, f'адрес не от корня: {ref}'); continue
        if not file_of(target).is_file():
            bad(path, f'битая ссылка: {ref}')
        elif u.fragment and target in ids and u.fragment not in ids[target]:
            bad(path, f'нет якоря: {ref}')
        elif re.fullmatch(r'/[a-z0-9-]+\.html', target) and target not in NOT_FOUND:
            bad(path, f'ссылка на прежний адрес: {ref}')
    en = path.startswith('/en/')
    if f'<html lang="{"en" if en else "ru"}"' not in h:
        bad(path, 'не тот язык в <html lang>')
    if en:   # из английской версии уводят на русскую только переключатель языка и ссылки для поисковиков
        for ref in re.findall(r'<a\b[^>]*\bhref="(/[^"]*)"', re.sub(r'(?s)<div class="lang".*?</div></div>', '', h)):
            if not ref.startswith('/en/'):
                bad(path, f'ссылка на русскую версию: {ref}')
    if path in NOT_FOUND:
        if 'noindex' not in h:
            bad(path, 'не закрыта от поиска')
        continue
    if 'noindex' in h:
        bad(path, 'закрыта от поиска')
    for pat, name in ((f'<link rel="canonical" href="{seo.SITE_URL}{path}">', 'canonical'),
                      (f'<link rel="alternate" hreflang="x-default" href="{seo.SITE_URL}{path.removeprefix("/en") or "/"}">', 'hreflang'),
                      (f'<meta property="og:url" content="{seo.SITE_URL}{path}">', 'og:url')):
        if h.count(pat) != 1:
            bad(path, f'неверный {name}')
    for pat, store, name in ((r'<title>(.*?)</title>', titles, 'title'), (r'<meta name="description" content="(.*?)"', descs, 'description')):
        v = re.search(pat, h)[1]
        if v in store:
            bad(path, f'{name} повторяет {store[v]}')
        store[v] = path
    og = re.search(r'property="og:image" content="' + re.escape(seo.SITE_URL) + r'([^"]+)"', h)
    if not og or not file_of(og[1]).is_file():
        bad(path, 'нет картинки для соцсетей')
    g = json.loads(re.search(r'(?s)<script type="application/ld\+json">(.*?)</script>', h)[1])['@graph']
    known, refs = {n['@id'] for n in g}, set(re.findall(r'\{"@id": "([^"]+)"\}', json.dumps(g)))
    if refs - known:
        bad(path, f'микроразметка ссылается в пустоту: {refs - known}')
    faq = [n for n in g if n['@type'] == 'FAQPage']
    if ('id="faq"' in h) != bool(faq) or (faq and len(faq[0]['mainEntity']) < 3):
        bad(path, 'вопросы страницы не попали в микроразметку')
    for form in re.findall(r'<form class="(?:form-card|footer__sub) ym-hide-content"[^>]*>', h):
        if f'data-endpoint="{seo.LEAD_ENDPOINT}"' not in form:
            bad(path, 'форма никуда не отправляет')

for path, h in html.items():
    if f'data-metrika="{seo.METRIKA_ID}"' not in h or len(re.findall(r'<form class="(?:form-card|footer__sub)(?! ym-hide-content)', h)) or re.search(r'<textarea class="(?!ym-disable-keys)', h):
        bad(path, 'нет счётчика Метрики или форма открыта Вебвизору')
    if seo.METRIKA_ID and ('data-cookie-settings' not in h or 'cookies' not in ids['/en/policy/' if path.startswith('/en/') else '/policy/']):
        bad(path, 'счётчик есть, а настроек cookie или раздела о них в политике нет')

robots = (D / 'robots.txt').read_text()
if 'Disallow: /' in robots or f'Sitemap: {seo.SITE_URL}/sitemap.xml' not in robots:
    bad('robots.txt', 'закрыт сайт или нет карты сайта')
if set(re.findall(r'<loc>(.*?)</loc>', (D / 'sitemap.xml').read_text())) != {seo.SITE_URL + p for p in seo.all_paths()}:
    bad('sitemap.xml', 'список страниц разошёлся')
for fn in seo.PAGES:
    if fn != 'index.html' and not fn.startswith('journal') and f'url={seo.url(fn)}"' not in (D / fn).read_text():
        bad(fn, 'прежний адрес не ведёт на новый')

print('\n'.join(errs) or f'проверено страниц: {len(html)}, ошибок нет')
sys.exit(bool(errs))

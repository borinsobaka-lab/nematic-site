#!/usr/bin/env python3
"""Сборка сайта Nematic из site/src в готовые HTML-страницы.

    python3 site/build.py                # страницы в site/ (стили дизайн-системы — ../design-system/), для просмотра рядом
    python3 site/build.py --dist DIR     # самодостаточная папка для публикации: адреса /events/app/, robots.txt, карта сайта

Содержимое правится в site/src/data.py (направления, продукты, роли) и site/src/pages.py (страницы),
адреса, заголовки для поиска и контакты — в site/src/seo.py, шапка, меню и футер — в site/src/lib.py,
свои стили — site/css/site.css (только токены). Готовую папку проверяет site/check.py.
Английская версия (/en/…) собирается из тех же страниц по словарю site/src/en.json — см. site/src/i18n.py.
"""
import os, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'src'))
import assets, i18n, lib, pages, seo  # noqa: E402


def build(out, ds):
    out.mkdir(parents=True, exist_ok=True)
    all_pages = pages.all_pages()
    for fn, main, cur in all_pages:
        ru = lib.page(fn, main, cur, ds)
        (out / fn).write_text(ru.replace('href="@ru"', f'href="{fn}"').replace('href="@en"', f'href="en/{fn}"'))
        en = lib.page(fn, main, cur, '../' + ds, 'en').replace('href="@ru"', f'href="../{fn}"').replace('href="@en"', f'href="{fn}"')
        (out / 'en').mkdir(exist_ok=True)      # в репозиторий не кладём: только посмотреть рядом
        (out / 'en' / fn).write_text(seo.rebase(en, '../'))
    return len(all_pages)


CSS_FILES = (lib.DS_DIR / 'css' / 'tokens.css', lib.DS_DIR / 'css' / 'components.css', HERE / 'css' / 'site.css')
CSS_LINKS = re.compile(r'(?:<link rel="stylesheet" href="[^"]+">\n?){3}')


def versioned(html, dist):
    """Метка содержимого в адресах стилей и скриптов (all.css?v=…): GitHub Pages разрешает хранить их 10 минут,
    и без метки сразу после публикации новая страница открывалась со старыми стилями из кэша браузера."""
    return re.sub(r'(<(?:link rel="stylesheet" href|script src)=")(/[^"?]+\.(?:css|js))"',
                  lambda m: f'{m[1]}{m[2]}?v={assets.digest((dist / m[2].lstrip("/")).read_text())}"', html)


def copy_files(dist):
    for sub in ('css', 'js', 'media'):
        shutil.copytree(HERE / sub, dist / sub)
    ds = dist / 'design-system'
    for sub in ('css', 'js', 'fonts'):       # css — для страниц прошлой публикации, ещё лежащих в кэше: новые берут all.css
        shutil.copytree(lib.DS_DIR / sub, ds / sub)
    for sub in ('favicon', 'og', 'logo'):
        shutil.copytree(lib.DS_DIR / 'brand' / sub, ds / 'brand' / sub)
    shutil.copy(lib.DS_DIR / 'brand' / 'favicon' / 'favicon.ico', dist / 'favicon.ico')
    for f in (*(dist / 'css').glob('*.css'), *(ds / 'css').glob('*.css')):
        f.write_text(assets.minify_css(f.read_text()))
    for f in (*(dist / 'js').glob('*.js'), *(ds / 'js').glob('*.js')):
        f.write_text(assets.strip_js(f.read_text()))


def build_dist(dist):
    copy_files(dist)
    all_pages = pages.all_pages()
    out = {}
    for fn, main, cur in all_pages + [pages.not_found()]:
        for lang, prefix in seo.LANGS.items():
            target = dist / prefix.strip('/') / fn if fn == '404.html' else dist / seo.url(fn, lang).strip('/') / 'index.html'
            out[target] = seo.publish(lib.page(fn, main, cur, '/design-system/', lang), fn, lang)
        if fn not in ('404.html', 'index.html') and not fn.startswith('journal'):   # у журнала прежних адресов не было
            (dist / fn).write_text(seo.stub(fn))   # прежний адрес ведёт на новый
    out, icons = assets.share_icons(out)
    (dist / assets.ICONS.lstrip('/')).write_text(icons)
    # Три таблицы стилей — одним файлом и без правил для компонентов, которых на сайте нет
    # Свой файл на каждую страницу и пару «общий + страница» пробовали 23.12.2026: первый экран быстрее не стал (с двумя
    # файлами главная появлялась на 0,3 с позже), а при переходах стили качались бы заново
    js = ''.join(f.read_text() for f in (*(HERE / 'js').glob('*.js'), *(lib.DS_DIR / 'js').glob('*.js')))
    css = ''.join(f.read_text().replace('url("../fonts/', 'url("/design-system/fonts/') + '\n' for f in CSS_FILES)
    (dist / 'css' / 'all.css').write_text(assets.purge_css(assets.minify_css(css), assets.usage(''.join(out.values()), js)))
    for target, html in out.items():
        html, n = CSS_LINKS.subn('<link rel="stylesheet" href="/css/all.css">\n', html)
        if n != 1:
            raise SystemExit(f'{target}: не нашлось трёх таблиц стилей подряд')
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(versioned(html, dist))
    for fn, (old, target, anchor) in seo.REMOVED.items():
        (dist / fn).write_text(seo.removed_stub(target, anchor))
        for lang, prefix in seo.LANGS.items():
            page = dist / prefix.strip('/') / old.strip('/') / 'index.html'
            page.parent.mkdir(parents=True, exist_ok=True)
            page.write_text(seo.removed_stub(target, anchor, lang))
    (dist / 'robots.txt').write_text(seo.ROBOTS)
    (dist / 'sitemap.xml').write_text(seo.sitemap())
    (dist / 'site.webmanifest').write_text(seo.MANIFEST)
    (dist / f'{seo.INDEXNOW_KEY}.txt').write_text(seo.INDEXNOW_KEY)
    return len(all_pages)


def report_missing():
    """Русский текст поменяли, а перевод — нет: на английской странице остался русский кусок. Публикацию не держим,
    но говорим об этом громко — в журнале GitHub Actions это жёлтые предупреждения."""
    mark = '::warning title=Нет перевода::' if os.environ.get('GITHUB_ACTIONS') else 'НЕТ ПЕРЕВОДА '
    for key, where in i18n.missing.items():
        print(f'{mark}{where}: {key}')
    if lib.no_small:
        warn = '::warning title=Нет уменьшенных картинок::' if os.environ.get('GITHUB_ACTIONS') else 'НЕТ УМЕНЬШЕННЫХ КАРТИНОК '
        print(f'{warn}запустите python3 site/images.py: {", ".join(sorted(lib.no_small))}')
    if i18n.missing:
        print(f'без перевода: {len(i18n.missing)} — добавьте эти куски в site/src/en.json')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--dist':
        dist = Path(sys.argv[2]).resolve()
        if dist.exists():
            shutil.rmtree(dist)
        dist.mkdir(parents=True)
        n = build_dist(dist)
        print(f'страниц: {n} → {dist}')
    else:
        n = build(HERE, '../design-system/')
        print(f'страниц: {n} → {HERE}')
    report_missing()

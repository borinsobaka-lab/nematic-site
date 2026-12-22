#!/usr/bin/env python3
"""Сборка сайта Nematic из site/src в готовые HTML-страницы.

    python3 site/build.py                # страницы в site/ (стили дизайн-системы — ../design-system/), для просмотра рядом
    python3 site/build.py --dist DIR     # самодостаточная папка для публикации: адреса /events/app/, robots.txt, карта сайта

Содержимое правится в site/src/data.py (направления, продукты, роли) и site/src/pages.py (страницы),
адреса, заголовки для поиска и контакты — в site/src/seo.py, шапка, меню и футер — в site/src/lib.py,
свои стили — site/css/site.css (только токены). Готовую папку проверяет site/check.py.
"""
import hashlib, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'src'))
import lib, pages, seo  # noqa: E402


def build(out, ds):
    out.mkdir(parents=True, exist_ok=True)
    all_pages = pages.all_pages()
    for fn, main, cur in all_pages:
        (out / fn).write_text(lib.page(fn, main, cur, ds))
    return len(all_pages)


def versioned(html):
    """Метка содержимого в адресах стилей и скриптов (site.css?v=…): GitHub Pages разрешает хранить их 10 минут,
    и без метки сразу после публикации новая страница открывалась со старыми стилями из кэша браузера."""
    def mark(m):
        path = m[2]
        src = lib.DS_DIR / path.removeprefix('/design-system/') if path.startswith('/design-system/') else HERE / path.lstrip('/')
        return f'{m[1]}{path}?v={hashlib.sha256(src.read_bytes()).hexdigest()[:10]}"'
    return re.sub(r'(<(?:link rel="stylesheet" href|script src)=")(/[^"?]+\.(?:css|js))"', mark, html)


def build_dist(dist):
    all_pages = pages.all_pages()
    for fn, main, cur in all_pages + [pages.not_found()]:
        html = versioned(seo.publish(lib.page(fn, main, cur, '/design-system/')))
        target = dist / fn if fn == '404.html' else dist / seo.url(fn).strip('/') / 'index.html'
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html)
        if fn not in ('404.html', 'index.html'):
            (dist / fn).write_text(seo.stub(fn))   # прежний адрес ведёт на новый
    (dist / 'robots.txt').write_text(seo.ROBOTS)
    (dist / 'sitemap.xml').write_text(seo.sitemap())
    (dist / 'site.webmanifest').write_text(seo.MANIFEST)
    (dist / f'{seo.INDEXNOW_KEY}.txt').write_text(seo.INDEXNOW_KEY)
    return len(all_pages)


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--dist':
        dist = Path(sys.argv[2]).resolve()
        if dist.exists():
            shutil.rmtree(dist)
        dist.mkdir(parents=True)
        n = build_dist(dist)
        for sub in ('css', 'js', 'media'):
            shutil.copytree(HERE / sub, dist / sub)
        ds = dist / 'design-system'
        for sub in ('css', 'js', 'fonts'):
            shutil.copytree(lib.DS_DIR / sub, ds / sub)
        for sub in ('favicon', 'og', 'logo'):
            shutil.copytree(lib.DS_DIR / 'brand' / sub, ds / 'brand' / sub)
        shutil.copy(lib.DS_DIR / 'brand' / 'favicon' / 'favicon.ico', dist / 'favicon.ico')
        print(f'страниц: {n} → {dist}')
    else:
        n = build(HERE, '../design-system/')
        print(f'страниц: {n} → {HERE}')

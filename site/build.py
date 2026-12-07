#!/usr/bin/env python3
"""Сборка сайта Nematic из site/src в готовые HTML-страницы.

    python3 site/build.py                # страницы в site/ (стили дизайн-системы — ../design-system/)
    python3 site/build.py --dist DIR     # самодостаточная папка для публикации: страницы + design-system/

Содержимое правится в site/src/data.py (направления, продукты, роли) и site/src/pages.py (страницы),
шапка, меню и футер — в site/src/lib.py, свои стили — site/css/site.css (только токены).
"""
import shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'src'))
import lib, pages  # noqa: E402


def build(out, ds):
    out.mkdir(parents=True, exist_ok=True)
    all_pages = pages.all_pages()
    for fn, title, desc, main, cur in all_pages:
        (out / fn).write_text(lib.page(fn, title, desc, main, cur, ds))
    return len(all_pages)


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--dist':
        dist = Path(sys.argv[2]).resolve()
        if dist.exists():
            shutil.rmtree(dist)
        n = build(dist, 'design-system/')
        for sub in ('css', 'js'):
            shutil.copytree(HERE / sub, dist / sub)
        if (HERE / 'media').is_dir():
            shutil.copytree(HERE / 'media', dist / 'media')
        ds = dist / 'design-system'
        for sub in ('css', 'js'):
            shutil.copytree(lib.DS_DIR / sub, ds / sub)
        for sub in ('favicon', 'og', 'logo'):
            shutil.copytree(lib.DS_DIR / 'brand' / sub, ds / 'brand' / sub)
        print(f'страниц: {n} → {dist}')
    else:
        n = build(HERE, '../design-system/')
        print(f'страниц: {n} → {HERE}')

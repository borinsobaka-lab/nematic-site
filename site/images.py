#!/usr/bin/env python3
"""Уменьшенные варианты картинок: python3 site/images.py. Нужен Pillow, поэтому запускают руками, а готовые файлы кладут в
репозиторий: в GitHub Actions сборка обходится без него.

Скриншоты сняты с большим запасом (до 2000 px), а показаны шириной 130–710 px: телефон скачивал впятеро больше точек,
чем рисовал. Вариант берёт сам браузер (srcset, lib.img); на чётких экранах, где уменьшенного мало, — оригинал.
Заменили картинку — запустите ещё раз: устаревший вариант удалится, новый появится.
"""
import re
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'src'))
import lib, pages  # noqa: E402

OUT = HERE / 'media' / 'small'

# Какая картинка в каком месте стоит, знает сама сборка: проходим страницы и записываем
used = {}
lib._img_small = lambda src, sizes: used.setdefault(src, set()).add(sizes) or ''
pages.all_pages()
OUT.mkdir(exist_ok=True)
keep = set()
for src, places in sorted(used.items()):
    width = max((lib.SMALL_WIDTH[p] for p in places if p), default=0)
    with Image.open(HERE / src) as im:
        if not width or im.width < width * 1.2:
            continue
        name = Path(lib.small_name(src)).name
        keep.add(name)
        if (OUT / name).exists():
            continue
        im.convert('RGBA' if im.has_transparency_data else 'RGB').resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(OUT / name, quality=82, method=6)
        print(f'{src}: {(HERE / src).stat().st_size // 1024} → {(OUT / name).stat().st_size // 1024} КБ')
for f in OUT.glob('*.webp'):
    if f.name not in keep and re.search(r'\.[0-9a-f]{8}\.webp$', f.name):
        f.unlink()
        print(f'удалён устаревший {f.name}')

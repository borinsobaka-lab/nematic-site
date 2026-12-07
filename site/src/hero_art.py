#!/usr/bin/env python3
"""Картинки первого экрана главной: «непроявленные» копии скриншотов в карточках дуги.

Слева от места, где карточку «проявляет» сноп искр, она показана мозаикой — серой, тёмной, крупными клетками.
Эта копия — готовая картинка рядом со скриншотом, а не фильтр на лету: фильтр пересчитывался бы каждый кадр.

Поменяли скриншот в карточке (HERO_CARDS в pages.py) — пересоберите копии (нужен Pillow):

    python3 site/src/hero_art.py
"""
from pathlib import Path


def raw_file(src):
    """«Непроявленная» копия скриншота карточки — лежит рядом с ним."""
    return src.replace('.webp', '-raw.webp')


if __name__ == '__main__':
    from PIL import Image, ImageEnhance
    import pages
    site = Path(__file__).resolve().parents[1]
    shots = sorted({c[-1] for c in pages.HERO_CARDS if c[-1]})
    for src in shots:
        im = Image.open(site / src).convert('L')
        im = im.resize((18, 24), Image.BILINEAR).resize(im.size, Image.NEAREST)      # мозаика 18×24 клетки
        ImageEnhance.Brightness(im).enhance(.34).convert('RGB').save(site / raw_file(src), 'WEBP', quality=80, method=6)
    print(f'скриншотов: {len(shots)}')

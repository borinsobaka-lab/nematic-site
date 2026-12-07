#!/usr/bin/env python3
"""Молекулы нематика первого экрана главной: где стоят и как рисуются.

Каждая молекула — готовая картинка в site/media/hero/ (объём, блик, свечение и размытие «вне фокуса» запечены в неё),
страница только двигает картинки. Так сделано намеренно: размытие и свечение, которые браузер считает на лету,
давали 22 кадра в секунду без видеокарты, а штрихи из кода владелец счёл дешёвыми (07.12.2026).

Поменяли размер, размытие или цвет молекулы либо скриншот в карточке дуги — пересоберите картинки (нужны Node с Playwright и Pillow):

    python3 site/src/hero_art.py

Положение, прозрачность и движение на картинки не влияют — после их правки достаточно python3 site/build.py.
"""
import json, subprocess, sys, tempfile
from pathlib import Path

# Объёмные капсулы логотипа — мелкие, на дальнем плане. Крупные по бокам были и убраны: владелец сказал, что они
# отвлекают от заголовка и текста (07.12.2026) — не возвращать. Положение задано руками,
# а не случайно: середина экрана, где текст, свободна. Поля: x%, y% (левый верхний угол), длина px, размытие px,
# прозрачность, сдвиг за курсором, место в фирменном градиенте (0 — синий край, 100 — янтарный), период покачивания с,
# сдвиг фазы с, начальный поворот (при загрузке молекулы из беспорядка выстраиваются в общее направление).
HERO_MOLS_FAR = [   # дальний план: мелкие, слегка не в фокусе, под текстом и карточками
    (6, 9, 54, 1.5, .5, 8, 10, 13, 2, 70), (17, 27, 38, 2, .38, 6, 28, 16, 7, -50), (3, 47, 46, 1.5, .42, 7, 0, 12, 4, 120),
    (24, 6, 30, 2.5, .3, 5, 45, 15, 9, -95), (36, 13, 24, 2.5, .26, 4, 62, 14, 1, 40), (63, 8, 28, 2.5, .28, 4, 78, 17, 6, -30),
    (76, 22, 42, 2, .4, 6, 60, 12, 3, 85), (94, 27, 50, 1.5, .46, 8, 92, 14, 8, -110), (86, 50, 36, 2, .36, 6, 72, 16, 5, 55),
    (70, 46, 22, 3, .24, 4, 100, 13, 10, -70), (28, 44, 22, 3, .24, 4, 18, 15, 12, 100), (49, 4, 20, 3, .22, 3, 50, 18, 2, -20),
]


def mol_pad(w, b):
    """Поля картинки вокруг капсулы: место под свечение и размытие."""
    return round(w * .5 + b * 3)


def raw_file(src):
    """Серая «непроявленная» копия скриншота карточки — лежит рядом с ним."""
    return src.replace('.webp', '-raw.webp')


def mol_file(w, b, h):
    return f'media/hero/mol-{w}-{b}-{h}.webp'.replace('.5-', '_5-')


if __name__ == '__main__':
    from PIL import Image
    site = Path(__file__).resolve().parents[1]
    specs = sorted({(w, b, h) for _, _, w, b, _, _, h, *_ in HERO_MOLS_FAR})
    with tempfile.TemporaryDirectory() as tmp:
        jobs = [dict(w=w, b=b, h=h, pad=mol_pad(w, b), out=f'{tmp}/{n}.png') for n, (w, b, h) in enumerate(specs)]
        Path(tmp, 'jobs.json').write_text(json.dumps(jobs))
        subprocess.run(['node', str(site / 'media/hero/render.js'), f'{tmp}/jobs.json', str(site.parent / 'design-system/css/tokens.css')], check=True)
        for old in (site / 'media/hero').glob('mol-*.webp'):
            old.unlink()
        for (w, b, h), job in zip(specs, jobs):
            Image.open(job['out']).save(site / mol_file(w, b, h), 'WEBP', quality=82, method=6)
    print(f'молекул: {len(specs)} → {site / "media/hero"}')
    # Скриншоты карточек дуги: рядом с каждым кладётся «непроявленная» копия — серая, тёмная, слегка размытая.
    # Она готовая картинка по той же причине, что и молекулы: фильтр на лету пересчитывался бы каждый кадр.
    from PIL import ImageEnhance, ImageFilter
    import pages
    shots = sorted({c[-1] for c in pages.HERO_CARDS if c[-1]})
    for src in shots:
        im = Image.open(site / src).convert('L').filter(ImageFilter.GaussianBlur(4))
        ImageEnhance.Brightness(im).enhance(.42).convert('RGB').save(site / raw_file(src), 'WEBP', quality=70, method=6)
    print(f'скриншотов: {len(shots)}')

#!/usr/bin/env python3
"""Сборка спрайта иконок Nematic из набора Solar (solar-icons.dev, CC BY 4.0).

Набор берётся из npm-пакета @iconify-json/solar:
    npm pack @iconify-json/solar && tar xzf iconify-json-solar-*.tgz
    python3 icons/build.py package/icons.json

Что делает:
  1. Читает icons/icons.json (имя Nematic → имя Solar).
  2. Пишет icons/solar-sprite.svg: <symbol id="i-<имя>"> — Outline (неактивная),
     <symbol id="i-<имя>-a"> — Bold Duotone (активная). Для группы glyph — только Outline.
  3. Вставляет те же символы в index.html между <!-- NM-ICONS:START --> и <!-- NM-ICONS:END -->.

Чтобы добавить иконку: допишите пару в icons.json и запустите скрипт снова.
Имена Solar смотрите на solar-icons.dev (без суффикса начертания: «home», а не «home-outline»).
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
NUM = re.compile(r'-?\d*\.\d+')


def short(body):
    """Округляет координаты до 2 знаков: на сетке 24 px разница не видна, файл в ~2 раза меньше."""
    def r(m):
        v = round(float(m.group(0)), 2)
        s = ('%.2f' % v).rstrip('0').rstrip('.')
        if s in ('-0', ''):
            s = '0'
        return s
    return NUM.sub(r, body)


def main(src):
    data = json.loads(Path(src).read_text())
    icons, aliases = data['icons'], data.get('aliases', {})
    size = data.get('width', 24)

    def body(name):
        if name in icons:
            return icons[name]['body']
        if name in aliases:
            return body(aliases[name]['parent'])
        raise SystemExit('Нет иконки в Solar: ' + name)

    spec = json.loads((HERE / 'icons.json').read_text())
    out, missing = [], []
    for g in spec['groups']:
        for ours, solar in g['icons'].items():
            out.append('<symbol id="i-%s" data-g="%s" viewBox="0 0 %d %d">%s</symbol>' % (ours, g['id'], size, size, short(body(solar + '-outline'))))
            if not g.get('glyph'):
                out.append('<symbol id="i-%s-a" viewBox="0 0 %d %d">%s</symbol>' % (ours, size, size, short(body(solar + '-bold-duotone'))))
    symbols = '\n'.join(out)

    sprite = ('<svg xmlns="http://www.w3.org/2000/svg">\n'
              '<!-- Nematic icons: Solar Icon Set by 480 Design, CC BY 4.0, https://solar-icons.dev -->\n'
              + symbols + '\n</svg>\n')
    (HERE / 'solar-sprite.svg').write_text(sprite)

    page = ROOT / 'index.html'
    s = page.read_text()
    a, b = '<!-- NM-ICONS:START -->', '<!-- NM-ICONS:END -->'
    i, j = s.index(a) + len(a), s.index(b)
    s = s[:i] + '\n' + symbols + '\n' + s[j:]
    page.write_text(s)
    n = sum(len(g['icons']) for g in spec['groups'])
    print('иконок: %d, символов: %d, спрайт: %.0f КБ' % (n, len(out), len(sprite) / 1024))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])

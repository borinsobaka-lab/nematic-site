#!/usr/bin/env python3
"""Дополнительные иконки сайта из Solar (тот же формат, что design-system/icons/build.py).

    npm pack @iconify-json/solar && tar xzf iconify-json-solar-*.tgz
    python3 site/icons/build_extra.py package/icons.json
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
NUM = re.compile(r'-?\d*\.\d+')

def short(body):
    def r(m):
        s = ('%.2f' % round(float(m.group(0)), 2)).rstrip('0').rstrip('.')
        return '0' if s in ('-0', '') else s
    return NUM.sub(r, body)

def main(src):
    data = json.loads(Path(src).read_text()); icons = data['icons']; size = data.get('width', 24)
    spec = json.loads((HERE / 'icons-extra.json').read_text())
    out = []
    for ours, solar in spec['icons'].items():
        out.append('<symbol id="i-%s" viewBox="0 0 %d %d">%s</symbol>' % (ours, size, size, short(icons[solar + '-outline']['body'])))
        out.append('<symbol id="i-%s-a" viewBox="0 0 %d %d">%s</symbol>' % (ours, size, size, short(icons[solar + '-bold-duotone']['body'])))
    for ours, solar in spec.get('bold', {}).items():
        out.append('<symbol id="i-%s-b" viewBox="0 0 %d %d">%s</symbol>' % (ours, size, size, short(icons[solar + '-bold']['body'])))
    (HERE / 'extra-sprite.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg">\n<!-- Solar Icon Set by 480 Design, CC BY 4.0 -->\n' + '\n'.join(out) + '\n</svg>\n')
    print('символов:', len(out))

if __name__ == '__main__':
    main(sys.argv[1])

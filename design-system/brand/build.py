#!/usr/bin/env python3
"""Сборщик логотипа Nematic.

Знак — три «молекулы нематика»: скруглённые стержни с одним наклоном, сдвинутые
по высоте (так молекулы стоят в нематической фазе: смотрят в одну сторону, но не
выстроены рядами). Средняя длиннее крайних — знак «идёт вперёд и вверх».
Заливка — фирменный градиент --grad-ai по диагонали знака.

Название — Inter Display ExtraBold с плотным трекингом, переведённое в кривые
(в файлах нет текста и внешних шрифтов).

Запуск (из design-system/brand):
    pip install fonttools uharfbuzz cairosvg pillow
    python3 build.py [путь к InterDisplay-ExtraBold.otf]

Пишет: logo/*.svg, favicon/* (svg, ico, png), email/email-logo.png
и печатает символы #logo, #logo-full и градиент для спрайта для спрайта в index.html.
"""
import io, math, os, sys

import cairosvg
import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = sys.argv[1] if len(sys.argv) > 1 else '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'

INK = '#0E0F15'          # --ink-900
WHITE = '#FFFFFF'
GRAD = [(0, '#2C3EC8'), (.26, '#9B3FD0'), (.55, '#E63C6E'), (.74, '#FF5A4A'), (1, '#FFB020')]  # --grad-ai

# Молекулы: центр x, центр y, длина, толщина, наклон от вертикали (°). Поле высотой ~100.
RODS = [(18, 66, 62, 20, 22), (52, 50, 100, 20, 22), (86, 34, 62, 20, 22)]
TRACKING = -0.025        # трекинг названия, доля кегля
MARK_H = 128             # высота знака при высоте прописной 100
GAP = 26             # знак — название при высоте прописной 100: меньше, чем по линейке, — наклон молекул даёт пустой клин внизу


def n(v):
    s = f'{v:.2f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


# ---------- знак ----------
def rod_ends(cx, cy, length, w, ang):
    a = math.radians(ang); h = length / 2 - w / 2
    dx, dy = math.sin(a), -math.cos(a)
    return (cx - dx * h, cy - dy * h), (cx + dx * h, cy + dy * h), (-dy, dx), w / 2


def rod_path(rod, k=1, ox=0, oy=0):
    (ax, ay), (bx, by), (nx, ny), r = rod_ends(*rod)
    P = lambda x, y: f'{n(ox + x * k)} {n(oy + y * k)}'
    R = n(r * k)
    return (f'M{P(ax + nx * r, ay + ny * r)}L{P(bx + nx * r, by + ny * r)}'
            f'A{R} {R} 0 0 0 {P(bx - nx * r, by - ny * r)}'
            f'L{P(ax - nx * r, ay - ny * r)}A{R} {R} 0 0 0 {P(ax + nx * r, ay + ny * r)}Z')


def rods_bbox():
    xs, ys = [], []
    for rod in RODS:
        (ax, ay), (bx, by), _, r = rod_ends(*rod)
        xs += [ax - r, ax + r, bx - r, bx + r]; ys += [ay - r, ay + r, by - r, by + r]
    return min(xs), min(ys), max(xs), max(ys)


def mark_d(height, ox=0, oy=0):
    """Пути знака, вписанного по высоте в height, левый верхний угол в (ox, oy). Возвращает (d, ширина)."""
    x0, y0, x1, y1 = rods_bbox()
    k = height / (y1 - y0)
    d = ''.join(rod_path(r, k, ox - x0 * k, oy - y0 * k) for r in RODS)
    return d, (x1 - x0) * k


def grad(gid, x1, y1, x2, y2):
    stops = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in GRAD)
    return (f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" '
            f'x1="{n(x1)}" y1="{n(y1)}" x2="{n(x2)}" y2="{n(y2)}">{stops}</linearGradient>')


# ---------- название ----------
def wordmark(text='Nematic'):
    """Путь названия (по умолчанию «Nematic») при высоте прописной 100: базовая линия y=100, левый край глифа x=0."""
    font = TTFont(FONT)
    upm, cap = font['head'].unitsPerEm, font['OS/2'].sCapHeight
    hbf = hb.Font(hb.Face(hb.Blob.from_file_path(FONT)))
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(hbf, buf, {'kern': True, 'liga': True})
    gs, order = font.getGlyphSet(), font.getGlyphOrder()
    k = 100 / cap
    # первый проход — левый край первого глифа, чтобы путь начинался с x=0
    first = order[buf.glyph_infos[0].codepoint]
    bp = BoundsPen(gs); gs[first].draw(bp); lsb = bp.bounds[0]
    pen = SVGPathPen(gs, ntos=n)
    x, right = 0, 0
    infos = buf.glyph_infos
    for i, (inf, pos) in enumerate(zip(infos, buf.glyph_positions)):
        name = order[inf.codepoint]
        gs[name].draw(TransformPen(pen, (k, 0, 0, -k, (x + pos.x_offset - lsb) * k, 100)))
        bp = BoundsPen(gs); gs[name].draw(bp)
        if bp.bounds:
            right = max(right, (x + bp.bounds[2] - lsb) * k)
        x += pos.x_advance + (TRACKING * upm if i < len(infos) - 1 else 0)
    return pen.getCommands(), right


# ---------- сборка файлов ----------
def svg(view, body, w=None, h=None):
    size = f' width="{n(w)}" height="{n(h)}"' if w else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}"{size}>{body}</svg>\n'


def horizontal(text_fill, mark_fill, text='Nematic'):
    word, ww = wordmark(text)
    oy = 50 - MARK_H / 2
    md, mw = mark_d(MARK_H, 0, oy)
    W = mw + GAP + ww
    defs = f'<defs>{grad("nm-g", 0, oy + MARK_H, mw, oy)}</defs>' if mark_fill == 'grad' else ''
    fill = 'url(#nm-g)' if mark_fill == 'grad' else mark_fill
    body = (f'<title>{text}</title>{defs}<path fill="{fill}" d="{md}"/>'
            f'<path fill="{text_fill}" transform="translate({n(mw + GAP)} 0)" d="{word}"/>')
    # 1 единица = 0,22 px при высоте 28 px
    return svg(f'0 {n(oy)} {n(W)} {MARK_H}', body, W * 28 / MARK_H, 28), W / MARK_H


def mark(fill, size=100, pad=0, square=False, bg=None, radius=0):
    """Знак; square — в квадрате size с полями pad; bg — цвет или 'grad' (плитка в градиенте); radius — скругление плитки."""
    if square:
        inner = size - 2 * pad
        x0, y0, x1, y1 = rods_bbox()
        ratio = (x1 - x0) / (y1 - y0)
        h = inner if ratio <= 1 else inner / ratio
        _, w = mark_d(h)
        ox, oy = (size - w) / 2, (size - h) / 2
        md, w = mark_d(h, ox, oy)
        W = H = size
    else:
        md, w = mark_d(size); ox = oy = 0; h = size; W, H = w, size
    defs = grad('nm-g', ox, oy + h, ox + w, oy) if fill == 'grad' else ''
    if bg == 'grad':
        defs += grad('nm-bg', 0, H, W, 0)
    defs = f'<defs>{defs}</defs>' if defs else ''
    rx = f' rx="{n(radius)}"' if radius else ''
    back = f'<rect width="{n(W)}" height="{n(H)}"{rx} fill="{"url(#nm-bg)" if bg == "grad" else bg}"/>' if bg else ''
    f = 'url(#nm-g)' if fill == 'grad' else fill
    return svg(f'0 0 {n(W)} {n(H)}', f'{defs}{back}<path fill="{f}" d="{md}"/>', W, H)


def png(svg_text, w, h, path, bg=None):
    data = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=w, output_height=h, background_color=bg)
    img = Image.open(io.BytesIO(data))
    img = img.convert('RGB' if bg else 'RGBA')
    img.save(path, optimize=True)
    return img


def write(rel, text):
    with open(os.path.join(HERE, rel), 'w') as fh:
        fh.write(text)


def main():
    h_light, ratio = horizontal(INK, 'grad')
    write('logo/logo-horizontal.svg', h_light)
    write('logo/logo-horizontal-inverse.svg', horizontal(WHITE, 'grad')[0])
    write('logo/logo-mono.svg', horizontal('#000000', '#000000')[0])
    write('logo/logo-mark.svg', mark('grad', 28))
    write('logo/logo-mark-inverse.svg', mark(WHITE, 28))

    fav = mark('grad', 32, pad=2, square=True)
    write('favicon/favicon.svg', fav)
    icons = [png(fav, s, s, os.path.join(HERE, f'favicon/_fav{s}.png')) for s in (16, 32, 48)]
    icons[2].save(os.path.join(HERE, 'favicon/favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=icons[:2])
    for s in (16, 32, 48):
        os.remove(os.path.join(HERE, f'favicon/_fav{s}.png'))

    # Иконки приложения: тёмная плитка --ink-900, знак в градиенте
    tile = lambda size, pad: mark('grad', size, pad=pad, square=True, bg=INK)
    png(tile(180, 42), 180, 180, os.path.join(HERE, 'favicon/apple-touch-icon.png'), bg=INK)
    png(tile(192, 44), 192, 192, os.path.join(HERE, 'favicon/icon-192.png'), bg=INK)
    png(tile(512, 118), 512, 512, os.path.join(HERE, 'favicon/icon-512.png'), bg=INK)
    png(tile(512, 150), 512, 512, os.path.join(HERE, 'favicon/icon-maskable-512.png'), bg=INK)

    # Вариации — brand/variants/: название по-русски, иконки на светлом и в градиенте, фавикон в градиенте
    os.makedirs(os.path.join(HERE, 'variants'), exist_ok=True)
    write('variants/logo-horizontal-ru.svg', horizontal(INK, 'grad', 'Нематик')[0])
    write('variants/logo-horizontal-ru-inverse.svg', horizontal(WHITE, 'grad', 'Нематик')[0])
    write('variants/logo-mono-ru.svg', horizontal('#000000', '#000000', 'Нематик')[0])
    for name, fill, bg in (('light', 'grad', WHITE), ('gradient', WHITE, 'grad'), ('dark', 'grad', INK)):
        icon = mark(fill, 512, pad=118, square=True, bg=bg)
        write(f'variants/app-icon-{name}.svg', icon)
        png(icon, 512, 512, os.path.join(HERE, f'variants/app-icon-{name}.png'), bg=None if bg == 'grad' else bg)
    fav_g = mark(WHITE, 32, pad=5, square=True, bg='grad', radius=7)
    write('variants/favicon-gradient.svg', fav_g)
    icons = [png(fav_g, s, s, os.path.join(HERE, f'variants/_fav{s}.png')) for s in (16, 32, 48)]
    icons[2].save(os.path.join(HERE, 'variants/favicon-gradient.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=icons[:2])
    for s in (16, 32, 48):
        os.remove(os.path.join(HERE, f'variants/_fav{s}.png'))

    # Логотип для писем: 280 × 64 (в письме 140 × 32), белый фон, логотип высотой 40 px
    lh = 40; lw = lh * ratio
    inner = h_light.replace('<svg ', f'<svg x="0" y="{n((64 - lh) / 2)}" ', 1)
    inner = inner.replace(' width="', ' data-w="', 1).replace(' height="', ' data-h="', 1)
    inner = inner.replace('<svg ', f'<svg width="{n(lw)}" height="{lh}" ', 1)
    email = (f'<svg xmlns="http://www.w3.org/2000/svg" width="280" height="64" viewBox="0 0 280 64">'
             f'<rect width="280" height="64" fill="#fff"/>{inner}</svg>')
    png(email, 280, 64, os.path.join(HERE, 'email/email-logo.png'), bg='#ffffff')

    # Символы для спрайта index.html
    md, mw = mark_d(22)
    word, ww = wordmark()
    print(f'<symbol id="logo" viewBox="0 0 {n(mw)} 22"><path style="fill:var(--logo-fill,currentColor)" d="{md}"/></symbol>')
    oy = 50 - MARK_H / 2
    fd, fw = mark_d(MARK_H, 0, oy)
    print(f'<symbol id="logo-full" viewBox="0 {n(oy)} {n(fw + GAP + ww)} {MARK_H}"><path style="fill:var(--logo-fill,url(#nm-logo-grad))" d="{fd}"/>'
          f'<path fill="currentColor" transform="translate({n(fw + GAP)} 0)" d="{word}"/></symbol>')
    print(grad('nm-logo-grad', 0, 22, mw, 0).replace('userSpaceOnUse', 'objectBoundingBox')
          .replace(f'x1="0" y1="22" x2="{n(mw)}" y2="0"', 'x1="0" y1="1" x2="1" y2="0"'))
    print(f'mark ratio w/h = {mw / 22:.4f}; word ratio w/h(cap) = {ww / 100:.4f}; horizontal ratio = {ratio:.4f}', file=sys.stderr)


if __name__ == '__main__':
    main()

"""Общие куски страниц сайта Nematic: спрайт, шапка, меню, футер, помощники разметки.

Всё собирается из классов дизайн-системы (design-system/css/components.css).
Свои стили — только site/css/site.css и только через токены.
"""
import functools
import hashlib
import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]          # корень репозитория nematic-site
DS_DIR = ROOT / 'design-system'
SITE_DIR = ROOT / 'site'

import assets, i18n, seo  # noqa: E402
from data import DIRECTIONS, PRODUCTS, ROLES, direction, product  # noqa: E402


# ---------------------------------------------------------------- спрайт
def _load_sprite():
    s = (DS_DIR / 'index.html').read_text()
    a = s.index('<svg width="0" height="0"')
    b = s.index('</svg>', s.index('<!-- NM-ICONS:END -->'))
    block = s[a:b]
    defs = re.search(r'<defs>.*?</defs>', block, re.S).group(0)
    syms = {m.group(1): m.group(0) for m in re.finditer(r'(?s)<symbol id="([^"]+)".*?</symbol>', block)}
    extra = (SITE_DIR / 'icons' / 'extra-sprite.svg').read_text()
    for m in re.finditer(r'(?s)<symbol id="([^"]+)".*?</symbol>', extra):
        syms.setdefault(m.group(1), m.group(0))
    return defs, syms


DEFS, SYMBOLS = _load_sprite()
# Знака WhatsApp в Solar нет: контур из Simple Icons (CC0), уменьшен до оптического размера соседних иконок
SYMBOLS['i-wa'] = ('<symbol id="i-wa" viewBox="0 0 24 24"><path fill="currentColor" transform="translate(2 2) scale(.833)" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></symbol>')


JS_ICONS = {'logo', 'logo-full', 'i-warning', 'i-close', 'i-check'}   # их рисуют скрипты: форма, сообщение о cookie, всплывающие сообщения


def sprite_for(html):
    """Спрайт двумя частями: иконки шапки и первого экрана — в начале страницы, остальные — в конце. Одним куском
    он занимал до 190 КБ перед заголовком H1, и текст страницы доходил до браузера и поисковика последним."""
    first = html[:html.index('</section>')] if '</section>' in html else html
    # Меню, выдвижная панель и окно «Что изменилось» до нажатия не видны: их иконкам не место перед заголовком
    first = re.sub(r'(?s)<div class="mega" .*?(?=<main)|</script>.*?(?=<header )', '', first)
    used = set(re.findall(r'href="#((?:i-|logo)[a-z0-9-]*)"', html)) | JS_ICONS
    missing = sorted(u for u in used if u not in SYMBOLS and not u.startswith(('p-', 'sec-')))
    top = {u for u in used if f'href="#{u}"' in first} | JS_ICONS | set(re.findall(r'href="#(i-[a-z0-9-]*)"', chat_widget()))   # кнопка чата видна сразу

    def svg(names, inner=''):
        # top:0 — нижний спрайт стоит после подвала и без этого мог бы удлинить страницу
        return ('<svg width="0" height="0" style="position:absolute;top:0" aria-hidden="true">\n'
                + inner + '\n'.join(SYMBOLS[u] for u in sorted(names) if u in SYMBOLS) + '\n</svg>')
    note = '<!-- Иконки: Solar Icon Set, 480 Design (CC BY 4.0). Логотип и соцсети — свои. -->\n'
    return svg(top, note + DEFS + '\n'), svg(used - top), missing


def _hero_images(main):
    """Картинки первого экрана грузятся сразу, первая — с высоким приоритетом: с loading="lazy" браузер начинал
    качать главную картинку страницы только после стилей и раскладки."""
    end = main.find('</section>')
    hero = main[:end].replace(' loading="lazy"', '')
    first = hero.rfind('<img ', 0, hero.find('data-lcp')) if 'data-lcp' in hero else 0      # data-lcp — главная картинка, если она не первая
    return hero[:first] + hero[first:].replace('<img ', '<img fetchpriority="high" ', 1) + main[end:]


# ---------------------------------------------------------------- помощники
def _c(cls):
    """Дополнительный класс через пробел: _c('x') → ' x', _c('') → ''."""
    return f' {cls}' if cls else ''


def icon(name, cls='', bold=False, solid=False):
    """Иконка Solar: Outline по умолчанию, bold=True — Bold Duotone (продукты), solid=True — Bold (направления)."""
    suf = '-b' if solid else ('-a' if bold else '')
    return f'<svg class="icon{_c(cls)}" aria-hidden="true"><use href="#i-{name}{suf}"/></svg>'


def icon_pair(name, cls=''):
    return (f'<svg class="icon{_c(cls)}" aria-hidden="true"><use class="icon__off" href="#i-{name}"/>'
            f'<use class="icon__on" href="#i-{name}-a"/></svg>')


def tile(name, tone=None, dir_=None, cls='', bold=False):
    """Иконка на плашке: цвет продукта (tone) или градиент направления (dir_)."""
    mod = f' tile--{dir_}' if dir_ else (f' tone tone--{tone}' if tone else '')
    return f'<span class="icon-tile{mod}{_c(cls)}">{icon(name, bold=bold and not dir_, solid=bool(dir_))}</span>'


def dname(d, short=None):
    """Имя направления: «Nematic» обычным цветом, русское слово — градиентом направления."""
    return f'Nematic <span class="dname dname--{d["id"]}">{short or d["short"]}</span>'


MEDIA_DIR = SITE_DIR / 'media'


def shot(name, caption, kind='screen', cls=''):
    """Скриншот или фото из site/media; нет файла с этим именем — ничего."""
    for ext in ('webp', 'jpg', 'jpeg', 'png'):
        f = MEDIA_DIR / f'{name}.{ext}'
        if f.exists():
            if kind == 'screen':  # скриншот — в белой стеклянной рамке со скруглениями на сцене, как экраны на обложках
                return (f'<figure class="shot shot--device phone-cover cover--events{_c(cls)}">{stage_deco()}'
                        f'<span class="shot__frame"><img src="media/{f.name}" alt="{caption}"{_img_size("media/" + f.name)} loading="lazy"></span>'
                        f'<figcaption class="shot__cap">{caption}</figcaption></figure>')
            return (f'<figure class="shot{_c(cls)}"><img src="media/{f.name}" alt="{caption}"{_img_size("media/" + f.name)} loading="lazy">'
                    f'<figcaption class="shot__cap">{caption}</figcaption></figure>')
    return ''   # файла нет — места на странице тоже нет


def stage_deco(tag='span', hidden=True):
    """Фон сцены направления: три пятна света (.stage__bg) и штрихи (.stage__rods)."""
    ah = ' aria-hidden="true"' if hidden else ''
    return f'<{tag} class="stage__bg"{ah}><i></i><i></i><i></i></{tag}><{tag} class="stage__rods"{ah}></{tag}>'


def img(src, alt, extra='', sizes=''):
    """Картинка из site/ с размерами, уменьшенным вариантом и ленивой загрузкой. sizes — ширина показа, см. SIZES."""
    return f'<img src="{src}"{_img_small(src, sizes)} alt="{alt}"{_img_size(src)} loading="lazy"{extra}>'


def _chips(chips):
    """Плашки поверх обложки: (иконка, подпись, цвет); без подписи — круглая плашка-иконка.
    None — место пустое (его занимает карточка), остальные плашки остаются на своих местах."""
    return ''.join(f'<span class="phone-chip phone-chip--{i + 1}{"" if t else " phone-chip--ico"} tone--{tn}">{icon(ic, bold=True)}{t}</span>'
                   for i, c in enumerate(chips) if c for ic, t, tn in [c])


def phone_cover(src, dir_, alt, chips=(), cls='', device='phone', card=None, card_left=None):
    """Скриншот продукта в стеклянной рамке под углом на нежной сцене направления.
    device: phone — телефон, laptop — окно ноутбука. chips — см. _chips.
    card: (путь, alt) — карточка из интерфейса продукта, плавающая поверх окна; card_left — вторая, в левом нижнем углу."""
    wide = ' phone-cover--wide' if device == 'laptop' else ''
    fc = f'<span class="float-card">{img(*card, sizes="float")}</span>' if card else ''
    fc += f'<span class="float-card float-card--left">{img(*card_left, sizes="float")}</span>' if card_left else ''
    return (f'<figure class="phone-cover cover--{dir_}{wide}{_c(cls)}">{stage_deco()}'
            f'<span class="{device}">{img(src, alt, sizes=device)}</span>{_chips(chips)}{fc}</figure>')


def duo_cover(desk, mob, dir_, cls='', chips=(), extra=''):
    """Окно ноутбука и телефон рядом: одна система на десктопе и в телефоне. desk/mob — (путь, alt), extra — нарисованный блок поверх."""
    return (f'<figure class="phone-cover phone-cover--wide phone-cover--duo cover--{dir_}{_c(cls)}">{stage_deco()}'
            f'<span class="laptop">{img(*desk, sizes="laptop")}</span><span class="phone">{img(*mob, sizes="phone")}</span>{_chips(chips)}{extra}</figure>')


def pair_cover(back, front, dir_, cls=''):
    """Два телефона: один стоит за другим. back/front — (путь, alt)."""
    return (f'<figure class="phone-cover phone-cover--wide phone-cover--pair cover--{dir_}{_c(cls)}">{stage_deco()}'
            f'<span class="phone phone--back">{img(*back, sizes="phone")}</span><span class="phone">{img(*front, sizes="phone")}</span></figure>')


# Наибольшая ширина, с которой картинка показана: телефон (до 767px) и всё, что шире. Меряно в браузере
SIZES = {'phone': '(max-width: 767px) 132px, 216px', 'laptop': '(max-width: 767px) 296px, 524px', 'float': '(max-width: 767px) 180px, 322px',
         'jcard': '(max-width: 767px) 92vw, 384px', 'jlead': '(max-width: 767px) 92vw, 690px', 'jtop': '(max-width: 1023px) 92vw, 588px', 'jtext': '(max-width: 767px) 92vw, 720px',
         'screen': '236px', 'screen-wide': '(max-width: 767px) 312px, 708px', 'admin': '(max-width: 767px) 404px, 640px'}

SMALL_WIDTH = {'phone': 480, 'screen': 480, 'float': 480, 'laptop': 960, 'screen-wide': 960, 'admin': 960,
               'jcard': 960, 'jlead': 960, 'jtop': 960, 'jtext': 960}   # ширина варианта, images.py
no_small = set()      # картинки, которым нужен уменьшенный вариант, а его нет


def small_name(src):
    """Имя уменьшенного варианта (site/images.py): в нём метка содержимого оригинала, поэтому вариант прежней картинки
    к новой не подставится — его просто не найдётся, и страница покажет оригинал."""
    f = SITE_DIR / src
    return f'media/small/{f.stem}.{hashlib.sha256(f.read_bytes()).hexdigest()[:8]}.webp'


@functools.cache
def _small(src):
    f = SITE_DIR / small_name(src)
    return (f'media/small/{f.name}', _image_size(f.read_bytes(), src)[0]) if f.is_file() else None


def _img_small(src, sizes):
    if not sizes:
        return ''
    small, full = _small(src), _image_size((SITE_DIR / src).read_bytes(), src)[0]
    if not small:
        if full >= SMALL_WIDTH[sizes] * 1.2:
            no_small.add(src)
        return ''
    return f' srcset="{small[0]} {small[1]}w, {src} {full}w" sizes="{SIZES[sizes]}"'


def _img_size(src):
    """width/height картинки из site/ — браузер знает пропорцию до загрузки и рамка не прыгает."""
    w, h = _image_size((SITE_DIR / src).read_bytes(), src)
    return f' width="{w}" height="{h}"'


def _image_size(b, src):
    """Размер webp, png или jpg по заголовку файла, без Pillow: в GitHub Actions её нет, и сборка там молча
    выпускала страницы без размеров картинок."""
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP':
        if b[12:16] == b'VP8X':
            return 1 + int.from_bytes(b[24:27], 'little'), 1 + int.from_bytes(b[27:30], 'little')
        if b[12:16] == b'VP8L':
            n = int.from_bytes(b[21:25], 'little')
            return 1 + (n & 0x3fff), 1 + (n >> 14 & 0x3fff)
        return tuple(x & 0x3fff for x in struct.unpack('<HH', b[26:30]))
    if b[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', b[16:24])
    if b[:2] == b'\xff\xd8':
        i = 2
        while i < len(b) - 9:
            if 0xc0 <= b[i + 1] <= 0xcf and b[i + 1] not in (0xc4, 0xc8, 0xcc):
                h, w = struct.unpack('>HH', b[i + 5:i + 9])
                return w, h
            i += 2 + int.from_bytes(b[i + 2:i + 4], 'big')
    raise SystemExit(f'{src}: не удалось узнать размер картинки')


def shots(prefix, items, layout='lead'):
    """Группа мест: lead — крупное слева и два справа, row — ряд, mosaic — крупное и четыре."""
    figs = [f for i, (kind, cap) in enumerate(items) if (f := shot(f'{prefix}-{i + 1}', cap, kind))]
    if not figs:
        return ''
    if len(figs) == 1:
        layout = 'single'
    figs = ''.join(figs)
    return f'<div class="shots shots--{layout}">{figs}</div>'


def _screen(name, caption, wide=False):
    """Экран телефона в белой полупрозрачной рамке; нет файла — нет и экрана."""
    for ext in ('webp', 'jpg', 'jpeg', 'png'):
        f = MEDIA_DIR / f'{name}.{ext}'
        if f.exists():
            return (f'<figure class="screen"><span class="screen__frame">{img("media/" + f.name, caption, " decoding=\"sync\"", "screen-wide" if wide else "screen")}</span>'
                    f'<figcaption class="screen__cap">{caption}</figcaption></figure>')
    return ''


def _screen_end(end):
    """Плашка в конце ленты: экранов в продукте больше, чем в ленте. end — (заголовок, текст, кнопка)."""
    title, text, label = end
    return (f'<div class="screen screen--end"><div class="screen-end"><span class="screen-end__ic">{icon("layers", bold=True)}</span>'
            f'<h3 class="screen-end__title">{title}</h3><p>{text}</p>{btn(label, "#request", "tonal", "md")}</div></div>')


def _screens_nav():
    """Стрелки ленты экранов."""
    nav = ''.join(f'<button class="btn-icon screens__btn" type="button" data-{d} aria-label="{t}">{icon(ic)}</button>'
                  for d, t, ic in (('prev', 'Назад', 'arrow-left'), ('next', 'Вперёд', 'arrow-right')))
    return f'<div class="screens__nav">{nav}</div>'


def screens(items, cover='events', wide=False, end=None, cls=''):
    """Лента экранов телефона на сцене направления: (имя файла в media без расширения, подпись).
    wide — экраны компьютера вместо телефона. Листается пальцем и стрелками; стрелки прячутся, когда всё помещается (site.js, .screens)."""
    figs = ''.join(_screen(n, c, wide) for n, c in items) + (_screen_end(end) if end else '')
    return (f'<div class="screens{" screens--wide" if wide else ""}{_c(cls)} phone-cover cover--{cover}">{stage_deco()}'
            f'<div class="screens__track" tabindex="0">{figs}</div>{_screens_nav()}</div>')


def quest_reel(themes, end):
    """Примеры квестов одной лентой: обложка с сюжетом, за ней пары «компьютер + телефон» одного экрана.
    Кнопки над лентой прокручивают к своей теме и подсвечиваются по ходу прокрутки (site.js, .screens). themes — data.QUEST_THEMES."""
    figs, btns = '', ''
    for i, (key, label, title, story, items) in enumerate(themes):
        btns += f'<button class="tab" type="button" data-screens-to="{key}"{" aria-current=\"true\"" if i == 0 else ""}>{label}</button>'
        figs += (f'<div class="screen screen--end screen--intro" data-theme-start="{key}"><div class="screen-end"><span class="screen-end__tag">{label}</span>'
                 f'<h3 class="screen-end__title">{title}</h3><p>{story}</p></div></div>')
        for name, cap in items:
            frames = ''.join(f'<span class="screen__frame screen__frame--{d}">{img(f"media/quest-{key}-{name}-{d}.webp", alt, ' decoding="sync"', 'screen-wide' if d == 'desk' else 'screen')}</span>'
                             for d, alt in (('desk', f'{title} — {cap}'), ('phone', 'Тот же экран в телефоне')))
            figs += f'<figure class="screen screen--pair">{frames}<figcaption class="screen__cap">{cap}</figcaption></figure>'
    return (f'<div class="tabs tabs--outline screen-tabs" role="group" aria-label="Темы квестов">{btns}</div>'
            f'<div class="screens screens--pairs phone-cover cover--events">{stage_deco()}<div class="screens__track" tabindex="0">{figs}{_screen_end(end)}</div>'
            f'{_screens_nav()}</div>')


def screen_tabs(tabs, cover='events', uid='scr', ends=None):
    """Табы продуктов над лентами экранов: (подпись, [(файл, подпись экрана), …])."""
    btns, panels, ends = [], [], ends or {}   # ends: подпись таба → плашка в конце ленты
    tabs = [(label, ready) for label, items in tabs if (ready := [i for i in items if _screen(*i)])]
    if len(tabs) == 1:   # выбирать не из чего — лента без табов
        return screens(tabs[0][1], cover, end=ends.get(tabs[0][0]))
    for i, (label, items) in enumerate(tabs):
        sel = 'true' if i == 0 else 'false'
        btns.append(f'<button class="tab" type="button" role="tab" id="{uid}-t{i}" aria-controls="{uid}-p{i}" aria-selected="{sel}"'
                    f'{"" if i == 0 else " tabindex=\"-1\""}>{label}</button>')
        panels.append(f'<div class="tab-panel" id="{uid}-p{i}" role="tabpanel" aria-labelledby="{uid}-t{i}"{"" if i == 0 else " hidden"}>'
                      f'{screens(items, cover, end=ends.get(label))}</div>')
    return (f'<div class="tabs tabs--outline tabs--center screen-tabs" role="tablist" aria-label="Продукты" data-tabs>{"".join(btns)}</div>'
            + ''.join(panels))


def tag_new(text):
    return f'<span class="tag tag--new">{text}</span>'


def arrow(text, href, cls='', extra=''):
    return f'<a class="link-arrow{_c(cls)}" href="{href}"{extra}>{text} {icon("arrow-right", "icon--arrow")}</a>'


def btn(text, href, kind='primary', size='', arrow_icon=False, extra=''):
    sz = f' btn--{size}' if size else ''
    ic = ' ' + icon('arrow-right', 'icon--arrow') if arrow_icon else ''
    return f'<a class="btn btn--{kind}{sz}" href="{href}"{extra}>{text}{ic}</a>'


def point_cells(items, glow='violet'):
    """Пункты блока плиткой: светлая бенто-сетка дизайн-системы (.cells) с волосяными линиями.
    Первая ячейка широкая, с отсветом из угла в цвет направления (.glow-corner); значки — нейтральные.
    Раскладка по числу пунктов: 4 — широкая+узкая / узкая+широкая, 5 — широкая+узкая / три узких."""
    n = len(items)
    wide = {0, 3} if n == 4 else {0}
    cells = ''.join(
        f'<div class="cell{" cell--wide" if k in wide else ""}{" glow-corner glow-corner--" + glow if k == 0 else ""}">'
        f'<span class="cell__icon">{icon(ic)}</span><div class="cell__title">{t}</div><p class="cell__desc">{d}</p></div>'
        for k, (ic, t, d) in enumerate(items))
    return f'<div class="cells point-cells reveal">{cells}</div>'


def checklist(items, cls=''):
    lis = ''.join(f'<li>{icon("check")}<span>{t}</span></li>' for t in items)
    return f'<ul class="checklist{_c(cls)}">{lis}</ul>'


def section(inner, cls='', id_=''):
    idattr = f' id="{id_}"' if id_ else ''
    return f'<section class="section{_c(cls)}"{idattr}>\n<div class="container">\n{inner}\n</div>\n</section>'


def head(title_html, lead='', right='', center=False):
    lead_html = f'<p class="t-lead">{lead}</p>' if lead else ''
    c = ' section-head--center' if center else ''
    return (f'<div class="section-head{c}"><div class="section-head__text"><h2 class="t-display">{title_html}</h2>'
            f'{lead_html}</div>{right}</div>')


def stage(window, label, variant='', wide=False, demo=None, interval=1400, small=False, static=None):
    cls = 'stage' + (f' stage--{variant}' if variant else '') + (' stage--wide' if wide else '')
    d = f' data-demo="{demo}" data-demo-interval="{interval}"' if demo else ''
    if static is not None:
        d += f' data-demo-static="{static}"'
    w = 'stage__window stage__window--sm' if small else 'stage__window'
    return (f'<div class="{cls}"{d} role="img" aria-label="{label}">'
            f'{stage_deco("div")}<div class="{w}" aria-hidden="true">{window}</div></div>')


def feature(ic, title, text, tone=None):
    return (f'<div class="feature">{tile(ic, tone)}'
            f'<div class="t-h5">{title}</div><p class="t-sm t-secondary">{text}</p></div>')


def faq(items, single=False):
    rows = []
    for q, a in items:
        a = a if a.lstrip().startswith('<') else f'<p>{a}</p>'   # короткий ответ строкой — абзацем, как развёрнутые
        rows.append(f'<div class="acc-item"><button class="acc-trigger" aria-expanded="false">{q}{icon("chevron-down")}</button>'
                    f'<div class="acc-panel"><div><div class="acc-panel__inner">{a}</div></div></div></div>')
    mode = '"single"' if single else ''
    return f'<div class="accordion" data-accordion{("=" + mode) if mode else ""}>' + ''.join(rows) + '</div>'


def faq_section(items, title='Частые <span class="text-dim">вопросы</span>', cls=''):
    inner = (f'<div class="faq-wrap"><h2 class="t-display center">{title}</h2>'
             f'<div class="mt-10">{faq(items)}</div></div>')
    return section(inner, cls, 'faq')


def cta_band(title_html, lead, text='Обсудить задачу', href='contacts.html'):
    return (f'<section class="cta-band"><div class="container">'
            f'<h2 class="cta-band__title">{title_html}</h2>'
            f'<p class="cta-band__lead t-body">{lead}</p>'
            f'{btn(text, href, arrow_icon=True)}</div></section>')


def crumbs(items):
    parts = []
    for i, (t, h) in enumerate(items):
        if h:
            parts.append(f'<a href="{h}">{t}</a>')
        else:
            parts.append(f'<span aria-current="page">{t}</span>')
        if i < len(items) - 1:
            parts.append(icon('chevron-right', 'icon--sm'))
    return f'<nav class="crumbs" aria-label="Вы здесь">{"".join(parts)}</nav>'


HINT = 'Формат, сроки, число участников или сотрудников'
TOPICS = ['Демо продуктов', 'Мероприятие', 'Обучение сотрудников', 'Видео, игра или обучающий контент', 'Своя система', 'Для агентства', 'Другое']


def lead_context(text=''):
    """Строка «По заявке» над полями: продукт, услуга, роль или расчёт, с которыми человек пришёл к форме.
    Уходит менеджеру скрытым полем context. Пустая — скрыта; заполняют сборка или site.js (data-lead, ?about=, калькулятор)"""
    hid = '' if text else ' hidden'
    return (f'<div class="lead-ctx"{hid} data-lead-ctx><span class="t-label">По заявке</span>'
            f'<div class="lead-ctx__text" data-lead-ctx-text>{text}</div><input type="hidden" name="context" value="{text}"></div>')


# Телефон с кодом страны (просьба владельца 09.12.2026): кнопка «+7 и флаг» открывает список стран с поиском;
# в поиск можно ввести и любой свой код. Флаги — простые круглые SVG, без внешних картинок. Логика — site.js, [data-tel]
PHONE_COUNTRIES = [
    ('ru', 'Россия', '+7'), ('kz', 'Казахстан', '+7'), ('by', 'Беларусь', '+375'), ('uz', 'Узбекистан', '+998'),
    ('kg', 'Киргизия', '+996'), ('tj', 'Таджикистан', '+992'), ('am', 'Армения', '+374'), ('az', 'Азербайджан', '+994'),
    ('ge', 'Грузия', '+995'), ('rs', 'Сербия', '+381'), ('tr', 'Турция', '+90'), ('ae', 'ОАЭ', '+971'),
    ('cn', 'Китай', '+86'), ('de', 'Германия', '+49'), ('gb', 'Великобритания', '+44'), ('us', 'США и Канада', '+1'),
]


def _h3(a, b, c):
    return (f'<rect width="30" height="7" fill="{a}"/><rect y="6.6" width="30" height="7" fill="{b}"/>'
            f'<rect y="13.3" width="30" height="6.7" fill="{c}"/>')


PHONE_FLAGS = {
    'ru': _h3('#fff', '#1c57a7', '#d52b1e'),
    'kz': '<rect width="30" height="20" fill="#00afca"/><circle cx="15" cy="9" r="4" fill="#fec50c"/><rect x="9" y="14.5" width="12" height="1.4" rx=".7" fill="#fec50c"/>',
    'by': ('<rect width="30" height="20" fill="#4aa657"/><rect width="30" height="13.3" fill="#c8313e"/><rect width="5" height="20" fill="#fff"/>'
           '<path d="M2.5 1l1.6 2.5-1.6 2.5L.9 3.5zm0 7l1.6 2.5-1.6 2.5L.9 10.5zm0 7l1.6 2.5L2.5 20 .9 17.5z" fill="#c8313e"/>'),
    'uz': ('<rect width="30" height="20" fill="#1eb53a"/><rect width="30" height="13.3" fill="#fff"/><rect width="30" height="6.4" fill="#0099b5"/>'
           '<rect y="6.4" width="30" height=".7" fill="#ce1126"/><rect y="12.6" width="30" height=".7" fill="#ce1126"/>'
           '<circle cx="9" cy="3.2" r="2" fill="#fff"/><circle cx="9.8" cy="3.2" r="1.7" fill="#0099b5"/>'),
    'kg': '<rect width="30" height="20" fill="#e8112d"/><circle cx="15" cy="10" r="5" fill="#ffef00"/><circle cx="15" cy="10" r="3" fill="#e8112d"/><circle cx="15" cy="10" r="2.2" fill="#ffef00"/>',
    'tj': '<rect width="30" height="20" fill="#060"/><rect width="30" height="14" fill="#fff"/><rect width="30" height="6" fill="#c00"/><path d="M12.5 11.6h5l-.6-2-1.9 1.1-1.9-1.1z" fill="#f8c300"/>',
    'am': _h3('#d90012', '#0033a0', '#f2a800'),
    'az': _h3('#00b5e2', '#ef3340', '#509e2f') + '<circle cx="14.3" cy="10" r="2.4" fill="#fff"/><circle cx="15" cy="10" r="1.9" fill="#ef3340"/><circle cx="17.2" cy="10" r=".8" fill="#fff"/>',
    'ge': ('<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#e8112d"/><rect y="8" width="30" height="4" fill="#e8112d"/>'
           '<path d="M9.6 3.5h1.2v1.1h1.1v1.2h-1.1v1.1h-1.2v-1.1h-1.1v-1.2h1.1zM9.6 13.1h1.2v1.1h1.1v1.2h-1.1v1.1h-1.2v-1.1h-1.1v-1.2h1.1zM19.2 3.5h1.2v1.1h1.1v1.2h-1.1v1.1h-1.2v-1.1h-1.1v-1.2h1.1zM19.2 13.1h1.2v1.1h1.1v1.2h-1.1v1.1h-1.2v-1.1h-1.1v-1.2h1.1z" fill="#e8112d"/>'),
    'rs': _h3('#c6363c', '#0c4076', '#fff'),
    'tr': '<rect width="30" height="20" fill="#e30a17"/><circle cx="12.5" cy="10" r="5" fill="#fff"/><circle cx="13.8" cy="10" r="4" fill="#e30a17"/><path d="M19.8 10l2.4-.8-1.5 2.1V8.7l1.5 2.1z" fill="#fff"/>',
    'ae': '<rect width="30" height="20" fill="#000"/><rect width="30" height="13.3" fill="#fff"/><rect width="30" height="6.7" fill="#00732f"/><rect width="11" height="20" fill="#f00"/>',
    'cn': '<rect width="30" height="20" fill="#ee1c25"/><path d="M10 3l1.2 3.6H15l-3.1 2.2 1.2 3.6L10 10.2l-3.1 2.2 1.2-3.6L5 6.6h3.8z" fill="#ffde00"/>',
    'de': _h3('#000', '#dd0000', '#ffce00'),
    'gb': ('<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/>'
           '<path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/>'
           '<path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4"/>'),
    'us': ('<rect width="30" height="20" fill="#fff"/>'
           + ''.join(f'<rect y="{i * 20 / 6.5:.2f}" width="30" height="1.54" fill="#b22234"/>' for i in range(7))
           + '<rect width="13" height="10.8" fill="#3c3b6e"/>'),
}


def flag(code):
    inner = PHONE_FLAGS.get(code)
    if not inner:
        return f'<span class="flag flag--none">{icon("globe-a")}</span>'
    return f'<span class="flag"><svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{inner}</svg></span>'


def phone_input():
    # Код страны редактируется прямо в «таблетке» (просьба владельца 09.12.2026): флаг подбирается по коду
    cmap = ','.join(f'{code[1:]}:{c}' for c, _n, code in PHONE_COUNTRIES)
    flags = ''.join(f'<template data-flag="{c}">{flag(c)}</template>' for c, _n, _code in PHONE_COUNTRIES if c != 'kz') + f'<template data-flag="none">{flag("")}</template>'
    return (f'<div class="tel" data-tel data-codes="{cmap}">'
            f'<input class="tel__num" id="f-tel" name="phone" type="tel" inputmode="tel" placeholder="(999) 123-45-67" autocomplete="tel-national">'
            f'<label class="tel__cc"><input class="tel__ccv" name="phone_code" value="+7" inputmode="tel" maxlength="5" autocomplete="tel-country-code" aria-label="Код страны" size="2">'
            f'<span class="tel__flag">{flag("ru")}</span></label>{flags}</div>')


# Ловушка для роботов: человек поля не видит, приёмник заявку с ним отбрасывает
HONEYPOT = '<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">'


def lead_form(topic=None, note='Ответим в течение рабочего дня', hint=HINT, context='', submit='Отправить заявку'):
    opts = ''.join(f'<div class="select__opt" role="option" data-value="{t}"'
                   f'{" aria-selected=\"true\"" if t == topic else ""}>{t}</div>' for t in TOPICS)
    val = topic or ''
    shown = topic or 'Выберите'
    empty = 'false' if topic else 'true'
    return f'''<form class="form-card ym-hide-content" data-validate="Заявка отправлена" data-lead-send="lead" data-endpoint="{seo.LEAD_ENDPOINT}" data-mail="{seo.EMAIL}">
  {HONEYPOT}
  {lead_context(context)}
  <div class="form-grid">
    <div class="field" data-required data-msg-required="Укажите имя"><label class="field__label" for="f-name">Имя<span class="req">*</span></label><input class="input" id="f-name" name="name" placeholder="Как к вам обращаться" autocomplete="name"><span class="field__error"></span></div>
    <div class="field"><label class="field__label" for="f-company">Компания</label><input class="input" id="f-company" name="company" placeholder="Название компании" autocomplete="organization"></div>
    <div class="field" data-required data-msg-required="Укажите рабочую почту"><label class="field__label" for="f-mail">Рабочая почта<span class="req">*</span></label><input class="input" id="f-mail" name="email" type="email" placeholder="name@company.ru" autocomplete="email"><span class="field__error"></span></div>
    <div class="field" data-msg-tel="Нужно 10 цифр после +7 — например, (999) 123-45-67" data-msg-pattern="Проверьте номер: только цифры, от 5 до 15"><label class="field__label" for="f-tel">Телефон</label>{phone_input()}<span class="field__error"></span></div>
    <div class="field span-2" data-required data-msg-required="Выберите направление"><span class="field__label" id="l-topic">Выберите направление<span class="req">*</span></span>
      <div class="select" data-select><input type="hidden" name="topic" value="{val}"><button type="button" class="select__btn" data-empty="{empty}" data-placeholder="Выберите" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="l-topic"><span class="select__value">{shown}</span>{icon("chevron-down")}</button>
        <div class="select__list" role="listbox">{opts}</div></div>
      <span class="field__error"></span></div>
    <div class="field span-2"><label class="field__label" for="f-msg">Расскажите о задаче</label><textarea class="textarea" id="f-msg" name="message" data-maxlength="1000" placeholder="{hint}"></textarea><div class="field__foot"><span class="field__error"></span><span class="field__count" data-count-for="f-msg"></span></div></div>
    <div class="field span-2" data-required data-msg-required="Без согласия мы не сможем ответить на заявку"><label class="check"><input type="checkbox" name="consent"><span class="check__box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>Даю согласие на обработку персональных данных</label><span class="field__error"></span></div>
  </div>
  <button class="btn btn--primary btn--block" type="submit">{submit}</button>
  <p class="t-xs t-muted">{note}. Для отправки заявки нужно согласие на обработку данных. Ознакомьтесь с <a class="link" href="policy.html">политикой конфиденциальности</a>.</p>
</form>'''


def lead_steps(points):
    """Шаги «Что будет после заявки» и плашка с лицами команды — общие у блока заявки и у «Контактов»."""
    steps = ''.join(f'<li><span class="lead-steps__n">{i}</span><span class="lead-steps__t">{t}</span></li>'
                    for i, t in enumerate(points, 1))
    return f'''<div class="lead-steps__label">Что будет после заявки</div>
    <ol class="lead-steps">{steps}</ol>
    <div class="lead-trust"><span><span class="lead-faces" aria-hidden="true">{img("media/team/face-manager.webp", "")}{img("media/team/face-manager-2.webp", "")}{img("media/team/face-manager-3.webp", "")}</span>Ответим в течение рабочего дня</span></div>'''


def lead_section(title_html, points, topic=None, cls='section--soft', id_='request', hint=HINT, context='', submit='Отправить заявку'):
    """Заявка внизу страницы — тёмный блок в стиле новых сцен (просьба владельца 09.12.2026: «самый скучный экран,
    а он самый важный»): точки, лучи и свечение за формой; пункты — шаги «что будет после заявки», под ними —
    чем можно доверять. Блок последний на странице, поэтому подвал под ним идёт без волн (page())."""
    inner = f'''<div class="grid grid-2 lead-grid">
  <div class="stack gap-6 lead-side">
    <h2 class="t-h1">{title_html}</h2>
    {lead_steps(points)}
    <div class="lead-client"><div class="lead-client__title">Уже работаете с нами?</div><p>Свяжитесь со своим менеджером или напишите в поддержку. Контакты указаны в договоре и в панели управления.</p></div>
  </div>
  <div class="lead-formwrap"><span class="lead-glow" aria-hidden="true"></span>{lead_form(topic, hint=hint, context=context, submit=submit)}</div>
</div>'''
    return (wave_band('down', 'wave-band--inset')
            + f'<section class="section section--inset bg-dots on-dark lead-dark" id="{id_}"><div class="container">{inner}</div></section>')


# ---------------------------------------------------------------- шапка и меню
def _logo(style=''):
    st = f' style="{style}"' if style else ''
    return f'<svg class="logo__full"{st} viewBox="0 0 685.77 128" role="img" aria-label="Nematic"><use href="#logo-full"/></svg>'


LOGO = _logo()


def _mega_directions():
    side, panels = [], []
    for i, d in enumerate(DIRECTIONS):
        sel = 'true' if i == 0 else 'false'
        side.append(f'<button class="mega__side-item" role="tab" aria-selected="{sel}" aria-controls="md-{d["id"]}">'
                    f'<span class="mega__side-name">{tile(d["icon"], dir_=d["id"], cls="icon-tile--xs", bold=True)}{d["short"]}</span></button>')
        items = []
        for p in d['menu']:
            tag = ' ' + tag_new(p['tag']) if p.get('tag') else ''
            items.append(f'<a class="mega__item" href="{p["href"]}"><span class="mega__item-icon tone tone--{p["tone"]}">{icon(p["icon"], bold=True)}</span>'
                         f'<span><span class="mega__item-title">{p["name"]}{tag}</span>'
                         f'<span class="mega__item-desc">{p["menu_desc"]}</span></span></a>')
        hidden = '' if i == 0 else ' hidden'
        panels.append(f'<div id="md-{d["id"]}"{hidden}><div class="mega__group-title t-caps">{dname(d)}</div>'
                      f'<div class="mega__grid">{"".join(items)}</div>'
                      f'<div class="mega__more">{btn("Всё о направлении", d["href"], "secondary", "md", True)}</div></div>')
    return (f'<div class="mega" id="mega-directions" role="region" aria-label="Направления"><div class="mega__split" data-mega-tabs>'
            f'<div class="mega__side" role="tablist" aria-orientation="vertical">{"".join(side)}'
            f'<div class="mega__side-foot">{btn("Все направления", "index.html#directions", "secondary", "md", True)}</div></div>'
            f'<div class="mega__main">{"".join(panels)}</div></div></div>')


def _mega_roles():
    items = ''.join(f'<a class="mega__item" href="solutions.html#{r["id"]}"><span class="mega__item-icon">{icon(r["icon"])}</span>'
                    f'<span><span class="mega__item-title">{r["title"]}</span><span class="mega__item-desc">{r["menu_desc"]}</span></span></a>'
                    for r in ROLES)
    return (f'<div class="mega" id="mega-roles" role="region" aria-label="Решения"><div class="container mega__pad">'
            f'<div class="mega__group-title t-caps">Решения по ролям</div><div class="mega__grid">{items}</div></div></div>')


def rebrand_modal():
    """Окно «Что изменилось» из полосы объявления: EVENTBASE → Nematic Мероприятия.
    Логотипы — в связанных плашках .chain дизайн-системы на сцене направления; при открытии плашки
    появляются по очереди — переход виден, а не только написан.
    О других направлениях окно не говорит: EVENTBASE просто становится направлением Мероприятия."""
    pts = [('Новое имя', 'EVENTBASE теперь называется Nematic Мероприятия.'),
           ('Те же продукты', 'Приложение мероприятия, регистрация, интерактивы и другие мини-сервисы работают как раньше.'),
           ('Те же контакты', 'По текущим проектам обращайтесь к своему менеджеру, как раньше.')]
    rows = ''.join(f'<li><span class="rebrand__ico">{icon("check")}</span><span><b>{a}.</b> {b}</span></li>' for a, b in pts)
    return f'''<div class="modal" id="rebrand" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="rebrand-title">
  <div class="modal__dialog rebrand">
    <button class="btn-icon btn-icon--sm btn-icon--ghost modal__close" data-modal-close aria-label="Закрыть">{icon("close")}</button>
    <div class="stage stage--berry rebrand__stage" aria-hidden="true">{stage_deco(hidden=False)}
      <div class="chain rebrand__chain">
        <span class="chain__item rebrand__old"><svg class="rebrand__eb" viewBox="0 0 924 132"><use href="#logo-eventbase"/></svg></span>
        <span class="chain__item chain__item--icon rebrand__arrow">{icon("arrow-right")}</span>
        <span class="chain__item rebrand__new"><span class="rebrand__name"><svg class="rebrand__nm" viewBox="0 -14 685.77 128"><use href="#logo-full"/></svg><span class="dname dname--events">Мероприятия</span></span></span>
      </div>
    </div>
    <div class="modal__title" id="rebrand-title">EVENTBASE теперь часть Nematic</div>
    <p class="t-body t-muted mt-3">EVENTBASE продолжает работу как направление Nematic Мероприятия — с теми же продуктами, договорами и доступами.</p>
    <ul class="rebrand__list">{rows}</ul>
    <div class="modal__foot"><button class="btn btn--secondary btn--md" type="button" data-modal-close>Понятно</button>{btn("Перейти в Мероприятия", "events.html", "primary", "md", True)}</div>
  </div>
</div>'''


def legal_block():
    """Права, реквизиты через «;», основной ОКВЭД — по строке. Года в подписи нет (решение владельца 22.12.2026). Данные — seo.py, COMPANY."""
    c = seo.COMPANY
    return (f'<p class="footer__req">© {c["short"]}. Все права защищены, копирование материалов сайта без разрешения запрещено<br>'
            f'{c["address"]}; ИНН: {c["inn"]}<br>Сведения об основном виде деятельности (ОКВЭД): {c["okved"]}. {c["okved_name"]} (основной)</p>')


# Флажки в списке языков: квадрат 20×20, круг делает CSS. Английский — флаг Великобритании.
# Не путать с PHONE_FLAGS (30×20): под одним именем этот словарь затирал флаги телефонных кодов
LANG_FLAGS = {
    'ru': '<path fill="#fff" d="M0 0h20v7H0z"/><path fill="#1c57a7" d="M0 6.67h20v6.67H0z"/><path fill="#d52b1e" d="M0 13.33h20V20H0z"/>',
    'en': '<path fill="#012169" d="M0 0h20v20H0z"/><path stroke="#fff" stroke-width="4" d="m0 0 20 20M20 0 0 20"/>'
          '<path stroke="#c8102e" stroke-width="1.6" d="m0 0 20 20M20 0 0 20"/><path stroke="#fff" stroke-width="6.4" d="M10 0v20M0 10h20"/>'
          '<path stroke="#c8102e" stroke-width="3.6" d="M10 0v20M0 10h20"/>',
}


def lang_switch(lang):
    """Переключатель языка слева от «Запросить демо»: код текущего языка, по нажатию — список (site.js, [data-lang]).
    @ru и @en — адрес этой же страницы на другом языке, его подставляет сборка. Сам переключатель не переводится."""
    names = {'ru': 'Русский', 'en': 'English'}
    items = ''.join(f'<a class="lang__item" href="@{c}" lang="{c}" hreflang="{c}"{" aria-current=\"true\"" if c == lang else ""}'
                    f'><svg class="lang__flag" viewBox="0 0 20 20" aria-hidden="true">{LANG_FLAGS[c]}</svg>{n}{icon("check")}</a>'
                    for c, n in names.items())
    label = {'ru': 'Ru — язык сайта: русский', 'en': 'En — site language: English'}[lang]
    return (f'<div class="lang" data-lang translate="no"><button type="button" class="lang__btn" aria-label="{label}" aria-expanded="false" aria-controls="lang-menu">'
            f'{lang.capitalize()}</button><div class="lang__menu" id="lang-menu">{items}</div></div>')


def header(current='', lang='ru'):
    def cur(key):
        return ' aria-current="page"' if key == current else ''
    return f'''<a class="skip-link" href="#main">Перейти к содержимому</a>
<div class="announce" role="region" aria-label="Объявление">
  <span class="announce__full">EVENTBASE теперь входит в состав Nematic — как направление Nematic Мероприятия</span><span class="announce__short">EVENTBASE теперь в Nematic</span>
  <button class="announce__cta" type="button" data-modal-open="rebrand">Что изменилось</button>
  <button class="announce__close" data-announce-close aria-label="Закрыть объявление">{icon("close")}</button>
</div>
<script>try{{if(sessionStorage.getItem('nm-announce-off'))document.querySelector('.announce').classList.add('is-hidden')}}catch(e){{}}</script>
{rebrand_modal()}
<header class="header">
  <div class="container header__inner">
    <a class="logo" href="index.html" aria-label="Nematic — на главную">{LOGO}</a>
    <nav class="nav" aria-label="Основная навигация">
      <a class="nav__ai" href="ai.html"{cur("ai")}>{icon("sparkle")}<span class="ai-shimmer">ИИ в продуктах</span></a>
      <button class="nav__link" data-mega="mega-directions">Направления{icon("chevron-down")}</button>
      <button class="nav__link" data-mega="mega-roles">Решения{icon("chevron-down")}</button>
      <a class="nav__link" href="development.html"{cur("development")}>Заказная разработка</a>
      <a class="nav__link nav__journal" href="journal.html"{cur("journal")}>Журнал</a>
    </nav>
    {lang_switch(lang)}
    <div class="header__actions">
      <a class="btn btn--tonal btn--md" href="contacts.html?topic=demo">Запросить демо</a>
      <a class="btn btn--primary btn--md" href="contacts.html" data-to-request>Обсудить задачу</a>
    </div>
    <button class="burger" data-drawer-open="drawer" aria-label="Открыть меню">{icon("menu", "icon--lg")}</button>
  </div>
  {_mega_directions()}
  {_mega_roles()}
</header>
<div class="mega-backdrop"></div>
{drawer()}'''


def _acc(title, links):
    return (f'<div class="acc-item"><button class="acc-trigger" aria-expanded="false">{title} {icon("chevron-down")}</button>'
            f'<div class="acc-panel"><div><div class="drawer__links">{links}</div></div></div></div>')


def drawer():
    def a(href, text):
        return f'<a class="t-body" href="{href}" data-drawer-close>{text}</a>'
    groups = [_acc(d['name'], a(d['href'], '<b>Обзор направления</b>') + ''.join(a(p['href'], p['name']) for p in d['menu']))
              for d in DIRECTIONS]
    groups.append(_acc('Решения по ролям', ''.join(a(f'solutions.html#{r["id"]}', r['title']) for r in ROLES)))
    groups += [f'<div class="acc-item"><a class="acc-trigger" href="{h}" data-drawer-close>{t}</a></div>'
               for h, t in (('ai.html', 'ИИ в продуктах'), ('journal.html', 'Журнал'), ('contacts.html', 'Контакты'))]
    return f'''<aside class="drawer" id="drawer" aria-hidden="true" aria-label="Меню">
  <div class="drawer__head"><a class="logo" href="index.html" aria-label="Nematic — на главную">{LOGO}</a>
    <button class="btn-icon btn-icon--sm btn-icon--ghost" data-drawer-close aria-label="Закрыть меню">{icon("close")}</button></div>
  <div class="drawer__body"><div class="accordion" data-accordion="single" style="border-top:0">{"".join(groups)}</div></div>
  <div class="drawer__foot"><a class="btn btn--tonal btn--lg" href="contacts.html?topic=demo" data-drawer-close>Запросить демо</a><a class="btn btn--primary btn--lg drawer__cta" href="contacts.html" data-to-request data-drawer-close>Обсудить задачу</a></div>
</aside>'''


def wave_band(kind, cls=''):
    """Переход светлого фона в тёмный волнами (site.js, [data-waves]): тёмная волна поднимается из светлого фона,
    за ней — полупрозрачные волны фирменного градиента и цветная линия по гребню; всё медленно перетекает.
    kind: 'down' — сверху светлый, снизу тёмный; 'up' — наоборот. Светлый цвет полоса берёт у соседнего блока."""
    return f'<div class="wave-band{_c(cls)}" data-waves="{kind}" aria-hidden="true"><canvas></canvas></div>'


def _footer_cta():
    """Подвал справа: подписка на рассылку — на месте колонки «Связаться»,
    чьи пункты ушли в «Компанию» (решение владельца 08.12.2026)."""
    return f'''<div class="footer__cta">
  <form class="footer__sub ym-hide-content" data-validate="Вы подписаны" data-lead-send="subscribe" data-endpoint="{seo.LEAD_ENDPOINT}" data-mail="{seo.EMAIL}">
    {HONEYPOT}
    <div class="footer__sub-title">Рассылка</div>
    <p class="footer__sub-lead">Новое в продуктах, разборы проектов и приглашения на наши события.</p>
    <div class="field" data-required data-msg-required="Укажите почту">
      <div class="footer__sub-row">
        <input class="footer__sub-input" id="sub-mail" name="email" type="email" placeholder="Рабочая почта" aria-label="Почта для рассылки" autocomplete="email">
        <button class="footer__sub-go" type="submit" aria-label="Подписаться">{icon("arrow-right")}</button></div>
      <span class="field__error"></span></div>
    <div class="field footer__sub-agree" data-required data-msg-required="Нужно согласие на рассылку"><label class="check"><input type="checkbox" name="consent"><span class="check__box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="footer__sub-note">Согласен получать письма Nematic и принимаю <a href="policy.html">политику конфиденциальности</a>. Отписаться можно в любой момент.</span></label><span class="field__error"></span></div>
  </form>
</div>'''


# Ссылка снова открывает сообщение о cookie: согласие можно отозвать так же легко, как дать (site.js)
COOKIE_LINK = '<button type="button" data-cookie-settings>Настройки cookie</button>' if seo.METRIKA_ID else ''


def footer(waves=True):
    """Подвал: бренд и по колонке на каждое направление (заголовок — ссылка на направление, ниже — его меню);
    вторым рядом — решения, компания и связь."""
    def col(title, links, href=None):
        """Колонка — <details>: на компьютере всегда раскрыта (site.js), на телефоне — раскрывающийся список.
        У направления заголовок на компьютере — ссылка, на телефоне — кнопка списка, а ссылка уходит первым пунктом."""
        if href:
            head = f'<a class="footer__title-link" href="{href}">{title}</a><span class="footer__title-text">{title}</span>'
            links = f'<a class="footer__all" href="{href}">Всё о направлении</a>' + links
        else:
            head = title
        return (f'<details class="footer__col footer__acc" open><summary class="footer__title">{head}{icon("chevron-down", "footer__chev")}</summary>'
                f'<div class="footer__links">{links}</div></details>')
    dirs = ''
    for d in DIRECTIONS:
        links = ''.join(f'<a href="{m["href"]}">{m["name"]}</a>' for m in d['menu'])
        if d['id'] == 'events':
            links += '<a href="events.html#calc"><b>Калькулятор стоимости</b></a>'
        dirs += col(f'Nematic <span class="dname dname--{d["id"]}">{d["short"]}</span>', links, d['href'])
    roles = ''.join(f'<a href="solutions.html#{r["id"]}">{r["title"]}</a>' for r in ROLES)
    return (wave_band('down', 'wave-band--footer') if waves else '') + f'''<footer class="footer{'' if waves else ' footer--flush'}">
  <div class="container">
    <div class="footer__grid">
    <div class="footer__top">
      <div class="footer__brand"><a class="logo" href="index.html" style="color:var(--white)" aria-label="Nematic — на главную">{_logo("height:32px")}</a>
        <p class="footer__about">Мероприятия, обучение, контент и разработка — с искусственным интеллектом внутри.</p>
        <div class="footer__contacts"><a href="tel:{seo.PHONE_HREF}" data-goal="contact_click">{icon("phone")}{seo.PHONE}</a><a href="mailto:{seo.EMAIL}" data-goal="contact_click">{icon("mail")}{seo.EMAIL}</a><a href="{seo.TELEGRAM_HREF}" target="_blank" rel="noopener" aria-label="Телеграм {seo.TELEGRAM}" data-goal="contact_click">{icon("tg")}{seo.TELEGRAM}</a><a href="{seo.WHATSAPP_HREF}" target="_blank" rel="noopener" data-goal="contact_click">{icon("wa")}WhatsApp</a></div></div>
      {dirs}
    </div>
    <div class="footer__top footer__more">
      {col('Решения', roles)}
      {col('Компания', f'<a href="ai.html">ИИ в продуктах</a><a href="journal.html">Журнал</a><a href="contacts.html">Обсудить задачу</a><a href="contacts.html?topic=agency">Для агентств</a><a href="learning.html#request">Демо Обучения</a><a href="contacts.html">Контакты</a><a class="footer__status" href="{seo.STATUS_URL}" target="_blank" rel="noopener" aria-label="Статус сервисов: работают">Статус<span class="footer__status-dot" aria-hidden="true"></span></a>')}
      {_footer_cta()}
    </div>
    </div>
    <div class="footer__bottom">
      <div class="footer__legal"><a href="policy.html">Политика конфиденциальности</a>{COOKIE_LINK}</div>
      {legal_block()}
    </div>
  </div>
</footer>'''


def chat_widget():
    """Кнопка чата в правом нижнем углу: по нажатию над ней — Telegram, WhatsApp и почта (поведение — site.js)."""
    out = ' target="_blank" rel="noopener"'
    items = ''.join(
        f'<a class="chat__item" href="{href}"{attrs} data-goal="contact_click"><span class="chat__icon chat__icon--{ic}">{icon(ic)}</span>'
        f'<span><b>{name}</b><small>{text}</small></span></a>'
        for ic, name, text, href, attrs in (
            ('tg', 'Телеграм', seo.TELEGRAM, seo.TELEGRAM_HREF, out),
            ('wa', 'WhatsApp', seo.WHATSAPP, seo.WHATSAPP_HREF, out),
            ('mail', 'Почта', seo.EMAIL, f'mailto:{seo.EMAIL}', '')))
    return f'''<div class="chat" data-chat>
  <button type="button" class="fab chat__btn" aria-label="Написать нам" aria-expanded="false" aria-controls="chat-menu">{icon("chat", "chat__open")}{icon("close", "chat__close")}</button>
  <nav class="chat__menu" id="chat-menu" aria-label="Способы связи">{items}</nav>
</div>'''


# ---------------------------------------------------------------- страница
def _live_anchors(main):
    """Меню разделов страницы без пунктов, чьих блоков на ней нет (блок без материалов не выводится)."""
    def fix(m):
        return re.sub(r'<a href="#([^"]+)">.*?</a>', lambda a: a[0] if f'id="{a[1]}"' in main else '', m[0])
    return re.sub(r'(?s)<nav class="anchor-bar".*?</nav>', fix, main)


# Скрипт → признаки в разметке, при которых странице он нужен (пусто — всегда). Порядок важен: site.js первым
SCRIPTS = (('site.js', ()),
           ('effects.js', ('data-beams', 'data-waves', 'btn--primary', 'data-phrases', 'class="prov', 'stage__window', 'data-runners')),
           ('journal.js', ('data-journal', 'data-copy-link')),
           ('calc.js', ('data-price-calc',)),
           ('hero3d.js', ('data-hero3d',)))


# Разделы ниже экрана браузер не раскладывает, пока до них не дошли (.cv — site.css, высоты — site.js). Не включаем, когда
# страницу открывают сразу посередине — по якорю, обновлением или «назад»: место прокрутки считается по высотам разделов.
# Стоит до таблиц стилей: скрипт после них ждал бы их загрузки, а с ним и разбор всей страницы
CV_SCRIPT = ("<script>try{if(!location.hash&&performance.getEntriesByType('navigation')[0].type==='navigate')"
             "document.documentElement.classList.add('cv')}catch(e){}</script>")
# Страница, на ссылку которой навели или нажали, скачивается заранее. Только сам HTML: скрипты и счётчик при этом не запускаются
PREFETCH = '<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>'


def page(filename, main, current='', ds='../design-system/', lang='ru'):
    if isinstance(main, dict):           # статья журнала: свой текст на каждом языке
        main = main[lang]
    main = _live_anchors(main)
    if filename != 'contacts.html':      # там в первом экране только маленькие портреты у формы
        main = _hero_images(main)
    # Первый экран тёмный (.hero-dark); под ним — волны из тёмного в светлое, как над подвалом
    # Контакты — короткая тёмная страница: тёмный экран сразу переходит в тёмный подвал, без волн
    # (две волны подряд смотрелись лишними, просьба владельца 09.12.2026)
    flush = 'contacts-hero' in main
    if not flush and 'hero-tint' in main:
        # Окрашенный первый экран направления: волны внутри него, у нижнего края — его свечение и анимация
        # доходят до самых волн, а не обрываются тёмной полосой над ними
        i = main.index('</section>', main.index('hero-tint'))
        main = main[:i] + wave_band('up', 'wave-band--hero wave-band--in') + main[i:]
    elif not flush and 'hero-dark' in main:
        i = main.index('</section>', main.index('hero-dark')) + len('</section>')
        main = main[:i] + wave_band('up', 'wave-band--hero') + main[i:]
    body = f'''{header(current, lang)}
<main id="main">
{main}
</main>
{footer(not (flush or 'lead-dark' in main))}
{chat_widget()}'''
    if lang == 'en':
        body = i18n.translate(body, filename)
    # Вебвизор Метрики не записывает нажатия в полях: класс нужен самому полю, а не только форме
    body = re.sub(r'<(input|textarea) class="(?=input|textarea|tel__|footer__sub-input)', r'<\1 class="ym-disable-keys ', body)
    sprite, sprite_rest, missing = sprite_for(body)
    if missing:
        raise SystemExit(f'{filename}: нет иконок в спрайте: {missing}')
    extra = f' data-metrika="{seo.METRIKA_ID}"' if seo.METRIKA_ID else ''
    if filename == '404.html':
        tags = f'<title>{seo.tr("Страница не найдена — Nematic", lang)}</title>\n<meta name="robots" content="noindex">'
        if lang == 'ru':   # хостинг знает одну страницу 404 на весь сайт — из английской части переводим на английскую
            tags += '\n<script>if(location.pathname.startsWith("/en/"))location.replace("/en/404.html")</script>'
    else:
        tags = seo.head_tags(filename, body, lang)
    scripts = '\n'.join(f'<script src="js/{js}" defer></script>' for js, marks in SCRIPTS if not marks or any(m in body for m in marks))
    return f'''<!DOCTYPE html>
<html lang="{lang}"{extra}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{tags}
<meta name="theme-color" content="#0e0f15">
{CV_SCRIPT}
<link rel="preload" href="{ds}fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="{ds}brand/favicon/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{ds}brand/favicon/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="{ds}brand/favicon/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="{ds}css/tokens.css">
<link rel="stylesheet" href="{ds}css/components.css">
<link rel="stylesheet" href="css/site.css">
</head>
<body>
{sprite}
{body}
{assets.REST_MARK}{sprite_rest}
<script src="{ds}js/components.js" defer></script>
{scripts}
{PREFETCH}
</body>
</html>
'''

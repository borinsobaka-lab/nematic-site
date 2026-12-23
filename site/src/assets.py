"""Сжатие готовой папки: одна таблица стилей вместо трёх, общий файл иконок, скрипты без комментариев.

Работает только в сборке --dist: страницы для просмотра рядом с исходниками остаются как есть. Внешних программ не
нужно — сборка идёт и там, где ничего не установлено.
"""
import hashlib
import re
from collections import Counter

CSS_TOKEN = re.compile(r'''(?s)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|/\*.*?\*/|\s+''')
CSS_STRING = re.compile(r'''(?s)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')''')


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()[:10]


# ---------------------------------------------------------------- стили
def minify_css(css):
    """Стили без комментариев и лишних пробелов: до первой отрисовки браузер скачивает их целиком. Строки не трогаем."""
    parts = CSS_STRING.split(CSS_TOKEN.sub(lambda m: m[1] or ' ', css))
    parts[::2] = [re.sub(r'\s*([{};])\s*', r'\1', re.sub(r' +', ' ', s)) for s in parts[::2]]
    return ''.join(parts).strip()


def _blocks(css):
    """Правила верхнего уровня: (заголовок, тело); у строк вроде @import тела нет."""
    i = start = depth = 0
    head = ''
    for m in re.finditer(r'''(?s)"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]''', css):
        c = m[0]
        if c == '{':
            if not depth:
                head, start = css[i:m.start()], m.end()
            depth += 1
        elif c == '}':
            depth -= 1
            if not depth:
                yield head, css[start:m.start()]
                i = m.end()
        elif c == ';' and not depth:
            yield css[i:m.start()], None
            i = m.end()
    if depth or css[i:].strip():
        raise SystemExit(f'стили: непарная скобка около «{css[i:i + 80]}»')


def _selectors(head):
    """Список селекторов по запятым верхнего уровня: запятые внутри :is(…) не делят."""
    out, depth, cur = [], 0, ''
    for c in head:
        depth += (c in '([') - (c in ')]')
        if c == ',' and not depth:
            out.append(cur)
            cur = ''
        else:
            cur += c
    return [*out, cur]


def _outside_parens(sel):
    while (s := re.sub(r'\([^()]*\)', '', sel)) != sel:
        sel = s
    return sel


def purge_css(css, used):
    """Без правил, у которых в селекторе есть класс, не встречающийся нигде на сайте. used(класс) → нужен ли. Осторожно:
    классы внутри :is()/:not() не смотрим, при сомнении правило остаётся."""
    out = []
    for head, body in _blocks(css):
        if body is None:
            out.append(head + ';')
        elif re.match(r'@(?:media|supports|container|layer)\b', head):
            inner = purge_css(body, used)
            if inner:
                out.append(f'{head}{{{inner}}}')
        elif head.startswith('@'):
            out.append(f'{head}{{{body}}}')
        else:
            keep = [s for s in _selectors(head) if all(map(used, re.findall(r'\.(-?[A-Za-z_][\w-]*)', _outside_parens(s))))]
            if keep:
                out.append(f'{",".join(keep)}{{{body}}}')
    return ''.join(out)


def usage(html, js):
    """Какие классы встречаются на страницах и в скриптах. Скрипт мог собрать имя из частей ('icon--' + size) —
    тогда нужны все классы с таким началом."""
    words = set(re.findall(r'[\w-]+', html)) | set(re.findall(r'[\w-]+', js))
    starts = tuple(set(re.findall(r'''([a-z][\w-]*-)(?=['"`]|\$\{)''', js)))
    return lambda cls: cls in words or cls.startswith(starts)


# ---------------------------------------------------------------- скрипты
def strip_js(js):
    """Скрипт без комментариев, занимающих строку целиком, и без отступов. Комментарии в конце строк не трогаем: отличить
    их от строки или регулярного выражения без разбора языка нельзя. Комментарии шейдера уходят так же — они там не нужны."""
    js = re.sub(r'(?ms)^[ \t]*/\*.*?\*/[ \t]*$', '', js)
    return ''.join(line + '\n' for raw in js.split('\n') if (line := raw.strip()) and not line.startswith('//'))


# ---------------------------------------------------------------- иконки
SYMBOL = re.compile(r'(?s)<symbol id="([^"]+)".*?</symbol>\n?')
REST_MARK = '<!--icons-rest-->'
ICONS = '/icons.svg'


def share_icons(pages, min_pages=3):
    """Иконки ниже первого экрана, нужные трём и более страницам, — в один файл /icons.svg. Вшитыми они были двумя
    третями веса каждой страницы и скачивались заново на каждой. Иконки первого экрана и те, что рисуют скрипты, остаются
    в странице (lib.sprite_for): они видны сразу, без второго запроса. pages: ключ → HTML; возвращает (страницы, файл)."""
    split = {k: h.partition(REST_MARK) for k, h in pages.items()}
    count = Counter(m[1] for _, _, rest in split.values() for m in SYMBOL.finditer(rest))
    bodies = {m[1]: m[0].strip() for _, _, rest in split.values() for m in SYMBOL.finditer(rest)}
    shared = {n for n, c in count.items() if c >= min_pages}
    # Обращение «#…» внутри символа из чужого файла Safari не находит — такие (логотип) остаются в странице
    shared -= {n for n in shared if '#' in re.sub(r'#[0-9a-fA-F]{3,8}"', '', bodies[n])}
    svg = '<svg xmlns="http://www.w3.org/2000/svg">\n' + '\n'.join(bodies[n] for n in sorted(shared)) + '\n</svg>\n'
    url = f'{ICONS}?v={digest(svg)}'
    out = {}
    for k, (body, _, rest) in split.items():
        moved = {m[1] for m in SYMBOL.finditer(rest)} & shared
        body = re.sub(r'href="#([\w-]+)"', lambda m: f'href="{url}#{m[1]}"' if m[1] in moved else m[0], body)
        out[k] = body + SYMBOL.sub(lambda m: '' if m[1] in moved else m[0], rest)
    return out, svg

"""Английская версия сайта: готовая русская страница → та же страница по-английски.

Тексты правятся по-русски в data.py, pages.py и остальных, перевод лежит отдельно — словарь en.json
«русский кусок → английский». Кусок — это текст между блочными тегами целиком, со строчными тегами внутри:
«Частые <1>вопросы</1>». Теги пронумерованы и обезличены (<1>…</1>, <2/>), поэтому правка классов перевод не ломает.
Один кусок значит разное на разных страницах — ключ «кусок@файл.html» важнее общего.
Куска нет в словаре — на английской странице остаётся русский, а сборка перечисляет такие куски (missing).
"""
import json
import re
from pathlib import Path

DICT = Path(__file__).with_name('en.json')
EN = json.loads(DICT.read_text()) if DICT.exists() else {}
missing = {}          # кусок без перевода → страница, где встретился

CYR = re.compile('[А-Яа-яЁё]')
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
INLINE = {'a', 'abbr', 'b', 'br', 'code', 'em', 'i', 'img', 'kbd', 'mark', 's', 'small', 'span', 'strong', 'sub', 'sup', 'svg', 'time', 'u', 'wbr'}
WHOLE = {'h1', 'h2', 'h3', 'h4'}       # заголовок переводится целиком, даже когда весь текст — в его строчных тегах
KEEP_ATTRS = {'data-value', 'value'}   # уходит менеджеру вместе с заявкой — остаётся по-русски
TOKEN = re.compile(r'''(?s)<!--.*?-->|<(script|style)\b.*?</\1>|<[a-zA-Z/!](?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|<''')
MONEY = re.compile(r'(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)[ \u00a0\u202f]*₽')
THOUSANDS = re.compile(r'(?<![\d+(,.-])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?![\d-])')

PHONE = re.compile(r'(\+\d{1,3}[ \u00a0]\(?\d{2,3}[\d \u00a0()-]{6,})')   # номер телефона — не число: запятых в нём нет


def _commas(s):
    return re.sub(r'\s', ',', s)


def numbers(s):
    """119 000 ₽ → ₽119,000; 10 000 → 10,000."""
    parts = PHONE.split(s)
    parts[::2] = [THOUSANDS.sub(lambda m: _commas(m[0]), MONEY.sub(lambda m: '₽' + _commas(m[1]), p)) for p in parts[::2]]
    return ''.join(parts)


def norm(s):
    return re.sub(r'[ \t\r\n]+', ' ', s).strip()


def tr(s, where='', used=None):
    """Перевод одного куска; без кириллицы — только запись чисел и кавычек."""
    key = norm(s)
    if not CYR.search(key):
        return numbers(s)
    if used is not None:
        used.setdefault(key, where)
    en = EN.get(f'{key}@{where}', EN.get(key))
    if en is not None:
        lead, tail = re.match(r'\s*', s)[0], re.search(r'\s*$', s)[0]
        return lead + en + tail
    missing.setdefault(key, where)
    return s


class Node:
    __slots__ = ('tag', 'open', 'close', 'kids')

    def __init__(self, tag, open_='', close=''):
        self.tag, self.open, self.close, self.kids = tag, open_, close, []


def parse(html):
    root = Node('#root')
    stack = [root]
    for m in TOKEN.finditer(html):
        t = m[0]
        if m[1] or t.startswith('<!'):
            stack[-1].kids.append(Node('#raw', t))
        elif t.startswith('</'):
            name = t[2:-1].strip().lower()
            if stack[-1].tag != name:
                raise SystemExit(f'i18n: </{name}> закрывает <{stack[-1].tag}>: …{html[max(0, m.start() - 200):m.end()]}')
            stack.pop().close = t
        elif t[0] == '<' and len(t) > 1:
            n = Node(re.match(r'<([\w-]+)', t)[1].lower(), t)
            stack[-1].kids.append(n)
            if n.tag not in VOID and not t.endswith('/>'):
                stack.append(n)
        else:
            stack[-1].kids.append(Node('#text', t))
    return root


def _inline(n):
    return n.tag in ('#text', 'svg') or (n.tag in INLINE and all(map(_inline, n.kids)))


NO = ' translate="no"'               # такой узел на обеих версиях одинаков: переключатель языка


def _has_text(n):
    return NO not in n.open and _text_in(n) if n.tag[0] != '#' else _text_in(n)


def _text_in(n):
    return n.tag == '#text' and bool(CYR.search(n.open)) or n.tag != 'svg' and any(map(_has_text, n.kids))


def _any_text(n):
    return n.tag == '#text' and bool(n.open.strip()) or n.tag != 'svg' and any(map(_any_text, n.kids))


def raw(n):
    return n.open + ''.join(map(raw, n.kids)) + n.close


class Translator:
    def __init__(self, where, used=None):
        self.where, self.used = where, used

    def tr(self, s):
        return tr(s, self.where, self.used)

    def attrs(self, tag):
        """Все атрибуты с кириллицей: alt, aria-label, placeholder, data-msg-*…"""
        def one(m):
            v = m[3]
            if m[1] in KEEP_ATTRS or not CYR.search(v) and '₽' not in v:
                return m[0]
            return f'{m[1]}={m[2]}{self.tr(v)}{m[2]}'
        return re.sub(r'''(?s)([\w-]+)=(["'])(.*?)\2''', one, tag)

    def walk(self, n):
        if n.tag == '#text':
            return self.tr(n.open)
        if n.tag == '#raw':
            return n.open
        if NO in n.open:
            return raw(n)
        return self.attrs(n.open) + self.kids(n) + n.close

    def kids(self, n):
        if n.tag in WHOLE and all(map(_inline, n.kids)) and any(map(_has_text, n.kids)):
            return self.segment(n.kids, _any_text)
        out, run = [], []

        def flush():
            if any(k.tag == '#text' and CYR.search(k.open) for k in run):
                out.append(self.segment(run))
            else:
                out.extend(self.walk(k) for k in run)
            run.clear()
        for k in n.kids:
            if n.tag != 'svg' and _inline(k):
                run.append(k)
            else:
                flush()
                out.append(self.walk(k))
        flush()
        return ''.join(out)

    def segment(self, nodes, keep=_has_text):
        """Кусок с пронумерованными строчными тегами. Иконки и пробелы по краям в ключ не входят,
        а в обычном тексте — и крайние теги без кириллицы (keep); в заголовке порядок слов может поменяться, там берём всё."""
        def edge(k):
            return k.tag == '#text' and not k.open.strip() or k.tag != '#text' and not keep(k)
        a, b = 0, len(nodes)
        while a < b and edge(nodes[a]):
            a += 1
        while b > a and edge(nodes[b - 1]):
            b -= 1
        tags = []

        def flat(n):
            if n.tag == '#text':
                return n.open
            tags.append(n)
            i = len(tags)
            if n.tag == 'svg' or not n.kids:
                return f'<{i}/>'
            return f'<{i}>{"".join(map(flat, n.kids))}</{i}>'
        src = ''.join(map(flat, nodes[a:b]))

        def put(m):
            n = tags[int(m[2]) - 1]
            if m[3]:
                return self.walk(n)
            return n.close if m[1] else self.attrs(n.open)
        mid = re.sub(r'<(/?)(\d+)(/?)>', put, self.tr(src))
        return ''.join(map(self.walk, nodes[:a])) + mid + ''.join(map(self.walk, nodes[b:]))


def translate(html, where, used=None):
    t = Translator(where, used)
    return ''.join(map(t.walk, parse(html).kids))

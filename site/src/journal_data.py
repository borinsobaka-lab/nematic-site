"""Журнал: чтение статей из site/content/journal и проверка. Как вести — site/content/journal/README.md.

Здесь только данные, без разметки: их читают и страницы (journal.py), и поисковая часть (seo.py) — адреса статей,
заголовки, карта сайта. Ошибка в статье останавливает сборку: на сайте остаётся прежняя версия.
"""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import i18n

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'content' / 'journal'
MSK = timezone(timedelta(hours=3))

# код → (в фильтре, на карточке)
TYPES = {'case': ('Кейсы', 'Кейс'), 'practice': ('Практика', 'Практика'), 'analysis': ('Разборы', 'Разбор'),
         'interview': ('Разговоры', 'Разговор'), 'research': ('Исследования', 'Исследование'), 'news': ('Новости', 'Новость')}
TOPICS = {'event-management': 'Организация мероприятий', 'engagement': 'Вовлечение и геймификация',
          'registration-navigation': 'Регистрация и навигация', 'communication': 'Коммуникации и нетворкинг',
          'analytics': 'Аналитика и результаты', 'ai': 'Искусственный интеллект', 'development': 'Разработка и интеграции',
          'digital-products': 'Цифровые продукты'}
ROLES = {'author': 'Автор', 'guest_author': 'Приглашённый автор', 'interview_guest': 'Гость', 'expert': 'Эксперт', 'editor': 'Подготовил(а)'}
# блок → обязательные поля
BLOCKS = {'p': ('text',), 'h2': ('text',), 'h3': ('text',), 'list': ('items',), 'image': ('src', 'alt'), 'quote': ('text',),
          'callout': ('title', 'text'), 'summary': ('items',), 'table': ('head', 'rows'), 'metrics': ('items',), 'qa': ('question', 'answer')}
MONTHS = ('января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря')
MONTHS_EN = ('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December')

PEOPLE = json.loads((DIR / 'people.json').read_text())


def moment(s):
    """Дата без времени — полночь по Москве: так её понимает редактор."""
    d = datetime.fromisoformat(s)
    return (d if d.tzinfo else d.replace(tzinfo=MSK)).astimezone(MSK)


def date_text(s, lang='ru'):
    d = moment(s)
    return f'{MONTHS_EN[d.month - 1]} {d.day}, {d.year}' if lang == 'en' else f'{d.day} {MONTHS[d.month - 1]} {d.year}'


def plain(s):
    """Текст без строчной разметки."""
    return re.sub(r'\*\*|==|(?<!\w)\*(?=\S)|(?<=\S)\*(?!\w)', '', re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', s))


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for i in x:
            yield from _strings(i)
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in ('type', 'src', 'id', 'person', 'focus'):
                yield from _strings(v)


def minutes(a):
    """Время чтения: слова / 180, вверх."""
    return max(1, -(-len(' '.join(plain(s) for s in _strings([a['lead'], a['body']])).split()) // 180))


def _check(a, where):
    def bad(what):
        raise SystemExit(f'журнал, {where}: {what}')
    for k in ('slug', 'type', 'title', 'excerpt', 'lead', 'publishedAt', 'contributors', 'cover', 'body', 'seoTitle', 'seoDescription'):
        if not a.get(k):
            bad(f'не заполнено поле {k}')
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a['slug']):
        bad('slug — латиница, цифры и дефисы')
    if a['type'] not in TYPES or not a['topics'] or set(a['topics']) - set(TOPICS):
        bad('неизвестный type или topics')
    for c in a['contributors']:
        if c['person'] not in PEOPLE or c['role'] not in ROLES:
            bad(f'нет человека {c["person"]} в people.json или роли {c["role"]}')
    for i, b in enumerate(a['body']):
        if b.get('type') not in BLOCKS or any(not b.get(k) for k in BLOCKS[b['type']]):
            bad(f'блок {i}: неизвестный type или пустое поле')
        if b.get('person', a['contributors'][0]['person']) not in PEOPLE:
            bad(f'блок {i}: нет человека {b["person"]}')
    for src in [a['cover']['src'], *(b['src'] for b in a['body'] if b['type'] == 'image')]:
        if not (ROOT / src).is_file():
            bad(f'нет картинки site/{src}')


def _shape(b):
    return b['type'], b.get('src'), b.get('person'), [len(b.get(k, [])) for k in ('items', 'rows', 'answer') if isinstance(b.get(k, []), list)]


def _load():
    out = []
    for f in sorted((DIR / 'articles').glob('*.json')):
        a = json.loads(f.read_text())
        if a.get('draft'):
            continue
        _check(a, f.name)
        a['id'], a['page'] = f.stem, f'journal-{a["slug"]}.html'
        a['people'] = [(c['person'], c['role']) for c in a['contributors']]
        a['en'] = a
        en = DIR / 'en' / f.name
        if en.is_file():   # перевод — тот же файл без служебных полей; строение обязано совпадать
            t = json.loads(en.read_text())
            if list(map(_shape, t['body'])) != list(map(_shape, a['body'])):
                raise SystemExit(f'журнал: en/{f.name} — блоки не совпадают с русской статьёй')
            a['en'] = {**a, **t, 'cover': {**a['cover'], **t['cover']}}
        out.append(a)
    if len({a['slug'] for a in out}) != len(out):
        raise SystemExit('журнал: у двух статей один slug')
    return sorted(out, key=lambda a: (moment(a['publishedAt']), a['id']), reverse=True)


ARTICLES = _load()
BY_ID = {a['id']: a for a in ARTICLES}


def card_title(a):
    return a.get('cardTitle') or a['title']


def seo_title(a):
    return f'{a["seoTitle"]} — Nematic'


def _register():
    """Карточки статей стоят и на других страницах — их английский текст берётся из переводов статей, а не из en.json."""
    def add(ru, en):
        for k, v in ((ru, en), (f'<1>{ru}</1>', f'<1>{en}</1>')):
            i18n.EN.setdefault(i18n.norm(k), v)
    for a in ARTICLES:
        n = minutes(a)
        add(f'{n} мин', f'{n} min')
        add(date_text(a['publishedAt']), date_text(a['publishedAt'], 'en'))
        if a.get('updatedAt'):
            add('Обновлено ' + date_text(a['updatedAt']), 'Updated ' + date_text(a['updatedAt'], 'en'))
        t = a['en']
        if t is a:
            continue
        for ru, en in ((card_title(a), card_title(t)), (a['excerpt'], t['excerpt']), (a['cover']['alt'], t['cover']['alt']),
                       (seo_title(a), seo_title(t)), (a['seoDescription'], t['seoDescription'])):
            add(ru, en)


_register()

PAGES = {a['page']: (f'/journal/{a["slug"]}/', seo_title(a), a['seoDescription'], f'journal/{a["id"]}') for a in ARTICLES}
BY_PAGE = {a['page']: a for a in ARTICLES}

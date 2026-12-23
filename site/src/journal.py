"""Nematic Журнал: страница журнала, статья и блоки журнала на главной и на страницах продуктов. Данные — journal_data.py,
стили — site.css (раздел «Журнал»), фильтры и поиск — js/journal.js. Карточка одна на все места, форму задаёт класс.
"""
import html as _html
import re

import seo
from journal_data import ARTICLES, BY_ID, PEOPLE, ROLES, TOPICS, TYPES, card_title, date_text, minutes
from lib import arrow, btn, cta_band, crumbs, icon, img, section

NAME = 'Nematic <span class="dname dname--journal">Журнал</span>'
FEATURED = 3          # сколько свежих статей в первом экране журнала
PAGE_SIZE = 12        # порция ленты; число уходит в js/journal.js

# Какие статьи показать под вопросами: по смыслу страницы. Страницы нет в списке — три самые свежие
PICKS = {
    'app': ('2026-09-participant-route-dialogue', '2026-08-personalized-event', '2026-08-networking-path'),
    'registration': ('2026-09-platform-check', '2026-09-exhibition-services-conversation', '2026-08-personalized-event'),
    'checkin': ('2026-09-platform-check', '2026-09-exhibition-services-conversation', '2026-10-exhibition-tech-autumn'),
    'interactive': ('2026-09-event-gamification', '2026-07-team-building-that-works', '2026-08-networking-path'),
    'map': ('2026-09-exhibition-services-conversation', '2026-09-participant-route-dialogue', '2026-10-exhibition-tech-autumn'),
    'chatbot': ('2026-08-personalized-event', '2026-08-networking-path', '2026-09-participant-route-dialogue'),
    'quest': ('2026-09-event-gamification', '2026-07-team-building-that-works', '2026-08-networking-path'),
    'learning': ('2026-07-team-building-that-works', '2026-09-event-gamification', '2026-08-networking-path'),
    'studio': ('2026-09-event-gamification', '2026-07-team-building-that-works', '2026-08-personalized-event'),
    'development': ('2026-10-1mice-industry-network', '2026-09-platform-check', '2026-09-participant-route-dialogue'),
}


# ---------------------------------------------------------------- карточка
def _focus(x):
    return f' style="object-position:{x["focus"]}"' if x.get('focus') and x['focus'] != '50% 50%' else ''


def _avatar(pid):
    p = PEOPLE[pid]
    return img(p['avatar'], '', f' class="java"{_focus(p)}')


def _meta(a):
    d = date_text(a['publishedAt'])
    return (f'<div class="jmeta"><div class="jmeta__type">{TYPES[a["type"]][1]}</div><div><time datetime="{a["publishedAt"][:10]}">{d}</time></div>'
            f'<div>{minutes(a)} мин</div></div>')


def card(a, form='', level='h3', extra=''):
    """form: '' — обложка сверху, 'lead' — крупная, 'row' — обложка слева. Ссылка одна — заголовок, её область — вся карточка."""
    names = ''.join(f'<div>{PEOPLE[p]["name"]}</div>' for p, _ in a['people'])
    return (f'<article class="jcard{f" jcard--{form}" if form else ""}"{extra}>'
            f'<div class="jcard__cover">{img(a["cover"]["src"], a["cover"]["alt"], _focus(a["cover"]), "jlead" if form == "lead" else "jcard")}</div>'
            f'<div class="jcard__body">{_meta(a)}<{level} class="jcard__title"><a href="{a["page"]}">{card_title(a)}</a></{level}>'
            f'<p class="jcard__text">{a["excerpt"]}</p>'
            f'<div class="jcard__who"><div class="javas">{"".join(_avatar(p) for p, _ in a["people"])}</div><div class="jnames">{names}</div></div></div></article>')


# ---------------------------------------------------------------- блоки на других страницах
def home_block(cls='section--soft'):
    """Главная: одна крупная статья, две рядом и три под ними; внизу — темы, каждая ведёт в журнал с готовым фильтром."""
    a = ARTICLES[:6]
    chips = ''.join(f'<a class="chip chip--outline" href="journal.html?topic={t}#materials">{TOPICS[t]}</a>' for t in _used_topics())
    return section(f'''<div class="section-head"><div class="section-head__text"><h2 class="t-display">{NAME}</h2>
<p class="t-lead">О мероприятиях, технологиях и опыте команд, которые их создают: кейсы, разборы и разговоры с экспертами.</p></div>{btn("Читать журнал", "journal.html", "secondary", "", True)}</div>
<div class="jmosaic reveal">{card(a[0], "lead")}<div class="jmosaic__side">{"".join(card(x, "row") for x in a[1:3])}</div></div>
<div class="jgrid jgrid--tail reveal">{"".join(card(x) for x in a[3:])}</div>
<div class="jtopics"><div class="t-label">Темы</div><div class="jtopics__list">{chips}</div></div>''', cls, 'journal')


def compact_block(key, cls=''):
    """Страница продукта или направления: заголовок строкой и три небольшие карточки."""
    items = [BY_ID[i] for i in PICKS[key]] if key in PICKS else ARTICLES[:3]
    return section(f'''<div class="jcompact__head"><h2 class="t-h2">{NAME}</h2>{arrow("Все материалы", "journal.html")}</div>
<div class="jgrid jgrid--compact">{"".join(card(x, "row") for x in items)}</div>''', ('section--tight ' + cls).strip(), 'journal')


# ---------------------------------------------------------------- страница журнала
def _used_topics():
    return [t for t in TOPICS if any(t in a['topics'] for a in ARTICLES)]


def journal_page():
    top, rest = ARTICLES[:FEATURED], ARTICLES[FEATURED:]
    hero = f'''<section class="hero hero--page hero-dark on-dark jhero"><div class="container">
{crumbs([("Главная", "index.html"), ("Журнал", None)])}
<div class="hero-page__copy"><h1 class="t-display">{NAME}</h1>
<p class="t-lead">Кейсы, разборы и разговоры с экспертами: как делать мероприятия, вовлекать участников и применять технологии в работе.</p></div>
<div class="jmosaic">{card(top[0], "lead", "h2")}<div class="jmosaic__side">{"".join(card(x, "row", "h2") for x in top[1:])}</div></div>
</div></section>'''
    counts = [(t, sum(a['type'] == t for a in ARTICLES)) for t in TYPES]
    tabs = f'<button class="tab" type="button" data-jtype="" aria-pressed="true"><span>Все</span><span class="jcount">{len(ARTICLES)}</span></button>' + ''.join(
        f'<button class="tab" type="button" data-jtype="{t}" aria-pressed="false"><span>{TYPES[t][0]}</span><span class="jcount">{n}</span></button>' for t, n in counts if n)
    opts = '<div class="select__opt" role="option" data-value="all" aria-selected="true">Все темы</div>' + ''.join(
        f'<div class="select__opt" role="option" data-value="{t}" aria-selected="false">{TOPICS[t]}</div>' for t in _used_topics())
    def feed(a, hidden):
        return card(a, extra=f' data-jtype="{a["type"]}" data-topics="{" ".join(a["topics"])}"' + (' data-top hidden' if hidden else ''))
    cards = ''.join(feed(a, True) for a in top) + ''.join(feed(a, False) for a in rest)
    materials = section(f'''<h2 class="t-display">Все <span class="text-dim">материалы</span></h2>
<div class="jbar">
  <div class="tabs tabs--outline jbar__types" role="group" aria-label="Тип публикации">{tabs}</div>
  <div class="jbar__tools">
    <div class="select" data-select><input type="hidden" name="jtopic" value="all"><button type="button" class="select__btn" data-empty="false" aria-haspopup="listbox" aria-expanded="false" aria-label="Тема"><span class="select__value">Все темы</span>{icon("chevron-down")}</button><div class="select__list" role="listbox">{opts}</div></div>
    <div class="input-search">{icon("search")}<input class="input" type="search" id="jsearch" placeholder="Поиск по журналу" aria-label="Поиск по журналу" autocomplete="off"></div>
  </div>
</div>
<div class="jfound" hidden><div role="status" data-found></div><button class="link" type="button" data-reset>Сбросить фильтры</button></div>
<div class="jgrid" data-feed>{cards}</div>
<div class="jempty" hidden><h3 class="t-h4">Подходящих материалов пока нет</h3><p class="t-secondary">Попробуйте выбрать другую тему или сбросить фильтры.</p><button class="btn btn--secondary btn--md" type="button" data-reset>Сбросить фильтры</button></div>
<div class="jmore" hidden><button class="btn btn--secondary" type="button" data-more>Показать ещё</button></div>''', '', 'materials').replace('<section ', f'<section data-journal="{PAGE_SIZE}" ', 1)
    return ('journal.html', hero + materials + _cta(), 'journal')


def _cta():
    return cta_band('Обсудим <span class="text-dim">вашу задачу</span>', 'Расскажите о мероприятии, обучении или системе под ваш бизнес. Подскажем, с чего начать.')


# ---------------------------------------------------------------- статья
def inline(s):
    """**жирный**, *курсив*, ==выделенная мысль==, [ссылка](адрес). Остальное — текст: HTML из статьи на страницу не попадает."""
    s = _html.escape(s, quote=False)

    def link(m):
        href = m[2]
        if re.match(r'https?://', href):
            return f'<a class="link" href="{_html.escape(href)}" target="_blank" rel="noopener">{m[1]}</a>'
        if href.split('#')[0] not in seo.PAGES:
            raise SystemExit(f'журнал: ссылка в никуда — {href}')
        return f'<a class="link" href="{href}">{m[1]}</a>'
    s = re.sub(r'\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)', link, s)
    s = re.sub(r'\*\*(\S(?:.*?\S)?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'==(\S(?:.*?\S)?)==', r'<mark>\1</mark>', s)
    return re.sub(r'(?<![\w*])\*(\S(?:[^*]*?\S)?)\*(?![\w*])', r'<em>\1</em>', s)


def _anchor(b, i):
    return b.get('id') or f'part-{i}'


def _caption(b):
    text = ' · '.join(filter(None, (b.get('caption'), b.get('credit'))))
    return f'<figcaption>{inline(text)}</figcaption>' if text else ''


def _block(b, i):
    t = b['type']
    if t == 'p':
        return f'<p>{inline(b["text"])}</p>'
    if t == 'h2':
        return f'<h2 id="{_anchor(b, i)}">{inline(b["text"])}</h2>'
    if t == 'h3':
        return f'<h3>{inline(b["text"])}</h3>'
    if t == 'list':
        tag = 'ol' if b.get('ordered') else 'ul'
        return f'<{tag}>{"".join(f"<li>{inline(x)}</li>" for x in b["items"])}</{tag}>'
    if t == 'image':
        return f'<figure>{img(b["src"], _html.escape(b["alt"]), "", "jtext")}{_caption(b)}</figure>'
    if t == 'quote':
        who = PEOPLE[b['person']]['name'] if b.get('person') else b.get('name', '')
        return f'<figure class="jquote"><blockquote>{inline(b["text"])}</blockquote>{f"<figcaption>{who}</figcaption>" if who else ""}</figure>'
    if t == 'callout':
        return f'<div class="jnote" role="note"><div class="jnote__title">{inline(b["title"])}</div><p>{inline(b["text"])}</p></div>'
    if t == 'summary':
        return (f'<div class="jsum"><div class="jsum__title">{inline(b.get("title") or "Коротко")}</div>'
                f'<ul>{"".join(f"<li>{inline(x)}</li>" for x in b["items"])}</ul></div>')
    if t == 'table':
        cap = f'<caption>{inline(b["caption"])}</caption>' if b.get('caption') else ''
        head = ''.join(f'<th scope="col">{inline(x)}</th>' for x in b['head'])
        rows = ''.join('<tr>' + ''.join(f'<td>{inline(x)}</td>' for x in r) + '</tr>' for r in b['rows'])
        return f'<div class="jtable" tabindex="0"><table>{cap}<thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>'
    if t == 'metrics':
        return '<dl class="jmetrics">' + ''.join(f'<div><dt>{inline(x["label"])}</dt><dd>{inline(x["value"])}</dd></div>' for x in b['items']) + '</dl>'
    who = ''
    if p := b.get('person'):
        who = f'<div class="jqa__who">{_avatar(p)}<div>{PEOPLE[p]["name"]}</div></div>'
    return f'<div class="jqa"><p class="jqa__q">{inline(b["question"])}</p>{who}{"".join(f"<p>{inline(x)}</p>" for x in b["answer"])}</div>'


def _byline(pid, role):
    p = PEOPLE[pid]
    job = f'<div class="jby__job">{p["job"]}</div>' if p.get('job') else ''
    return f'<div class="jby">{_avatar(pid)}<div><div class="jby__role">{ROLES[role]}</div><div class="jby__name">{p["name"]}</div>{job}</div></div>'


def related(a, limit=3):
    """«Ещё по теме»: больше общих тем — выше, затем новее. ARTICLES уже от новых к старым, сортировка устойчивая."""
    mine = set(a['topics'])
    return sorted((x for x in ARTICLES if x is not a and mine & set(x['topics'])), key=lambda x: -len(mine & set(x['topics'])))[:limit]


def _article(a, t):
    """a — статья с её данными, t — тексты на языке страницы. Подписи («Автор», дата) на английской странице переводит i18n."""
    heads = [(_anchor(b, i), b['text']) for i, b in enumerate(t['body']) if b['type'] == 'h2']
    links = ''.join(f'<a href="#{i}">{inline(x)}</a>' for i, x in heads)
    updated = f'<div>Обновлено {date_text(a["updatedAt"])}</div>' if a.get('updatedAt') and date_text(a['updatedAt']) != date_text(a['publishedAt']) else ''
    meta = _meta(a).removesuffix('</div>') + updated + '</div>'
    cover = t['cover']
    bios = ''.join(f'<div class="jbio">{_avatar(p)}<div><div class="t-h5">{PEOPLE[p]["name"]}</div><div class="jby__job">{PEOPLE[p].get("job", "")}</div>'
                   f'<p>{PEOPLE[p]["bio"]}</p></div></div>' for p, _ in a['people'] if PEOPLE[p].get('bio'))
    copy = f'<button class="btn btn--secondary btn--md" type="button" data-copy-link>{icon("link")}<span>Скопировать ссылку</span></button>'
    chips = ''.join(f'<a class="chip chip--outline" href="journal.html?topic={x}#materials">{TOPICS[x]}</a>' for x in a['topics'])
    return f'''<section class="hero hero--page hero-dark on-dark jhero"><div class="container">
{crumbs([("Главная", "index.html"), ("Журнал", "journal.html"), (card_title(t), None)])}
<div class="jtop"><div class="jtop__copy">{meta}<h1 class="t-h1">{t["title"]}</h1><div class="jbys">{"".join(_byline(*p) for p in a["people"])}</div></div>
<figure class="jtop__cover">{img(cover["src"], _html.escape(cover["alt"]), _focus(cover) + " data-lcp", "jtop")}{_caption(cover)}</figure></div>
</div></section>
<section class="section jarticle" data-article><div class="container jlayout">
<div class="jprose">
<div class="jlead">{"".join(f"<p>{inline(x)}</p>" for x in t["lead"])}</div>
<details class="jtoc-m"><summary>Содержание{icon("chevron-down")}</summary><nav aria-label="Содержание">{links}</nav></details>
{"".join(_block(b, i) for i, b in enumerate(t["body"]))}
{bios}
<div class="jend"><div class="jtopics"><div class="t-label">Темы материала</div><div class="jtopics__list">{chips}</div></div><div class="jend__row">{copy}{arrow("Все материалы журнала", "journal.html")}</div></div>
</div>
<aside class="jaside"><div class="t-label">Содержание</div><nav class="toc" data-spy aria-label="Содержание">{links}</nav></aside>
</div></section>
{section(f'<h2 class="t-h2">Ещё по теме</h2><div class="jgrid mt-8">{"".join(card(x) for x in related(a))}</div>', 'section--soft section--tight', 'related')}
{_cta()}'''


def article_page(a):
    return (a['page'], {'ru': _article(a, a), 'en': _article(a, a['en'])}, 'journal')


def all_pages():
    return [journal_page(), *map(article_page, ARTICLES)]

"""Поисковая часть сайта: адреса страниц, заголовки для выдачи, микроразметка, robots.txt, карта сайта, контакты.

Страницы внутри генератора зовутся по-старому — events-app.html: так на них ссылаются тексты. Публичный адрес
(/events/app/) ставит publish() при сборке для публикации, по таблице PAGES. Новая страница — строка в PAGES.
"""
import html as _html
import json
import os
import re

import i18n
import journal_data as journal

SITE_URL = 'https://nematic.ru'

# Контакты: подвал, кнопка чата, страница «Контакты», политика, микроразметка. Меняются здесь, в одном месте
PHONE, PHONE_HREF = '+7 999 806-02-03', '+79998060203'
EMAIL = 'info@nematic.ru'
TELEGRAM, TELEGRAM_HREF = '@nematic_chat', 'https://t.me/nematic_chat'
WHATSAPP, WHATSAPP_HREF = '+995 591 099 719', 'https://wa.me/995591099719'
# Юрлицо по листу записи ЕГРЮЛ от 18.12.2026: подвал, политика, микроразметка. Меняется здесь, в одном месте.
# Номер квартиры на сайте не показываем (решение владельца 22.12.2026)
COMPANY = {
    'short': 'ООО «Нематик»', 'full': 'Общество с ограниченной ответственностью «Нематик»',
    'inn': '2100036068', 'kpp': '210001001', 'ogrn': '1262100006046', 'okved': '62.01',
    'okved_name': 'Разработка компьютерного программного обеспечения',
    'postcode': '429965', 'region': 'Чувашская Республика', 'city': 'Новочебоксарск', 'street': 'ул. Первомайская, д. 8',
}
COMPANY['address'] = '{postcode}, {region}, г. {city}, {street}'.format(**COMPANY)
STATUS_URL = 'https://status.eventbase.cc/status/ru'
# Приёмник заявок — маршрут /api/lead админки на российском сервере, дальше Telegram-группа
LEAD_ENDPOINT = 'https://admin.eventbase.cc/api/lead'

# Пусто — тега или счётчика на сайте нет. Значения выдают Метрика, Вебмастер и Search Console; они не секретны
METRIKA_ID = os.environ.get('NM_METRIKA_ID', '115268442')
YANDEX_VERIFICATION = os.environ.get('NM_YANDEX_VERIFICATION', '1a9c0db15de39bc2')
GOOGLE_VERIFICATION = os.environ.get('NM_GOOGLE_VERIFICATION', 'ucookdZ6gugpcbAkl4-IeCKMCTZybjpzWMcWDIhDwl8')
# Ключ IndexNow публичный по устройству протокола: он же лежит файлом в корне сайта
INDEXNOW_KEY = '7c1e94b2d05f4a6e8b3f'

# файл генератора → (адрес, заголовок в выдаче, описание, имя карточки соцсетей)
PAGES = {
    'index.html': ('/', 'Nematic — ИИ-сервисы для мероприятий, обучения и бизнеса',
        'Приложение и регистрация для мероприятий, платформа обучения сотрудников, бизнес-игры и ИИ-видео, заказная разработка. Каждое направление подключается отдельно.', 'index'),
    'ai.html': ('/ai/', 'ИИ для мероприятий и обучения сотрудников — Nematic',
        'ИИ-помощник участника, персональные рекомендации, голосовой ввод, ответы чат-бота и курс из документа. Работает на GigaChat и YandexGPT, данные в России.', 'ai'),
    'solutions.html': ('/solutions/', 'Решения для ивент-отделов, агентств, HR и маркетинга — Nematic',
        'Готовые наборы продуктов под задачи команды: ивент-отделу, агентству, HR и обучению, внутренним коммуникациям, маркетингу, руководителям и ИТ.', 'solutions'),
    'contacts.html': ('/contacts/', 'Контакты Nematic: телефон, почта, заявка',
        f'Свяжитесь с Nematic: {PHONE}, {EMAIL}, Telegram, WhatsApp. Расскажите о задаче — ответим в течение рабочего дня.', 'contacts'),
    'policy.html': ('/policy/', 'Политика обработки персональных данных — Nematic',
        'Как Nematic обрабатывает персональные данные посетителей сайта: цели, условия, сроки, права субъекта и порядок отзыва согласия.', 'index'),
    'events.html': ('/events/', 'Платформа для организации мероприятий и конференций — Nematic',
        'Приложение мероприятия от 119 000 ₽ и мини-сервисы: регистрация и билеты, QR-вход, голосования, карта, чат-бот и квесты. Калькулятор стоимости.', 'events'),
    'events-app.html': ('/events/app/', 'Мобильное приложение и онлайн-платформа для мероприятий — Nematic',
        'Приложение участника на телефон и онлайн-платформа в браузере под вашим брендом: программа, трансляции, чаты, ИИ-помощник. От 119 000 ₽ за мероприятие.', 'events-app'),
    'events-registration.html': ('/events/registration/', 'Онлайн-регистрация на мероприятие и продажа билетов — Nematic',
        'Страница мероприятия, анкета, оплата, билет с QR-кодом, промокоды и лист ожидания. Отдельным сервисом — 49 000 ₽, в приложении мероприятия — 9 900 ₽.', 'events-registration'),
    'events-checkin.html': ('/events/checkin/', 'Регистрация гостей по QR-коду и печать бейджей — Nematic',
        'Регистрация на мероприятии: сканирование QR-кодов на входе и в залах со своих телефонов, даже без связи, и печать бейджей. 49 000 ₽ за мероприятие.', 'events-checkin'),
    'events-interactive.html': ('/events/interactive/', 'Голосования и квизы на мероприятии с телефона — Nematic',
        'Голосования, квизы, облако слов, сбор идей и розыгрыши: участники отвечают в приложении мероприятия или по QR-коду, результаты — на экране. От 9 900 ₽ за мероприятие.', 'events-interactive'),
    'events-map.html': ('/events/map/', 'Интерактивная карта выставки и мероприятия — Nematic',
        'Планы этажей, поиск залов и стендов, карточки партнёров и ИИ-помощник по площадке. Гость открывает карту по ссылке или QR-коду. От 9 900 ₽.', 'events-map'),
    'events-chatbot.html': ('/events/chatbot/', 'Чат-бот для мероприятия в Telegram и MAX — Nematic',
        'Один сценарий для Telegram, MAX и приложения: конструктор без программиста, заявки, рассылки и ответы ИИ по материалам мероприятия. От 9 900 ₽.', 'events-chatbot'),
    'events-quest.html': ('/events/quest/', 'Корпоративный квест под ключ на планшетах и телефонах — Nematic',
        'Командный квест для сотрудников и гостей: детектив, космос, комикс или ваша тема. Сценарий, задания, штаб и рейтинг. На телефонах, компьютере или iPad.', 'events-quest'),
    'learning.html': ('/learning/', 'Платформа обучения сотрудников (LMS) с базой знаний и ИИ — Nematic',
        'Корпоративная платформа обучения (LMS): курсы и тесты, база знаний, адаптация новичков, ИИ-тренажёры продаж и отчёты. Для компаний, сетей и франшиз.', 'learning'),
    'studio.html': ('/content/', 'Бизнес-игры, ИИ-видео и обучающие курсы для компаний — Nematic',
        'Бизнес-игры и программы развития персонала, ролики с генеративным ИИ, обучающие курсы, квизы, квесты и тимбилдинги — от сценария до проведения.', 'studio'),
    'journal.html': ('/journal/', 'Журнал о мероприятиях и технологиях: кейсы и практика — Nematic',
        'Кейсы, практические рекомендации, разговоры и разборы о мероприятиях, вовлечении участников и цифровых решениях.', 'journal'),
    'development.html': ('/development/', 'Заказная разработка приложений, порталов и CRM — Nematic',
        'Мобильные приложения, сайты и сервисы для компании, корпоративные порталы, CRM и аналитика с интеграцией 1С. Начать можно без технического задания.', 'development'),
}
PAGES |= journal.PAGES   # статьи журнала: адреса и заголовки — из site/content/journal


# Русская версия — в корне сайта, английская — те же адреса с приставкой /en
LANGS = {'ru': '', 'en': '/en'}
LOCALES = {'ru': 'ru_RU', 'en': 'en_US'}


def url(fn, lang='ru'):
    return LANGS[lang] + PAGES[fn][0]


def all_paths():
    """Адреса всех страниц на всех языках: карта сайта, IndexNow, проверка."""
    return [url(fn, lang) for lang in LANGS for fn in PAGES]


def tr(s, lang):
    return i18n.tr(s, 'seo.py') if lang == 'en' else s


def alternates(fn):
    """Пары языковых версий для поисковиков; по умолчанию — русская."""
    return [(lang, SITE_URL + url(fn, lang)) for lang in LANGS] + [('x-default', SITE_URL + url(fn))]


def og_image(fn, lang):
    return f'{SITE_URL}/media/og/{"en/" if lang == "en" else ""}{PAGES[fn][3]}.jpg'


# ---------------------------------------------------------------- <head>
def _attr(s):
    return _html.escape(s, quote=True)


def head_tags(fn, body, lang='ru'):
    title, desc = (tr(s, lang) for s in PAGES[fn][1:3])
    page_url, image = SITE_URL + url(fn, lang), og_image(fn, lang)
    tags = [f'<title>{_attr(title)}</title>',
            f'<meta name="description" content="{_attr(desc)}">',
            f'<link rel="canonical" href="{page_url}">',
            *(f'<link rel="alternate" hreflang="{code}" href="{href}">' for code, href in alternates(fn)),
            '<meta name="robots" content="max-snippet:-1, max-image-preview:large, max-video-preview:-1">',
            f'<meta property="og:type" content="{"article" if fn in journal.BY_PAGE else "website"}">', '<meta property="og:site_name" content="Nematic">',
            '<meta property="og:locale" content="' + LOCALES[lang] + '">', f'<meta property="og:url" content="{page_url}">',
            f'<meta property="og:title" content="{_attr(title)}">', f'<meta property="og:description" content="{_attr(desc)}">',
            f'<meta property="og:image" content="{image}">', '<meta property="og:image:width" content="1200">',
            '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">']
    if YANDEX_VERIFICATION:
        tags.append(f'<meta name="yandex-verification" content="{_attr(YANDEX_VERIFICATION)}">')
    if GOOGLE_VERIFICATION:
        tags.append(f'<meta name="google-site-verification" content="{_attr(GOOGLE_VERIFICATION)}">')
    ld = json.dumps(graph(fn, body, lang), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    tags.append(f'<script type="application/ld+json">{ld}</script>')
    return '\n'.join(tags)


# ---------------------------------------------------------------- микроразметка
def _text(s):
    """Видимый текст куска страницы: в разметку для поиска уходит ровно то, что читает человек."""
    s = re.sub(r'(?s)<svg\b.*?</svg>', '', s)
    s = re.sub(r'</(?:p|li|ul|ol)>', ' ', s)
    return re.sub(r'\s+', ' ', _html.unescape(re.sub(r'<[^>]+>', '', s))).strip()


def _faq(body):
    a = body.find('id="faq"')
    if a < 0:
        return []
    block = body[a:body.index('</section>', a)]
    return [(_text(q), _text(ans)) for q, ans in re.findall(
        r'(?s)<button class="acc-trigger"[^>]*>(.*?)</button><div class="acc-panel"><div><div class="acc-panel__inner">(.*?)</div></div></div>', block)]


def _crumbs(body):
    m = re.search(r'(?s)<nav class="crumbs".*?</nav>', body)
    return [(_text(t), h) for h, t in re.findall(r'<(?:a href="([^"]+)"|span aria-current="page")>(.*?)</(?:a|span)>', m[0])] if m else []


def _offers(fn):
    from pricing import APP, SOLO, IN_APP
    if fn == 'events-app.html':
        low, high = APP['basic'], APP['full']
    elif fn == 'events-quest.html':
        from pricing import IPAD
        low, high = IN_APP, IPAD
    elif fn.startswith('events-'):
        low, high = IN_APP, SOLO
    else:
        return None
    return {'@type': 'AggregateOffer', 'priceCurrency': 'RUB', 'lowPrice': low, 'highPrice': high}


SERVICE_TYPES = {
    'events.html': 'Платформа для мероприятий', 'learning.html': 'Платформа обучения сотрудников',
    'studio.html': 'Бизнес-игры, видео и обучающий контент', 'development.html': 'Заказная разработка программного обеспечения',
}


def _founders(fn, lang):
    """Основатели — только на главной: разметка описывает то, что на странице видно."""
    if fn != 'index.html':
        return {}
    from pages import FOUNDERS
    return {'founder': [{'@type': 'Person', 'name': tr(name, lang), 'jobTitle': tr(role, lang), 'description': tr(bio, lang),
                         'image': f'{SITE_URL}/media/team/{key}.webp'} for key, name, role, bio, *_ in FOUNDERS]}


def _journal(fn, lang, org, page):
    """Статья с авторами или список статей на странице журнала."""
    if fn == 'journal.html':
        return [{'@type': 'ItemList', '@id': f'{SITE_URL}{url(fn, lang)}#articles', 'numberOfItems': len(journal.ARTICLES), 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'url': SITE_URL + url(a['page'], lang), 'name': a[lang]['title'] if lang == 'en' else a['title']}
            for i, a in enumerate(journal.ARTICLES, 1)]}]
    a = journal.BY_PAGE[fn]
    t = a['en'] if lang == 'en' else a
    people = {p: f'{SITE_URL}/journal/#person-{p}' for p, _ in a['people']}
    by = [{'@id': people[p]} for p, role in a['people'] if role in ('author', 'guest_author')]
    others = [{'@id': people[p]} for p, role in a['people'] if role not in ('author', 'guest_author')]
    node = {'@type': 'NewsArticle' if a['type'] == 'news' else 'Article', '@id': f'{SITE_URL}{url(fn, lang)}#article', 'headline': t['title'],
            'description': t['excerpt'], 'url': SITE_URL + url(fn, lang), 'mainEntityOfPage': {'@id': page}, 'inLanguage': lang,
            'image': [f'{SITE_URL}/{a["cover"]["src"]}'], 'datePublished': journal.moment(a['publishedAt']).isoformat(),
            'dateModified': journal.moment(a.get('updatedAt') or a['publishedAt']).isoformat(), 'articleSection': tr(journal.TYPES[a['type']][1], lang),
            'keywords': ', '.join(tr(journal.TOPICS[x], lang) for x in a['topics']), 'author': by, 'publisher': {'@id': org}}
    if others:
        node['contributor'] = others
    out = [node]
    for p, pid in people.items():
        d = journal.PEOPLE[p]
        out.append({'@type': 'Person', '@id': pid, 'name': tr(d['name'], lang), 'image': f'{SITE_URL}/{d["avatar"]}',
                    **({'jobTitle': d['job'].split(',')[0], 'worksFor': {'@id': org}} if d.get('job') else {})})
    return out


def graph(fn, body, lang='ru'):
    path = url(fn, lang)
    title, desc = (tr(s, lang) for s in PAGES[fn][1:3])
    russia = {'@type': 'Country', 'name': tr('Россия', lang)}
    org, web, page = f'{SITE_URL}/#organization', f'{SITE_URL}/#website', f'{SITE_URL}{path}#webpage'
    crumbs, faq = _crumbs(body), _faq(body)
    nodes = [
        {'@type': 'Organization', '@id': org, 'name': 'Nematic', 'alternateName': 'Нематик', 'url': SITE_URL + '/',
         'logo': f'{SITE_URL}/design-system/brand/favicon/icon-512.png',
         'legalName': COMPANY['short'], 'taxID': COMPANY['inn'],
         'telephone': PHONE_HREF, 'email': EMAIL, 'sameAs': [TELEGRAM_HREF],
         'address': {'@type': 'PostalAddress', 'postalCode': COMPANY['postcode'], 'addressCountry': 'RU', 'addressRegion': tr(COMPANY['region'], lang),
                     'addressLocality': tr(COMPANY['city'], lang), 'streetAddress': tr(COMPANY['street'], lang)},
         'areaServed': russia, **_founders(fn, lang)},
        {'@type': 'WebSite', '@id': web, 'url': SITE_URL + '/', 'name': 'Nematic', 'alternateName': 'Нематик', 'inLanguage': list(LANGS), 'publisher': {'@id': org}},
    ]
    wp = {'@type': 'ContactPage' if fn == 'contacts.html' else 'WebPage', '@id': page, 'url': SITE_URL + path, 'name': title,
          'description': desc, 'inLanguage': lang, 'isPartOf': {'@id': web}, 'about': {'@id': org},
          'primaryImageOfPage': og_image(fn, lang)}
    nodes.append(wp)
    if len(crumbs) > 1:
        cid = f'{SITE_URL}{path}#breadcrumb'
        wp['breadcrumb'] = {'@id': cid}
        nodes.append({'@type': 'BreadcrumbList', '@id': cid, 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'name': t, 'item': SITE_URL + (url(h, lang) if h else path)} for i, (t, h) in enumerate(crumbs, 1)]})
    if fn in SERVICE_TYPES or fn.startswith('events-'):
        name = crumbs[-1][0]
        svc = {'@type': 'Service', '@id': f'{SITE_URL}{path}#service', 'name': name, 'serviceType': tr(SERVICE_TYPES[fn], lang) if fn in SERVICE_TYPES else name,
               'description': desc, 'url': SITE_URL + path, 'provider': {'@id': org}, 'areaServed': russia}
        if offers := _offers(fn):
            svc['offers'] = offers
        wp['mainEntity'] = {'@id': svc['@id']}
        nodes.append(svc)
    if fn == 'journal.html' or fn in journal.BY_PAGE:
        found = _journal(fn, lang, org, page)
        wp['mainEntity'] = {'@id': found[0]['@id']}
        nodes += found
    if faq:
        nodes.append({'@type': 'FAQPage', '@id': f'{SITE_URL}{path}#faq', 'isPartOf': {'@id': page}, 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]})
    return {'@context': 'https://schema.org', '@graph': nodes}


# ---------------------------------------------------------------- публикация
def rebase(text, prefix):
    """Файлы сайта (media/…, css/…, js/…) — от другого места; в srcset адрес стоит и после запятой, не только после кавычки."""
    text = re.sub(r'(?<= srcset=")[^"]+', lambda m: re.sub(r'(?<=, )(?=media/)', prefix, m[0]), text)
    return re.sub(r'''(?<=["'(])(?=(?:media|css|js)/)''', prefix, text)


def publish(text, fn, lang='ru'):
    """Имена файлов генератора → публичные адреса от корня сайта; @ru и @en — эта же страница на другом языке."""
    text = re.sub(r'(?<=href=")@(\w+)(?=")', lambda m: url(fn if fn in PAGES else 'index.html', m[1]), text)
    text = re.sub(r'(?<=href=")([a-z0-9-]+\.html)(?=["?#])', lambda m: url(m[1], lang), text)
    return rebase(text, '/')


# Убранные страницы: прежний адрес ведёт туда, где об этом рассказано теперь (файл → адрес, новая страница, якорь)
REMOVED = {'events-streams.html': ('/events/streams/', 'events-app.html', '#online')}


def removed_stub(target, anchor, lang='ru'):
    path = url(target, lang)
    return (f'<!DOCTYPE html>\n<html lang="{lang}"><head><meta charset="utf-8"><title>{_attr(tr(PAGES[target][1], lang))}</title>'
            f'<link rel="canonical" href="{SITE_URL}{path}">'
            f'<script>location.replace("{path}"+location.search+"{anchor}")</script>'
            f'<meta http-equiv="refresh" content="0; url={path}{anchor}"></head>'
            f'<body><a href="{path}{anchor}">{path}</a></body></html>\n')


def stub(fn):
    """Прежний адрес (/events-app.html): хостинг не умеет 301, поэтому мгновенная переадресация самой страницей.
    Скрипт первым — он сохраняет ?topic=…, метки рекламы и якорь."""
    path = url(fn)
    return (f'<!DOCTYPE html>\n<html lang="ru"><head><meta charset="utf-8"><title>{_attr(PAGES[fn][1])}</title>'
            f'<link rel="canonical" href="{SITE_URL}{path}">'
            f'<script>location.replace("{path}"+location.search+location.hash)</script>'
            f'<meta http-equiv="refresh" content="0; url={path}"></head>'
            f'<body><a href="{path}">Страница переехала</a></body></html>\n')


ROBOTS = f'''User-agent: *
Allow: /
Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&ysclid&gclid&fbclid&erid&roistat&from
Clean-param: topic&about&calc

Sitemap: {SITE_URL}/sitemap.xml
'''


def sitemap():
    # Без lastmod: страницы собираются из общих файлов, и честной даты у каждой нет, а выдуманной поисковик не верит
    locs = ''.join(
        f'  <url><loc>{SITE_URL}{url(fn, lang)}</loc>'
        + ''.join(f'<xhtml:link rel="alternate" hreflang="{code}" href="{href}"/>' for code, href in alternates(fn)) + '</url>\n'
        for lang in LANGS for fn in PAGES)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{locs}</urlset>\n'


MANIFEST = json.dumps({
    'name': 'Nematic', 'short_name': 'Nematic', 'lang': 'ru', 'start_url': '/', 'display': 'browser',
    'background_color': '#0e0f15', 'theme_color': '#0e0f15',
    'icons': [{'src': f'/design-system/brand/favicon/icon-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png'} for s in (192, 512)],
}, ensure_ascii=False)

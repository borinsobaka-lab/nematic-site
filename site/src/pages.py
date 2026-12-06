"""Страницы сайта Nematic. Каждая функция возвращает (имя файла, заголовок, описание, разметка main, текущий пункт)."""
from data import DIRECTIONS, PRODUCTS, ROLES, SCENES, direction, product, link_item
from lib import (icon, icon_pair, arrow, btn, checklist, section, head, stage, feature, faq, faq_section,
                 cta_band, crumbs, lead_section, lead_form)


def scene(key, wide=False, small=False):
    s = SCENES[key]
    return stage(s['window'], s['label'], s.get('variant', ''), wide=wide, demo=s.get('demo'),
                 interval=s.get('interval', 1400), small=small, static=s.get('static'))


def link_cards(keys, cls='plinks'):
    out = []
    for k in keys:
        it = link_item(k)
        tag = f' <span class="tag tag--new">{it["tag"]}</span>' if it.get('tag') else ''
        out.append(f'<a class="plink" href="{it["href"]}"><span class="icon-tile">{icon(it["icon"])}</span>'
                   f'<span class="plink__text"><span class="plink__name">{it["name"]}{tag}</span>'
                   f'<span class="plink__desc">{it["desc"]}</span></span>{icon("arrow-right", "plink__go")}</a>')
    return f'<div class="{cls}">{"".join(out)}</div>'


AI_NOW = [
    ('sparkle', 'Помощник, который знает ваше мероприятие', 'Отвечает участнику о программе, спикерах, стендах и материалах — только по материалам события.', 'assistant'),
    ('star', 'Рекомендации, которые объясняют свой выбор', 'Подсказывает доклады, стенды и знакомства и пишет, почему именно они.', 'app'),
    ('mic', 'Голосовой ввод', 'Участник говорит — речь становится текстом с пунктуацией.', None),
    ('map', 'Помощник по площадке', 'Знает карту и подсказывает гостю, где что находится.', 'map'),
    ('chat', 'Ответы чатбота', 'В Telegram, MAX и приложении — по базе знаний мероприятия.', 'chatbot'),
    ('translate', 'Перевод одной кнопкой', 'Админка переводит содержимое мероприятия на нужные языки.', None),
]

WHY = [
    ('sparkle', 'ИИ в продуктах, а не для галочки', 'Помощники, рекомендации, голосовой ввод и переводы работают у клиентов уже сейчас.', True),
    ('code', 'Собственная разработка', 'Новые функции выходят регулярно — без ожидания чужого подрядчика.', False),
    ('shield', 'Российский ИИ и данные в России', 'GigaChat или YandexGPT на выбор, хранение по 152-ФЗ.', False),
    ('user-id', 'Под брендом клиента', 'Приложение и платформа в вашем фирменном стиле, наша подпись снимается.', False),
    ('wifi', 'Работает без интернета', 'Регистрация на входе и квест на iPad не встают без связи, приложение открывает выбранные разделы.', False),
    ('rocket', 'Быстрый запуск', 'Всё настраивается в админке, прошлый проект копируется целиком.', False),
]


# ======================================================================= ГЛАВНАЯ
def index():
    hero_tabs = ''.join(
        f'<a class="hero-tab" href="{d["href"]}"><span class="hero-tab__label">{d["short"]}</span>'
        f'<span class="hero-tab__title">{d["hero"]}</span></a>' for d in DIRECTIONS)
    hero = f'''<section class="hero" aria-label="Главный экран"><div class="container">
  <div class="hero__grid">
    <div class="hero__copy">
      <a class="pill-badge" href="learning.html">{icon("sparkle")}Новое: Nematic Обучение в раннем доступе<span class="pill-badge__go">{icon("arrow-right")}</span></a>
      <h1 class="t-h1">Технологии, которые двигают <span class="text-dim">мероприятия и&nbsp;обучение вперёд</span></h1>
      <p class="hero__lead">Nematic создаёт продукты с искусственным интеллектом для событий, обучения и развития сотрудников — и заказные системы на той же основе.</p>
      <div class="hero__actions">{btn("Обсудить задачу", "contacts.html")}{btn("Выбрать направление", "#directions", "secondary")}</div>
      <p class="cta-note">Четыре самостоятельных направления. Берите только то, что нужно вам.</p>
    </div>
    <div class="hero__visual hero__visual--stage">{scene("overview")}</div>
  </div>
  <nav class="hero-tabs hero-tabs--links" aria-label="Направления">{hero_tabs}</nav>
</div></section>'''

    cards = []
    for d in DIRECTIONS:
        tag = f' <span class="tag tag--new">{d["tag"]}</span>' if d.get('tag') else ''
        items = d['menu']
        plinks = ''.join(f'<li><a href="{p["href"]}">{icon(p["icon"])}<span>{p["name"]}</span></a></li>' for p in items)
        cards.append(f'''<article class="card dir-card card-col reveal">
  <div class="dir-card__head"><span class="icon-tile">{icon(d["icon"])}</span><h3 class="t-h3"><a href="{d["href"]}">{d["name"]}</a>{tag}</h3></div>
  <p class="t-body t-secondary">{d["desc"]}</p>
  <ul class="dir-card__list">{plinks}</ul>
  <div class="dir-card__foot push-end"><span class="t-sm t-muted">{d["for_whom"]}</span>{btn("Подробнее", d["href"], "secondary", "md", True)}</div>
</article>''')
    directions = section(head('Четыре направления. <span class="text-dim">Каждое — само по&nbsp;себе</span>',
                              'Клиент выбирает то, что нужно именно ему: одно приложение для конференции, платформу обучения, ролик или свою систему.')
                         + f'<div class="grid grid-2 dir-grid">{"".join(cards)}</div>', 'section--soft', 'directions')

    tabs, panels = [], []
    for i, r in enumerate(ROLES):
        sel = 'true' if i == 0 else 'false'
        tabs.append(f'<button class="tab" role="tab" id="rt-{r["id"]}" aria-controls="rp-{r["id"]}" aria-selected="{sel}"'
                    f'{"" if i == 0 else " tabindex=\"-1\""}>{r["title"]}</button>')
        panels.append(f'''<div class="tab-panel role-panel" id="rp-{r["id"]}" role="tabpanel" aria-labelledby="rt-{r["id"]}"{"" if i == 0 else " hidden"}>
  <div class="role-panel__copy"><h3 class="t-h3">{r["title"]}</h3><p class="t-body t-secondary">{r["lead"]}</p>
    {checklist(r["tasks"], "t-sm")}
    {arrow("Подробнее о решении", "solutions.html#" + r["id"], "link-arrow--sm")}</div>
  {link_cards(r["products"])}
</div>''')
    roles = section(head('Найдите своё <span class="text-dim">по&nbsp;задаче</span>',
                         'Выберите, кто вы, — покажем продукты, которые закрывают именно ваши задачи.')
                    + f'<div class="tabs tabs--outline role-tabs" role="tablist" aria-label="Роли" data-tabs>{"".join(tabs)}</div>'
                    + ''.join(panels), '', 'roles')

    items, panels = [], []
    for ic, t, d, sc in AI_NOW[:5]:
        items.append(f'''<div class="fscroll__item"><button class="fscroll__head" type="button">{icon_pair(ic)}{t}</button>
<p class="t-body">{d}</p><a class="btn-icon btn-icon--sm" href="ai.html" aria-label="Подробнее: {t}">{icon("arrow-up-right")}</a></div>''')
        if sc:
            panels.append(f'<div class="fscroll__panel">{scene(sc)}</div>')
        else:
            panels.append(f'<div class="fscroll__panel">{stage(_voice_window(), "Пример: голосовой ввод в приложении", "sand")}</div>')
    ai = section(head('<span class="text-grad-ai">ИИ во всей</span> экосистеме Nematic',
                      'Искусственный интеллект встроен в продукты и работает у клиентов уже сейчас.',
                      arrow('Всё об ИИ', 'ai.html'))
                 + f'<div class="fscroll" data-fscroll><div class="fscroll__list">{"".join(items)}</div>'
                   f'<div class="fscroll__media">{"".join(panels)}</div></div>'
                 + providers_strip(), 'section--soft', 'ai')

    why_cells = ''.join(
        f'<div class="cell{" cell--wide" if wide else ""} glow-corner{"" if i == 0 else " glow-corner--" + ["berry","amber","ocean","ultra","berry"][i-1]}">'
        f'<span class="cell__icon">{icon(ic)}</span><div class="cell__title">{t}</div><p class="cell__desc">{d}</p></div>'
        for i, (ic, t, d, wide) in enumerate(WHY[:5]))
    why = f'''<section class="section section--inset bg-dots on-dark" id="why"><div class="container">
{head('Четыре направления. <span class="text-dim">Один технологический уровень</span>', 'Собственная разработка, искусственный интеллект, хранение данных в России и выпуск под брендом клиента — в каждом продукте.')}
<div class="cells">{why_cells}</div>
</div></section>'''

    proof = section(head('Нам доверяют <span class="text-dim">события любого масштаба</span>')
                    + f'''<div class="metrics reveal">
  <div class="metric"><span class="t-label metric__label">Масштаб</span><span class="metric__value">2–2000</span><span class="metric__desc">участников на одном мероприятии</span></div>
  <div class="metric"><span class="t-label metric__label">Языки</span><span class="metric__value">116</span><span class="metric__desc">языков в приложении мероприятия</span></div>
  <div class="metric"><span class="t-label metric__label">ИИ</span><span class="metric__value">3</span><span class="metric__desc">поставщика на выбор, два из них российские</span></div>
  <div class="metric"><span class="t-label metric__label">Направления</span><span class="metric__value">4</span><span class="metric__desc">мероприятия, обучение, студия, разработка</span></div>
</div>
<div class="grid grid-2-1 mt-10 proof-grid">
  <div class="grad-ring grad-ring--glow award">
    <span class="icon-tile">{icon("cup")}</span>
    <div><div class="t-h4">Лауреат премии «МедиаКульт» 2026</div>
    <p class="t-sm t-secondary mt-2">Номинация «Лучшее внедрение цифровых технологий в реализацию и продвижение проекта», категория «Цифровые коммуникации».</p></div>
  </div>
  <div class="placeholder"><b>Место для 2–3 кейсов</b><span>Нужны от компании: кейсы с измеримым результатом, логотипы клиентов с разрешением, отзывы, число проведённых мероприятий и участников.</span></div>
</div>
<div class="logo-row logo-row--few mt-10"><span class="t-label">В партнёрстве с</span><div class="logo-row__items"><span>1MICE</span><span>Революция в продажах</span></div></div>''', '', 'proof')

    security = security_section()

    faqs = [
        ('Вы только про мероприятия?', 'Нет. У Nematic четыре направления: Мероприятия, Обучение, Студия и Разработка. Каждое работает само по себе, и вы берёте только то, что нужно.'),
        ('Что стало с EVENTBASE и PEOPLEBASE?', 'Это прежние имена. EVENTBASE теперь Nematic Мероприятия, PEOPLEBASE — Nematic Обучение. Продукты, договоры и доступы остаются прежними.'),
        ('Можно взять только один продукт?', 'Да. Например, только Интерактивы на конференцию. Остальные модули можно подключить позже, не меняя поставщика.'),
        ('Где хранятся данные?', 'База, файлы и резервные копии размещены в России, хранение — по требованиям 152-ФЗ. Проекты разных клиентов изолированы друг от друга.'),
        ('Какой искусственный интеллект вы используете?', 'Поставщик выбирается для каждого проекта: Сбер (GigaChat), Яндекс (YandexGPT) или Anthropic (Claude). Российские поставщики держат данные в России.'),
        ('Можно выпустить продукт под нашим брендом?', 'Да. Логотип, цвета, иконка и свой домен — ваши, подпись Nematic снимается.'),
    ]
    main = (hero + directions + roles + ai + why + proof + security + faq_section(faqs)
            + lead_section('Расскажите <span class="text-dim">о&nbsp;задаче</span>',
                           ['Подберём направление и продукты под вашу задачу', 'Покажем продукт на живом примере', 'Рассчитаем стоимость и сроки']))
    return ('index.html', 'Nematic — технологии для мероприятий, обучения и развития сотрудников',
            'Nematic создаёт продукты с искусственным интеллектом для событий, обучения и развития сотрудников: приложение мероприятия, платформа обучения, студия видео и заказная разработка.',
            main, 'home')


def _voice_window():
    return ('<div class="mini-head"><span class="ai-orb"><svg class="icon"><use href="#i-mic"/></svg></span>Голосовой ввод</div>'
            '<div class="mini-thread"><div class="mini-msg mini-msg--me">Запиши меня на мастер-класс по переговорам в четыре часа.</div>'
            '<div class="mini-msg">Готово: «Переговоры», 16:00, зал В.</div></div>')


def providers_strip():
    prov = [('Сбер', 'GigaChat', 'Данные в России'), ('Яндекс', 'YandexGPT', 'Данные в России, речь в текст'), ('Anthropic', 'Claude', 'Сложные ответы')]
    cells = ''.join(f'<div class="prov"><b>{a}</b><span>{b}</span><small>{c}</small></div>' for a, b, c in prov)
    return (f'<div class="prov-strip"><div class="prov-strip__text"><div class="t-h4">Российский ИИ и данные в России</div>'
            f'<p class="t-sm t-secondary">Поставщик выбирается для каждого проекта — под задачу, бюджет и требования безопасности.</p></div>'
            f'<div class="prov-strip__list">{cells}</div></div>')


def security_section(cls='section--soft'):
    inner = f'''{head('<span class="text-grad-cool">Данные в России</span> и под вашим контролем')}
<div class="grid grid-2">
  <div class="card card--teal stack gap-8 reveal">
    <h3 class="t-h1">ИИ, которому можно доверить данные</h3>
    <div class="grid grid-2" style="gap:12px">
      <div class="feature-tile"><span class="feature-tile__icon">{icon("shield")}</span>Хранение по 152-ФЗ</div>
      <div class="feature-tile"><span class="feature-tile__icon">{icon("sparkle")}</span>Российский ИИ на выбор</div>
      <div class="feature-tile"><span class="feature-tile__icon">{icon("lock")}</span>Изоляция проектов</div>
      <div class="feature-tile"><span class="feature-tile__icon">{icon("key")}</span>Вход с кодом подтверждения</div>
    </div>
    {btn("Как работает ИИ", "ai.html", "light")}
  </div>
  <div class="card card--dark stack gap-6 reveal">
    <h3 class="t-h1">Под брендом клиента и под защитой</h3>
    <p class="card__desc" style="margin:0">Приложения и платформы выходят в фирменном стиле заказчика. Команда не видит личные переписки, а контакты участников показываются только с их согласия.</p>
    {checklist(["Свой домен, логотип, цвета и иконка", "Подпись Nematic снимается", "Персональные данные не передаются в ИИ"], "on-dark-list")}
    {btn("Обсудить требования", "contacts.html", "light")}
  </div>
</div>
<div class="cert-row mt-15">
  <div class="cert"><span class="cert__seal">{icon("lock")}</span><span class="t-label">152-ФЗ</span></div>
  <div class="cert"><span class="cert__seal">{icon("server")}</span><span class="t-label">Данные в РФ</span></div>
  <div class="cert"><span class="cert__seal">{icon("sparkle")}</span><span class="t-label">ИИ Сбера и Яндекса</span></div>
  <div class="cert"><span class="cert__seal">{icon("user-id")}</span><span class="t-label">White label</span></div>
</div>'''
    return section(inner, cls, 'security')


# ======================================================================= ИИ
def ai_page():
    hero = f'''<section class="hero hero--page"><div class="container">
{crumbs([("Главная", "index.html"), ("ИИ в продуктах", None)])}
<div class="hero__grid">
  <div class="hero__copy">
    <h1 class="t-h1"><span class="text-grad-ai">Искусственный интеллект</span> внутри продуктов</h1>
    <p class="hero__lead">ИИ в Nematic — не отдельная кнопка «для галочки». Он работает в приложении мероприятия, на карте площадки, в чатботе и в админке, а в платформе обучения заложен в основу.</p>
    <div class="hero__actions">{btn("Обсудить задачу", "contacts.html")}{btn("Что ИИ делает сегодня", "#now", "secondary")}</div>
  </div>
  <div class="hero__visual hero__visual--stage">{scene("assistant")}</div>
</div></div></section>'''

    rows = [
        ('Приложение мероприятия', 'Помощник отвечает участнику на вопросы о программе, спикерах, стендах и материалах', 'events-app.html'),
        ('Приложение мероприятия', 'Персональные рекомендации докладов, стендов и знакомств — с объяснением выбора', 'events-app.html'),
        ('Приложение мероприятия', 'Голосовой ввод: участник говорит, речь становится текстом', 'events-app.html'),
        ('Карта площадки', 'Помощник знает площадку и подсказывает, где что находится', 'events-map.html'),
        ('Чатбот', 'Отвечает в Telegram, MAX и приложении по базе знаний мероприятия', 'events-chatbot.html'),
        ('Админка', 'Переводит содержимое мероприятия на нужные языки одной кнопкой', 'events.html'),
        ('Админка', 'Помощник подсказывает сотрудникам организатора, где что настроить', 'events.html'),
        ('Платформа обучения', 'Курс из документа и ответы сотрудникам по базе знаний с учётом доступа', 'learning.html#ai'),
    ]
    trs = ''.join(f'<tr><td><a class="link" href="{h}">{w}</a></td><td>{d}</td>'
                  f'<td>{"<span class=\"tag tag--new\">Ранний доступ</span>" if "обучения" in w else "<span class=\"status\">Работает</span>"}</td></tr>'
                  for w, d, h in rows)
    now = section(head('Что ИИ делает <span class="text-dim">уже сегодня</span>')
                  + f'<div class="table-wrap"><table class="table"><thead><tr><th>Где</th><th>Что делает ИИ</th><th>Статус</th></tr></thead><tbody>{trs}</tbody></table></div>',
                  '', 'now')

    prov = [('Сбер', 'GigaChat', ['Данные в России', 'Подходит под требования 152-ФЗ', 'Тексты и ответы помощника']),
            ('Яндекс', 'YandexGPT', ['Данные в российских дата-центрах', 'Своя модель под каждую задачу', 'Речь в текст для голосового ввода']),
            ('Anthropic', 'Claude', ['Флагманская модель для сложных ответов', 'Для проектов вне требований локализации', 'Тексты и ответы помощника'])]
    cards = ''.join(f'<div class="card card--bordered card-col prov-card"><div class="t-label">{a}</div><div class="t-h3 mt-2">{b}</div>'
                    f'<div class="mt-6">{checklist(l, "t-sm")}</div></div>' for a, b, l in prov)
    providers = section(head('Три поставщика ИИ <span class="text-dim">на выбор</span>',
                             'Для каждого проекта выбирается свой поставщик, а модель — под задачу и бюджет: флагманская для сложных ответов, облегчённая для массовых.')
                        + f'<div class="grid grid-3">{cards}</div>', 'section--soft', 'providers')

    control = section(f'''<div class="grid grid-2 split-copy">
  <div><h2 class="t-display">ИИ под контролем <span class="text-dim">организатора</span></h2></div>
  <div>{checklist([
        "Помощник отвечает только по материалам мероприятия или компании и не выдумывает факты со стороны",
        "Имя, внешность, приветствие и манеру помощника задаёт организатор",
        "Дневной лимит запросов на участника держит расходы предсказуемыми",
        "Помощников включает администратор, поэтому платные запросы не начинаются сами собой",
        "В модель не передаются персональные данные, контакты и файлы участников"], "t-lead")}</div>
</div>''', '', 'control')

    plans = [('Регистрация и билеты', 'Текст страницы и писем по описанию события'), ('Регистрация на площадке', 'Сводка посещаемости в реальном времени'),
             ('Интерактивы', 'Квиз по теме доклада, группировка ответов по смыслу'), ('Трансляции', 'Расшифровка и краткий пересказ эфира'),
             ('Платформа обучения', 'ИИ-тьютор и обновление курсов вслед за документами')]
    plan_rows = ''.join(f'<div class="reason reason--static"><div class="reason__title">{a}</div><p class="reason__desc">{b}</p></div>' for a, b in plans)
    roadmap = section(head('Что будет <span class="text-dim">дальше</span>', 'Функции в планах — подписаны как планы. Обещаем только то, что уже работает.')
                      + f'<div class="reasons">{plan_rows}</div>', 'section--soft', 'next')

    faqs = [('Можно ли выключить ИИ совсем?', 'Да. Помощники выключены, пока их не включит администратор, а включаются они для каждого продукта отдельно.'),
            ('Сколько стоит работа ИИ?', 'Ответы ИИ — платные запросы к поставщику. Дневной лимит на участника и выбор облегчённой модели держат расходы предсказуемыми.'),
            ('Выдумывает ли помощник ответы?', 'Помощник отвечает только по материалам мероприятия или компании. Если ответа там нет, он так и скажет.')]
    main = hero + now + providers + control + roadmap + faq_section(faqs) + cta_band(
        'Проведите событие <span class="text-grad-ai">с ИИ-помощником</span>', 'Покажем, как помощник отвечает по вашей программе.', 'Запросить демо')
    return ('ai.html', 'ИИ в продуктах', 'Как искусственный интеллект работает в продуктах Nematic: помощник участника, рекомендации, голосовой ввод, чатбот и переводы. Поставщики — Сбер, Яндекс и Anthropic.', main, 'ai')


# ======================================================================= РЕШЕНИЯ
def solutions():
    hero = f'''<section class="hero hero--page"><div class="container">
{crumbs([("Главная", "index.html"), ("Решения по ролям", None)])}
<div class="hero-page__copy"><h1 class="t-display">Решения <span class="text-dim">для вашей роли</span></h1>
<p class="t-lead">Ивент-отдел, HR, внутренние коммуникации, маркетинг, агентства или ИТ — найдите свои задачи и продукты, которые их закрывают.</p>
<div class="chips-nav">{"".join(f'<a class="chip chip--outline" href="#{r["id"]}">{r["title"]}</a>' for r in ROLES)}</div></div>
</div></section>'''
    blocks = []
    for i, r in enumerate(ROLES):
        cls = 'section--soft' if i % 2 == 0 else ''
        blocks.append(section(f'''<div class="grid grid-2 role-block">
  <div class="stack gap-6">
    <span class="icon-tile">{icon(r["icon"])}</span>
    <h2 class="t-h2">{r["title"]}</h2>
    <p class="t-lead">{r["lead"]}</p>
    {checklist(r["tasks"])}
    <div class="row gap-3">{btn("Обсудить задачу", "contacts.html")}</div>
  </div>
  <div class="stack gap-6">{scene(r["scene"], wide=True, small=True)}{link_cards(r["products"])}</div>
</div>''', cls, r['id']))
    main = hero + ''.join(blocks) + cta_band('Не нашли <span class="text-dim">свою задачу?</span>', 'Расскажите, что нужно, — подберём продукт или сделаем систему под вас.')
    return ('solutions.html', 'Решения по ролям', 'Продукты Nematic для ивент-отделов, HR и обучения, внутренних коммуникаций, маркетинга, ивент-агентств, руководителей и ИТ.', main, 'solutions')


# ======================================================================= КОНТАКТЫ
def contacts():
    inner = f'''{crumbs([("Главная", "index.html"), ("Контакты", None)])}
<div class="grid grid-2 lead-grid mt-8">
  <div class="stack gap-6">
    <h1 class="t-h1">Обсудим <span class="text-dim">вашу задачу</span></h1>
    {checklist(["Подберём направление и продукты", "Покажем продукт на живом примере", "Рассчитаем стоимость и сроки"], "t-lead")}
    <div class="contact-list">
      <div><span class="t-label">Почта</span><a class="t-h5" href="#">hello@nematic — уточняется</a></div>
      <div><span class="t-label">Телефон</span><span class="t-h5">уточняется</span></div>
      <div><span class="t-label">Telegram</span><span class="t-h5">уточняется</span></div>
    </div>
    <div class="t-sm t-muted">Контакты появятся после регистрации домена — это макет для согласования.</div>
  </div>
  {lead_form()}
</div>'''
    main = f'<section class="section contacts-hero"><div class="container">{inner}</div></section>'
    return ('contacts.html', 'Контакты', 'Свяжитесь с Nematic: мероприятия, обучение сотрудников, видео и квесты, заказная разработка.', main, 'contacts')


# ======================================================================= НАПРАВЛЕНИЯ
def _dir_hero(d, h1, lead, actions, sc, note=''):
    tag = f'<span class="tag tag--new">{d["tag"]}</span>' if d.get('tag') else ''
    return f'''<section class="hero hero--dir"><div class="container">
{crumbs([("Главная", "index.html"), (d["name"], None)])}
<div class="hero__grid">
  <div class="hero__copy">
    <div class="dir-badge"><span class="icon-tile">{icon(d["icon"])}</span><span class="t-h5">{d["name"]}</span>{tag}</div>
    <h1 class="t-h1">{h1}</h1>
    <p class="hero__lead">{lead}</p>
    <div class="hero__actions">{actions}</div>
    {f'<p class="cta-note">{note}</p>' if note else ''}
  </div>
  <div class="hero__visual hero__visual--stage">{sc}</div>
</div></div></section>'''


def _tasks(items):
    return '<div class="grid grid-4 tasks">' + ''.join(
        f'<div class="task"><span class="icon-tile">{icon(ic)}</span><p class="t-body">{t}</p></div>' for ic, t in items) + '</div>'


def events():
    d = direction('events')
    hero = _dir_hero(d, 'Цифровые инструменты <span class="text-dim">для ваших событий</span>',
                     'Приложение мероприятия и модули к нему для конференций, форумов, корпоративных и выездных событий. Начните с одного модуля — остальные подключите, не меняя поставщика.',
                     btn('Обсудить мероприятие', '#request') + btn('Все модули', '#modules', 'secondary'), scene('app'),
                     'От 2 до 2000 участников. Под вашим брендом.')
    tasks = section(head('Что закрывает <span class="text-dim">направление</span>')
                    + _tasks([('ticket', 'Собрать регистрацию и оплату'), ('qr', 'Быстро пропустить людей на входе'),
                              ('presentation', 'Удержать внимание зала'), ('chart', 'Посчитать результат')]), '', 'tasks')
    app = product('app')
    core = section(f'''<div class="grid grid-2 core">
  <div class="stack gap-6"><h2 class="t-display">В центре — <span class="text-dim">приложение мероприятия</span></h2>
    <p class="t-lead">{app["lead"]}</p>{checklist(app["points"])}
    <div class="row gap-3">{btn("О приложении", app["href"], "primary", "", True)}</div></div>
  <div class="arch">
    <div class="arch__layer"><span class="arch__name">{icon("chat")}Каналы</span><span class="arch__mods"><span class="arch__mod">Приложение</span><span class="arch__mod">Telegram и MAX</span><span class="arch__mod">Большой экран</span></span></div>
    <div class="arch__layer arch__layer--core"><span class="arch__name">{icon("smartphone")}Приложение</span><span class="arch__mods"><span class="arch__mod arch__mod--accent">Программа</span><span class="arch__mod arch__mod--accent">Нетворкинг</span><span class="arch__mod arch__mod--accent">Баллы и призы</span><span class="arch__mod arch__mod--accent">ИИ-помощник</span></span></div>
    <div class="arch__layer"><span class="arch__name">{icon("layers")}Модули</span><span class="arch__mods"><span class="arch__mod">Регистрация</span><span class="arch__mod">Интерактивы</span><span class="arch__mod">Трансляции</span><span class="arch__mod">Карта</span><span class="arch__mod">Чатбот</span><span class="arch__mod">Квесты</span></span></div>
    <div class="arch__layer"><span class="arch__name">{icon("server")}Основа</span><span class="arch__mods"><span class="arch__mod">Данные в РФ</span><span class="arch__mod">Без интернета</span><span class="arch__mod">Ваш бренд</span></span></div>
  </div>
</div>''', 'section--soft', 'core')
    items = ''.join(
        f'<a class="catalog-item" href="{p["href"]}"><span class="catalog-item__title"><span class="catalog-item__name">{p["name"]}</span>'
        f'{icon("arrow-right", "catalog-item__arrow")}</span><span class="catalog-item__desc">{p["desc"]}</span></a>' for p in PRODUCTS[1:])
    modules = section(head('Модули — <span class="text-dim">отдельно или разделом приложения</span>',
                           'Каждый модуль продаётся сам по себе и подключается в приложение мероприятия как раздел.')
                      + f'<div class="catalog"><div class="card card--bordered"><div class="catalog__head"><h3 class="t-h3">Модули Nematic Мероприятий</h3>'
                        f'<p class="t-body mt-3">Регистрация, вовлечение, эфиры, навигация и связь с участниками</p></div>'
                        f'<div class="catalog__grid">{items}</div></div></div>', '', 'modules')
    ai = _ai_block([('Помощник по мероприятию', 'Отвечает о программе, спикерах, стендах и материалах', 'now'),
                    ('Рекомендации с объяснением', 'Доклады, стенды, спикеры и знакомства для каждого участника', 'now'),
                    ('Голосовой ввод', 'Речь становится текстом с пунктуацией', 'now'),
                    ('Помощник по площадке', 'Подсказывает, где что находится', 'now'),
                    ('Ответы чатбота', 'По базе знаний мероприятия в Telegram, MAX и приложении', 'now'),
                    ('Перевод одной кнопкой', 'Содержимое мероприятия на нужные языки', 'now'),
                    ('Квиз по теме доклада', 'Интерактивы', 'plan'), ('Пересказ эфира', 'Трансляции', 'plan')])
    steps = section(head('Как запускаем <span class="text-dim">мероприятие</span>', center=True)
                    + '<div class="steps steps--line">' + ''.join(
                        f'<div class="step"><div class="step__title">{a}</div><p class="step__desc">{b}</p></div>' for a, b in [
                            ('Подбираем модули', 'Под формат, площадку и число участников.'),
                            ('Собираем в админке', 'Ваш бренд, программа, роли. Прошлый проект копируется целиком.'),
                            ('Проводим и считаем', 'Изменения видны участникам сразу, после события — аналитика и отчёт партнёрам.')]) + '</div>',
                    'section--soft', 'start')
    faqs = [('Можно начать с одного модуля?', 'Да. Например, с Интерактивов на конференции — остальные модули подключаются позже.'),
            ('Работает ли без интернета на площадке?', 'Регистрация на площадке и квест на iPad работают без связи полностью, в приложении без связи открываются выбранные разделы, профиль с QR и картинки.'),
            ('Подходит ли для агентств?', 'Да. Каждый заказчик получает продукт под своим брендом, а проект прошлого события копируется целиком.')]
    main = (hero + tasks + core + modules + ai + steps + faq_section(faqs)
            + lead_section('Обсудим <span class="text-dim">ваше мероприятие</span>',
                           ['Подберём модули под формат события', 'Покажем приложение на живом примере', 'Рассчитаем стоимость'], 'Мероприятие', ''))
    return ('events.html', 'Nematic Мероприятия', 'Приложение мероприятия и модули: регистрация и билеты, регистрация на площадке, интерактивы, трансляции, карта площадки, чатбот, квесты.', main, 'events')


def _ai_block(items, title='<span class="text-grad-ai">ИИ</span> направления', cls='', lead=None):
    if lead is None:
        lead = ('Эти функции в разработке — включим, когда заработают.' if all(s == 'plan' for _, _, s in items)
                else 'Только то, что уже работает. Планы подписаны как планы.')
    cells = ''.join(f'<div class="ai-item"><span class="ai-orb">{icon("sparkle")}</span><div><div class="t-h5">{t}'
                    f'{" <span class=\"tag\">в планах</span>" if s == "plan" else ""}</div><p class="t-sm t-secondary">{d}</p></div></div>'
                    for t, d, s in items)
    return section(head(title, lead, arrow('Всё об ИИ', 'ai.html'))
                   + f'<div class="ai-grid">{cells}</div>', cls, 'ai')


def learning():
    d = direction('learning')
    hero = _dir_hero(d, 'Платформа, на которой <span class="text-dim">компания учит и растит людей</span>',
                     'Обучение, ввод в должность и развитие сотрудников в одном месте. Направление в запуске — подключаем первые компании в ранний доступ.',
                     btn('Получить ранний доступ', '#request') + btn('Что внутри', '#platform', 'secondary'), scene('learning'),
                     'Раньше — PEOPLEBASE. Только для работы в России, данные в России.')
    tasks = section(head('Что закрывает <span class="text-dim">направление</span>')
                    + _tasks([('user-check', 'Быстро ввести новичка в должность'), ('book', 'Держать знания компании в одном месте'),
                              ('academic', 'Обучать без своего отдела обучения'), ('chart', 'Видеть, кто чему научился')]), '', 'tasks')
    feats = [('buildings', 'Структура компании', 'Подразделения, филиалы, франшизы — каждый видит своё. Приглашение по QR и импорт сотрудников из таблицы.'),
             ('key', 'Роли и доступы', 'Сотрудник, руководитель, наставник, администратор.'),
             ('book', 'База знаний', 'Регламенты, инструкции и стандарты с версиями, поиском и отметкой «Ознакомлен».'),
             ('academic', 'Академия', 'Курсы, уроки, банк вопросов, тесты и сертификаты со сроком действия. Поддержка SCORM.'),
             ('user-check', 'Ввод в должность', 'Программа адаптации по дням от даты найма, с наставником и чек-листами.'),
             ('chart', 'Отчёты', 'Кто прошёл обучение, где отстают и что нужно повторить.')]
    platform = section(head('Платформа <span class="text-dim">обучения</span>')
                       + '<div class="grid grid-3 features">' + ''.join(feature(*f) for f in feats) + '</div>', 'section--soft', 'platform')
    kb = section(f'''<div class="grid grid-2 split-copy" id="knowledge">
  <div><h2 class="t-display">База знаний <span class="text-dim">и академия</span></h2></div>
  <div class="stack gap-6" id="academy">{checklist(["Знания сети в одном месте: статьи видят те, кому они адресованы", "Назначение курсов по человеку, подразделению, должности или роли", "Светофор темпа показывает, кто отстаёт от программы", "Сертификаты со сроком и переаттестацией", "Новости и важные объявления с подтверждением прочтения"], "t-lead")}</div>
</div>''', '', 'kb')
    ai = _ai_block([('Курс из документа', 'Загружаете регламент — получаете урок с тестом', 'now'),
                    ('Ответы по базе знаний', 'Сотрудник спрашивает, ИИ отвечает со ссылками на статьи и с учётом его доступа', 'now'),
                    ('ИИ-тьютор', 'Помогает сотруднику пройти курс', 'plan'),
                    ('Обновление курсов', 'Вслед за изменениями в документах', 'plan')],
                   '<span class="text-grad-ai">ИИ</span> в обучении', 'section--soft',
                   'Заложен в основу платформы: экономит время автору курсов и отвечает сотрудникам.')
    mods = [('presentation', 'Интерактивы на тренингах', 'Квизы и опросы в реальном времени'), ('gamepad', 'Игровая адаптация', 'Квест для новых сотрудников по офису или магазину'),
            ('chat', 'Обучающий чатбот', 'Короткие уроки и напоминания в мессенджере'), ('tv', 'Внутренние эфиры', 'Трансляции общих собраний и обучающих сессий')]
    modules = section(head('Модули <span class="text-dim">в планах</span>', 'В их основе — технологии, уже проверенные на мероприятиях.')
                      + '<div class="feature-icons">' + ''.join(
                          f'<div class="fi"><span class="fi__icon">{icon(i)}</span><span class="fi__title">{t} <span class="tag">в планах</span></span><span class="fi__desc">{s}</span></div>'
                          for i, t, s in mods) + '</div>', '', 'modules')
    who = section(head('Для кого')
                  + '<div class="grid grid-3">' + ''.join(
                      f'<div class="card card--bordered card-col"><span class="icon-tile">{icon(i)}</span><div class="t-h4 mt-6">{t}</div><p class="t-sm t-secondary mt-2">{s}</p></div>'
                      for i, t, s in [('buildings', 'Корпорации', 'Большой штат, много подразделений и филиалов'),
                                      ('case', 'Средний бизнес', 'Обучение без своего отдела обучения'),
                                      ('shop', 'Сети и франшизы', 'Одни стандарты для многих точек')]) + '</div>', 'section--soft', 'who')
    main = (hero + tasks + platform + kb + ai + modules + who
            + lead_section('Получите <span class="text-dim">ранний доступ</span>',
                           ['Покажем платформу на демо', 'Настроим под вашу структуру', 'Первые компании получают условия раннего доступа'],
                           'Обучение сотрудников', ''))
    return ('learning.html', 'Nematic Обучение', 'Платформа обучения и развития сотрудников: база знаний, академия, ввод в должность, отчёты и ИИ. Ранний доступ.', main, 'learning')


def studio():
    d = direction('studio')
    hero = _dir_hero(d, 'Видео, сценарии и игры, <span class="text-dim">которые вовлекают</span>',
                     'Снимаем ролики, придумываем корпоративные программы и проводим квесты под ключ. Работаем как самостоятельное направление и наполняем продукты других направлений.',
                     btn('Рассчитать проект', '#request') + btn('Услуги', '#services', 'secondary'), scene('studio'))
    tasks = section(head('Что закрывает <span class="text-dim">направление</span>')
                    + _tasks([('star', 'Сделать событие запоминающимся'), ('clapper', 'Объяснить сложное через видео'),
                              ('team', 'Сплотить команду'), ('case', 'Рассказать о компании снаружи и внутри')]), '', 'tasks')
    services = [('video', 'clapper', 'Видеопродакшен', 'Корпоративные и имиджевые ролики, обучающие видеокурсы, репортажи и итоговые ролики мероприятий.', None),
                ('programs', 'star', 'Сценарии и программы', 'Корпоративные праздники, тимбилдинги, развлекательные и игровые форматы под цели компании.', None),
                ('quest', 'gamepad', 'Квесты под ключ', 'Командная игра на планшетах по площадке или городу, или на телефонах участников — по ссылке, QR-коду или из приложения мероприятия. Сценарий, задания и проведение.', 'events-quest.html')]
    cards = ''.join(f'<article class="card card--bordered card-col svc" id="{sid}"><span class="icon-tile">{icon(ic)}</span>'
                    f'<h3 class="t-h3 mt-6">{t}</h3><p class="t-body t-secondary mt-3">{s}</p>'
                    f'<div class="push-end mt-6">{arrow("О квестах", h) if h else arrow("Обсудить проект", "#request")}</div></article>'
                    for sid, ic, t, s, h in services)
    svc = section(head('Услуги <span class="text-dim">Студии</span>') + f'<div class="grid grid-3">{cards}</div>', 'section--soft', 'services')
    quest = section(f'''<div class="grid grid-2 core">
  <div class="stack gap-6"><h2 class="t-display">Квест — <span class="text-dim">технология и развлечение</span></h2>
  <p class="t-lead">Технологию даёт платформа: маршруты команд, задания с фото, видео и дополненной реальностью, подсказки, работа без связи, штаб и итоговый рейтинг. Сценарий, задания и ведущих даёт Студия.</p>
  <div class="row gap-3">{btn("Подробнее о квестах", "events-quest.html", "primary", "", True)}</div></div>
  {scene("quest", wide=True)}
</div>''', '', 'quest-tech')
    portfolio = section(head('Портфолио') + '<div class="placeholder placeholder--wide"><b>Место для роликов и программ</b>'
                        '<span>Нужны от компании: 4–6 работ для показа, форматы и пакеты услуг с ориентиром по срокам.</span></div>', 'section--soft', 'portfolio')
    main = (hero + tasks + svc + quest + portfolio
            + lead_section('Рассчитаем <span class="text-dim">ваш проект</span>',
                           ['Предложим идею и формат под цель', 'Назовём сроки и стоимость', 'Снимем, придумаем и проведём сами'],
                           'Видео, сценарий или квест', ''))
    return ('studio.html', 'Nematic Студия', 'Видеопродакшен, сценарии корпоративных событий и квесты под ключ от Nematic Студии.', main, 'studio')


def development():
    d = direction('development')
    hero = _dir_hero(d, 'Своя система <span class="text-dim">вместо набора подписок</span>',
                     'Заказная разработка цифровых продуктов — от небольшого сервиса до корпоративной платформы. На той же основе, что и наши продукты: ИИ, данные в России, права доступа.',
                     btn('Обсудить задачу', '#request') + btn('Что мы делаем', '#types', 'secondary'), scene('development'))
    tasks = section(head('Что закрывает <span class="text-dim">направление</span>')
                    + _tasks([('layers', 'Заменить пять-шесть внешних сервисов одной системой'), ('chart', 'Свести данные из 1С, CRM и рекламы в одну аналитику'),
                              ('smartphone', 'Дать сотрудникам, партнёрам и клиентам свои приложения'), ('shield', 'Перестать зависеть от зарубежных подписок')]), '', 'tasks')
    types = [('buildings', 'Корпоративные порталы', 'База знаний, обучение и аттестация, задачи и проекты, чаты и видеозвонки, календари, оргструктура, роли и права'),
             ('chart', 'Аналитика и интеграции', 'Автоматический сбор данных из 1С, CRM, учётных систем и рекламных кабинетов; отчёты по выручке, продажам и воронке; оповещения в Telegram'),
             ('wallet', 'CRM и учётные системы', 'Клиентская база, продажи и абонементы, расписание и запись, персонал, смены и зарплаты, касса, контроль качества'),
             ('smartphone', 'Приложения для клиентов', 'Мобильные и веб-приложения: вход без пароля, запись, личный кабинет, уведомления, оценки, несколько языков'),
             ('cube', 'Небольшие сервисы', 'Квиз-лендинги, чат-боты, внутренние инструменты отделов, интеграции между системами'),
             ('server', 'Инфраструктура', 'Размещение на серверах в России, нагрузочное тестирование, непрерывная разработка с автоматическими обновлениями')]
    tcells = ''.join(f'<div class="cell"><span class="cell__icon">{icon(i)}</span><div class="cell__title">{t}</div><p class="cell__desc">{s}</p></div>' for i, t, s in types)
    tsec = section(head('Что мы делаем', 'Перечень — примеры, а не граница: если задачу можно решить цифровым продуктом, мы его построим.')
                   + f'<div class="cells cells--light">{tcells}</div>', 'section--soft', 'types')
    why = section(f'''<div class="grid grid-2 split-copy">
  <div><h2 class="t-display">Не с чистого листа, <span class="text-dim">а на проверенных наработках</span></h2></div>
  <div class="stack gap-6"><p class="t-lead">Заказчик получает наработки, проверенные в наших продуктах: базу знаний, обучение, чаты, приложения, ИИ и работу с правами доступа. Поэтому система получается быстрее и надёжнее.</p>
  {checklist(["Данные на серверах в России", "Выбор поставщика ИИ: Сбер, Яндекс или Anthropic", "Права доступа на уровне базы данных", "Своя команда разработки, частые обновления"])}</div>
</div>''', '', 'why-dev')
    cases = section(head('Кейсы <span class="text-dim">разного масштаба</span>') + '<div class="placeholder placeholder--wide"><b>Место для 2–3 кейсов</b>'
                    '<span>Нужны от компании: кейсы от небольшого сервиса до корпоративной системы, формат работы — оценка, сроки, поддержка после запуска.</span></div>', 'section--soft', 'cases')
    faqs = [('Можно ли начать без технического задания?', 'Да. Разберём задачу вместе и предложим, с чего начать.'),
            ('Обязательно ли встраивать ИИ?', 'Нет. ИИ добавляем там, где он экономит время, и выбираем поставщика под требования безопасности.'),
            ('Где будет размещена система?', 'На серверах в России. Требования вашей службы безопасности обсуждаем на старте.')]
    main = (hero + tasks + tsec + why + cases + faq_section(faqs)
            + lead_section('Обсудим <span class="text-dim">вашу систему</span>',
                           ['Разберём задачу и текущие сервисы', 'Предложим состав и этапы', 'Оценим сроки и стоимость'], 'Своя система', ''))
    return ('development.html', 'Nematic Разработка', 'Заказная разработка: корпоративные порталы, аналитика и интеграции с 1С и CRM, учётные системы, приложения для клиентов, небольшие сервисы. Данные в России.', main, 'development')


# ======================================================================= ПРОДУКТ
def product_page(p):
    d = direction('events')
    has_ai = bool(p['ai'])
    anchors = [('overview', 'Возможности')] + ([('how', 'Как работает')] if p['how'] else []) + \
              ([('ai', 'ИИ')] if has_ai else []) + [('related', 'Другие модули'), ('faq', 'Вопросы')]
    hero = f'''<section class="hero hero--dir"><div class="container">
{crumbs([("Главная", "index.html"), (d["name"], d["href"]), (p["name"], None)])}
<div class="hero__grid">
  <div class="hero__copy">
    <div class="dir-badge"><span class="icon-tile">{icon(p["icon"])}</span><span class="t-h5">{p["name"]}</span></div>
    <h1 class="t-h1">{p["h1"]}</h1>
    <p class="hero__lead">{p["lead"]}</p>
    {checklist(p["points"])}
    <div class="hero__actions">{btn("Обсудить мероприятие", "#request")}{arrow("Все модули", "events.html#modules")}</div>
  </div>
  <div class="hero__visual hero__visual--stage">{scene(p["scene"])}</div>
</div></div></section>
<nav class="anchor-bar" data-spy aria-label="Разделы страницы"><div class="container anchor-bar__row">{"".join(f'<a href="#{a}">{t}</a>' for a, t in anchors)}</div></nav>'''
    feats = section(head('Возможности') + '<div class="grid grid-3 features">' + ''.join(feature(*f) for f in p['features']) + '</div>',
                    'section--soft', 'overview')
    how = ''
    if p['how']:
        how = section(head('Как это <span class="text-dim">работает</span>', center=True) + '<div class="steps steps--line">' + ''.join(
            f'<div class="step"><div class="step__title">{a}</div><p class="step__desc">{b}</p></div>' for a, b in p['how']) + '</div>', '', 'how')
    ai = ''
    if has_ai:
        ai = _ai_block([(t, '', s) for t, s in p['ai']], '<span class="text-grad-ai">ИИ</span> в продукте', 'section--soft' if p['how'] else '')
        ai = ai.replace('<p class="t-sm t-secondary"></p>', '')
    rel_cls = '' if (bool(p['how']) == has_ai) else 'section--soft'
    related = section(head('Работает вместе <span class="text-dim">с другими модулями</span>', 'Модули подключаются в приложение мероприятия разделами или работают отдельно.')
                      + link_cards(p['related'], 'plinks plinks--grid'), rel_cls, 'related')
    faq_cls = 'section--soft' if rel_cls == '' else ''
    main = (hero + feats + how + ai + related + faq_section(p['faq'], cls=faq_cls)
            + lead_section('Обсудим <span class="text-dim">ваше мероприятие</span>',
                           ['Покажем продукт на живом примере', 'Подберём модули под формат события', 'Рассчитаем стоимость'], 'Мероприятие',
                           'section--soft' if faq_cls == '' else ''))
    return (p['href'], p['name'], p['desc'] + '. Nematic Мероприятия.', main, 'events')


def all_pages():
    pages = [index(), ai_page(), solutions(), contacts(), events(), learning(), studio(), development()]
    pages += [product_page(p) for p in PRODUCTS]
    return pages

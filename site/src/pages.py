"""Страницы сайта Nematic. Каждая функция возвращает (имя файла, заголовок, описание, разметка main, текущий пункт)."""
import re
from data import DEV_TYPE_IDS, DIRECTIONS, PRODUCTS, ROLES, SCENES, SHOTS, PHOTOS, APP_FORMATS, SCREEN_ENDS, QUEST_THEMES, SCREEN_TABS, direction, product, link_item
import json
from pathlib import Path

import journal
import seo
from faq import FAQS
from lib import (_c, lead_steps, wave_band, screens, screen_tabs, quest_reel, point_cells, icon, icon_pair, arrow, btn, checklist, section, head, stage, stage_deco, feature, faq_section,
                 cta_band, crumbs, lead_section, lead_form, tile, dname, tag_new, shots, phone_cover, duo_cover, pair_cover, img)

TONES = ['violet', 'azure', 'berry', 'teal', 'amber', 'scarlet', 'mint', 'coral']


def scene(key, wide=False, small=False):
    s = SCENES[key]
    return stage(s['window'], s['label'], s.get('variant', ''), wide=wide, demo=s.get('demo'),
                 interval=s.get('interval', 1400), small=small, static=s.get('static'))


def link_cards(keys, cls='plinks'):
    out = []
    for k in keys:
        it = link_item(k)
        tag = ' ' + tag_new(it['tag']) if it.get('tag') else ''
        name = dname(direction(it['dir'])) if it.get('dir') and it['name'].startswith('Nematic') else it['name']
        out.append(f'<a class="plink" href="{it["href"]}">{tile(it["icon"], it.get("tone"), it.get("dir"), bold=True)}'
                   f'<span class="plink__text"><span class="plink__name">{name}{tag}</span>'
                   f'<span class="plink__desc">{it["desc"]}</span></span>{icon("arrow-right", "plink__go")}</a>')
    return f'<div class="{cls} m-row">{"".join(out)}</div>'


AI_NOW = [
    ('sparkle', 'Помощник, который знает ваше мероприятие', 'Отвечает на вопросы о программе, спикерах и стендах по материалам организатора.', 'assistant'),
    ('star', 'Персональные рекомендации с пояснениями', 'Предлагает доклады, стенды и встречи с учётом интересов участника и объясняет выбор.', 'app'),
    ('mic', 'Голосовой ввод', 'Участник говорит — речь становится текстом с пунктуацией.', None),
    ('map', 'Помощник по площадке', 'Помогает гостю найти зал, стенд или другую точку на карте.', 'map'),
    ('chat', 'Ответы чат-бота', 'В Telegram, MAX и приложении — по базе знаний мероприятия.', 'chatbot'),
    ('translate', 'Перевод одной кнопкой', 'Админка переводит содержимое мероприятия на нужные языки.', None),
]

WHY = [
    ('sparkle', 'ИИ для практических задач', 'Помощники, рекомендации, голосовой ввод и переводы работают у клиентов уже сейчас.', True),
    ('code', 'Собственная разработка', 'Новые функции выходят регулярно — без ожидания чужого подрядчика.', False),
    ('shield', 'Российский ИИ и данные в России', 'Для проектов доступны GigaChat и YandexGPT. Данные платформы хранятся в России.', False),
    ('user-id', 'Под брендом клиента', 'Приложение мероприятия можно оформить вашим логотипом, цветами и доменом.', False),
    ('wifi', 'Работает без интернета', 'QR-регистрация и квесты на iPad работают без связи. В приложении доступны отдельные офлайн-разделы.', False),
    ('rocket', 'Быстрый запуск', 'Всё настраивается в админке, прошлый проект копируется целиком.', False),
]

# Отсвет ячеек «Почему Nematic»: первая — цвета по умолчанию
WHY_GLOW = ['', 'glow-corner--berry', 'glow-corner--amber', 'glow-corner--ocean', 'glow-corner--ultra', 'glow-corner--berry']


APP_CHIPS = [('chat', 'ИИ-помощник', 'violet'), ('handshake', 'Встречи', 'berry'), ('camera-rec', 'Трансляция', 'scarlet'), ('cup', 'Квизы', 'amber')]
# Плашки карточек направлений на главной — только иконки, без подписей
# и первых экранов направлений. Три штуки: справа сверху, слева снизу, слева сверху — правый нижний угол занят
# карточкой курса, кадром или телефоном.
LEARN_CHIPS = [('academic', '', 'teal'), ('book', '', 'azure'), ('diploma', '', 'amber')]
STUDIO_CHIPS = [('clapper', '', 'scarlet'), None, ('gamepad', '', 'berry')]  # слева снизу — документ сценария
DEV_CHIPS = [('code', '', 'azure'), ('smartphone', '', 'violet'), ('database', '', 'teal')]
LEARN_CARD = ('media/learning-course.webp', 'Карточка курса «Как опубликовать мобильное приложение в сторах»: пройдено 80%, срок прошёл')
DEV_DESK = ('media/dev-desktop.webp', 'Заказная CRM сети студий: дашборд продаж с выручкой, способами оплаты и топом абонементов')
DEV_MOB = ('media/dev-mobile.webp', 'Та же CRM в телефоне: расписание занятий на неделю')
STUDIO_CARD = ('media/studio-transition.webp', 'ИИ-переход между кадрами: первый и последний кадр, приём перехода и запуск рендера')
STUDIO_DOC = ('media/studio-script.webp', 'Сценарий квеста для отдела продаж в общем редакторе: два автора правят текст одновременно')
STUDIO_SHOT = ('media/studio-home.webp', 'Интерактивная 3D-сцена с пушистым персонажем: материалы, свет и ветер настраиваются на ходу')
LEARN_SHOT = ('media/learning-home.webp', 'Главная сотрудника в платформе обучения: обязательные курсы, сроки и разминка дня')
APP_SHOT = ('media/app-home.webp', 'Главный экран приложения мероприятия: разделы, новости и ИИ-помощник')
HALL_SHOT = ('media/interactive-hall-poll.webp', 'Большой экран в зале: результаты голосования, QR-код и код для входа')
MAP_SHOT = ('media/map-desktop.webp', 'Карта площадки на компьютере: план этажа, метки объектов и список с поиском')
MAP_PHONE_SHOT = ('media/map-phone.webp', 'Карта площадки в телефоне: поиск, категории и список объектов')
QR_SHOT = ('media/app-screen-qr.webp', 'Телефон участника: личный QR-код в приложении мероприятия')
SCANNER_SHOT = ('media/checkin-phone-hero.webp', 'Телефон сотрудника: сканер отметил участника на входе')
VOTE_SHOT = ('media/interactive-phone-poll.webp', 'Голосование в телефоне участника: четыре варианта ответа')
QUEST_SHOT = ('media/quest-corp-map-desk.webp', 'Корпоративный квест на компьютере: этапы, счёт и место в рейтинге')
QUEST_PHONE_SHOT = ('media/quest-corp-goals-phone.webp', 'Тот же квест в телефоне: задание с вариантами ответов')
STREAM_SHOT = ('media/web-screen-stream.webp', 'Онлайн-платформа мероприятия на компьютере: трансляция, меню разделов и новости')


def dir_cover(did, cls):
    """Обложка направления — одна и та же на карточке главной (dir-card__cover) и на первом экране (phone-cover--hero)."""
    if did == 'events':
        return phone_cover(APP_SHOT[0], 'events', APP_SHOT[1], chips=APP_CHIPS, cls=cls)
    if did == 'learning':
        return phone_cover(LEARN_SHOT[0], 'learning', LEARN_SHOT[1], chips=LEARN_CHIPS, cls=cls, device='laptop', card=LEARN_CARD)
    if did == 'studio':
        return phone_cover(STUDIO_SHOT[0], 'studio', STUDIO_SHOT[1], chips=STUDIO_CHIPS, cls=cls, device='laptop', card=STUDIO_CARD, card_left=STUDIO_DOC)
    return duo_cover(DEV_DESK, DEV_MOB, 'development', cls, DEV_CHIPS)


# ======================================================================= ГЛАВНАЯ
# Кнопка карточки направления на главной: у всех четырёх одна — «Перейти» со стрелкой (решение владельца)
DIR_CTA = {'events': 'Перейти', 'learning': 'Перейти', 'studio': 'Перейти', 'development': 'Перейти'}


# Первый экран главной: по бокам от текста — колонки кусочков интерфейса продуктов (билет, бейдж, квиз, отчёт…),
# бесконечно едут навстречу друг другу. Кусочки — те же примеры экранов, что в плашках «Какие задачи решаем», только
# без анимации и по ширине колонки. Новый кусочек — функция в _reel_ui и строка в нужной колонке.
# Колонки: левая внешняя, левая внутренняя, правая внутренняя, правая внешняя; на планшете и телефоне вместо них —
# горизонтальная лента.
# Заголовок главной: «Сервисы, которые сработают» — постоянно, а вторая строка набирается и стирается (site.js,
# [data-type]). Фразы — по направлениям; первая же стоит в разметке, её видят без скриптов и читалки экрана.
HERO_TYPE = ['для вашего мероприятия', 'для развития сотрудников', 'для яркого праздника', 'для цифровизации бизнеса']


def _type_line():
    # Все фразы лежат невидимыми в одной ячейке сетки: строка заранее занимает высоту самой длинной, и заголовок
    # не прыгает, когда фраза переносится на узком экране.
    ghosts = ''.join(f'<span class="hero-type__ghost" data-t="{t}" aria-hidden="true"></span>' for t in HERO_TYPE)
    return (f'{ghosts}<span class="hero-type__text" data-phrases="{"|".join(HERO_TYPE)}">{HERO_TYPE[0]}</span>')


HERO_REEL = {
    'l': [(['reg', 'ai', 'rank', 'uptime', 'warn', 'stars'], 'up', 90),
          (['ticket', 'plan', 'qr-sent', 'player', 'code', 'week'], 'down', 104)],
    'r': [(['quiz', 'checkin', 'report', 'timer', 'search', 'order'], 'up', 98),
          (['badge', 'big92', 'tl', 'regs', 'chart', 'cases', 'log'], 'down', 86)],
}
HERO_REEL_ROW = ['ticket', 'qr-sent', 'quiz', 'plan', 'rank', 'checkin', 'code', 'week']


def _reel_ui(key):
    """Кусочек интерфейса для лент первого экрана: (направление — цвет, разметка)."""
    I = icon
    if key == 'reg':
        return 'events', _bx('<p class="bx-cap">Регистрация на форум</p>'
                             '<label class="bx-field"><span>Имя и фамилия</span><b>Анна Смирнова</b></label>'
                             '<div class="bx-field"><span>Билет</span><div class="bx-seg"><b class="is-on">Стандарт</b><b>VIP</b></div></div>'
                             f'<span class="bx-btn">{I("wallet")}Оплатить картой</span>')
    if key == 'ticket':
        return 'events', (f'<div class="sx-ticket"><div class="sx-ticket__main"><small>Билет</small><b>Стандарт</b><span>Анна Смирнова</span>'
                          f'<em class="bx-pill bx-pill--ok">{I("check")}Оплачен</em></div><div class="sx-ticket__stub">{I("qr")}</div></div>')
    if key == 'qr-sent':
        return 'events', _toast('mail', 'QR-код отправлен', 'на почту участника')
    if key == 'badge':
        return 'events', (f'<div class="sx-badge"><div class="sx-badge__top">VIP</div><span class="bx-ava sx-badge__ava">ИП</span>'
                          f'<b>Иван Петров</b><small>Участник форума</small>{I("qr", "sx-badge__qr")}</div>')
    if key == 'checkin':
        return 'events', _toast('check-circle', 'Отмечен на входе', 'вход № 2 · бейдж печатается')
    if key == 'quiz':
        opts = ''.join(f'<div class="bx-opt{" is-lead" if l == "Б" else ""}"><span class="bx-opt__k">{l}</span><span class="bx-opt__t"><i style="--w:{w}"></i></span></div>'
                       for l, w in [('А', '38%'), ('Б', '86%'), ('В', '54%')])
        return 'events', _bx(f'<p class="bx-cap">Квиз «Тренды года»</p>{opts}<p class="bx-foot">{I("users")}Ответили <b>312</b> человек</p>', 'bx--glass')
    if key == 'report':
        bars = ''.join(f'<i style="--h:{h}"></i>' for h in ['46%', '72%', '58%', '88%', '64%', '80%'])
        return 'events', _bx(f'<div class="bx-head"><b>Отчёт по форуму</b><span class="bx-pill bx-pill--ghost">{I("download")}Excel</span></div>'
                             f'<div class="bx-chart">{bars}</div><div class="bx-legend"><span>Зал А</span><span>Зал Б</span><span>Холл</span></div>')
    if key == 'stars':
        return 'events', _bx('<span class="bx-stars">★★★★<i>★</i></span><span class="bx-txt"><b>Оценки сессий</b><small>от участников</small></span>', 'bx--glass sx-kpi')
    if key == 'regs':
        return 'events', _bento_corner('events', 0)
    if key == 'plan':
        return 'learning', _bx(_bx_row('МК', 'Мария', 'Продавец-консультант', '<span class="bx-pill">7 из 10</span>')
                               + '<span class="bx-prog"><i style="--w:70%"></i></span><ul class="bx-list">'
                               + _bx_check('Знакомство с командой', '0s') + _bx_check('Курс «Стандарты сервиса»', '0s')
                               + _bx_check('Работа с кассой', '0s', 'now') + _bx_check('Итоговый тест', '0s', 'todo') + '</ul>')
    if key == 'search':
        return 'learning', _bx(f'<div class="sx-search">{I("search")}<span>выкладка витрины</span></div>'
                               f'<div class="bx-row"><span class="bx-ava bx-ava--sq">{I("doc")}</span><span class="bx-txt"><b>Стандарт выкладки</b><small>Раздел 3 · магазины</small></span></div>', 'sx-searchcard')
    if key == 'ai':
        return 'learning', _bx(f'<span class="bx-ai__ic">{I("sparkle", bold=True)}</span><p>Витрина обновляется каждый понедельник, до открытия магазина.</p>', 'sx-ai')
    if key == 'big92':
        return 'learning', _bx('<small class="sx-big__l">Филиал «Север»</small><b class="sx-big">92<span>%</span></b><span class="bx-prog"><i style="--w:92%"></i></span>'
                               '<small class="sx-big__s">прошли курс по охране труда</small>', 'bx--glass sx-bigcard')
    if key == 'week':
        return 'learning', _bento_corner('learning', 0)
    if key == 'warn':
        return 'learning', _toast('warning', 'Четверо просрочили', 'напоминание ушло')
    if key == 'cases':
        cases = ''.join(f'<span class="bx-case{" bx-case--done" if n < 5 else ""}">{I("check") if n < 5 else ""}Кейс {n}</span>' for n in range(1, 7))
        return 'studio', _bx(f'<div class="bx-head"><b>Игра «Новый рынок»</b><span class="bx-pill">Полуфинал</span></div><div class="bx-cases">{cases}</div>'
                             f'<p class="bx-foot">{I("team")}12 команд в игре</p>')
    if key == 'rank':
        rows = ''.join(f'<li class="{c}"><span class="bx-dot"></span><b>{n}</b><em>{v}</em></li>' for c, n, v in
                       [('is-lead', 'Синие', '540'), ('', 'Зелёные', '6 из 8'), ('', 'Оранжевые', '5 из 8')])
        return 'studio', _bx(f'<div class="bx-head"><b>Рейтинг команд</b>{I("ranking", bold=True)}</div><ol class="bx-rank">{rows}</ol>')
    if key == 'tl':
        items = ''.join(f'<li><time>{t}</time>{x}</li>' for t, x in [('18:00', 'Сбор гостей'), ('19:00', 'Открытие вечера'), ('20:30', 'Шоу-программа'), ('22:00', 'Финал и фото')])
        return 'studio', _bx(f'<div class="bx-head"><b>Вечер «Космос»</b><span class="bx-eq"><i></i><i></i><i></i><i></i></span></div><ol class="sx-tl">{items}</ol>')
    if key == 'player':
        return 'studio', _bx('<div class="bx-player__screen"><span class="bx-player__play">' + I('play') + '</span><span class="bx-player__cap">Как оформить возврат</span></div>'
                             '<div class="bx-player__bar"><i></i></div><div class="bx-player__meta"><span>0:48</span><span>2:00</span></div>', 'bx--glass sx-player')
    if key == 'timer':
        return 'studio', _bento_corner('studio', 0)
    if key == 'chart':
        return 'development', _bx('<div class="bx-head"><b>Выручка за неделю</b><span class="sx-up">' + I('graph-up') + 'растёт</span></div>'
                                  '<svg viewBox="0 0 300 110" preserveAspectRatio="none" class="sx-lc">'
                                  '<path class="bx-area" d="M0 92 L45 76 L90 84 L135 54 L180 62 L225 30 L300 16 L300 110 L0 110 Z"/>'
                                  '<path class="bx-stroke" d="M0 92 L45 76 L90 84 L135 54 L180 62 L225 30 L300 16" pathLength="1"/></svg>', 'bx--glass')
    if key == 'log':
        logs = ''.join(f'<li><time>{t}</time>{x}</li>' for t, x in [('10:02', 'Данные перенесены'), ('10:15', 'Мария → редактор'), ('10:16', 'Олег открыл отчёт')])
        return 'development', _bx(f'<div class="bx-head"><b>Журнал действий</b></div><ul class="bx-log">{logs}</ul>')
    if key == 'order':
        return 'development', _toast('bell', 'Новый заказ', 'от партнёра «Восток»')
    if key == 'code':
        return 'development', _bento_corner('development', 0)
    if key == 'uptime':
        return 'development', _bento_corner('development', 3)
    raise KeyError(key)


def _reel_cards(keys):
    out = ''
    for k in keys:
        d, html = _reel_ui(k)
        out += f'<div class="reel-item reel-ui cover--{d}">{html}</div>'
    return out


def _reel_side(side):
    cols = ''.join(f'<div class="hero-reel__col hero-reel__col--{d}" style="--dur:{t}s"><div class="hero-reel__track">'
                   f'{_reel_cards(names)}{_reel_cards(names)}</div></div>' for names, d, t in HERO_REEL[side])
    return f'<div class="hero-reel__side hero-reel__side--{side}" aria-hidden="true">{cols}</div>'


def _reel_row():
    return (f'<div class="hero-reel__row" aria-hidden="true"><div class="hero-reel__belt">'
            f'{_reel_cards(HERO_REEL_ROW)}{_reel_cards(HERO_REEL_ROW)}</div></div>')


def index():
    hero_tabs = ''.join(
        f'<a class="dir-link" href="{d["href"]}">{tile(d["icon"], dir_=d["id"], bold=True)}'
        f'<span class="dir-link__text"><span class="dir-link__name">{d["short"]}{icon("arrow-right", "dir-link__go")}</span>'
        f'<span class="dir-link__desc">{d["hero"]}</span></span></a>' for d in DIRECTIONS)
    hero = f'''<section class="hero hero-dark on-dark hero--reel" aria-label="Главный экран">
  <div class="hero-reel">
    {_reel_side('l')}
    <div class="hero__copy hero__copy--center">
      <a class="pill-badge" href="learning.html">{icon("sparkle")}Новое: Nematic Обучение<span class="pill-badge__go">{icon("arrow-right")}</span></a>
      <h1 class="t-h1 hero-type" data-type>Сервисы, которые сработают <span class="hero-type__line">{_type_line()}</span></h1>
      <p class="hero__lead">Мы создаём продукты с искусственным интеллектом для событий, обучения и развития сотрудников, а также разрабатываем системы под задачи бизнеса.</p>
      <div class="hero__actions">{btn("Обсудить задачу", "#request")}{btn("Выбрать направление", "#directions", "secondary")}</div>
      <p class="cta-note">Четыре самостоятельных направления. Берите только то, что нужно вам.</p>
    </div>
    {_reel_side('r')}
    {_reel_row()}
  </div>
  <div class="container"><nav class="dir-links" aria-label="Направления">{hero_tabs}</nav></div>
</section>'''

    cards = []
    for d in DIRECTIONS:
        tag = ' ' + tag_new(d['tag']) if d.get('tag') else ''
        items = d['menu']
        plinks = ''.join(f'<li><a href="{p["href"]}"><span class="tone-ico tone--{p["tone"]}">{icon(p["icon"], bold=True)}</span><span>{p["name"]}</span></a></li>' for p in items)
        cards.append(f'''<article class="card dir-card card-col reveal">
  {_card_cover(d["id"])}
  <div class="dir-card__head">{tile(d["icon"], dir_=d["id"], bold=True)}<h3 class="t-h3"><a href="{d["href"]}">{dname(d)}</a>{tag}</h3></div>
  <p class="t-body t-secondary">{d["desc"]}</p>
  <ul class="dir-card__list">{plinks}</ul>
  <div class="dir-card__foot push-end"><span class="t-sm t-muted">{d["for_whom"]}</span>{btn(DIR_CTA[d["id"]], d["href"], "primary", "md", True)}</div>
</article>''')
    directions = section(head('Четыре направления <span class="text-dim">Nematic</span>',
                              'Начните с задачи вашей команды. Каждое направление можно подключить отдельно.')
                         + f'<div class="grid grid-2 dir-grid m-row">{"".join(cards)}</div>', 'section--soft', 'directions')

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
    roles = section(head('Решения для <span class="text-dim">вашей команды</span>',
                         'Выберите команду, чтобы увидеть подходящие продукты и задачи, которые они решают.')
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
        f'<div class="cell{" cell--wide" if wide else ""} glow-corner{_c(WHY_GLOW[i])}">'
        f'<span class="cell__icon">{icon(ic)}</span><div class="cell__title">{t}</div><p class="cell__desc">{d}</p></div>'
        for i, (ic, t, d, wide) in enumerate(WHY[:5]))
    why = f'''<section class="section section--inset bg-dots on-dark" id="why" data-beams><div class="container">
{head('Четыре направления. <span class="text-dim">Один технологический уровень</span>', 'Собственная разработка, искусственный интеллект, хранение данных в России и выпуск под брендом клиента — в каждом продукте.')}
<div class="cells m-row">{why_cells}</div>
</div></section>'''

    proof = section(head('Опыт и возможности <span class="text-dim">Nematic</span>')
                    + f'''<div class="metrics reveal">
  <div class="metric"><span class="t-label metric__label">Направления</span><span class="metric__value">4</span><span class="metric__desc">мероприятия, обучение, контент и разработка</span></div>
  <div class="metric"><span class="t-label metric__label">Опыт</span><span class="metric__value">20+</span><span class="metric__desc">лет у основателей в бизнесе, цифровых продуктах и мероприятиях</span></div>
  <div class="metric"><span class="t-label metric__label">Данные</span><span class="metric__value">152-ФЗ</span><span class="metric__desc">данные клиентов хранятся в России</span></div>
  <div class="metric"><span class="t-label metric__label">ИИ</span><span class="metric__value">2</span><span class="metric__desc">российских поставщика ИИ на выбор: Сбер и Яндекс</span></div>
</div>
<div class="grid grid-2-1 mt-10 proof-grid">
  <div class="grad-ring grad-ring--glow award">
    <span class="icon-tile">{icon("cup")}</span>
    <div><div class="t-h4">Лауреат премии «МедиаКульт» 2026</div>
    <p class="t-sm t-secondary mt-2">Номинация «Лучшее внедрение цифровых технологий в реализацию и продвижение проекта», категория «Цифровые коммуникации».</p></div>
    <div class="award__media"><img class="award__diploma" src="media/award-diploma.webp" alt="Диплом лауреата премии «МедиаКульт» 2026" width="480" height="480" loading="lazy"><img class="award__trophy" src="media/award-trophy.webp" alt="Кубок премии «МедиаКульт» 2026" width="170" height="574" loading="lazy"></div>
  </div>
  <div class="card proof-cta"><div class="t-h4">Подбираете решение для своей задачи?</div><p class="t-sm t-secondary mt-2">Расскажите, что нужно: мероприятие, обучение сотрудников, контент или система под ваш бизнес. Подскажем, с чего начать.</p><div class="mt-6">{btn("Обсудить задачу", "#request")}</div></div>
</div>
{founders_section()}
<div class="logo-row logo-row--few mt-10"><span class="t-label">В партнёрстве с</span><div class="logo-row__items"><a class="partner-logo" href="https://1mice.online/" target="_blank" rel="noopener"><img src="media/partners/1mice.svg" alt="1MICE" width="71" height="36" style="height:36px"></a><a class="partner-logo" href="https://forum.pravpro.ru/" target="_blank" rel="noopener"><img src="media/partners/revolution-in-sales.svg" alt="Революция в продажах" width="295" height="100" style="height:52px"></a></div></div>''', '', 'proof')

    security = security_section('')

    main = (hero + directions + roles + ai + wave_band('down', 'wave-band--inset') + why + wave_band('up', 'wave-band--inset') + proof + journal.home_block() + security + faq_section(FAQS['index'], cls='section--soft')
            + lead_section('Обсудим <span class="text-dim">вашу задачу</span>',
                           ['Подберём направление и продукты под вашу задачу', 'Покажем продукт на живом примере', 'Рассчитаем стоимость и сроки']))
    return ('index.html', main, 'home')


def _voice_window():
    return ('<div class="mini-head"><span class="ai-orb"><svg class="icon"><use href="#i-mic"/></svg></span>Голосовой ввод</div>'
            '<div class="mini-thread"><div class="mini-msg mini-msg--me">Запиши меня на мастер-класс по переговорам в четыре часа.</div>'
            '<div class="mini-msg">Готово: «Переговоры», 16:00, зал В.</div></div>')


def providers_strip():
    prov = [('Сбер', 'GigaChat', 'Данные в России, тексты и ответы'), ('Яндекс', 'YandexGPT', 'Данные в России, речь в текст')]
    cells = ''.join(f'<div class="prov"><b>{a}</b><span>{b}</span><small>{c}</small></div>' for a, b, c in prov)
    return (f'<div class="prov-strip"><div class="prov-strip__text"><div class="t-h4">Российский ИИ и данные в России</div>'
            f'<p class="t-sm t-secondary">Поставщик выбирается для каждого проекта — под задачу, бюджет и требования безопасности.</p></div>'
            f'<div class="prov-strip__list prov-strip__list--2">{cells}</div></div>')


# Основатели — по блоку «О нас» сайта EVENTBASE (apps/site, home.expertise.founders): те же люди, должности,
# строки опыта и снимки (media/team, рядом уменьшенные -sm для телефона). Снимки настоящие, стоковых лиц тут быть не может.
FOUNDERS = [
    ('roman', 'Роман Крученик', 'CEO', 'Коммерческий лидер с 20+ годами опыта в продажах, развитии бизнеса и управлении командами.',
     'Ex-коммерческий директор Eventicious', 'Роман Крученик говорит в микрофон, выступая на конференции'),
    ('vladimir', 'Владимир Борин', 'CTO', 'Продуктовый директор с 10+ годами опыта в разработке цифровых продуктов, 7 из них — для event-индустрии.',
     'Ex-продуктовый директор EventPlatform', 'Владимир Борин с микрофоном на панельной дискуссии конференции'),
    ('vladislav', 'Владислав Лопатин', 'CSO', 'Предприниматель с многолетним опытом в digital и управлении проектами. Определяет стратегию компании и отвечает за развитие новых направлений.',
     'Ранее — команда EventPlatform', 'Владислав Лопатин в пиджаке улыбается, выступая на конференции'),
    ('dina', 'Дина Гимадиева', 'Head of Production', 'Руководитель продакшн-отдела с опытом 100+ проектов. Переводит бриф в план работ, собирает команду под задачу, держит сроки и отвечает за то, чтобы всё сработало так, как задумано.',
     'Ранее — команда EventPlatform', 'Дина Гимадиева с бейджем на ленте в холле площадки мероприятия'),
]


def founders_section():
    cards = ''.join(
        f'<li class="founder"><img class="founder__photo" src="media/team/{k}-sm.webp" alt="{alt}" width="160" height="160" loading="lazy" decoding="async">'
        f'<div class="founder__body"><div class="founder__head"><h3 class="t-h4">{name}</h3><span class="founder__role">{role}</span></div>'
        f'<p class="founder__bio">{bio}</p><p class="founder__past">{past}</p></div></li>'
        for k, name, role, bio, past, alt in FOUNDERS)
    # Не отдельный раздел, а часть «Опыта и возможностей» (решение владельца): подпись вместо второго заголовка
    return f'<div class="founders-wrap mt-10" id="team"><h3 class="founders__title">Основатели</h3><ul class="founders m-row reveal">{cards}</ul></div>'


# Факты и меры защиты — по блоку «Безопасность» сайта EVENTBASE (apps/site, home.security):
# только то, что можно предъявить; европейская площадка не упоминается.
SEC_FACTS = [
    ('152-ФЗ', 'Обработка персональных данных', 'Обрабатываем персональные данные по Федеральному закону № 152-ФЗ «О персональных данных». Оператор внесён в реестр Роскомнадзора.'),
    ('Москва', 'Размещение данных в России', 'Платформа размещена в дата-центре Timeweb Cloud в Москве. Базы данных, файлы и журналы событий хранятся в России.'),
    ('24/7', 'Круглосуточный мониторинг', 'Автоматические системы каждую минуту проверяют доступность сервисов и сообщают о сбоях, которые требуют вмешательства команды.'),
    ('SLA', 'Условия обслуживания', 'Условия технической поддержки и параметры сервиса согласуем для проекта.'),
]
SEC_GROUPS = [
    ('Защита данных и доступа', [
        ('key', 'Разграничение прав', 'Доступ команды к данным зависит от роли: просмотр, редактирование и управление разделены. Служебным доступом пользуемся только для обслуживания и поддержки.'),
        ('layers', 'Изоляция проектов', 'Данные разных проектов разделены на уровне базы данных. Права проверяются при каждом обращении к данным, изоляцию проверяют автоматические тесты.'),
        ('eye', 'Приватность участников', 'Участник сам решает, показывать ли другим свой телефон и почту. Личные переписки и заметки недоступны организатору в инструментах управления.'),
        ('lock', 'Защищённые соединения', 'Все сервисы работают по HTTPS — и на наших доменах, и на подключённых доменах заказчиков.'),
        ('user-check', 'Защита учётных данных', 'Пароли хранятся в виде хешей. При установке пароля сотрудника проверяем, не встречался ли он в известных утечках.'),
        ('shield', 'Защита от злоупотреблений', 'Ограничиваем число и частоту попыток входа, чтобы снизить риск подбора пароля или кода. Повторный запрос не засчитает голос и не начислит баллы дважды.'),
        ('terminal', 'Доступ к инфраструктуре', 'Административный доступ к серверам — только с доверенных адресов и по ключам. Пароли и ключи хранятся отдельно от исходного кода.'),
        ('search', 'Проверки безопасности', 'Регулярно пробуем обойти ограничения доступа, подменить запросы и подобрать коды входа. Найденное закрываем и добавляем автотесты, чтобы не вернулось.'),
        ('card', 'Безопасность платежей', 'Данные карты участник вводит на защищённой странице платёжного сервиса — мы их не получаем и не храним. Каждая оплата подтверждается через платёжный сервис.'),
    ]),
    ('Надёжность инфраструктуры', [
        ('monitor', 'Независимый мониторинг', 'Мониторинг стоит на отдельном сервере, поэтому мы узнаём о недоступности платформы, даже если упал её основной сервер.'),
        ('database', 'Резервное копирование', 'Ежедневные копии базы данных хранятся 30 дней на отдельной площадке в Санкт-Петербурге. Восстановление из копии проверено на практике.'),
        ('warning', 'Контроль ошибок', 'Ошибки приложений записываются автоматически. Перед сохранением отчётов из них удаляются имена, почта и телефоны участников.'),
        ('chart', 'Контроль состояния систем', 'Следим за нагрузкой на серверы и базу данных, памятью и свободным местом на дисках. Журналы событий хранятся 30 дней.'),
        ('server', 'Технические данные в России', 'Сбор ошибок, показателей и журналов работает на наших серверах в России — без зарубежных облачных сервисов.'),
        ('sparkle', 'Российские ИИ-сервисы', 'ИИ-функции работают на YandexGPT и GigaChat с обработкой запросов в России. Аудиозаписи голосовых обращений не сохраняются.'),
        ('graph-up', 'Готовность к высоким нагрузкам', 'Серверные ресурсы наращиваются под масштаб мероприятия, а сценарии нагрузочного тестирования готовы заранее.'),
    ]),
]
# (название, знак i-tech-*): знаки одноцветные, рисуются цветом текста
SEC_TECH = [('TypeScript', 'typescript'), ('Swift', 'swift'), ('Next.js', 'nextjs'), ('React', 'react'), ('SwiftUI', 'swift'),
            ('PostgreSQL', 'postgresql'), ('Supabase', 'supabase'), ('Node.js', 'nodejs'), ('Timeweb Cloud', 'timeweb'),
            ('Docker', 'docker'), ('Nginx', 'nginx'), ('Grafana', 'grafana'), ('Prometheus', 'prometheus'), ('Loki', 'loki'),
            ('GlitchTip', 'glitchtip'), ('Uptime Kuma', 'uptimekuma'), ('k6', 'k6')]


def _sec_visual(k):
    """Своя деталь у каждого факта — приёмы дизайн-системы: цепочка (.chain), живая метка (.live-dot)."""
    if k == 0:   # 152-ФЗ: данные участника → под замком → под защитой закона
        return ('<span class="chain chain--sm sec-chain" aria-hidden="true">'
                f'<span class="chain__item chain__item--icon">{icon("user-id")}</span>'
                f'<span class="chain__item chain__item--icon">{icon("lock")}</span>'
                f'<span class="chain__item">{icon("shield")}Реестр РКН</span></span>')
    if k == 1:   # Москва: основная площадка и резервные копии
        return ('<span class="chain chain--sm sec-chain" aria-hidden="true">'
                f'<span class="chain__item">{icon("server")}Площадка</span>'
                f'<span class="chain__item">{icon("database")}Копии в Петербурге</span></span>')
    if k == 2:   # 24/7: проверка каждую минуту — полоса последних проверок
        bars = '<i></i>' * 40
        return (f'<span class="sec-pulse" aria-hidden="true"><span class="live-dot sec-live">Работает</span>'
                f'<span class="sec-bars">{bars}</span></span>')
    return ('<span class="sec-pills" aria-hidden="true"><span>Стабильность</span><span>Защита данных</span>'
            '<span>Поддержка</span></span>')


def _sec_facts():
    # Сетка 2×2: левая колонка бирюзовая (закон и место хранения), правая — чёрная (наблюдение и обязательство).
    # Бирюзовым — полоса «молекул» дизайн-системы, чёрным — отсвет из угла (.glow-corner).
    order = [0, 2, 1, 3]
    cards = []
    for k, i in enumerate(order):
        v, t, d = SEC_FACTS[i]
        teal = k % 2 == 0
        cls = 'card--teal sec-fact--teal' if teal else 'card--dark glow-corner sec-fact--dark'
        runs = ' data-runners' if teal else ''
        cards.append(f'<li class="card {cls} sec-fact reveal"{runs}>{_sec_visual(i)}'
                     f'<div class="sec-fact__body"><span class="sec-fact__value">{v}</span>'
                     f'<span class="sec-fact__title">{t}</span><p class="sec-fact__text">{d}</p></div></li>')
    return '<ul class="sec-facts m-row">' + ''.join(cards) + '</ul>'


def _sec_more():
    groups = ''.join(
        f'<div class="sec-group"><h3 class="t-h4">{g}</h3><div class="grid grid-3 sec-group__grid">'
        + ''.join(feature(ic, t, d) for ic, t, d in items) + '</div></div>' for g, items in SEC_GROUPS)
    tech = ''.join(f'<span class="tech-pill">{icon("tech-" + k)}{t}</span>' for t, k in SEC_TECH)
    return (f'<details class="sec-more"><summary class="btn btn--secondary sec-more__toggle">'
            f'<span class="sec-more__open">Подробнее о мерах защиты</span><span class="sec-more__close">Свернуть</span>{icon("chevron-down")}</summary>'
            f'<div class="sec-more__body">{groups}<div class="sec-group"><h3 class="t-h4">Технологии</h3><div class="sec-tech">{tech}</div></div></div></details>')


def security_section(cls='section--soft'):
    inner = f'''{head('<span class="text-grad-cool">Данные в России</span> и под вашим контролем')}
{_sec_facts()}
{_sec_more()}'''
    return section(inner, cls, 'security')


# ======================================================================= ИИ
def ai_page():
    hero = f'''<section class="hero hero--page hero-dark on-dark"><div class="container">
{crumbs([("Главная", "index.html"), ("ИИ в продуктах", None)])}
<div class="hero__grid">
  <div class="hero__copy">
    <h1 class="t-h1"><span class="text-grad-ai">Искусственный интеллект</span> внутри наших продуктов</h1>
    <p class="hero__lead">ИИ-помощник отвечает на вопросы по программе и площадке, предлагает доклады и встречи, а организатору помогает переводить материалы. В платформе обучения ИИ делает уроки из документов и отвечает по базе знаний.</p>
    <div class="hero__actions">{btn("Обсудить задачу", "contacts.html")}{btn("Посмотреть ИИ-функции", "#now", "secondary")}</div>
  </div>
  <div class="hero__visual hero-3d" data-hero3d><canvas class="hero-3d__canvas" aria-hidden="true"></canvas></div>
</div></div></section>'''

    rows = [
        ('Приложение мероприятия', 'Помощник отвечает участнику на вопросы о программе, спикерах, стендах и материалах', 'events-app.html'),
        ('Приложение мероприятия', 'Рекомендует доклады, стенды и встречи и объясняет выбор', 'events-app.html'),
        ('Приложение мероприятия', 'Голосовой ввод: участник говорит, речь становится текстом', 'events-app.html'),
        ('Карта площадки', 'Помощник знает площадку и подсказывает, где что находится', 'events-map.html'),
        ('Чат-бот', 'Отвечает в Telegram, MAX и приложении по базе знаний мероприятия', 'events-chatbot.html'),
        ('Админка', 'Переводит содержимое мероприятия на нужные языки одной кнопкой', 'events.html'),
        ('Админка', 'Помощник подсказывает сотрудникам организатора, где что настроить', 'events.html'),
        ('Платформа обучения', 'Курс из документа и ответы сотрудникам по базе знаний с учётом доступа', 'learning.html#ai'),
        ('Контент', 'ИИ-видеопродакшен: корпоративные, обучающие и итоговые ролики, созданные с генеративным ИИ', 'studio.html#video'),
    ]
    trs = ''.join(f'<tr><td><a class="link" href="{h}">{w}</a></td><td>{d}</td>'
                  f'<td><span class="status">Работает</span></td></tr>'
                  for w, d, h in rows)
    now = section(head('Что ИИ делает <span class="text-dim">уже сегодня</span>')
                  + f'<div class="table-wrap"><table class="table table--stack"><thead><tr><th>Где</th><th>Что делает ИИ</th><th>Статус</th></tr></thead><tbody>{trs}</tbody></table></div>'
                  + '<div class="mt-15">' + shots('ai', [('screen', 'ИИ-помощник в приложении мероприятия'), ('screen', 'Помощник на карте площадки'),
                                                          ('screen', 'Курс из документа в платформе обучения')]) + '</div>',
                  '', 'now')

    # Возможности сверены с документацией поставщиков 22.12.2026: developers.sber.ru (GigaChat API, SaluteSpeech) и
    # aistudio.yandex.ru (AI Studio, SpeechKit, Vision OCR). Модели меняются быстро — перед правкой сверяйте заново.
    # Здесь то, что умеют сами поставщики; что из этого уже есть в продуктах — таблица «уже сегодня» выше.
    prov = [('Сбер', 'GigaChat', 'Один помощник, который читает, смотрит, слушает и рисует', [
                ('image', 'Рисует картинки', 'Создаёт изображение по описанию прямо в разговоре: обложку, иллюстрацию, фон для слайда.'),
                ('cube', 'Создаёт 3D-модели', 'Делает объёмную модель по текстовому описанию — её можно скачать и доработать.'),
                ('eye', 'Понимает фотографии', 'Узнаёт предметы и читает текст на снимках, принимает до 10 изображений в одном запросе.'),
                ('music', 'Слушает записи', 'Принимает аудиофайл и отвечает на вопросы о том, что в нём сказано.'),
                ('doc', 'Разбирает документы', 'Читает PDF, Word, Excel и презентации, держит в памяти до 128 тысяч токенов — это сотни страниц.'),
                ('chart', 'Оценивает разговоры', 'Речевой сервис SaluteSpeech расшифровывает звонки и показывает, доволен ли остался клиент.')]),
            ('Яндекс', 'YandexGPT и Алиса AI', 'Живая речь, сложные документы и поиск по данным', [
                ('mic', 'Превращает речь в текст', 'Распознаёт 16 языков на лету, сам определяет язык и ставит знаки препинания. На нём работает наш голосовой ввод.'),
                ('user-speak', 'Говорит голосом бренда', 'Озвучивает тексты на 6 языках, больше 30 готовых голосов. Можно создать собственный голос компании.'),
                ('dialog', 'Ведёт живой разговор', 'Голосовой агент слушает и отвечает без долгих пауз, а по ходу беседы ищет ответ в ваших файлах и в интернете.'),
                ('scanner', 'Читает сканы и рукопись', 'Распознаёт печатный и рукописный текст, таблицы и формулы, понимает 47 языков.'),
                ('search', 'Ищет по базе знаний', 'Находит ответ по смыслу, а не по совпадению слов, — во внутренних документах и в интернете.'),
                ('layers', 'Даёт выбор моделей', 'Рядом с моделями Яндекса — открытые модели с памятью до миллиона токенов и Alice AI ART для картинок.')])]
    cards = ''.join(f'<div class="card card--bordered card-col prov-card prov-card--{"sber" if a == "Сбер" else "yandex"}"><div class="t-label">{a}</div><h3 class="t-h3 mt-2">{b}</h3>'
                    f'<p class="prov-card__lead">{lead}</p><ul class="prov-feats">'
                    + ''.join(f'<li>{icon(i)}<div><div class="t-h5">{t}</div><p class="t-sm t-secondary">{d}</p></div></li>' for i, t, d in l)
                    + '</ul></div>' for a, b, lead, l in prov)
    providers = section(head('Два российских поставщика <span class="text-dim">на выбор</span>',
                             'Оба обрабатывают данные в России, но сильны в разном. Поставщика выбираем для каждого проекта, а модель — под задачу и бюджет.')
                        + f'<div class="grid grid-2">{cards}</div>', 'section--soft', 'providers')

    control = section(head('ИИ под контролем <span class="text-dim">организатора</span>',
                           'Помощник работает по правилам, которые задаёте вы, и не тратит лишнего.')
                      + point_cells([
                          ("book", "Только по вашим материалам", "Помощник отвечает по материалам мероприятия или компании и не выдумывает факты со стороны."),
                          ("user-speak", "Голос и характер задаёте вы", "Имя, внешность, приветствие и манеру помощника настраивает организатор."),
                          ("wallet", "Предсказуемые расходы", "Дневной лимит запросов на участника не даёт счёту вырасти внезапно."),
                          ("key", "Включает администратор", "Платные запросы не начинаются сами собой: помощник работает, только когда его включили."),
                          ("shield", "Личные данные — не в модель", "Контакты, персональные данные и файлы участников в ИИ не передаются.")], 'violet'),
                      '', 'control')

    plans = [('registration', 'Регистрация и билеты', 'Текст страницы и писем по описанию события'),
             ('checkin', 'Регистрация на площадке', 'Сводка посещаемости в реальном времени'),
             ('interactive', 'Интерактивы', 'Квиз по теме доклада, группировка ответов по смыслу'),
             ('online', 'Онлайн-платформа', 'Расшифровка и краткий пересказ эфира'),
             ('learning', 'Платформа обучения', 'ИИ-тьютор и обновление курсов вслед за документами')]
    def _plan_cell(k, key, name, d):
        pr = dict(icon='monitor', tone='mint', href='events-app.html#online') if key == 'online' else product(key) if key != 'learning' else None
        ic = pr['icon'] if pr else 'academic'
        t = tile(ic, pr['tone'], bold=True) if pr else tile('academic', dir_='learning', bold=True)
        href = pr['href'] if pr else 'learning.html#ai'
        return (f'<a class="cell ai-mod{" cell--wide glow-corner" if k == 0 else ""}" href="{href}"><div class="ai-mod__top">{t}'
                f'<span class="ai-mod__badge">{icon("sparkle")}<span class="ai-shimmer">ИИ</span></span></div>'
                f'<div class="cell__title">{name}</div><p class="cell__desc">{d}</p></a>')
    roadmap = section(head('ИИ и в других <span class="text-dim">продуктах</span>', 'Помогает там, где организатору и автору курсов нужно сэкономить время.')
                      + '<div class="cells point-cells ai-mods m-row reveal">' + ''.join(_plan_cell(k, *x) for k, x in enumerate(plans)) + '</div>',
                      'section--soft', 'next')

    main = hero + now + providers + control + roadmap + faq_section(FAQS['ai']) + cta_band(
        'Проведите событие <span class="text-grad-ai">с ИИ-помощником</span>', 'Покажем, как помощник отвечает по вашей программе.', 'Запросить демо ИИ-функций', 'contacts.html?topic=demo&amp;about=ИИ-функции')
    return ('ai.html', main, 'ai')


def _plain(html):
    """Текст без разметки — для data-атрибутов и скрытых полей заявки."""
    return re.sub(r'<[^>]+>', '', html)


# ======================================================================= РЕШЕНИЯ
# Кнопка заявки в блоке роли: (текст, тема формы). Роль уходит в заявку строкой «По заявке» — посетитель,
# пришедший из меню прямо на якорь роли, не должен объяснять заново, кто он
ROLE_CTA = {'event-team': ('Обсудить мероприятие', 'events'), 'agency': ('Обсудить проект для клиента', 'agency'),
            'hr': ('Обсудить задачу HR-команды', 'learning'), 'comms': ('Обсудить задачу', 'other'),
            'marketing': ('Обсудить задачу', 'events'), 'it': ('Обсудить задачу', 'dev')}
def solutions():
    hero = f'''<section class="hero hero--page hero-dark on-dark"><div class="container">
{crumbs([("Главная", "index.html"), ("Решения по ролям", None)])}
<div class="hero-page__copy"><h1 class="t-display">Решения <span class="text-dim">для вашей команды</span></h1>
<p class="t-lead">Выберите свою команду и найдите подходящие продукты: от регистрации гостей и обучения сотрудников до корпоративного видео, порталов и интеграций.</p>
<div class="chips-nav">{"".join(f'<a class="chip chip--outline" href="#{r["id"]}">{r["title"]}</a>' for r in ROLES)}</div></div>
</div></section>'''
    blocks = []
    for i, r in enumerate(ROLES):
        cls = 'section--soft' if i % 2 == 0 else ''
        blocks.append(section(f'''<div class="grid grid-2 role-block">
  <div class="stack gap-6">
    {tile(r["icon"], TONES[i % len(TONES)])}
    <h2 class="t-h2">{r["title"]}</h2>
    <p class="t-lead">{r["lead"]}</p>
    {checklist(r["tasks"])}
    <div class="row gap-3">{btn(ROLE_CTA[r["id"]][0], f'contacts.html?topic={ROLE_CTA[r["id"]][1]}&amp;about=Решения: {r["title"]}')}</div>
  </div>
  <div class="stack gap-6">{scene(r["scene"], wide=True, small=True)}{link_cards(r["products"])}</div>
</div>''', cls, r['id']))
    main = hero + ''.join(blocks) + cta_band('Не нашли <span class="text-dim">свою задачу?</span>', 'Расскажите, что нужно, — подберём продукт или сделаем систему под вас.')
    return ('solutions.html', main, 'solutions')


# ======================================================================= КОНТАКТЫ
def contacts():
    inner = f'''{crumbs([("Главная", "index.html"), ("Контакты", None)])}
<div class="grid grid-2 lead-grid mt-8">
  <div class="stack gap-6">
    <h1 class="t-h1">Обсудим <span class="text-dim">вашу задачу</span></h1>
    {lead_steps(["Подберём решение под вашу задачу", "Покажем подходящие возможности на демо", "Обсудим сроки и оценим стоимость"])}
    <div class="contact-list">
      <div><span class="t-label">Телефон</span><a class="t-h5" href="tel:{seo.PHONE_HREF}" data-goal="contact_click">{seo.PHONE}</a></div>
      <div><span class="t-label">Почта</span><a class="t-h5" href="mailto:{seo.EMAIL}" data-goal="contact_click">{seo.EMAIL}</a></div>
      <div><span class="t-label">Telegram</span><a class="t-h5" href="{seo.TELEGRAM_HREF}" target="_blank" rel="noopener" data-goal="contact_click">{seo.TELEGRAM}</a></div>
      <div><span class="t-label">WhatsApp</span><a class="t-h5" href="{seo.WHATSAPP_HREF}" target="_blank" rel="noopener" data-goal="contact_click">{seo.WHATSAPP}</a></div>
    </div>
  </div>
  <div class="lead-formwrap"><span class="lead-glow" aria-hidden="true"></span>{lead_form()}</div>
</div>'''
    main = f'<section class="section contacts-hero hero-dark on-dark"><div class="container">{inner}</div></section>'
    return ('contacts.html', main, 'contacts')


# ======================================================================= НАПРАВЛЕНИЯ
# Меню второго уровня на страницах направлений (.anchor-bar дизайн-системы, подсветка раздела — data-spy)
DIR_NAV = {
    'events': [('tasks', 'Задачи'), ('core', 'Приложение'), ('modules', 'Мини-сервисы'), ('gallery', 'Вживую'), ('ai', 'ИИ'),
               ('start', 'Запуск'), ('faq', 'Вопросы'), ('calc', 'Калькулятор')],
    'learning': [('tasks', 'Задачи'), ('platform', 'Платформа'), ('kb', 'База знаний'), ('trainer', 'Тренажёры'), ('boards', 'Доски'), ('ai', 'ИИ'), ('modules', 'Мини-сервисы'),
                 ('who', 'Для кого'), ('faq', 'Вопросы')],
    'studio': [('tasks', 'Задачи'), ('services', 'Услуги'), ('people', 'Развитие персонала'), ('quest-tech', 'Квест'), ('portfolio', 'Форматы'),
               ('faq', 'Вопросы')],
    'development': [('tasks', 'Задачи'), ('types', 'Что делаем'), ('why-dev', 'Наработки'), ('process', 'Процесс'), ('cases', 'Примеры'),
                    ('faq', 'Вопросы')],
}


def anchor_bar(items):
    """Меню второго уровня страницы: (якорь, подпись)."""
    links = ''.join(f'<a href="#{a}">{t}</a>' for a, t in items)
    return f'<nav class="anchor-bar" data-spy aria-label="Разделы страницы"><div class="container anchor-bar__row">{links}</div></nav>'


# Фон первого экрана направления — тихая анимация по теме (решение владельца 09.12.2026): значки события, обучения,
# видео плывут вверх; у разработки — строки кода. Раскладка задана здесь, а не случайно, чтобы экран не менялся от сборки к сборке
HERO_FX_ICONS = {
    'events': ['ticket', 'qr', 'mic', 'calendar', 'star', 'users', 'map-point', 'chat', 'presentation', 'cup'],
    'learning': ['academic', 'book', 'diploma', 'check-circle', 'notebook', 'list-check', 'graph-up', 'sparkle', 'bookmark', 'user-check'],
    'studio': ['clapper', 'play', 'camera-rec', 'music', 'image', 'mic', 'gamepad', 'star', 'tv', 'pen'],
}
# (левый край %, верх %, размер px, длительность с, задержка с)
_FX_SPOTS = [(3, 70, 30, 26, 0), (14, 18, 22, 31, -9), (27, 82, 26, 28, -17), (38, 35, 20, 34, -5), (47, 62, 34, 29, -21),
             (58, 12, 24, 33, -12), (68, 76, 28, 27, -3), (79, 30, 22, 30, -19), (88, 66, 32, 25, -8), (95, 20, 24, 32, -25)]
HERO_FX_CODE = [
    ('kw', 'export async function', ' syncOrders(batch) {'), ('', '  const rows = await', ' erp.fetch(batch.since)'),
    ('', '  for (const r of rows)', ' crm.upsert(r)'), ('kw', '  return', ' { synced: rows.length }'), ('', '}', ''),
    ('kw', 'SELECT', ' id, client, total'), ('kw', '  FROM', ' sales WHERE paid = true'), ('kw', '  ORDER BY', ' created_at DESC;'),
    ('', "router.get('/api/schedule',", ' auth, list)'), ('kw', 'const', ' bot = new Bot(env.TOKEN)'),
    ('', "bot.on('message',", ' reply)'), ('kw', 'type', ' Shift = { start: Date; end: Date }'),
    ('', 'await notify.push(user,', " 'Заказ готов')"), ('kw', 'if', ' (!session) redirect(login)'),
    ('', 'chart.render(', 'revenueByWeek)'), ('kw', 'import', " { report } from './bi'"),
]


def _hero_fx(did):
    if did == 'development':
        lines = ''.join(f'<span><b class="{"fx-kw" if k else ""}">{a}</b>{b}</span>' for k, a, b in HERO_FX_CODE)
        col = lambda cls, dur: f'<div class="hero-fx__code {cls}" style="--dur:{dur}s"><div class="hero-fx__track">{lines}{lines}</div></div>'
        return f'<div class="hero-fx" aria-hidden="true">{col("hero-fx__code--l", 70)}{col("hero-fx__code--r", 90)}</div>'
    names = HERO_FX_ICONS.get(did)
    if not names:
        return ''
    beams = '<i class="hero-fx__beam"></i><i class="hero-fx__beam hero-fx__beam--2"></i>' if did == 'events' else ''
    ics = ''.join(f'<span class="hero-fx__ic" style="left:{x}%;top:{y}%;--s:{sz}px;--dur:{du}s;--del:{de}s">{icon(n)}</span>'
                  for n, (x, y, sz, du, de) in zip(names, _FX_SPOTS))
    return f'<div class="hero-fx" aria-hidden="true">{beams}{ics}</div>'


def _card_cover(did):
    # Та же тематическая анимация — и на обложке карточки направления на главной (решение владельца 09.12.2026)
    html = dir_cover(did, 'dir-card__cover')
    i = html.index('>') + 1
    return html[:i] + _hero_fx(did).replace('class="hero-fx"', 'class="hero-fx hero-fx--card"', 1) + html[i:]


def _dir_hero(d, h1, lead, actions, sc, note=''):
    tag = tag_new(d['tag']) if d.get('tag') else ''
    return f'''<section class="hero hero--dir hero-dark hero-tint cover--{d["id"]} on-dark">{_hero_fx(d["id"])}<div class="container">
{crumbs([("Главная", "index.html"), (d["name"], None)])}
<div class="hero__grid">
  <div class="hero__copy">
    <div class="dir-badge">{tile(d["icon"], dir_=d["id"], bold=True)}<span class="t-h4">{dname(d)}</span>{tag}</div>
    <h1 class="t-h1">{h1}</h1>
    <p class="hero__lead">{lead}</p>
    <div class="hero__actions">{actions}</div>
    {f'<p class="cta-note">{note}</p>' if note else ''}
  </div>
  <div class="hero__visual hero__visual--stage">{sc}</div>
</div></div></section>
{anchor_bar(DIR_NAV[d['id']])}'''


# Задачи направления: (значок продукта, задача, пояснение, три шага, продукт в окне, сообщение в окне)
TASKS = {
    'events': [
        ('ticket', 'Собрать регистрацию и оплату', 'Страница события, анкета и билеты в одном месте — без таблиц и ручных сверок.',
         [('edit', 'Анкета собирается из готовых полей'), ('wallet', 'Участник платит картой или по счёту'), ('mail', 'Билет с QR приходит на почту сам')],
         'Регистрация и билеты', 'Анна Смирнова зарегистрировалась. Билет «Стандарт» оплачен, QR-код отправлен на почту.'),
        ('qr', 'Быстро пропустить людей на входе', 'Сотрудник на точке сканирует QR телефоном, бейдж печатается сам.',
         [('scanner', 'Сканер в браузере телефона или планшета'), ('printer', 'Бейдж печатается в момент отметки'), ('chart', 'Посещаемость сразу видна в админке')],
         'Регистрация на площадке', 'Отмечен Иван Петров, VIP. Бейдж отправлен на принтер у входа № 2.'),
        ('presentation', 'Удержать внимание зала', 'Опросы, квизы и вопросы спикеру с телефонов — результаты сразу на экране.',
         [('qr', 'Участник входит по QR со слайда'), ('chat', 'Голосует и задаёт вопросы спикеру'), ('monitor', 'Ответы выводятся на экран зала')],
         'Интерактивы', 'Квиз «Тренды года»: ответили 312 человек, лидирует вариант Б.'),
        ('chart', 'Посчитать результат', 'Регистрации, посещаемость, активность и опросы — в одном отчёте.',
         [('users', 'Кто пришёл и на какие сессии'), ('graph-up', 'Что смотрели и как голосовали'), ('download', 'Отчёт выгружается в Excel')],
         'Отчёты', 'Отчёт по форуму готов: явка, активность по залам и оценки сессий.'),
    ],
    'learning': [
        ('user-check', 'Быстро ввести новичка в должность', 'План адаптации с курсами, тестами и наставником — новичок проходит его сам.',
         [('list-check', 'План на первые недели по должности'), ('user-speak', 'Наставник видит прогресс и помогает'), ('diploma', 'Итоговый тест и отметка о завершении')],
         'Ввод в должность', 'Мария, продавец-консультант: пройдено 7 шагов из 10, наставник — Олег.'),
        ('book', 'Держать знания компании в одном месте', 'Регламенты, инструкции и стандарты — в базе знаний с поиском и ответами ИИ.',
         [('folder', 'Разделы по подразделениям и ролям'), ('search', 'Поиск и ответы ИИ по документам'), ('check-circle', 'Отметка «Ознакомлен» у сотрудников')],
         'База знаний', 'Нашлось в «Стандарте выкладки», раздел 3: витрина обновляется каждый понедельник.'),
        ('academic', 'Обучать без своего отдела обучения', 'ИИ делает курс из вашего документа, а платформа сама назначает и напоминает.',
         [('upload', 'Загружаете документ или регламент'), ('sparkle', 'ИИ собирает уроки и тест'), ('bell', 'Назначения и напоминания идут сами')],
         'Академия', 'Курс «Работа с кассой» собран из документа: 5 уроков и итоговый тест.'),
        ('chart', 'Видеть, кто чему научился', 'Прогресс по людям, подразделениям и курсам — без ручных сводок.',
         [('users', 'Прогресс по сотрудникам и филиалам'), ('warning', 'Кто просрочил обучение'), ('download', 'Выгрузка отчёта в Excel')],
         'Отчёты', 'Филиал «Север»: 92 % прошли курс по охране труда, четверо просрочили.'),
    ],
    'studio': [
        ('team', 'Развить сотрудников и увидеть потенциал', 'Бизнес-игра моделирует вашу работу: люди принимают решения, а HR и руководители видят, кто как действует.',
         [('list-check', 'Цели и компетенции, которые развиваем'), ('gamepad', 'Игра онлайн, офлайн или в два этапа'), ('chart', 'Итоги по каждому участнику для HR')],
         'Программы развития персонала', 'Полуфинал игры «Новый рынок»: 12 команд, 4 кейса решены, итоги — в пятницу.'),
        ('star', 'Сделать событие запоминающимся', 'Разрабатываем сценарий с учётом цели мероприятия, площадки и формата — и проводим программу сами.',
         [('pen', 'Идея и сценарий под задачу'), ('music', 'Ведущие, музыка и площадка'), ('camera', 'Фото и итоговый ролик')],
         'Праздники и тимбилдинги', 'Новогодний вечер «Космос»: сценарий согласован, репетиция в пятницу.'),
        ('clapper', 'Объяснить и рассказать через видео', 'Обучающие и имиджевые ролики, истории сотрудников — с генеративным ИИ быстрее и дешевле съёмки.',
         [('doc', 'Сценарий из вашего материала'), ('sparkle', 'Ролик с помощью генеративного ИИ'), ('globe', 'Версии для курса, сайта и соцсетей')],
         'ИИ-видеопродакшен', 'Ролик «Как оформить возврат» готов: 2 минуты, версии для курса и для сайта.'),
        ('team', 'Сплотить команду', 'Квесты и командные игры — на планшетах по площадке или на телефонах участников.',
         [('map-point', 'Маршрут по офису, площадке или городу'), ('gamepad', 'Задания на планшетах или телефонах'), ('ranking', 'Рейтинг команд в реальном времени')],
         'Квесты под ключ', 'Команда «Синие» лидирует: пройдено 6 точек из 8, 540 баллов.'),
    ],
    'development': [
        ('smartphone', 'Запустить приложение для клиентов или команды', 'Мобильные и веб-приложения со своими ролями и доступами.',
         [('users', 'Свои разделы для каждой роли'), ('bell', 'Пуш-уведомления и чаты'), ('key', 'Единый вход и права доступа')],
         'Приложение партнёра', 'Новый заказ от партнёра «Восток»: 120 позиций, отгрузка в четверг.'),
        ('layers', 'Объединить рабочие сервисы', 'Задачи, документы, обучение и чаты — в одной системе с общими ролями.',
         [('list-check', 'Изучаем текущие сервисы и процессы'), ('code', 'Используем готовые компоненты'), ('refresh', 'Переносим данные и подключаем команду')],
         'Корпоративный портал', 'Пример сценария: задачи, база знаний и чаты в одном портале.'),
        ('chart', 'Собрать данные 1С, CRM и рекламы в отчётах', 'Данные обновляются автоматически. Команда получает отчёты и уведомления без ручного сбора.',
         [('database', 'Подключаем 1С, CRM и рекламные кабинеты'), ('pie', 'Отчёты по выручке, продажам и воронке'), ('tg', 'Оповещения в Telegram')],
         'Аналитика', 'Пример отчёта: выручка за неделю и продажи по рекламным каналам.'),
        ('shield', 'Перенести систему на серверы в России', 'Подберём размещение в России и настроим доступ к данным под вашу команду.',
         [('server', 'Серверы и данные в России'), ('lock', 'Права доступа и журнал действий'), ('settings', 'Доработки по вашим приоритетам')],
         'Своя система', 'Пример проекта: перенос данных и переход на собственную систему.'),
    ],
}


def _bx(inner, cls='', style=''):
    """Пример экрана внутри плашки бенто — всегда в белой полупрозрачной рамке."""
    st = f' style="{style}"' if style else ''
    return f'<div class="bx{_c(cls)}"{st}>{inner}</div>'


def _at(x, y, w, inner, cls='', extra=''):
    """Элемент сцены в точке (x, y) сцены; ширина w (None — по содержимому)."""
    ws = f'width:{w}px;' if w else ''
    return f'<div class="sx{_c(cls)}" style="left:{x}px;top:{y}px;{ws}{extra}">{inner}</div>'


def _bx_row(ava, title, sub='', right='', cls=''):
    sub_html = f'<small>{sub}</small>' if sub else ''
    return f'<div class="bx-row{_c(cls)}"><span class="bx-ava">{ava}</span><span class="bx-txt"><b>{title}</b>{sub_html}</span>{right}</div>'


def _bx_bar(label, w, d='0s', val=''):
    v = f'<em>{val}</em>' if val else ''
    return (f'<div class="bx-bar"><span class="bx-bar__l">{label}{v}</span>'
            f'<span class="bx-bar__t"><i style="--w:{w};--d:{d}"></i></span></div>')


def _bx_check(text, d, state='done'):
    ic = icon('check') if state == 'done' else ''
    return f'<li class="bx-check bx-check--{state}" style="--d:{d}"><span class="bx-check__box">{ic}</span>{text}</li>'


def _toast(ic, title, sub=''):
    sub_html = f'<small>{sub}</small>' if sub else ''
    return (f'<div class="bx bx-toast"><span class="bx-toast__ic">{icon(ic, bold=True)}</span>'
            f'<span class="bx-txt"><b>{title}</b>{sub_html}</span></div>')


_CURSOR_SVG = '<svg class="sx-cursor__arrow" viewBox="0 0 24 24"><path d="M4 2.5 20 12l-7.2 1.6L9.4 20.6Z"/></svg>'


def _cursor(x, y, name, tone='a', fx=120, fy=60, d='0s', click=False):
    """Курсор с подписью, как у соавторов в редакторе: прилетает в точку (x, y) и, если click, нажимает."""
    cl = ' sx-cursor--click' if click else ''
    return (f'<div class="sx sx-cursor sx-cursor--{tone}{cl}" style="left:{x}px;top:{y}px;--fx:{fx}px;--fy:{fy}px;--d:{d}">'
            f'{_CURSOR_SVG}<span class="sx-cursor__tag">{name}</span></div>')


def _appicon(x, y, size, ic, cls=''):
    """Крупная фокусная иконка со свечением — главный предмет сцены."""
    return f'<div class="sx sx-appicon{_c(cls)}" style="left:{x}px;top:{y}px;--sz:{size}px">{icon(ic, bold=True)}</div>'


def _rings(x, y, cls=''):
    return f'<div class="sx sx-rings{_c(cls)}" style="left:{x}px;top:{y}px"><i></i><i></i><i></i></div>'


def _guides(hs, vs):
    """Пунктирные направляющие, как в редакторе макетов."""
    return ''.join(f'<i class="sx-guide sx-guide--h" style="top:{y}px"></i>' for y in hs) + \
        ''.join(f'<i class="sx-guide sx-guide--v" style="left:{x}px"></i>' for x in vs)


def _pop(d):
    return f'--d:{d}'


def _bento_art(dir_, k):
    """Сцена задачи: макет в пикселях сцены (широкая 800×320, узкая 390×320), site.js масштабирует её под плашку."""
    I = icon
    if dir_ == 'events':
        if k == 0:
            form = _bx('<p class="bx-cap">Регистрация на форум</p>'
                       '<label class="bx-field"><span>Имя и фамилия</span><b><span class="bx-type">Анна Смирнова</span></b></label>'
                       '<div class="bx-field"><span>Билет</span><div class="bx-seg"><b class="is-on">Стандарт</b><b>VIP</b></div></div>'
                       f'<span class="bx-btn bx-press">{I("wallet")}Оплатить картой</span>', 'bx--tall')
            ticket = (f'<div class="sx-ticket"><div class="sx-ticket__main"><small>Билет</small><b>Стандарт</b><span>Анна Смирнова</span>'
                      f'<em class="bx-pill bx-pill--ok">{I("check")}Оплачен</em></div><div class="sx-ticket__stub">{I("qr")}</div></div>')
            return ('<div class="sx-dots"></div>' + _at(40, 18, 320, form)
                    + _at(408, 34, 340, ticket, 'bx-pop', 'rotate:-5deg;' + _pop('2.6s'))
                    + _at(470, 196, 280, _toast('mail', 'QR-код отправлен', 'на почту участника'), 'bx-pop', _pop('3.4s'))
                    + _cursor(250, 236, 'Анна', 'a', 150, 70, '0s', True))
        if k == 1:
            scan = (f'<div class="sx-scan"><i></i><i></i><i></i><i></i>{I("qr")}<span class="sx-scan__line"></span></div>')
            badge = (f'<div class="sx-badge"><div class="sx-badge__top">VIP</div><span class="bx-ava sx-badge__ava">ИП</span>'
                     f'<b>Иван Петров</b><small>Участник форума</small>{I("qr", "sx-badge__qr")}</div>')
            return (_at(34, 28, 210, scan) + _at(206, 70, 150, badge, 'sx-print', 'rotate:7deg')
                    + _at(26, 262, None, f'<span class="sx-chip">{I("check-circle", bold=True)}Отмечен · вход № 2</span>', 'bx-pop', _pop('1.2s')))
        if k == 2:
            opts = ''.join(f'<div class="bx-opt{" is-lead" if l == "Б" else ""}"><span class="bx-opt__k">{l}</span><span class="bx-opt__t"><i style="--w:{w};--d:{d}"></i></span></div>'
                           for l, w, d in [('А', '38%', '.2s'), ('Б', '86%', '.4s'), ('В', '54%', '.6s')])
            quiz = _bx(f'<p class="bx-cap">Квиз «Тренды года»</p>{opts}<p class="bx-foot">{I("users")}Ответили <b>312</b> человек</p>', 'bx--glass')
            bubbles = ''.join(f'<span class="sx-bubble" style="left:{x}px;--d:{d}">{t}</span>' for x, d, t in
                              [(300, '0s', 'Б'), (336, '1.1s', 'Б'), (282, '2.3s', 'В'), (330, '3.2s', 'Б'), (304, '4.4s', 'А'), (346, '5.3s', 'Б')])
            return _rings(195, 210) + _at(36, 34, 270, quiz) + f'<div class="sx sx-bubbles">{bubbles}</div>'
        bars = ''.join(f'<i style="--h:{h};--d:{d}"></i>' for h, d in [('46%', '0s'), ('72%', '.1s'), ('58%', '.2s'), ('88%', '.3s'), ('64%', '.4s'), ('80%', '.5s'), ('52%', '.6s')])
        rep = _bx(f'<div class="bx-head"><b>Отчёт по форуму</b><span class="bx-pill bx-pill--ghost">{I("download")}Excel</span></div>'
                  f'<div class="bx-chart">{bars}</div><div class="bx-legend"><span>Зал А</span><span>Зал Б</span><span>Зал В</span><span>Холл</span></div>', 'bx--tall')
        kpi = _bx(f'<span class="sx-ring">{I("users", bold=True)}</span><span class="bx-txt"><b>Явка</b><small>по регистрациям</small></span>', 'bx--glass sx-kpi')
        stars = _bx('<span class="bx-stars">★★★★<i>★</i></span><span class="bx-txt"><b>Оценки сессий</b><small>от участников</small></span>', 'bx--glass sx-kpi')
        return (_guides([70, 150, 230], [480]) + _at(40, 22, 410, rep) + _at(510, 40, 250, kpi, 'bx-pop', _pop('.6s'))
                + _at(520, 172, 270, stars, 'bx-pop', _pop('1.4s')) + _cursor(404, 62, 'Организатор', 'b', 140, 120, '2s', True))

    if dir_ == 'learning':
        if k == 0:
            plan = _bx(_bx_row('МК', 'Мария', 'Продавец-консультант', '<span class="bx-pill">7 из 10</span>')
                       + '<span class="bx-prog"><i style="--w:70%"></i></span>'
                       + '<ul class="bx-list">' + _bx_check('Знакомство с командой', '.2s') + _bx_check('Курс «Стандарты сервиса»', '.8s')
                       + _bx_check('Работа с кассой', '1.4s', 'now') + _bx_check('Итоговый тест', '0s', 'todo') + '</ul>', 'bx--tall')
            path = ('<svg class="sx sx-path" style="left:360px;top:0" width="440" height="320" viewBox="0 0 440 320">'
                    '<path d="M10 250 C 120 250, 120 130, 220 130 S 300 70, 340 70" pathLength="1"/></svg>')
            return ('<div class="sx-dots"></div>' + _at(40, 18, 330, plan) + path
                    + _appicon(640, 24, 104, 'diploma') + _at(632, 152, None, '<span class="sx-chip sx-chip--dark">Итоговый тест</span>')
                    + _cursor(468, 200, 'Наставник — Олег', 'b', -60, 90, '.4s'))
        if k == 1:
            search = f'<div class="bx sx-search">{I("search")}<span class="bx-type">выкладка витрины</span></div>'
            res = _bx(f'<span class="bx-doc">{I("doc")}</span><span class="bx-txt"><b>Стандарт выкладки</b><small>Раздел 3 · магазины</small></span>', 'sx-flat')
            ai = _bx(f'<span class="bx-ai__ic">{I("sparkle", bold=True)}</span><p>Витрина обновляется каждый понедельник.</p>', 'sx-ai')
            return (_at(28, 26, 334, search) + _at(52, 92, 290, '', 'sx-ghost', 'height:60px;rotate:-4deg')
                    + _at(36, 100, 318, res, 'bx-pop', _pop('1.4s')) + _at(64, 180, 298, ai, 'bx-pop', _pop('2.2s'))
                    + _at(210, 270, None, f'<span class="sx-chip">{I("check-circle", bold=True)}Ознакомлен</span>', 'bx-pop', _pop('3s')))
        if k == 2:
            lessons = ''.join(f'<li class="bx-pop" style="--d:{d}"><span>{n}</span>{t}</li>' for n, t, d in
                              [('1', 'Открытие смены', '1.2s'), ('2', 'Оплата и чек', '1.5s'), ('3', 'Возврат', '1.8s'), ('✓', 'Итоговый тест', '2.1s')])
            path = ('<svg class="sx sx-path sx-path--glow" style="left:0;top:0" width="390" height="320" viewBox="0 0 390 320">'
                    '<path d="M150 150 C 190 150, 180 70, 216 70" pathLength="1"/></svg>')
            return (_rings(100, 150) + _appicon(46, 96, 108, 'doc') + path
                    + _at(206, 34, 160, f'<ul class="sx-lessons">{lessons}</ul>', 'bx bx--glass')
                    + _at(30, 252, None, f'<span class="sx-chip sx-chip--glass">{I("sparkle", bold=True)}<em class="ai-shimmer">ИИ собирает курс</em></span>'))
        bars = _bx('<div class="bx-head"><b>Охрана труда</b></div>' + _bx_bar('Филиал «Центр»', '78%', '.3s') + _bx_bar('Филиал «Юг»', '64%', '.5s')
                   + _bx_bar('Филиал «Восток»', '71%', '.7s'), 'bx--tall')
        big = _bx('<small class="sx-big__l">Филиал «Север»</small><b class="sx-big">92<span>%</span></b><span class="bx-prog"><i style="--w:92%"></i></span>'
                  '<small class="sx-big__s">прошли курс по охране труда</small>', 'bx--glass sx-bigcard')
        return (_guides([60, 250], [360]) + _at(40, 26, 290, big) + _at(380, 30, 330, bars)
                + _at(470, 196, 290, _toast('warning', 'Четверо просрочили', 'напоминание ушло'), 'bx-pop sx-toast--warn', _pop('1.6s')))

    if dir_ == 'studio':
        if k == 0:
            cases = ''.join(f'<span class="bx-case{" bx-case--done" if n < 5 else ""}" style="--d:{d}">{I("check") if n < 5 else ""}Кейс {n}</span>'
                            for n, d in [(1, '.2s'), (2, '.6s'), (3, '1s'), (4, '1.4s'), (5, '0s'), (6, '0s')])
            game = _bx(f'<div class="bx-head"><b>Игра «Новый рынок»</b><span class="bx-pill">Полуфинал</span></div><div class="bx-cases">{cases}</div>'
                       f'<p class="bx-foot">{I("team")}12 команд в игре</p>', 'bx--tall sx-calm')
            hr = _bx(_bx_row('ОК', 'Ольга К.', 'Итоги для HR') + _bx_bar('Решения', '82%', '.4s') + _bx_bar('Работа в команде', '68%', '.6s')
                     + _bx_bar('Лидерство', '74%', '.8s'), 'sx-calm')
            sel = ('<div class="sx sx-select" style="left:470px;top:36px;width:290px;height:214px"><i></i><i></i><i></i><i></i>'
                   '<span class="sx-select__tag">Итоги для HR</span></div>')
            return ('<div class="sx-dots"></div>' + _at(40, 18, 380, game) + _at(470, 36, 290, hr, 'bx-pop', _pop('.8s')) + sel
                    + _cursor(200, 150, 'Команда 3', 'a', 110, 90, '1s', True) + _cursor(330, 98, 'Команда 7', 'c', 70, -40, '2.2s'))
        if k == 1:
            items = ''.join(f'<li style="--i:{i}"><time>{t}</time>{x}</li>' for i, (t, x) in
                            enumerate([('18:00', 'Сбор гостей'), ('19:00', 'Открытие вечера'), ('20:30', 'Шоу-программа'), ('22:00', 'Финал и фото')]))
            tl = _bx(f'<div class="bx-head"><b>Вечер «Космос»</b><span class="bx-eq"><i></i><i></i><i></i><i></i></span></div><ol class="sx-tl">{items}</ol>')
            sparks = ''.join(f'<i style="left:{x}px;top:{y}px;--d:{d}"></i>' for x, y, d in
                             [(20, 30, '0s'), (360, 60, '.7s'), (350, 210, '1.4s'), (16, 190, '2.1s'), (300, 12, '2.8s'), (190, 300, '1s')])
            return (f'<div class="sx sx-sparks">{sparks}</div>' + _at(34, 26, 322, tl)
                    + _at(70, 248, 270, _toast('check-circle', 'Сценарий согласован', 'репетиция в пятницу'), 'bx-pop', _pop('1.4s')))
        if k == 2:
            player = _bx('<div class="bx-player__screen"><span class="bx-player__play">' + I('play') + '</span><span class="bx-player__cap">Как оформить возврат</span></div>'
                         '<div class="bx-player__bar"><i></i></div><div class="bx-player__meta"><span>0:48</span><span>2:00</span></div>', 'bx--glass sx-player')
            fmts = ''.join(f'<span class="sx-chip sx-chip--glass bx-pop" style="--d:{d}">{t}</span>' for t, d in [('Для курса', '.6s'), ('Для сайта', '1s'), ('Для соцсетей', '1.4s')])
            return _rings(195, 120) + _at(30, 24, 330, player) + _at(30, 262, 340, fmts, 'sx-row')
        # У каждой команды свой маршрут своего цвета, курсор и рейтинг — того же цвета (замечание владельца 09.12.2026)
        def _curve(ps):
            d = f'M{ps[0][0]} {ps[0][1]}'
            for i in range(1, len(ps)):
                p0, p1, p2 = ps[max(i - 2, 0)], ps[i - 1], ps[i]
                p3 = ps[min(i + 1, len(ps) - 1)]
                c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
                c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
                d += f' C{c1[0]:.0f} {c1[1]:.0f}, {c2[0]:.0f} {c2[1]:.0f}, {p2[0]} {p2[1]}'
            return d
        start = (44, 230)
        teams = [('blue', 'Синие', [start, (130, 140), (240, 92), (350, 140), (452, 66)], '0s'),
                 ('green', 'Зелёные', [start, (150, 220), (262, 166), (372, 204)], '.5s'),
                 ('orange', 'Оранжевые', [start, (172, 270), (290, 248)], '1s')]
        paths = ''.join(f'<path class="tm-{t}" style="--d:{d}" d="{_curve(ps)}" pathLength="1"/>' for t, _, ps, d in teams)
        route = f'<svg class="sx bx-map__route bx-map__route--teams" style="left:0;top:0" width="800" height="320" viewBox="0 0 800 320">{paths}</svg>'
        pts = ''.join(f'<i class="bx-map__pt tm-{t}" style="left:{x}px;top:{y}px;--d:{i * .35 + float(d[:-1]):.2f}s"></i>'
                      for t, _, ps, d in teams for i, (x, y) in enumerate(ps[1:]))
        pts += f'<i class="bx-map__pt bx-map__pt--start" style="left:{start[0]}px;top:{start[1]}px;--d:0s"></i>'
        curs = ''.join(_cursor(ps[-1][0] + 4, ps[-1][1] + 4, n, t, -90, 30, f'{1 + i * .6:.1f}s') for i, (t, n, ps, _) in enumerate(teams))
        rows = ''.join(f'<li class="{c} tm-{t}"><span class="bx-dot"></span><b>{n}</b><em>{v}</em></li>' for c, t, n, v in
                       [('is-lead', 'blue', 'Синие', '540'), ('', 'green', 'Зелёные', '495'), ('', 'orange', 'Оранжевые', '430')])
        board = _bx(f'<div class="bx-head"><b>Рейтинг команд</b>{I("ranking", bold=True)}</div><ol class="bx-rank">{rows}</ol>')
        return ('<div class="sx-dots sx-dots--light"></div>' + route + pts
                + _at(530, 36, None, f'<span class="sx-flag">{I("map-point", bold=True)}</span>')
                + curs + _at(580, 110, 200, board, 'bx-pop', _pop('.6s')))

    # development
    if k == 0:
        # Кабинет менеджера и приложение партнёра — аккуратная схема, без наложений (просьба владельца 09.12.2026)
        side = ''.join(f'<span{" class=is-on" if i == 0 else ""}>{I(ic)}{t}</span>' for i, (ic, t) in
                       enumerate([('doc', 'Заказы'), ('users', 'Партнёры'), ('cube', 'Склад'), ('chart', 'Отчёты')]))
        kpi = ''.join(f'<span><small>{t}</small><b>{v}</b></span>' for t, v in [('В работе', '12'), ('Сегодня', '3'), ('Отгружено', '48')])
        rows = ''.join(f'<div class="dx-tr"><span class="dx-who"><i style="--h:{h}">{n[1]}</i>{n}</span><span>{q}</span><em class="dx-st dx-st--{c}">{st}</em></div>'
                       for n, q, st, c, h in [('«Восток»', '120', 'Новый', 'new', '250'), ('«Север»', '48', 'В сборке', 'work', '30'), ('«Юг»', '64', 'Отгружен', 'ok', '160')])
        win = _bx('<div class="dx-bar"><i></i><i></i><i></i><span>Кабинет менеджера</span><b class="dx-me">ИП</b></div>'
                  f'<div class="dx-body"><nav class="dx-side">{side}</nav><div class="dx-main">'
                  '<div class="dx-h"><b>Заказы</b><span class="dx-btn">+ Заказ</span></div>'
                  f'<div class="dx-kpi">{kpi}</div>'
                  '<div class="dx-tr dx-tr--head"><span>Партнёр</span><span>Позиций</span><span>Статус</span></div>'
                  f'{rows}</div></div>', 'dx-win')
        tabs = ''.join(f'<i{" class=is-on" if i == 0 else ""}>{I(ic)}</i>' for i, ic in enumerate(['home', 'doc', 'chat', 'user']))
        phone = ('<div class="dx-phone"><div class="dx-screen">'
                 '<div class="dx-status"><b>9:41</b><span><i></i><i></i><i></i></span></div>'
                 '<div class="dx-ph"><span><small>Партнёр «Восток»</small><b>Заказы</b></span><i class="dx-me">В</i></div>'
                 '<div class="dx-card"><small>Заказ № 2041</small><b>120 позиций</b>'
                 '<span class="dx-prog"><i></i></span><small>Отгрузка в четверг</small></div>'
                 + ''.join(f'<div class="dx-li"><span class="dx-li__ic">{I(ic)}</span><span><b>{t}</b><small>{d}</small></span></div>'
                           for ic, t, d in [('calendar', 'Отгрузка', 'чт, 10:00'), ('chat', 'Менеджер', '2 новых')])
                 + f'<div class="dx-tabbar">{tabs}</div></div></div>')
        return ('<div class="sx-dots"></div>' + _at(318, 8, 452, win) + _at(60, 0, 200, phone)
                + _cursor(688, 200, 'Менеджер', 'b', -90, 70, '1s'))
    if k == 1:
        nodes = ''.join(f'<span class="bx-node" style="left:{x}px;top:{y}px">{I(ic, bold=True)}<em>{t}</em></span>' for x, y, ic, t in
                        [(88, 62, 'list-check', 'Задачи'), (302, 62, 'doc', 'Документы'), (88, 252, 'academic', 'Обучение'), (302, 252, 'chat', 'Чаты')])
        wires = ('<svg class="sx bx-wires" style="left:0;top:0" width="390" height="320" viewBox="0 0 390 320">'
                 '<path d="M195 157 L88 62"/><path d="M195 157 L302 62"/><path d="M195 157 L88 252"/><path d="M195 157 L302 252"/></svg>')
        return wires + f'<div class="sx sx-nodes">{nodes}</div>' + _appicon(141, 103, 108, 'layers', 'sx-appicon--white')
    if k == 2:
        src = ''.join(f'<span class="sx-chip sx-chip--glass bx-pop" style="--d:{d}">{I(ic)}{t}</span>' for ic, t, d in [('database', '1С', '0s'), ('users', 'CRM', '.2s'), ('graph-up', 'Реклама', '.4s')])
        chart = _bx('<div class="bx-head"><b>Выручка за неделю</b><span class="sx-up">' + I('graph-up') + 'растёт</span></div>'
                    '<svg viewBox="0 0 300 110" preserveAspectRatio="none" class="sx-lc">'
                    '<defs><linearGradient id="bx-area-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".5"/><stop offset="1" stop-opacity="0"/></linearGradient></defs>'
                    '<path class="bx-area" d="M0 92 L45 76 L90 84 L135 54 L180 62 L225 30 L300 16 L300 110 L0 110 Z"/>'
                    '<path class="bx-stroke" d="M0 92 L45 76 L90 84 L135 54 L180 62 L225 30 L300 16" pathLength="1"/></svg>', 'bx--glass')
        return (_rings(330, 90) + _at(30, 22, 330, src, 'sx-row') + _at(30, 70, 330, chart)
                + _at(60, 252, 290, _toast('bell', 'Отчёт обновлён', 'оповещение в Telegram'), 'bx-pop', _pop('2.4s')))
    rack = ''.join(f'<div class="bx-srv"><i style="--d:{d}"></i><i style="--d:{d2}"></i><span></span></div>' for d, d2 in [('0s', '.7s'), ('.4s', '1.1s'), ('.9s', '.2s'), ('.3s', '1.4s')])
    srv = _bx(f'<div class="bx-head"><b>Серверы</b><span class="bx-pill">{I("map-point")}Россия</span></div>{rack}', 'bx--tall')
    logs = ''.join(f'<li class="bx-pop" style="--d:{d}"><time>{t}</time>{x}</li>' for t, x, d in
                   [('10:02', 'Данные перенесены', '.3s'), ('10:15', 'Мария → редактор', '.9s'), ('10:16', 'Олег открыл отчёт', '1.5s')])
    log = _bx(f'<div class="bx-head"><b>Журнал действий</b></div><ul class="bx-log">{logs}</ul>')
    return (_guides([56, 270], [440]) + _at(40, 26, 360, srv) + _at(480, 128, 290, log)
            + _appicon(448, 18, 92, 'lock') + _at(566, 50, None, f'<span class="sx-chip sx-chip--glass">{I("shield", bold=True)}Права и журнал</span>'))


def _bento_corner(dir_, k):
    """Виджет для верхнего правого угла широкой плашки — справа от заголовка, где иначе пусто (не выше 130 px)."""
    I = icon
    if dir_ == 'events' and k == 0:
        avas = ''.join(f'<span class="bx-ava" style="--i:{i}">{t}</span>' for i, t in enumerate(['АС', 'ИП', 'МК', 'ОК']))
        return _bx(f'<div class="bx-head"><b>Новые регистрации</b><span class="sx-live">онлайн</span></div>'
                   f'<div class="sx-avas">{avas}<span class="sx-avas__more">+</span></div>'
                   '<svg class="sx-spark" viewBox="0 0 200 36" preserveAspectRatio="none"><path class="bx-stroke" '
                   'd="M0 30 L25 27 L50 29 L75 20 L100 22 L125 13 L150 15 L175 6 L200 3" pathLength="1"/></svg>', 'sx-corner')
    if dir_ == 'events':
        legend = ''.join(f'<li><i style="background:{c}"></i>{t}</li>' for c, t in
                         [('var(--white)', 'Опросы'), ('color-mix(in oklab, var(--a2) 80%, var(--white))', 'Чат'), ('rgba(255,255,255,.35)', 'Квест')])
        return _bx(f'<span class="sx-donut"></span><div><b class="sx-corner__t">Активность</b><ul class="sx-legend">{legend}</ul></div>',
                   'bx--glass sx-corner sx-corner--row')
    if dir_ == 'learning' and k == 0:
        days = ''.join(f'<li class="{c}" style="--d:{d}"><span>{I("check") if c == "is-done" else ""}</span>{t}</li>' for t, c, d in
                       [('Пн', 'is-done', '.2s'), ('Вт', 'is-done', '.5s'), ('Ср', 'is-done', '.8s'), ('Чт', 'is-done', '1.1s'), ('Пт', 'is-now', '0s')])
        return _bx(f'<div class="bx-head"><b>Первая неделя</b><span class="bx-pill">4 из 5</span></div><ul class="sx-week">{days}</ul>', 'sx-corner')
    if dir_ == 'learning':
        lv = [.25, .5, .75, 1, .5, .75, 1, .25, .75, 1, 1, .5, 1, .75, .5, 1, 1, .75, 1, 1, .75]
        cells = ''.join(f'<i style="--o:{o};--d:{i * .05:.2f}s"></i>' for i, o in enumerate(lv))
        return _bx(f'<b class="sx-corner__t">Прохождение по неделям</b><div class="sx-heat">{cells}</div>', 'bx--glass sx-corner')
    if dir_ == 'studio' and k == 0:
        timer = ('<svg class="sx-timer" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/>'
                 '<circle class="sx-timer__v" cx="22" cy="22" r="18" pathLength="1"/></svg>')
        return _bx(f'{timer}<span class="bx-txt"><b>Раунд 2</b><small>15 минут на ход</small></span>'
                   f'<span class="bx-ava bx-ava--sq">{I("cup", bold=True)}</span>', 'sx-corner sx-corner--row')
    if dir_ == 'studio':
        cols = ''.join(f'<li class="{c}" style="--h:{h};--d:{d}"><span class="sx-podium__who">{t}</span><i>{n}</i></li>' for t, n, h, c, d in
                       [('Зелёные', '2', '46px', 'tm-green', '.3s'), ('Синие', '1', '64px', 'is-lead tm-blue', '0s'), ('Оранжевые', '3', '34px', 'tm-orange', '.6s')])
        return _bx(f'<ol class="sx-podium">{cols}</ol>', 'bx--glass sx-corner')
    if k == 0:
        return _bx('<div class="sx-code__bar"><i></i><i></i><i></i><span>api</span></div>'
                   '<code class="sx-code"><span><em>GET</em> /orders?partner=vostok</span>'
                   '<span class="bx-pop" style="--d:.8s"><b>200 OK</b> · 3 заказа</span>'
                   '<span class="bx-pop" style="--d:1.6s"><em>POST</em> /shipments</span></code>', 'sx-corner sx-corner--code')
    bars = ''.join(f'<i class="{"is-warn" if n == 17 else ""}"></i>' for n in range(30))
    return _bx(f'<div class="bx-head"><b>Доступность</b><span class="sx-live">работает</span></div><div class="sx-uptime">{bars}</div>'
               '<div class="sx-uptime__l"><span>30 дней назад</span><span>сегодня</span></div>', 'bx--glass sx-corner')


# Раскладка: (широкая, подложка, текст снизу). Подложки разной насыщенности: светлая, яркая, чёрная, глубокая
BENTO_LAYOUT = [(True, 'pale', False), (False, 'vivid', True), (False, 'dark', False), (True, 'deep', False)]


def _tasks(dir_):
    """Секция «Какие задачи решаем»: бенто-сетка плашек-сцен (цвет — направления)."""
    cards = []
    for k, (ic, t, lead, steps, prod, msg) in enumerate(TASKS[dir_]):
        wide, tone, bottom = BENTO_LAYOUT[k]
        dark = tone != 'pale'
        cls = ('bento__card' + (' bento__card--wide' if wide else '') + f' bento__card--{tone}'
               + (' bento__card--text-end' if bottom else '') + (' on-dark' if dark else ''))
        w, h = (800, 320) if wide else (390, 320)
        cards.append(f'<article class="{cls}"><div class="bento__text"><h3 class="bento__title">{t}</h3><p class="bento__lead">{lead}</p></div>'
                     f'<div class="bento__art" aria-hidden="true" data-stage="{w}x{h}"><div class="bento__stage" style="width:{w}px;height:{h}px">'
                     f'{_bento_art(dir_, k)}</div></div>'
                     + (f'<div class="bento__corner" aria-hidden="true">{_bento_corner(dir_, k)}</div>' if wide else '') + '</article>')
    return section(head('Какие задачи <span class="text-dim">решаем</span>')
                   + f'<div class="bento m-row cover--{dir_} reveal" data-bento>{"".join(cards)}</div>', '', 'tasks')


def _hub():
    """Устройство направления «Мероприятия»: приложение → мини-сервисы → основа (.hub дизайн-системы), связанные «проводами» с бегущим сигналом."""
    core = ''.join(f'<span class="hub__feat">{icon(ic, bold=True)}{t}</span>' for ic, t in
                   [('calendar', 'Программа'), ('handshake', 'Нетворкинг'), ('cup', 'Баллы и призы')])
    core += f'<span class="hub__feat hub__feat--ai">{icon("sparkle", bold=True)}<span><span class="ai-shimmer">ИИ</span>-помощник</span></span>'
    core += '<span class="hub__feat hub__feat--more">+ 30 других модулей</span>'
    mods = ''.join(f'<a class="hub__mod" href="{p["href"]}">{tile(p["icon"], p["tone"], bold=True)}<span>{n}</span></a>'
                   for p, n in [(product(i), n) for i, n in [('registration', 'Регистрация'), ('interactive', 'Интерактивы'), ('checkin', 'QR-вход'),
                                                             ('map', 'Карта'), ('chatbot', 'Чат-бот'), ('quest', 'Квесты')]])
    base = ''.join(f'<span class="hub__base-item">{icon(ic)}{t}</span>' for ic, t in
                   [('shield', 'Данные в РФ'), ('wifi', 'Без интернета'), ('pen', 'Ваш бренд')])
    return f'''<div class="hub cover--events reveal" aria-label="Устройство: приложение, мини-сервисы, основа">
    <div class="stage__bg" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="hub__core"><div class="hub__core-head"><span class="hub__avatar">{icon("smartphone", bold=True)}</span><span><b>Приложение мероприятия</b><small>Центр: всё для участника в одном месте</small></span></div>
      <div class="hub__feats">{core}</div></div>
    <span class="hub__wire" aria-hidden="true"></span>
    <div class="hub__tier"><span class="hub__label">Мини-сервисы — отдельно или разделом приложения</span><div class="hub__mods">{mods}</div></div>
    <div class="hub__base"><span class="hub__label">Основа</span><div class="hub__base-row">{base}</div></div>
  </div>'''


# Как запускаем мероприятие: этап, шаг, что делаем, что получает клиент, мини-окно сцены
def _chk(*items):
    return ''.join(f'<div class="mini-check">{icon("check-circle", bold=True)}{t}</div>' for t in items)


# Мини-инфографика для окон в карточках шагов (.launch): у соседних карточек — разные виды, а не одни галочки
def _head(t, live=''):
    return f'<div class="mini-head">{t}{f" <span class=\"live-dot\">{live}</span>" if live else ""}</div>'


def _flow(*items):
    """Цепочка этапов: (значок, подпись); пройденные — с отметкой '+' в конце значка: 'qr+'."""
    out = ''.join(f'<span class="{"is-on" if ic.endswith("+") else ""}"><i>{icon(ic.rstrip("+"))}</i>{t}</span>' for ic, t in items)
    return f'<div class="mini-flow">{out}</div>'


def _meter(label, value, pct):
    return (f'<div class="mini-meter"><div class="mini-meter__top"><span>{label}</span><b>{value}</b></div>'
            f'<div class="mini-meter__track"><i style="width:{pct}%"></i></div></div>')


def _tiles(*items):
    """Плитки с цифрой: (значок, значение, подпись)."""
    return '<div class="mini-tiles">' + ''.join(f'<span>{icon(ic)}<b>{v}</b>{t}</span>' for ic, v, t in items) + '</div>'


def _rank(*items):
    """Рейтинг: (название, баллы)."""
    return ''.join(f'<div class="mini-rank"><span class="mini-rank__n">{k + 1}</span><span>{t}</span><span class="chip-value">{v}</span></div>'
                   for k, (t, v) in enumerate(items))


def _bars(*h):
    return '<div class="mini-bars">' + ''.join(f'<i style="height:{x}%"></i>' for x in h) + '</div>'


def _chips(*items):
    return '<div class="mini-chips">' + ''.join(f'<span>{t}</span>' for t in items) + '</div>'


def _wire():
    """Набросок трёх экранов прототипа."""
    return '<div class="mini-wire">' + '<span><i></i><i></i><i></i><i></i></span>' * 3 + '</div>'


LAUNCH = [
    ('До старта', 'Бриф и подбор решений',
     'Разбираем цели, аудиторию, площадку и прошлые события. Предлагаем набор мини-сервисов и механики вовлечения — без лишнего.',
     'Набор продуктов и расчёт стоимости',
     _head('Бриф') + _chips('Форум', '1 200 участников', '2 дня', '3 зала')),
    ('До старта', 'Путь участника',
     'Проектируем, что человек делает до, во время и после события: регистрация, вход, программа, знакомства, баллы и отзывы.',
     'Сценарий участника и сценарий вовлечения',
     _head('Путь участника') + _flow(('ticket+', 'Билет'), ('qr+', 'Вход'), ('handshake', 'Встречи'), ('star', 'Отзыв'))),
    ('Сборка', 'Бренд и контент',
     'Собираем приложение и мини-сервисы в админке: ваш логотип, цвета и домен, программа, спикеры, роли. Прошлый проект копируется целиком.',
     'Приложение под вашим брендом',
     _head('Бренд приложения') + '<div class="mini-row"><span>Домен</span><b>app.forum2026.ru</b></div>'
     + '<div class="mini-row"><span>Цвета</span><span class="mini-swatches"><i style="background:var(--violet-500)"></i>'
       '<i style="background:var(--berry-500)"></i><i style="background:var(--amber-400)"></i><i style="background:var(--ink-900)"></i></span></div>'),
    ('За неделю', 'Прогон на площадке',
     'Проверяем связь, сканеры на входах и экраны залов, проводим тестовую регистрацию, обучаем сотрудников на точке.',
     'Проверенная площадка и обученная команда',
     _head('Прогон площадки') + _tiles(('scanner', '6/6', 'сканеров'), ('tv', '3/3', 'экрана'), ('wifi', 'офлайн', 'проверен'))),
    ('В день события', 'Сопровождение',
     'Дежурим на связи и при необходимости — на площадке. Изменения в программе видны участникам сразу, без переиздания.',
     'Поддержка в день мероприятия',
     '<div class="mini-head">Идёт мероприятие <span class="live-dot">онлайн</span></div><div class="mini-row"><span>Отмечено на входе</span><b>1 184</b></div>'
     '<div class="mini-row"><span>Голосов в зале</span><b>936</b></div>'),
    ('После', 'Итоги и отчёты',
     'Собираем аналитику активности, отчёты партнёрам по стендам и выгрузки. Разбираем с вами, что усилить на следующем событии.',
     'Аналитика, отчёты партнёрам и разбор',
     _head('Активность по дням') + _bars(46, 78, 64, 92, 58)),
]


def events():
    from pricing import catalog_price, calc_section, rub, APP, PEOPLE_BASE
    d = direction('events')
    hero = _dir_hero(d, 'Платформа для <span class="text-dim">конференций, форумов и корпоративных событий</span>',
                     'Соберите регистрацию, программу и общение с участниками в приложении под вашим брендом. Билеты, QR-регистрация, голосования, карта и другие мини-сервисы можно подключить по отдельности.',
                     btn('Обсудить мероприятие', '#request') + btn('Все мини-сервисы', '#modules', 'secondary'),
                     dir_cover('events', 'phone-cover--hero'),
                     'От 2 до 100&nbsp;000 участников. Под вашим брендом.')
    tasks = _tasks('events')
    app = product('app')
    core = section(f'''<div class="grid grid-2 core">
  <div class="stack gap-6"><h2 class="t-display">Приложение <span class="text-dim">для участников</span></h2>
    <p class="t-lead">{app["lead"]}</p>{checklist(app["points"])}
    <p class="core-price"><b>от&nbsp;{rub(APP["basic"])}</b> за мероприятие до {PEOPLE_BASE} участников · «Полное» — {rub(APP["full"])}</p>
    <div class="row gap-3">{btn("О приложении", app["href"], "primary", "", True)}{btn("Рассчитать", "#calc", "secondary")}</div></div>
  {_hub()}
</div>''', 'section--soft', 'core')
    items = ''.join(
        f'<a class="catalog-item" href="{p["href"]}">{tile(p["icon"], p["tone"], cls="catalog-item__ico", bold=True)}<span class="catalog-item__title"><span class="catalog-item__name">{p["name"]}</span>'
        f'{icon("arrow-right", "catalog-item__arrow")}</span><span class="catalog-item__desc">{p["desc"]}</span>{catalog_price(p["id"])}</a>' for p in PRODUCTS[1:])
    modules = section(head('Мини-сервисы — <span class="text-dim">отдельно или разделом приложения</span>',
                           'Каждый мини-сервис продаётся сам по себе и подключается в приложение мероприятия как раздел.')
                      + f'<div class="catalog"><div class="card card--bordered"><div class="catalog__head"><h3 class="t-h3">Мини-сервисы Nematic <span class="dname dname--events">Мероприятий</span></h3>'
                        f'<p class="t-body mt-3">Регистрация, вовлечение, навигация и связь с участниками</p></div>'
                        f'<div class="catalog__grid m-row">{items}</div></div></div>', '', 'modules')
    gallery = section(head('Продукты <span class="text-dim">вживую</span>', 'Экраны, которые видят участники и сотрудники на площадке.', center=True)
                      + screen_tabs(SCREEN_TABS, 'events', 'gal', {'Мобильное приложение': SCREEN_ENDS['mobile']}), 'section--soft', 'gallery')
    ai = _ai_block(title='<span class="text-grad-ai">ИИ</span> для участников и&nbsp;организаторов', items=[('Помощник по мероприятию', 'Отвечает о программе, спикерах, стендах и материалах'),
                    ('Рекомендации с объяснением', 'Доклады, стенды, спикеры и знакомства для каждого участника'),
                    ('Голосовой ввод', 'Речь становится текстом с пунктуацией'),
                    ('Помощник по площадке', 'Подсказывает, где что находится'),
                    ('Ответы чат-бота', 'По базе знаний мероприятия в Telegram, MAX и приложении'),
                    ('Перевод одной кнопкой', 'Содержимое мероприятия на нужные языки'),
                    ('Квиз по теме доклада', 'Интерактивы'), ('Пересказ эфира', 'Онлайн-платформа')])
    steps = _launch('Запуск <span class="text-dim">мероприятия</span>',
                    'Шесть шагов, на которых команда Nematic ведёт проект: от брифа до отчёта партнёрам. Опыт проведённых событий — в каждом из них.',
                    LAUNCH, 'events', 'section--soft', 'start')
    main = (hero + tasks + core + modules + gallery + ai + steps + faq_section(FAQS['events']) + journal.compact_block('events', 'section--soft') + calc_section('')
            + lead_section('Обсудим <span class="text-dim">ваше мероприятие</span>',
                           ['Подберём мини-сервисы под формат события', 'Покажем приложение на живом примере', 'Рассчитаем стоимость'], 'Мероприятие', '',
                           hint='Дата, площадка, число участников и нужные мини-сервисы'))
    return ('events.html', main, 'events')


def _ai_block(items, title='<span class="text-grad-ai">ИИ</span> направления', cls='', lead=None):
    if lead is None:
        lead = 'Набор ИИ-функций зависит от мини-сервиса.'
    cells = ''.join(f'<div class="ai-item"><span class="ai-orb">{icon("sparkle")}</span><div><div class="t-h5">{t}</div>'
                    + (f'<p class="t-sm t-secondary">{d}</p>' if d else '') + '</div></div>'
                    for t, d in items)
    return section(head(title, lead, arrow('Всё об ИИ', 'ai.html'))
                   + f'<div class="ai-grid">{cells}</div>', cls, 'ai')


def learning():
    d = direction('learning')
    hero = _dir_hero(d, 'Платформа обучения <span class="text-dim">и развития сотрудников</span>',
                     'Корпоративная LMS: обучение, ввод в должность и развитие сотрудников в одном месте.',
                     btn('Запросить демо', '#request') + btn('Что внутри', '#platform', 'secondary'),
                     dir_cover('learning', 'phone-cover--hero'),
                     'Раньше — PEOPLEBASE. Только для работы в России, данные в России.')
    tasks = _tasks('learning')
    feats = [('buildings', 'Структура компании', 'Подразделения, филиалы, франшизы — каждый видит своё. Приглашение по QR и импорт сотрудников из таблицы.'),
             ('key', 'Роли и доступы', 'Сотрудник, руководитель, наставник, администратор.'),
             ('book', 'База знаний', 'Регламенты, инструкции и стандарты с версиями, поиском и отметкой «Ознакомлен».'),
             ('academic', 'Академия', 'Курсы, уроки, банк вопросов, тесты и сертификаты со сроком действия. Поддержка SCORM.'),
             ('user-check', 'Ввод в должность', 'Программа адаптации по дням от даты найма, с наставником и чек-листами.'),
             ('chart', 'Отчёты', 'Кто прошёл обучение, где отстают и что нужно повторить.')]
    platform = section(head('Платформа <span class="text-dim">обучения</span>')
                       + '<div class="grid grid-3 features">' + ''.join(feature(*f, tone=TONES[i]) for i, f in enumerate(feats)) + '</div>'
                       + '<div class="mt-15">' + shots('learning', [('screen', 'Главная сотрудника: курсы, задачи и новости'), ('screen', 'Урок с тестом в академии'),
                                                                  ('screen', 'Статья базы знаний с отметкой «Ознакомлен»')]) + '</div>'
                       # Вторая точка входа в демо: верхняя кнопка — до знакомства с платформой, эта — после обзора
                       + f'<div class="row gap-3 mt-10">{btn("Запросить демо платформы", "#request", extra=" data-lead=\"Демо платформы обучения\"")}</div>',
                       'section--soft', 'platform')
    kb = section('<div id="knowledge"></div><div id="academy"></div>'
                 + head('База знаний <span class="text-dim">и академия</span>', 'Храните стандарты и назначайте обучение с учётом должностей, подразделений и филиалов.')
                 + point_cells([
                     ("book", "Знания сети в одном месте", "Статьи видят те, кому они адресованы."),
                     ("users", "Курсы точно по адресу", "Назначение по человеку, подразделению, должности или роли."),
                     ("graph-up", "Светофор темпа", "Сразу видно, кто отстаёт от программы обучения."),
                     ("diploma", "Сертификаты со сроком", "Когда срок подходит к концу — переаттестация."),
                     ("bell", "Объявления с подтверждением", "Важные объявления с отметкой о прочтении.")], 'ocean'),
                 '', 'kb')
    def cells(items, cls=''):
        return f'<div class="cells cells--light{_c(cls)} reveal">' + ''.join(
            f'<div class="cell"><span class="cell__icon tone tone--{TONES[k]}">{icon(i, bold=True)}</span><div class="cell__title">{t}</div>'
            f'<p class="cell__desc">{x}</p></div>' for k, (i, t, x) in enumerate(items)) + '</div>'
    trainer = section(head('Тренажёры <span class="text-dim">развития</span>',
                           'Сотрудник отрабатывает разговор с клиентом, которого играет ИИ: говорит голосом и слышит ответ. '
                           'Для продаж, колл-центра, сервиса и переговоров — под любой сценарий компании.')
                      + cells([('list-check', 'Конструктор сценариев', 'Этапы разговора под вашу задачу: приветствие, выявление потребности, презентация, возражения, закрытие сделки.'),
                               ('mic', 'Разговор голосом', 'Сотрудник говорит, ИИ-клиент отвечает голосом и держит заданный характер — от лояльного до трудного.'),
                               ('doc', 'Ваши скрипты', 'Загружаете скрипты и стандарты — по ним ИИ ведёт роль клиента и оценивает разговор.'),
                               ('calendar', 'Норма тренировок', 'Тренажёр назначается ролям и сотрудникам с нормой: сколько раз в день, неделю или месяц.'),
                               ('graph-up', 'Разбор для сотрудника', 'Баллы по каждому этапу, что получилось, что подтянуть и рекомендации ИИ к следующему разговору.'),
                               ('dashboard', 'Дашборд руководителя', 'Результаты по тренажёрам и сотрудникам с фильтрами. ИИ разбирает все разговоры за период и называет слабые места команды.')]),
                      'section--soft', 'trainer')
    boards = section(head('Онлайн-<span class="text-dim">доски</span>',
                          'Общая доска для работы команды: схемы процессов, мозговые штурмы, планы и воркшопы — рядом с обучением и базой знаний.')
                     + cells([('layers', 'Бесконечная доска', 'Стикеры, фигуры, связи, текст и картинки на одном поле.'),
                              ('users', 'Вместе в реальном времени', 'Команда работает на доске одновременно и оставляет комментарии.'),
                              ('presentation', 'Доска на тренинге', 'Групповые задания и разборы прямо во время занятия.')]),
                     '', 'boards')
    ai = _ai_block([('Курс из документа', 'Загружаете регламент — получаете урок с тестом'),
                    ('Ответы по базе знаний', 'Сотрудник спрашивает, ИИ отвечает со ссылками на статьи и с учётом его доступа'),
                    ('ИИ-тьютор', 'Помогает сотруднику пройти курс'),
                    ('Обновление курсов', 'Вслед за изменениями в документах')],
                   '<span class="text-grad-ai">ИИ</span> в обучении', 'section--soft',
                   'Заложен в основу платформы: экономит время автору курсов и отвечает сотрудникам.')
    mods = [('presentation', 'Интерактивы на тренингах', 'Квизы и опросы в реальном времени'), ('gamepad', 'Игровая адаптация', 'Квест для новых сотрудников по офису или магазину'),
            ('chat', 'Обучающий чат-бот', 'Короткие уроки и напоминания в мессенджере'), ('tv', 'Внутренние эфиры', 'Трансляции общих собраний и обучающих сессий')]
    modules = section(head('Мини-сервисы <span class="text-dim">для обучения</span>', 'На тех же технологиях, что работают на мероприятиях.')
                      + '<div class="grid grid-4 mod-cards m-row">' + ''.join(
                          f'<div class="mod-card card card--bordered reveal"><div class="mod-card__chain cover--learning">'
                          f'<span class="chain chain--tiles chain--muted" aria-hidden="true"><span class="chain__item">{icon("academic", solid=True)}</span>'
                          f'<span class="chain__item tone tone--{TONES[k]}">{icon(i, bold=True)}</span></span></div>'
                          f'<div class="t-h5">{t}</div><p class="t-sm t-secondary">{s}</p></div>'
                          for k, (i, t, s) in enumerate(mods)) + '</div>', '', 'modules')
    who_items = [('buildings', 'Корпорации', 'Большой штат, много подразделений и филиалов', 'azure', ['Филиалы и подразделения', 'Роли и доступы', 'Отчёты']),
                 ('case', 'Средний бизнес', 'Обучение без своего отдела обучения', 'teal', ['Курс из документа', 'Ввод в должность', 'База знаний']),
                 ('shop', 'Сети и франшизы', 'Одни стандарты для многих точек', 'amber', ['Стандарты сети', 'Отметка «Ознакомлен»', 'Сертификаты'])]
    who = section(head('Для кого', 'Платформа подходит компаниям с одним офисом, сетям и франшизам.')
                  + '<div class="cells cells--light feat-cells who-cells reveal">' + ''.join(
                      f'<div class="cell">{tile(i, c, bold=True)}<div class="cell__title">{t}</div><p class="cell__desc">{d}</p>'
                      f'<ul class="plan__list">' + ''.join(f'<li>{icon("check")}<span>{g}</span></li>' for g in tags) + '</ul></div>'
                      for i, t, d, c, tags in who_items) + '</div>', 'section--soft', 'who')
    main = (hero + tasks + platform + kb + trainer + boards + ai + modules + who + faq_section(FAQS['learning']) + journal.compact_block('learning', 'section--soft')
            + lead_section('Покажем платформу <span class="text-dim">на демо</span>',
                           ['Покажем платформу на примере вашей компании', 'Обсудим, как вы обучаете сотрудников', 'Рассчитаем стоимость'],
                           'Обучение сотрудников', hint='Число сотрудников и приоритеты в обучении или адаптации', submit='Запросить демо'))
    return ('learning.html', main, 'learning')


# Программы развития персонала: форматы (значок, название, что это даёт)
PEOPLE_FORMATS = [
    ('gamepad', 'Бизнес-игры и деловые симуляции', 'Модель вашего бизнеса: продажи, финансы, логистика, клиенты. Команды делают ходы и сразу видят, к чему они привели.'),
    ('user-check', 'Кадровый резерв и оценка в игре', 'Кандидаты в руководители получают команду, сжатые сроки и неполные данные. HR смотрит, кто берёт решение на себя и как ведёт людей.'),
    ('cup', 'Конкурсы профессионального мастерства', 'Задания из реальной практики и прозрачная система баллов: жюри оценивает, как человек действует, а не только что он помнит.'),
    ('rocket', 'Адаптация новичков', 'Первые недели в формате игры: новичок пробует типовые задачи своей роли и знакомится с коллегами.'),
    ('users', 'Кросс-функциональные игры', 'Отделы на время меняются ролями и видят работу соседей изнутри.'),
    ('shield', 'Сложные темы в игровой форме', 'Охрана труда, безопасность, финансовая грамотность, изменения в компании — разбираем на кейсах и симуляциях, а не на лекции.'),
]

# Как создаём программу развития: (этап, шаг, что делаем, что получает клиент, мини-окно)
PEOPLE_STEPS = [
    ('Цели', 'Задача и результат',
     'Разбираемся, какие навыки и компетенции развиваем, кто участники и как поймём, что программа сработала.',
     'Цели и измеримые критерии',
     _head('Компетенции') + _chips('Решения', 'Команда', 'Клиент', 'Лидерство')),
    ('Формат', 'Этапы и механика',
     'Выбираем онлайн, офлайн или гибрид, число этапов — от простого к сложному, роли участников и ведущих.',
     'Структура программы',
     _head('Этапы игры') + _flow(('smartphone+', 'Онлайн-отбор'), ('users+', 'Кейсы'), ('cup', 'Очный финал'))),
    ('Сценарий', 'Методика и сюжет',
     'Пишем сюжет, кейсы и задания на материале вашей компании — вместе с вашими экспертами и HR.',
     'Сценарий и кейсы',
     '<div class="mini-head">Сценарий</div>' + _chk('Сюжет и правила', 'Кейсы из вашей практики', 'Критерии оценки')),
    ('Материалы', 'Контент для игры',
     'Готовим видео, тесты, раздаточные материалы и задания для платформы — с помощью генеративного ИИ быстрее.',
     'Видео, тесты и задания',
     _head('Материалы') + _tiles(('play', '6', 'видео'), ('list-check', '10', 'тестов'), ('doc', '8', 'кейсов'))),
    ('Проведение', 'Игра и ведущие',
     'Проводим игру: ведущие, модераторы, задания на телефонах участников, рейтинг команд и подсказки.',
     'Проведённая программа',
     _head('Рейтинг команд', 'идёт игра') + _rank(('«Синие»', 540), ('«Север»', 495), ('«Пионеры»', 470))),
    ('Итоги', 'Аналитика и обратная связь',
     'Собираем решения и результаты участников, даём обратную связь и отчёт для HR и руководителей.',
     'Отчёт и кандидаты в резерв',
     '<div class="mini-person"><span class="avatar avatar--sm avatar--teal">АС</span><b>Анна Смирнова</b><small>в резерв</small></div>'
     + _meter('Решения', '4,6', 92) + _meter('Команда', '4,1', 82)),
]


def studio():
    d = direction('studio')
    hero = _dir_hero(d, 'Бизнес-игры, ИИ-видео и курсы <span class="text-dim">для вашей команды</span>',
                     'Создаём ролики с генеративным ИИ, бизнес-игры и программы развития персонала, обучающие курсы, квизы и квесты. '
                     'Работаем как самостоятельное направление и наполняем продукты других направлений.',
                     btn('Обсудить проект', '#request') + btn('Услуги', '#services', 'secondary'),
                     dir_cover('studio', 'phone-cover--hero'))
    tasks = _tasks('studio')
    SVC_CTA = {'video': 'Обсудить видеоролик', 'events': 'Обсудить праздник или тимбилдинг'}
    services = [
        ('video', 'clapper', '<span class="text-grad-ai">ИИ</span>-видеопродакшен',
         'Корпоративные и имиджевые ролики, обучающие видео и итоговые ролики мероприятий — создаём с помощью генеративного ИИ.', None),
        ('people-card', 'team', 'Программы развития персонала',
         'Бизнес-игры, деловые симуляции, оценка кадрового резерва, конкурсы профмастерства и игровая адаптация — от методики до проведения.', ('Подробнее', '#people')),
        ('courses', 'academic', 'Обучающие курсы',
         'Курсы, видеоуроки и тесты по вашим регламентам и стандартам. Загружаем на платформу Nematic Обучение или в вашу систему.', ('О платформе', 'learning.html')),
        ('quiz', 'question', 'Квизы и викторины',
         'Вопросы, задания и сценарий ведущего под тему доклада, тренинга или праздника. Проводим в Интерактивах на экране зала.', ('Об Интерактивах', 'events-interactive.html')),
        ('quest', 'gamepad', 'Квесты под ключ',
         'Командная игра по офису, площадке или городу: сценарий, задания, маршруты и проведение. На планшетах или телефонах участников.', ('О квестах', 'events-quest.html')),
        ('events', 'star', 'Праздники и тимбилдинги',
         'Сценарии корпоративных праздников, тимбилдингов и развлекательных программ под цели компании — и проведение.', None),
    ]
    cards = ''.join(f'<article class="card card--bordered card-col svc" id="{sid}"><div class="svc__cover cover--studio" aria-hidden="true">'
                    f'{stage_deco(hidden=False)}<span class="svc__icon">{icon(ic, bold=True)}</span></div>'
                    f'<h3 class="t-h3 mt-6">{t}</h3><p class="t-body t-secondary mt-3">{s}</p>'
                    f'<div class="push-end mt-6">{arrow(*link) if link else arrow(SVC_CTA[sid], "#request", extra=f' data-lead="{_plain(t)}"')}</div></article>'
                    for sid, ic, t, s, link in services)
    svc = section(head('Услуги <span class="dname dname--studio">Контента</span>',
                       'Каждую услугу можно заказать отдельно или собрать в один проект — например, бизнес-игру с видеоуроками и квизом на финале.')
                  + f'<div class="grid grid-3 m-row">{cards}</div>', 'section--soft', 'services')
    formats = ''.join(f'<div class="cell"><span class="cell__icon tone tone--{TONES[k]}">{icon(i, bold=True)}</span><div class="cell__title">{t}</div>'
                      f'<p class="cell__desc">{s}</p></div>' for k, (i, t, s) in enumerate(PEOPLE_FORMATS))
    people = section(head('Программы развития <span class="text-dim">и обучения персонала</span>',
                          'Строим программу вокруг практики: сотрудники решают задачи из своей работы, спорят в командах и делают выводы сами. '
                          'А HR оценивает людей по поступкам, а не по самоописанию.')
                     + f'<div class="cells cells--light reveal">{formats}</div>', '', 'people')
    people_steps = _launch('Создание <span class="text-dim">программы</span>',
                           'Шесть шагов от брифа до отчёта для HR. Игра проходит на продуктах Nematic: задания на телефонах участников, '
                           'рейтинг на экране зала, материалы — на платформе обучения.',
                           PEOPLE_STEPS, 'studio', 'section--soft', 'people-steps')
    quest = section(f'''<div class="grid grid-2 core">
  <div class="stack gap-6"><h2 class="t-display">Командный <span class="text-dim">квест</span></h2>
  <p class="t-lead">Мы разрабатываем сценарий, задания и маршруты команд. На платформе ведущие следят за ходом игры, проверяют фото и видео, отправляют подсказки и подводят итоги.</p>
  <div class="row gap-3">{btn("Подробнее о квестах", "events-quest.html", "primary", "", True)}</div></div>
  {scene("quest", wide=True)}
</div>
<div class="mt-15">{shots("studio-quest", [("photo", "Команды на маршруте квеста"), ("photo", "Задание с фото"), ("photo", "Финал и награждение")], "row")}</div>''', '', 'quest-tech')
    portfolio = section(head('Форматы проектов', 'Примеры форматов, которые можно заказать для команды, обучения или корпоративного события.')
                        + shots('studio', [('photo', 'Бизнес-игра для сотрудников'), ('photo', 'Имиджевый ИИ-ролик о компании'), ('photo', 'Квиз на тренинге'),
                                           ('photo', 'Обучающий ИИ-ролик для сотрудников'), ('photo', 'Квест в городе')], 'mosaic'), 'section--soft', 'portfolio')
    if 'class="shots' not in portfolio:   # фото проектов ещё нет
        portfolio = ''
    main = (hero + tasks + svc + people + people_steps + quest + portfolio + faq_section(FAQS['studio']) + journal.compact_block('studio', '')
            + lead_section('Обсудим <span class="text-dim">ваш проект</span>',
                           ['Предложим идею и формат под цель', 'Назовём сроки и стоимость', 'Сделаем контент и проведём программу сами'],
                           'Видео, игра или обучающий контент', hint='Цель проекта, участники, формат и желаемые сроки'))
    return ('studio.html', main, 'studio')


def _launch(title, lead, items, dir_, cls, id_):
    """Шаги работы с клиентом: .steps 3×2 — этап, шаг, что делаем, что получает клиент и сцена с мини-окном. Цвет сцен — градиент направления."""
    return section(head(title, lead, center=True)
                   + f'<div class="steps steps--line launch m-row cover--{dir_} reveal">' + ''.join(
                       f'<div class="step"><span class="t-label launch__when">{w}</span><div class="step__title">{t}</div><p class="step__desc">{d}</p>'
                       f'<p class="launch__result">{icon("check-circle")}<span>{r}</span></p>'
                       f'<div class="step__media">{stage(win, t, "berry", wide=True, small=True)}</div></div>'
                       for w, t, d, r, win in items) + '</div>', cls, id_)


DEV_PROCESS = [
    ('Старт', 'Погружение в бизнес',
     'Разбираем процессы компании вместе с теми, кто в них работает: кто что делает, где теряются время и деньги, какие системы уже есть.',
     'Карта процессов и цели проекта',
     _head('Процессы') + _chips('Продажи', 'Склад', '1С', 'CRM', 'Отчёты')),
    ('Проектирование', 'Продуктовая команда',
     'Продакт-менеджер превращает процессы в сценарии для каждой роли и кликабельный прототип. Согласуем его с вами до начала разработки.',
     'Прототип и план релизов',
     _head('Прототип · 3 роли') + _wire()),
    ('Весь проект', 'Проектный менеджер',
     'Один ответственный ведёт проект от старта до запуска: короткие итерации, демонстрация результата, открытый статус задач и бюджета.',
     'Предсказуемые сроки и прозрачный бюджет',
     _head('Итерация 4', 'в работе') + _meter('Готово задач', '12 из 15', 80)
     + '<div class="mini-row"><span>Демо результата</span><b>пятница</b></div>'),
    ('Разработка', 'Система и интеграции',
     'Собираем на наработках, проверенных в наших продуктах, и встраиваем в ваши процессы: 1С, CRM, почта, мессенджеры, учётные системы.',
     'Работающая система, связанная с вашими',
     _head('Интеграции') + _flow(('database+', '1С'), ('cube+', 'Система'), ('chart+', 'CRM'), ('chat+', 'Telegram'))),
    ('Запуск', 'Внедрение',
     'Переносим данные, обучаем сотрудников, запускаем сначала на части компании, затем на всех. Помогаем перестроить процессы под новую систему.',
     'Система в работе, сотрудники обучены',
     _head('Запуск по филиалам') + _meter('Москва', 'работает', 100) + _meter('Казань', 'обучение', 60) + _meter('Самара', 'перенос данных', 25)),
    ('После', 'Развитие и поддержка',
     'Следим за работой системы, отвечаем на вопросы и добавляем функции по мере роста компании — та же команда, без смены подрядчика.',
     'Система растёт вместе с бизнесом',
     _head('Релизы') + _bars(38, 52, 61, 74, 90)),
]


def development():
    d = direction('development')
    hero = _dir_hero(d, 'Разработка приложений, сайтов и систем <span class="text-dim">под ваши задачи</span>',
                     'Разрабатываем мобильные приложения, сайты и сервисы для компании, а для крупных задач — корпоративные порталы, CRM и аналитику. Используем компоненты из собственных продуктов, подключаем нужные интеграции и обсуждаем требования к данным на старте.',
                     btn('Обсудить задачу', '#request') + btn('Что мы делаем', '#types', 'secondary'), dir_cover('development', 'phone-cover--hero'))
    tasks = _tasks('development')
    types = [('smartphone', 'Мобильные приложения', 'Для клиентов и сотрудников: вход без пароля, запись, личный кабинет, уведомления, оплата'),
             ('globe', 'Сайты и платформы', 'Сайты и веб-платформы, личные кабинеты, формы и заявки с оплатой и интеграциями'),
             ('cube', 'Сервисы для компании', 'Чат-боты, квиз-лендинги, внутренние инструменты отделов, интеграции между системами'),
             ('buildings', 'Корпоративные порталы', 'База знаний, обучение и аттестация, задачи и проекты, чаты и видеозвонки, календари, оргструктура, роли и права'),
             ('wallet', 'CRM и учётные системы', 'Клиентская база, продажи и абонементы, расписание и запись, персонал, смены и зарплаты, касса, контроль качества'),
             ('chart', 'Аналитика и интеграции', 'Автоматический сбор данных из 1С, CRM, учётных систем и рекламных кабинетов; отчёты по выручке, продажам и воронке; оповещения в Telegram')]
    tcells = ''.join(f'<div class="cell" id="{DEV_TYPE_IDS[k]}"><span class="cell__icon tone tone--{TONES[k]}">{icon(i, bold=True)}</span><div class="cell__title">{t}</div><p class="cell__desc">{s}</p></div>' for k, (i, t, s) in enumerate(types))
    tsec = section(head('Что мы делаем', 'Можно начать с одного сервиса или спроектировать систему для нескольких подразделений.')
                   + f'<div class="cells cells--light">{tcells}</div>', 'section--soft', 'types')
    # Тёмный блок с точками, лучами и волнами по краям — как «Четыре направления» на главной (решение владельца 09.12.2026)
    why_items = [("server", "Данные в России", "Системы размещаем на серверах в России."),
                 ("sparkle", "Российский ИИ на выбор", "Сбер или Яндекс — под задачу и бюджет."),
                 ("link", "Интеграции по API", "1С, CRM, платёжные и рекламные сервисы — через API и вебхуки."),
                 ("code", "Своя команда разработки", "Доработки планируем с вашей командой.")]
    why_cells = ''.join(
        f'<div class="cell{" cell--wide" if k in (0, 3) else ""} glow-corner glow-corner--{("ultra", "", "", "violet")[k]}">'
        f'<span class="cell__icon">{icon(ic)}</span><div class="cell__title">{t}</div><p class="cell__desc">{d}</p></div>'
        for k, (ic, t, d) in enumerate(why_items)).replace(' glow-corner glow-corner--"', '"')
    why = (wave_band('down', 'wave-band--inset')
           + f'''<section class="section section--inset bg-dots on-dark" id="why-dev" data-beams><div class="container">
{head('Готовые компоненты <span class="text-dim">из продуктов Nematic</span>', 'Используем проверенные компоненты для базы знаний, обучения, чатов и управления доступом. Это позволяет быстрее собрать первую версию и сосредоточиться на ваших процессах и интеграциях.')}
<div class="cells m-row reveal">{why_cells}</div>
</div></section>''' + wave_band('up', 'wave-band--inset'))
    process = _launch('Процесс <span class="text-dim">работы</span>',
                      'Не только пишем код: подключаем продуктовую команду и проектного менеджера, погружаемся в процессы компании и ведём систему после запуска.',
                      DEV_PROCESS, 'development', 'section--soft', 'process')
    cases = section(head('Примеры <span class="text-dim">решений</span>', 'От небольшого сервиса до корпоративной системы.')
                    + shots('dev', [('screen', 'Корпоративный портал'), ('screen', 'CRM и учётная система'), ('screen', 'Аналитика на данных 1С и CRM')]),
                    '', 'cases')
    if 'class="shots' not in cases:   # скриншотов проектов ещё нет
        cases = ''
    main = (hero + tasks + tsec + why + process + cases + faq_section(FAQS['development'], cls='section--soft') + journal.compact_block('development')
            + lead_section('Обсудим <span class="text-dim">вашу систему</span>',
                           ['Разберём задачу и текущие сервисы', 'Предложим состав и этапы', 'Оценим сроки и стоимость'], 'Своя система', '', hint='Какой процесс нужно улучшить и какие системы уже используете'))
    return ('development.html', main, 'development')


# ======================================================================= ПРОДУКТ
# Призыв первого экрана, заголовок заявки и подсказка в поле задачи — у каждого мини-сервиса свои
PRODUCT_LEAD = {
    'app': ('Обсудить приложение', 'Приложение для <span class="text-dim">вашего мероприятия</span>', 'Дата, формат, число участников и нужные разделы'),
    'registration': ('Обсудить запуск регистрации', 'Запуск <span class="text-dim">регистрации и продаж</span>', 'Дата, число гостей и типы билетов'),
    'checkin': ('Подобрать формат регистрации', 'QR-регистрация <span class="text-dim">на вашей площадке</span>', 'Число участников, входов и точек выдачи'),
    'interactive': ('Подобрать интерактивы', 'Интерактивы для <span class="text-dim">вашей аудитории</span>', 'Формат, размер аудитории и нужные интерактивы'),
    'map': ('Обсудить карту площадки', 'Карта для <span class="text-dim">вашей площадки</span>', 'Площадка, число этажей и точки на карте'),
    'chatbot': ('Обсудить сценарий бота', 'Чат-бот для <span class="text-dim">вашего мероприятия</span>', 'Каналы, типовые вопросы и нужные рассылки'),
    'quest': ('Обсудить квест', 'Квест для <span class="text-dim">вашей команды</span>', 'Дата, площадка и число участников'),
}


def _app_poll():
    """Карточка голосования в углу первого экрана приложения — нарисованная, как кусочки интерфейса на главной."""
    rows = ''.join(f'<li class="{"is-lead" if i == 0 else ""}"><span>{t}</span><b>{v}%</b><i style="--w:{v}%"></i></li>'
                   for i, (t, v) in enumerate([('ИИ в работе', 58), ('Продажи', 27), ('Команда', 15)]))
    return (f'<div class="app-poll" aria-hidden="true"><div class="app-poll__top"><span>{icon("chart", bold=True)}Голосование</span><em>идёт</em></div>'
            f'<b class="app-poll__q">Какая тема вам ближе?</b><ul>{rows}</ul><small>Ответили 312 человек</small></div>')


# Плашка «сами или с нами» под «Принципом работы» каждого продукта. Справа край админки — media/admin.webp,
# один на все продукты: настоящий снимок обрезан до видимой части, целиком админку на сайте не показываем (решение владельца).
ADMIN_TEXT = {
    'app': 'Меняйте программу, спикеров и новости в простой админке — участники сразу увидят обновления. Или поручите это нам: соберём приложение, загрузим материалы и поддержим вас во время мероприятия.',
    'registration': 'Настраивайте билеты, цены и промокоды в простой админке и следите за продажами. Или поручите это нам: подготовим страницу, анкету и билеты к запуску.',
    'checkin': 'Заводите точки, правила доступа и смену в простой админке и следите за явкой. Или поручите это нам: настроим точки и подготовим всё к приходу гостей.',
    'interactive': 'Готовьте вопросы, запускайте их и смотрите итоги в простой админке. Или поручите это нам: соберём сценарий и проведём интерактивы на мероприятии.',
    'map': 'Добавляйте объекты, этажи и категории в простой админке — карта обновится сразу. Или поручите это нам: загрузим планы и расставим точки.',
    'chatbot': 'Собирайте сценарии, отвечайте на вопросы и запускайте рассылки в простой админке. Или поручите это нам: напишем сценарий и подключим каналы.',
    'quest': 'Настраивайте маршруты, задания и оформление, следите за командами в простой админке. Или поручите это нам: придумаем сценарий и проведём игру на площадке.',
}


def _admin_banner(pid):
    return (f'<div class="admin-banner"><div class="admin-banner__copy"><h3 class="t-h3">Управляйте сами или доверьте нам</h3><p class="t-secondary">{ADMIN_TEXT[pid]}</p>'
            f'{btn(PRODUCT_LEAD[pid][0], "#request", "primary", "md")}</div>'
            f'<div class="admin-banner__shot" aria-hidden="true">{img("media/admin.webp", "", sizes="admin")}</div></div>')


def _map_helper():
    """Вопрос гостя ИИ-помощнику в левом нижнем углу первого экрана карты — нарисованный; места те же, что на снимках."""
    return (f'<div class="app-poll app-poll--ask" aria-hidden="true"><div class="app-poll__top"><span>{icon("sparkle", bold=True)}ИИ-помощник</span><em>онлайн</em></div>'
            '<p class="app-poll__in">Где мастер-классы?</p>'
            f'<p class="app-poll__out">Первый этаж, мастерские Studio 1, 2 и 3.</p><span class="app-poll__go">{icon("map")}Показать на карте</span></div>')


def _quiz_leaders():
    """Таблица лидеров квиза в левом нижнем углу первого экрана интерактивов — нарисованная, цвета как на снимке большого экрана."""
    rows = ''.join(f'<li style="--c:{c}"><span>{t}</span><b>{v}</b><i style="--w:{v // 10}%"></i></li>'
                   for t, v, c in [('Команда «Север»', 940, '#ff6b6b'), ('Команда «Волна»', 810, '#ffa94d'), ('Команда «Искра»', 690, '#ffd93d')])
    return (f'<div class="app-poll app-poll--quiz" aria-hidden="true"><div class="app-poll__top"><span>{icon("cup", bold=True)}Квиз</span><em>вопрос 5 из 8</em></div>'
            f'<b class="app-poll__q">Таблица лидеров</b><ul>{rows}</ul></div>')


def _quest_progress():
    """Ход квеста в левом нижнем углу первого экрана — нарисованный; этап и баллы те же, что на снимках."""
    steps = ''.join(f'<i class="{c}">{t}</i>' for c, t in [('is-done', icon('check')), ('is-now', '2'), ('', '3'), ('', '4'), ('', '5'), ('', '6')])
    return (f'<div class="app-poll app-poll--quest" aria-hidden="true"><div class="app-poll__top"><span>{icon("map-point", bold=True)}Ход квеста</span><em>1 из 6</em></div>'
            f'<b class="app-poll__q">Этап «Бриф» пройден</b><div class="app-poll__steps">{steps}</div>'
            f'<span class="app-poll__go">{icon("star", bold=True)}+25 баллов</span></div>')


def product_page(p):
    d = direction('events')
    has_ai = bool(p['ai'])
    from pricing import price_strip, PRODUCT_PRICE
    anchors = ([('price', 'Цена')] if p['id'] in PRODUCT_PRICE else []) + ([('mobile', 'Мобильное приложение'), ('online', 'Онлайн-платформа')] if p['id'] == 'app' else [('look', 'Примеры' if p['id'] == 'quest' else 'Экраны')]) + ([('modes', 'Способы подключения')] if p.get('modes') else []) + [('overview', 'Возможности')] + ([('how', 'Принцип работы')] if p['how'] else []) + \
              ([('ai', 'ИИ')] if has_ai else []) + [('related', 'Другие мини-сервисы'), ('faq', 'Вопросы')]
    page_name = p.get('page_name', p['name'])
    # У приложения — настоящие скриншоты в наклонных рамках: онлайн-платформа и телефон перед ней; у остальных — нарисованная сцена
    visual = duo_cover(STREAM_SHOT, APP_SHOT, 'events', 'phone-cover--hero cover--app', extra=_app_poll()) if p['id'] == 'app' else \
        duo_cover(HALL_SHOT, VOTE_SHOT, 'events', 'phone-cover--hero cover--hall', extra=_quiz_leaders()) if p['id'] == 'interactive' else \
        duo_cover(MAP_SHOT, MAP_PHONE_SHOT, 'events', 'phone-cover--hero cover--hall', extra=_map_helper()) if p['id'] == 'map' else \
        duo_cover(QUEST_SHOT, QUEST_PHONE_SHOT, 'events', 'phone-cover--hero cover--hall cover--quest', extra=_quest_progress()) if p['id'] == 'quest' else \
        pair_cover(QR_SHOT, SCANNER_SHOT, 'events', 'phone-cover--hero') if p['id'] == 'checkin' else scene(p['scene'])
    hero = f'''<section class="hero hero--dir hero-dark on-dark"><div class="container">
{crumbs([("Главная", "index.html"), (d["name"], d["href"]), (page_name, None)])}
<div class="hero__grid">
  <div class="hero__copy">
    <div class="dir-badge">{tile(p["icon"], p["tone"], bold=True)}<span class="t-h5">{page_name}</span></div>
    <h1 class="t-h1">{p["h1"]}</h1>
    <p class="hero__lead">{p["lead"]}</p>
    {checklist(p["points"])}
    <div class="hero__actions">{btn(PRODUCT_LEAD[p["id"]][0], "#request")}{arrow("Все мини-сервисы", "events.html#modules")}</div>
  </div>
  <div class="hero__visual hero__visual--stage">{visual}</div>
</div></div></section>
{anchor_bar(anchors)}'''
    look_inner = '' if p['id'] == 'app' else shots(p['id'], SHOTS[p['id']])
    if p['id'] in PHOTOS and (photos := shots(p['id'] + '-photo', PHOTOS[p['id']], 'row')):
        look_inner += '<div class="mt-6">' + photos + '</div>'
    if p.get('screens'):
        look_inner = ''.join(f'<h3 class="t-h4 screens-title">{t}</h3>' + screens(items, wide=wide, cls='screens--hall' if wide else '',
                                       end=SCREEN_ENDS.get(p['id']) if wide else None)
                             for t, wide, items in p['screens']) + look_inner
    if p['id'] == 'quest':
        look_inner = (head('Примеры <span class="text-dim">квестов</span>', 'Четыре сюжета на одной платформе. У каждого своё оформление, и каждый открывается на компьютере и в телефоне.')
                      + quest_reel(QUEST_THEMES, SCREEN_ENDS['quest']) + look_inner)
    elif look_inner:
        look_inner = head('Экраны <span class="text-dim">продукта</span>') + look_inner
    look = section(look_inner, '', 'look') if look_inner else ''
    if p['id'] == 'app':
        look = ''.join(section(head(title, lead) + '<div class="cells cells--light cells--4 feat-cells">' + ''.join(
                                   f'<div class="cell">{tile(ic, p["tone"], bold=True)}<div class="cell__title">{t}</div><p class="cell__desc">{x}</p></div>' for ic, t, x in pros)
                               + '</div><div class="mt-8">' + screens(items, wide=wide, end=SCREEN_ENDS[anchor]) + '</div>', '', anchor)
                       for anchor, title, lead, pros, items, wide in APP_FORMATS)
    modes = ''
    if m := p.get('modes'):
        modes = section(head(m['title'], m['lead']) + '<div class="grid grid-2 m-row">' + ''.join(
                            f'<div class="card card--bordered card-col">{tile(ic, p["tone"], bold=True)}<h3 class="t-h4 mt-4">{t}</h3>'
                            f'<p class="t-secondary mt-2">{x}</p><div class="mt-6">{checklist(li)}</div></div>' for ic, t, x, li in m['items']) + '</div>', '', 'modes')
    feats = section(head('Возможности') + '<div class="cells cells--light feat-cells' + (' cells--fill' if len(p['features']) % 3 == 2 else '') + ' reveal">' + ''.join(
                        f'<div class="cell">{tile(ic, p["tone"], bold=True)}<div class="cell__title">{t}</div><p class="cell__desc">{d}</p></div>'
                        for ic, t, d in p['features']) + '</div>',
                    'section--soft', 'overview')
    how = ''
    if p['how']:
        how = section(head('Принцип <span class="text-dim">работы</span>', center=True) + '<div class="steps steps--line">' + ''.join(
            f'<div class="step"><div class="step__title">{a}</div><p class="step__desc">{b}</p></div>' for a, b in p['how']) + '</div>'
            + _admin_banner(p['id']), '', 'how')
    ai = ''
    if has_ai:
        ai = _ai_block([(t, '') for t, _ in p['ai']], '<span class="text-grad-ai">ИИ</span> в продукте', 'section--soft' if p['how'] else '')
    rel_cls = '' if (bool(p['how']) == has_ai) else 'section--soft'
    related = section(head('Что ещё подключить <span class="text-dim">к мероприятию</span>', 'Мини-сервисы работают отдельно или открываются как разделы приложения мероприятия.')
                      + link_cards(p['related'], 'plinks plinks--grid'), rel_cls, 'related')
    faq_cls = 'section--soft' if rel_cls == '' else ''
    main = (hero + price_strip(p['id']) + look + modes + feats + how + ai + related + faq_section(FAQS.get(p['id'], p['faq']), cls=faq_cls) + journal.compact_block(p['id'], '' if faq_cls else 'section--soft')
            + lead_section(PRODUCT_LEAD[p['id']][1],
                           ['Покажем продукт на живом примере', 'Подберём мини-сервисы под формат события', 'Пришлём расчёт под ваше мероприятие'], 'Мероприятие',
                           'section--soft' if faq_cls == '' else '', hint=PRODUCT_LEAD[p['id']][2], context=p['name']))
    return (p['href'], main, 'events')


def policy():
    """Политика обработки персональных данных — src/policy.json. Описывает, что сайт делает на самом деле: меняется форма, доставка заявок или хостинг — меняется и она."""
    doc = json.loads((Path(__file__).parent / 'policy.json').read_text())
    vals = {**seo.COMPANY, 'operator': seo.COMPANY['short'], 'email': seo.EMAIL, 'site': seo.SITE_URL}

    def fill(t):
        for k, v in vals.items():
            t = t.replace('{' + k + '}', v)
        return re.sub(r'https://yandex\.ru/[a-z/]+', lambda m: f'<a class="link" href="{m[0]}" target="_blank" rel="noopener">{m[0]}</a>', t)

    def ul(items):
        return '<ul>' + ''.join(f'<li>{fill(x)}</li>' for x in items) + '</ul>'
    out = ''
    for sec in doc['sections']:
        sid = f' id="{sec["id"]}"' if 'id' in sec else ''
        out += f'<h2 class="t-h4"{sid}>{sec["title"]}</h2>'
        for b in sec.get('blocks', []):
            if isinstance(b, str):
                out += f'<p>{fill(b)}</p>'
            elif 'list' in b:
                out += ul(b['list'])
            else:
                out += f'<h3>{b["title"]}</h3><dl>' + ''.join(f'<dt>{r["k"]}</dt><dd>{"; ".join(r["v"])}</dd>' for r in b['table']) + '</dl>'
    main = section(f'''{crumbs([("Главная", "index.html"), ("Политика конфиденциальности", None)])}
<div class="legal mt-8"><h1 class="t-h2">{doc["title"]}</h1><p>{fill(doc["operatorNote"])}</p>{out}</div>''')
    return ('policy.html', main, '')


def not_found():
    links = ''.join(btn(d['short'], d['href'], 'secondary') for d in DIRECTIONS)
    main = section(f'''<div class="legal"><h1 class="t-h1">Страница не найдена</h1>
<p class="t-lead mt-6">Возможно, она переехала. Выберите направление или вернитесь на главную.</p>
<div class="row gap-3 mt-8">{btn("На главную", "index.html")}{links}</div></div>''')
    return ('404.html', main, '')


def all_pages():
    pages = [index(), ai_page(), solutions(), contacts(), events(), learning(), studio(), development()]
    pages += [product_page(p) for p in PRODUCTS] + [policy()] + journal.all_pages()
    return pages

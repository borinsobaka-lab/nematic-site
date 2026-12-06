"""Цены Nematic Мероприятий: страница «Цены» с калькулятором и полоса цены на страницах продуктов.
Источник — таблица ценообразования (лист «Калькулятор» и «Состав продуктов»). Цены — за одно мероприятие, включая налоги.
Логика калькулятора повторяет лист «Расчёт»: скидка за пакет — на продукты и доплату за участников, кроме квеста на iPad;
на услуги, поддержку и разработку скидка не действует."""
from data import product
from lib import icon, tile, btn, arrow, section, head, crumbs, faq_section, lead_section

APP = {'basic': 119000, 'full': 199000}
SOLO, IN_APP = 49000, 9900
IPAD = 220000
PEOPLE_BASE, PEOPLE_STEP, PEOPLE_FEE = 500, 500, 10000
DISCOUNTS = [(10, 25), (5, 15), (3, 10)]  # от N мероприятий — скидка %

# мини-сервисы: (ключ калькулятора, id продукта на сайте, название, коротко)
SERVICES = [
    ('registration', 'registration', 'Регистрация и билеты', 'Страница мероприятия, анкета, QR-билет, оплата через эквайринг организатора'),
    ('checkin', 'checkin', 'Регистрация на площадке', 'Сканер билетов и отметка входа на устройствах сотрудников'),
    ('interactive', 'interactive', 'Интерактивы', 'Голосования, квизы, облако слов и ещё 9 видов: телефон участника и экран зала'),
    ('map', 'map', 'Карта площадки', 'Карта площадки по ссылке или QR, с приложением — его раздел'),
    ('chatbot', 'chatbot', 'Чатбот', 'Сценарный бот в Telegram и MAX, с приложением — ещё и переписка внутри него'),
    ('quest', 'quest', 'Квест на смартфонах', 'Квест на телефонах участников: точки, задания, рейтинг'),
]

# услуги и поддержка: (ключ, название, цена, единица, пояснение, шаг, максимум)
EXTRAS = [
    ('hosting', 'Продление хостинга', 6000, 'месяц', 'Месяц после мероприятия входит в цену, здесь — месяцы сверх него', 1, 24),
    ('dev', 'Доработки под ваш проект', 4000, 'час', 'Разработка того, чего нет в продуктах', 10, 500),
    ('weekday', 'Расширенная поддержка в будни, 8–22 мск', 15000, 'день', 'Обычная поддержка в будни 10–19 мск входит в цену', 1, 30),
    ('weekend', 'Поддержка в выходные, 10–19 мск', 20000, 'день', '', 1, 30),
    ('weekend_ext', 'Расширенная поддержка в выходные, 8–22 мск', 30000, 'день', '', 1, 30),
    ('onsite', 'Специалист на площадке', 25000, 'смена', 'Выезд специалиста на мероприятие, без проезда и проживания', 1, 30),
]
AI_PER_PERSON = 100

# Что входит — лист «Состав продуктов» (без внутренних строк «Кто принимает решение»)
INCLUDED = [
    ('Приложение «Базовое»', 'smartphone', 'violet', [
        ('Основа', ['Брендированное приложение: работает в браузере и ставится на телефон', 'Главный экран с блоками под мероприятие', 'Профиль участника', 'Админка для организатора']),
        ('Программа и контент', ['Программа и личное расписание', 'Спикеры', 'Новости', 'Материалы', 'Помощь и страницы с контентом']),
        ('Участники', ['Каталог участников с поиском', 'QR-визитки и обмен контактами', 'Заметки и избранное']),
        ('Коммуникации и аналитика', ['Push-уведомления', 'Оценки и обратная связь', 'Базовая аналитика активности'])],
     'Корпоративные конференции, митапы, обучающие дни, клиентские события.'),
    ('Приложение «Полное»', 'smartphone', 'violet', [
        ('Основа', ['Всё, что входит в «Базовое»', 'Многоязычный интерфейс']),
        ('Общение и нетворкинг', ['Личные и общие чаты', 'Встречи 1:1', 'Галерея']),
        ('Партнёры', ['Выставка и карточки партнёров', 'Отчёты партнёрам']),
        ('Вовлечение', ['Задания, баллы, рейтинг, розыгрыш', 'Магазин и внутренняя валюта', 'Сертификаты']),
        ('Онлайн и гибрид', ['Трансляции', 'Участие из браузера без установки']),
        ('Коммуникации и аналитика', ['Email-рассылки и сегменты', 'Расширенные push-уведомления', 'Расширенная аналитика'])],
     'Форумы, конгрессы, выставки, онлайн- и гибридные события.'),
    ('Регистрация и билеты', 'ticket', 'azure', [
        ('Страница и анкета', ['Страница мероприятия', 'Настраиваемая анкета', 'Подтверждение почты', 'Согласие на обработку данных']),
        ('Места и билеты', ['Лимит мест и лист ожидания', 'Категории билетов', 'QR-билет', 'Промокоды']),
        ('Оплата и письма', ['Платные билеты через эквайринг организатора', 'Возвраты', 'Подтверждения и напоминания']),
        ('Управление', ['Ход регистрации', 'Поиск и выгрузка участников в Excel'])],
     'Бесплатные и платные конференции, закрытые корпоративные события.'),
    ('Регистрация на площадке', 'qr', 'teal', [
        ('Вход', ['Приложение сотрудника на точке', 'Сканер QR-билетов', 'Отметка входа', 'Несколько точек']),
        ('Контроль', ['Журнал отметок']),
        ('Не входит', ['Принтеры бейджей, техника и персонал — отдельной сметой'])],
     'Любое мероприятие с контролем входа.'),
    ('Интерактивы', 'presentation', 'berry', [
        ('Опросы и голосования', ['Голосование', 'Ранжирование', 'Шкала', 'Сетка 2×2', 'Анкета']),
        ('Идеи и мнения', ['Облако слов', 'Брейнсторминг', 'Отметка на картинке']),
        ('Игра и ведение', ['Квиз', 'Колесо выбора', 'Рандомайзер', 'Таймер']),
        ('Зал', ['Вход по QR или коду', 'Экран зала, несколько экранов', 'Пульт ведущего', 'Модерация']),
        ('Оформление и итоги', ['Ваш бренд', 'Итоговая сводка и выгрузка'])],
     'Пленарные и стратегические сессии, обучение, корпоративные собрания.'),
    ('Карта площадки', 'map', 'mint', [
        ('Карта', ['Планы и этажи без ограничения числа', 'Категории объектов', 'Поиск и фильтры']),
        ('Объекты', ['Карточки с фото, контактами и ссылками', 'Избранное', 'Партнёрские и рекомендуемые объекты']),
        ('Доступ', ['По ссылке и QR', 'Встраивание на сайт', 'Раздел приложения, если оно выбрано'])],
     'Форумы, выставки, фестивали, площадки с несколькими залами и зонами.'),
    ('Чатбот', 'chat', 'azure', [
        ('Сценарии', ['Визуальный конструктор сценариев']),
        ('Каналы', ['Telegram', 'MAX', 'Переписка внутри приложения, если оно выбрано'])],
     'События, где аудитория живёт в мессенджерах: анонсы, ответы на вопросы, сбор заявок.'),
    ('Квест на смартфонах', 'gamepad', 'amber', [
        ('Игра', ['Квест на телефонах участников, без оборудования', 'Точки и задания разных видов', 'Баллы и рейтинг']),
        ('Оформление и итоги', ['Ваш бренд', 'Итоговые результаты'])],
     'Тимбилдинги, фестивали, обход стендов на выставке, адаптация сотрудников.'),
    ('Командный квест на iPad', 'gamepad', 'amber', [
        ('Игра', ['Командный квест на планшетах', 'Индивидуальные маршруты', '14 видов заданий', 'Баллы, штрафы, подсказки']),
        ('Точки', ['Поиск по GPS, Bluetooth, QR и коду']),
        ('Медиа', ['Фото, видео, аудио, рисование, AR', 'Архив медиа после игры']),
        ('Штаб и надёжность', ['Карта и прогресс команд', 'Чат и управление игрой', 'Работа без сети']),
        ('Не входит', ['Аренда планшетов и выезд — отдельной сметой'])],
     'Тимбилдинги, городские квесты, бренд-активации.'),
]

# Полоса цены на странице продукта: id продукта → (цена, подпись, вторая строка)
PRODUCT_PRICE = {
    'app': ('от 119 000 ₽', 'за мероприятие до 500 участников', '«Базовое» — 119 000 ₽, «Полное» — 199 000 ₽. Каждые следующие 500 участников — +10 000 ₽.'),
    'registration': ('49 000 ₽', 'за мероприятие', 'Разделом приложения мероприятия — 9 900 ₽.'),
    'checkin': ('49 000 ₽', 'за мероприятие', 'Разделом приложения мероприятия — 9 900 ₽. Принтеры и техника — отдельной сметой.'),
    'interactive': ('49 000 ₽', 'за мероприятие', 'Разделом приложения мероприятия — 9 900 ₽.'),
    'map': ('49 000 ₽', 'за мероприятие', 'Разделом приложения мероприятия — 9 900 ₽.'),
    'chatbot': ('49 000 ₽', 'за мероприятие', 'Разделом приложения мероприятия — 9 900 ₽.'),
    'quest': ('от 49 000 ₽', 'за мероприятие', 'На смартфонах — 49 000 ₽, разделом приложения — 9 900 ₽. На iPad — от 220 000 ₽, аренда планшетов и выезд отдельно.'),
    'streams': ('199 000 ₽', 'в приложении «Полное»', 'Трансляции входят в приложение мероприятия «Полное».'),
}


def rub(n):
    return f'{n:,}'.replace(',', ' ') + ' ₽'


def price_strip(pid):
    """Полоса «Цена» на странице продукта — под героем."""
    if pid not in PRODUCT_PRICE:
        return ''
    amount, unit, note = PRODUCT_PRICE[pid]
    return f'''<section class="price-strip" id="price"><div class="container"><div class="price-strip__row">
  <div class="price-strip__amount"><span class="t-label">Цена</span><b>{amount.replace(' ', '&nbsp;')}</b><span>{unit}, включая налоги</span></div>
  <p class="price-strip__note">{note}</p>
  <div class="price-strip__go">{btn("Рассчитать своё мероприятие", "pricing.html#calc", "secondary", "md")}</div>
</div></div></section>'''


def _plan(name, for_, amount, unit, items, featured=False, badge='', cta='Рассчитать', plus=''):
    lis = ''.join(f'<li>{icon("check")}<span>{t}</span></li>' for t in items)
    b = f'<span class="plan__badge">{badge}</span>' if badge else ''
    kind = 'btn--light' if featured else 'btn--primary'
    plus_html = f'<div class="plan__plus">{plus}</div>' if plus else ''
    return f'''<article class="plan{" plan--featured" if featured else ""}">
  <div class="plan__head"><div class="plan__name">{name}{b}</div><p class="plan__for">{for_}</p>
    <div class="plan__price"><span class="plan__amount">{amount}</span></div><div class="plan__unit">{unit}</div>
    <a class="btn {kind} btn--md btn--block plan__cta" href="#calc">{cta}</a></div>
  <div class="plan__strip">Что входит</div>
  <div class="plan__body">{plus_html}<ul class="plan__list">{lis}</ul></div>
</article>'''


def _seg(name, opts, value):
    return (f'<div class="seg-toggle calc-seg" role="group" data-calc-seg="{name}">' + ''.join(
        f'<button type="button" data-value="{v}" aria-pressed="{"true" if v == value else "false"}">{t}</button>' for v, t in opts) + '</div>')


def _qty(name, label, price, unit, note, step, mx):
    n = f'<span class="calc-line__note">{note}</span>' if note else ''
    return f'''<div class="calc-line"><div class="calc-line__text"><span class="calc-line__name">{label}</span><span class="calc-line__price">{rub(price)} за {unit}</span>{n}</div>
  <div class="qty" data-calc-qty="{name}" data-step="{step}" data-max="{mx}" data-price="{price}" data-unit="{unit}" data-label="{label}">
    <button type="button" class="btn-icon btn-icon--sm" data-d="-1" aria-label="Меньше">−</button><output>0</output><button type="button" class="btn-icon btn-icon--sm" data-d="1" aria-label="Больше">+</button></div></div>'''


def calculator():
    svc = ''.join(f'''<div class="calc-line calc-line--svc" data-calc-svc="{k}" data-label="{n}">
  <div class="calc-line__text"><span class="calc-line__name">{tile(product(pid)["icon"], product(pid)["tone"], cls="calc-line__ico", bold=True)}{n}</span><span class="calc-line__note">{d}</span></div>
  {_seg("svc-" + k, [("none", "Нет"), ("solo", "Отдельно"), ("app", "В приложении")], "none")}</div>''' for k, pid, n, d in SERVICES)
    ipad = f'''<div class="calc-line"><div class="calc-line__text"><span class="calc-line__name">{tile("gamepad", "amber", cls="calc-line__ico", bold=True)}Командный квест на iPad</span><span class="calc-line__note">ПО и базовый сценарий, от {rub(IPAD)}. Аренда планшетов и выезд — отдельной сметой</span></div>
  <label class="switch"><input type="checkbox" data-calc-check="ipad"><span class="switch__track"></span></label></div>'''
    ai = f'''<div class="calc-line"><div class="calc-line__text"><span class="calc-line__name"><span><span class="text-grad-ai">ИИ</span>-функции</span></span><span class="calc-line__price">{rub(AI_PER_PERSON)} за участника</span><span class="calc-line__note">Помощник участника, рекомендации, помощник по площадке, ответы ИИ в чатботе</span></div>
  <label class="switch"><input type="checkbox" data-calc-check="ai"><span class="switch__track"></span></label></div>'''
    extras = ''.join(_qty(*e) for e in EXTRAS)
    disc = ', '.join(f'от {n} — {p} %' for n, p in reversed(DISCOUNTS))
    return f'''<form class="calc price-calc" data-price-calc onsubmit="return false" aria-label="Калькулятор стоимости">
  <div class="card card--bordered calc__steps">
    <div class="calc-step"><div class="t-label">Шаг 1 · Мероприятие</div>
      <div class="calc-line calc-line--range"><div class="calc-line__text"><span class="calc-line__name"><span>Участников: до <output class="calc-out" data-range-out="calc-people">500</output></span></span>
        <span class="calc-line__note">В цену приложения входит 500 участников, каждые следующие 500 — +{rub(PEOPLE_FEE)}. Мини-сервисы отдельно за участников не доплачивают</span></div>
        <input class="range" type="range" id="calc-people" min="500" max="5000" step="500" value="500" data-calc-people aria-label="Участников"></div>
      <div class="calc-line"><div class="calc-line__text"><span class="calc-line__name">Мероприятий в пакете</span><span class="calc-line__note">Скидка на продукты за пакет: {disc}</span><span class="calc-disc" data-calc-disc></span></div>
        <div class="qty" data-calc-events data-step="1" data-max="30" data-min="1"><button type="button" class="btn-icon btn-icon--sm" data-d="-1" aria-label="Меньше">−</button><output>1</output><button type="button" class="btn-icon btn-icon--sm" data-d="1" aria-label="Больше">+</button></div></div>
    </div>
    <div class="calc-step"><div class="t-label">Шаг 2 · Приложение мероприятия</div>
      {_seg("app", [("none", "Без приложения"), ("basic", "«Базовое» · 119 000 ₽"), ("full", "«Полное» · 199 000 ₽")], "full")}
    </div>
    <div class="calc-step"><div class="t-label">Шаг 3 · Мини-сервисы</div>
      <p class="calc-hint">Отдельно — {rub(SOLO)}, разделом приложения — {rub(IN_APP)}</p>
      {svc}{ipad}
    </div>
    <div class="calc-step"><div class="t-label">Шаг 4 · Услуги и поддержка</div>{ai}{extras}</div>
  </div>
  <a class="calc-bar" href="#calc-sum"><span data-calc-title2>Итого</span><b data-calc-total2>199&nbsp;000&nbsp;₽</b></a>
  <aside class="calc__sum" id="calc-sum" aria-live="polite">
    <div class="t-label" style="color:rgba(255,255,255,.6)" data-calc-title>Итого за 1 мероприятие</div>
    <div class="calc__total" data-calc-total>199&nbsp;000&nbsp;₽</div>
    <div class="calc__rows" data-calc-rows></div>
    <p class="calc__note">Включая налоги. Расчёт предварительный — точную сумму закрепим в договоре.</p>
    <a class="btn btn--light btn--md btn--block" href="#request">Получить предложение</a>
  </aside>
</form>'''


def pricing():
    hero = f'''<section class="hero hero--page"><div class="container">
{crumbs([("Главная", "index.html"), ("Nematic Мероприятия", "events.html"), ("Цены", None)])}
<div class="hero-page__copy"><h1 class="t-display">Цены <span class="text-dim">открыто, прямо на сайте</span></h1>
<p class="t-lead">Стоимость продуктов Nematic Мероприятий за одно мероприятие, включая налоги. Соберите свой набор в калькуляторе — сумма считается сразу.</p>
<div class="chips-nav"><a class="chip chip--outline" href="#plans">Приложение</a><a class="chip chip--outline" href="#services">Мини-сервисы</a><a class="chip chip--outline" href="#calc">Калькулятор</a><a class="chip chip--outline" href="#extras">Услуги и поддержка</a><a class="chip chip--outline" href="#included">Что входит</a></div></div>
</div></section>'''
    plans = section(head('Приложение <span class="text-dim">мероприятия</span>', 'Цена за мероприятие до 500 участников. Каждые следующие 500 — +10 000 ₽, до 5 000 участников.')
                    + '<div class="plans plans--3 reveal">'
                    + _plan('«Базовое»', 'Собрать программу и коммуникации в одной точке', rub(APP['basic']), 'за мероприятие',
                            ['Программа и личное расписание', 'Спикеры, новости, материалы', 'Каталог участников и QR-визитки', 'Push-уведомления', 'Оценки и базовая аналитика'])
                    + _plan('«Полное»', 'Нетворкинг, вовлечение и результат для партнёров', rub(APP['full']), 'за мероприятие',
                            ['Чаты и встречи 1:1', 'Выставка и отчёты партнёрам', 'Баллы, рейтинг, магазин призов', 'Трансляции, участие из браузера', 'Рассылки и расширенная аналитика'],
                            featured=True, badge='Максимум возможностей', plus='Всё из «Базового», плюс:')
                    + _plan('Мини-сервис', 'Регистрация, интерактивы, карта, чатбот или квест', rub(SOLO), f'за мероприятие · разделом приложения — {rub(IN_APP)}',
                            [n for _, _, n, _ in SERVICES])
                    + '</div><div class="plans-foot"><span class="assure">' + icon('shield') + 'Цены включают налоги. Месяц хостинга после мероприятия и поддержка в будни 10–19 мск — в цене</span></div>',
                    '', 'plans')
    cards = ''.join(f'''<a class="svc-price card card--bordered" href="{product(pid)["href"]}">
  <div class="svc-price__top">{tile(product(pid)["icon"], product(pid)["tone"], bold=True)}{icon("arrow-up-right", "svc-price__go")}</div>
  <div class="t-h5">{n}</div><p class="t-sm t-secondary">{d}</p>
  <div class="svc-price__row"><span><b>{rub(SOLO)}</b>отдельно</span><span><b>{rub(IN_APP)}</b>разделом приложения</span></div></a>''' for _, pid, n, d in SERVICES)
    cards += f'''<a class="svc-price svc-price--wide card card--bordered" href="{product("quest")["href"]}">
  <div class="svc-price__top">{tile("gamepad", "amber", bold=True)}{icon("arrow-up-right", "svc-price__go")}</div>
  <div class="t-h5">Командный квест на iPad</div><p class="t-sm t-secondary">Командная игра на планшетах: маршруты, 14 видов заданий, штаб, работа без сети. Аренда планшетов и выезд — отдельной сметой.</p>
  <div class="svc-price__row"><span><b>от {rub(IPAD)}</b>программа и базовый сценарий</span></div></a>'''
    services = section(head('Мини-сервисы', 'Каждый продаётся сам по себе или подключается в приложение мероприятия разделом — тогда в десять раз дешевле.')
                       + f'<div class="svc-prices reveal">{cards}</div>', 'section--soft', 'services')
    calc = section(head('Калькулятор <span class="text-dim">стоимости</span>', 'Выберите приложение, мини-сервисы и услуги — итог пересчитается сразу.') + calculator(), '', 'calc')
    rows = ''.join(f'<tr><td><b>{n}</b>{("<br><span class=\"t-sm t-secondary\">" + d + "</span>") if d else ""}</td><td class="num price"><b>{rub(p)}</b> <span>за {u}</span></td></tr>'
                   for _, n, p, u, d, _, _ in EXTRAS)
    disc_rows = ''.join(f'<tr><td><b>Пакет от {n} мероприятий</b><br><span class="t-sm t-secondary">На продукты и доплату за участников. На услуги, поддержку и разработку не действует</span></td><td class="num price"><b>−{p}&nbsp;%</b></td></tr>' for n, p in reversed(DISCOUNTS))
    extras = section(head('Услуги, поддержка <span class="text-dim">и скидки</span>') + f'''<div class="grid grid-2 extras-grid reveal">
  <div class="table-wrap card card--bordered"><table class="table"><thead><tr><th>Услуга</th><th class="num">Цена</th></tr></thead><tbody>
    <tr><td><b><span class="text-grad-ai">ИИ</span>-функции</b><br><span class="t-sm t-secondary">Помощник участника, рекомендации, помощник по площадке, ответы ИИ в чатботе</span></td><td class="num price"><b>{rub(AI_PER_PERSON)}</b> <span>за участника</span></td></tr>
    {rows}
    <tr><td><b>Внесение контента командой Nematic</b><br><span class="t-sm t-secondary">Весь контент приложения и сервисов — по вашим материалам</span></td><td class="num price"><b>По запросу</b></td></tr>
    <tr><td><b>Сценарий игры или вовлечения</b><br><span class="t-sm t-secondary">Механика, маршрут, задания, баллы и призы</span></td><td class="num price"><b>По запросу</b></td></tr>
    <tr><td><b>Сценарий знакомств участников</b><br><span class="t-sm t-secondary">Форматы, правила подбора, расписание встреч</span></td><td class="num price"><b>По запросу</b></td></tr>
  </tbody></table></div>
  <div class="table-wrap card card--bordered"><table class="table"><thead><tr><th>Доплаты и скидки</th><th class="num">Размер</th></tr></thead><tbody>
    <tr><td><b>Участники сверх 500</b><br><span class="t-sm t-secondary">Только для приложения мероприятия, до 5 000 участников</span></td><td class="num price"><b>+{rub(PEOPLE_FEE)}</b> <span>за каждые 500</span></td></tr>
    {disc_rows}
  </tbody></table></div>
</div>''', 'section--soft', 'extras')
    inc = ''.join(f'''<div class="acc-item"><button class="acc-trigger" aria-expanded="false"><span class="inc-name">{tile(ic, tone, bold=True)}{name}</span>{icon("chevron-down")}</button>
  <div class="acc-panel"><div><div class="acc-panel__inner"><div class="inc-groups">{"".join(f'<div><div class="t-h5">{g}</div><ul class="inc-list">{"".join(f"<li>{x}</li>" for x in items)}</ul></div>' for g, items in groups)}</div>
  <p class="t-sm t-secondary mt-4"><b>Для каких мероприятий:</b> {for_}</p></div></div></div></div>''' for name, ic, tone, groups, for_ in INCLUDED)
    included = section(head('Что входит <span class="text-dim">в каждый продукт</span>') + f'<div class="accordion inc-acc" data-accordion>{inc}</div>', '', 'included')
    faq = [('Цены включают налоги?', 'Да, все цены на странице — итоговые, включая налоги.'),
           ('Что входит в цену кроме самого продукта?', 'Месяц хостинга после мероприятия и поддержка в будни с 10 до 19 по Москве: ответы на вопросы и устранение сбоев. Внесение контента — отдельная услуга.'),
           ('Почему мини-сервис в приложении дешевле?', 'Разделом приложения мини-сервис пользуется его участниками, брендом и админкой, поэтому стоит 9 900 ₽ вместо 49 000 ₽.'),
           ('Сколько стоят Обучение, Студия и Разработка?', 'Их стоимость зависит от задачи — рассчитаем после короткого разговора. Оставьте заявку ниже.'),
           ('Можно оплатить серию мероприятий?', 'Да. За пакет от 3 мероприятий — скидка 10 %, от 5 — 15 %, от 10 — 25 % на продукты.')]
    main = (hero + plans + services + calc + extras + included + faq_section(faq, cls='section--soft')
            + lead_section('Получите <span class="text-dim">предложение</span>', ['Пришлём расчёт под ваше мероприятие', 'Покажем продукты на живом примере', 'Закрепим цену в договоре'], 'Мероприятие', ''))
    return ('pricing.html', 'Цены', 'Цены Nematic Мероприятий: приложение мероприятия, мини-сервисы, услуги и калькулятор стоимости — открыто на сайте.', main, 'pricing')

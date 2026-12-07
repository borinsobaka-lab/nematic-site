"""Цены Nematic Мероприятий: калькулятор в конце страницы «Мероприятия», цены в каталоге мини-сервисов и полоса цены на их страницах.
Источник — таблица ценообразования (лист «Калькулятор» и «Состав продуктов»). Цены — за одно мероприятие, включая налоги.
Логика калькулятора повторяет лист «Расчёт»: скидка за пакет — на продукты и доплату за участников, кроме квеста на iPad;
на услуги, поддержку и разработку скидка не действует."""
import json

from data import product
from lib import icon, tile, btn, section, head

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
    ('chatbot', 'chatbot', 'Чат-бот', 'Сценарный бот в Telegram и MAX, с приложением — ещё и переписка внутри него'),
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

# Цены для калькулятора в браузере (site.js) — из тех же констант, чтобы страница и расчёт не разошлись
CALC_JSON = json.dumps(dict(app=APP, solo=SOLO, inApp=IN_APP, ipad=IPAD, ai=AI_PER_PERSON,
                            base=PEOPLE_BASE, step=PEOPLE_STEP, fee=PEOPLE_FEE, disc=DISCOUNTS), separators=(',', ':'))


def rub(n):
    """Сумма с неразрывными пробелами: 119 000 ₽."""
    return f'{n:,}'.replace(',', ' ') + ' ₽'


# Подключение мини-сервиса: (цена, как подключается). Главная — меньшая, разделом приложения (решение владельца)
IN_APP_ROW, SOLO_ROW = (rub(IN_APP), 'в мобильном приложении мероприятия'), (rub(SOLO), 'отдельным сервисом')

# Полоса цены на странице продукта: id продукта → (варианты цены, примечание).
# Первый вариант — основной (крупно), остальные — второстепенные. У мини-сервисов основная — меньшая цена,
# в мобильном приложении мероприятия; отдельный сервис идёт вторым.
_DUO_STRIP = [IN_APP_ROW, SOLO_ROW]
PRODUCT_PRICE = {
    'app': ([('от\u00a0' + rub(APP['basic']), f'«Базовое», до {PEOPLE_BASE} участников'), (rub(APP['full']), '«Полное»')],
            f'Каждые следующие {PEOPLE_STEP} участников — +{rub(PEOPLE_FEE)}.'),
    'registration': (_DUO_STRIP, ''),
    'checkin': (_DUO_STRIP, 'Принтеры и техника — отдельной сметой.'),
    'interactive': (_DUO_STRIP, ''),
    'map': (_DUO_STRIP, ''),
    'chatbot': (_DUO_STRIP, ''),
    'quest': ([IN_APP_ROW, (rub(SOLO), 'на смартфонах отдельным сервисом'), ('от\u00a0' + rub(IPAD), 'на iPad')],
              'На iPad аренда планшетов и выезд — отдельно.'),
    'streams': ([(rub(APP['full']), 'в приложении мероприятия «Полное»')], 'Трансляции входят в приложение мероприятия «Полное».'),
    'multi': ([('По запросу', 'зависит от серии')], 'Стоимость витрины зависит от числа мероприятий в серии — рассчитаем после короткого разговора.'),
}


def price_strip(pid):
    """Полоса «Цена» на странице продукта — под героем."""
    if pid not in PRODUCT_PRICE:
        return ''
    opts, note = PRODUCT_PRICE[pid]
    rub_ = '₽' in opts[0][0]
    cells = ''.join(f'<div class="price-strip__opt{" price-strip__opt--main" if i == 0 else ""}"><b>{v.replace(" ", "&nbsp;")}</b><span>{t}</span></div>'
                    for i, (v, t) in enumerate(opts))
    return f'''<section class="price-strip" id="price"><div class="container"><div class="price-strip__row">
  <div class="price-strip__body"><span class="t-label">{"Цена за мероприятие, включая налоги" if rub_ else "Цена"}</span>
    <div class="price-strip__opts">{cells}</div>{f'<p class="price-strip__note">{note}</p>' if note else ''}</div>
  <div class="price-strip__go">{(btn("Рассчитать в калькуляторе", "events.html#calc", "secondary", "md") if rub_ else btn("Обсудить серию", "#request", "secondary", "md"))}</div>
</div></div></section>'''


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
    ai = f'''<div class="calc-line"><div class="calc-line__text"><span class="calc-line__name"><span><span class="text-grad-ai">ИИ</span>-функции</span></span><span class="calc-line__price">{rub(AI_PER_PERSON)} за участника</span><span class="calc-line__note">Помощник участника, рекомендации, помощник по площадке, ответы ИИ в чат-боте</span></div>
  <label class="switch"><input type="checkbox" data-calc-check="ai"><span class="switch__track"></span></label></div>'''
    extras = ''.join(_qty(*e) for e in EXTRAS)
    disc = ', '.join(f'от {n} — {p} %' for n, p in reversed(DISCOUNTS))
    return f'''<form class="calc price-calc" data-price-calc='{CALC_JSON}' onsubmit="return false" aria-label="Калькулятор стоимости">
  <div class="card card--bordered calc__steps">
    <div class="calc-step"><div class="t-label">Шаг 1 · Мероприятие</div>
      <div class="calc-line calc-line--range"><div class="calc-line__text"><span class="calc-line__name"><span>Участников: до <output class="calc-out" data-range-out="calc-people">500</output></span></span>
        <span class="calc-line__note">В стоимость приложения входят первые 500 участников. Доплата за каждые следующие 500 участников составляет {rub(PEOPLE_FEE)}. При отдельном подключении мини-сервиса доплаты за число участников нет.</span></div>
        <input class="range" type="range" id="calc-people" min="500" max="5000" step="500" value="500" data-calc-people aria-label="Участников"></div>
      <div class="calc-line"><div class="calc-line__text"><span class="calc-line__name">Мероприятий в пакете</span><span class="calc-line__note">Скидка на продукты за пакет: {disc}</span><span class="calc-disc" data-calc-disc></span></div>
        <div class="qty" data-calc-events data-step="1" data-max="30" data-min="1"><button type="button" class="btn-icon btn-icon--sm" data-d="-1" aria-label="Меньше">−</button><output>1</output><button type="button" class="btn-icon btn-icon--sm" data-d="1" aria-label="Больше">+</button></div></div>
    </div>
    <div class="calc-step"><div class="t-label">Шаг 2 · Приложение мероприятия</div>
      {_seg("app", [("none", "Без приложения"), ("basic", "«Базовое» · " + rub(APP["basic"])), ("full", "«Полное» · " + rub(APP["full"]))], "basic")}
    </div>
    <div class="calc-step"><div class="t-label">Шаг 3 · Мини-сервисы</div>
      <p class="calc-hint">Отдельно — {rub(SOLO)}, разделом приложения — {rub(IN_APP)}</p>
      {svc}{ipad}
    </div>
    <div class="calc-step"><div class="t-label">Шаг 4 · Услуги и поддержка</div>{ai}{extras}</div>
  </div>
  <a class="calc-bar" href="#calc-sum"><span data-calc-title2>Итого</span><b data-calc-total2>{rub(APP["basic"])}</b></a>
  <aside class="calc__sum" id="calc-sum" aria-live="polite">
    <div class="t-label" style="color:rgba(255,255,255,.6)" data-calc-title>Итого за 1 мероприятие</div>
    <div class="calc__total" data-calc-total>{rub(APP["basic"])}</div>
    <div class="calc__rows" data-calc-rows></div>
    <p class="calc__note">Включая налоги. Расчёт предварительный — точную сумму закрепим в договоре.</p>
    <a class="btn btn--light btn--md btn--block" href="#request">Получить предложение</a>
  </aside>
</form>'''


# Цена в каталоге мини-сервисов на странице «Мероприятия»: id → строки (сумма, как подключается)
_DUO = [(rub(IN_APP), 'в мобильном приложении'), SOLO_ROW]
CATALOG_PRICE = {
    'registration': _DUO, 'checkin': _DUO, 'interactive': _DUO, 'map': _DUO, 'chatbot': _DUO,
    'streams': [(rub(APP['full']), 'в приложении «Полное»')],
    'multi': [('По запросу', 'витрина для серии мероприятий')],
    'quest': _DUO + [('от\u00a0' + rub(IPAD), 'на iPad')],
}


def catalog_price(pid):
    if pid not in CATALOG_PRICE:
        return ''
    rows = ''.join(f'<span class="catalog-item__price-row"><b>{a.replace(" ", "&nbsp;")}</b>{b}</span>' for a, b in CATALOG_PRICE[pid])
    return f'<span class="catalog-item__price">{rows}</span>'


def calc_section(cls='section--soft'):
    """Калькулятор — последний раздел страницы «Мероприятия», перед заявкой."""
    note = (f'<div class="plans-foot"><span class="assure">{icon("shield")}Цены за мероприятие, включая налоги. Месяц хостинга после мероприятия '
            'и поддержка в будни 10–19 мск — в цене. Внесение контента и сценарии — по запросу</span></div>')
    return section(head('Калькулятор <span class="text-dim">стоимости</span>',
                        f'Приложение «Базовое» — {rub(APP["basic"])}, «Полное» — {rub(APP["full"])}, '
                        f'мини-сервис — {rub(SOLO)} или {rub(IN_APP)} разделом приложения. '
                        'Укажите число участников и выберите нужные мини-сервисы. Калькулятор покажет предварительную стоимость.') + calculator() + note, cls, 'calc')

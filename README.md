# Nematic — сайт компании

## Дизайн-система

Всё, что нужно для вёрстки страниц, лежит в [`design-system/`](design-system/):

| Файл | Что это |
|---|---|
| [`DESIGN-SYSTEM.md`](design-system/DESIGN-SYSTEM.md) | Правила: цвет, типографика, сетка, компоненты, шаблоны страниц, промпт и чек-лист для ИИ |
| [`index.html`](design-system/index.html) | Живая демо-страница со всеми компонентами — откройте в браузере и проверьте взаимодействия |
| [`css/tokens.css`](design-system/css/tokens.css) | Дизайн-токены (CSS-переменные) |
| [`css/components.css`](design-system/css/components.css) | Классы компонентов |
| [`js/components.js`](design-system/js/components.js) | Поведение компонентов (меню, табы, аккордеон, формы, модалки…) |
| [`icons/`](design-system/icons/) | Фирменные иконки — набор Solar: спрайт (Outline и Bold Duotone), список и сборщик |
| [`brand/`](design-system/brand/) | Фирменный стиль: логотип, фавиконы, превью ссылок, иллюстрации, фото, письма (сейчас заглушки — см. `brand/README.md`) |

Локальный просмотр демо:

```bash
cd design-system && python3 -m http.server 8080
```

Затем откройте http://localhost:8080.

## Страницы

| Файл | Что это |
|---|---|
| [`pages/home.html`](pages/home.html) | Главная: тёмный первый экран «Технологическая компания» — при наведении на «Для кого?» раскрывается круг с направлением (каждый раз следующее), клик ведёт к блоку «Четыре направления». Карточки — заглушки, данные и позиции в `pages/home.js` |

Просмотр — из корня репозитория: `python3 -m http.server 8080`, затем http://localhost:8080/pages/home.html.

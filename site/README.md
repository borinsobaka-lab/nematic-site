# Сайт Nematic — черновик для внутреннего обсуждения

Статический сайт на дизайн-системе `design-system/` (v1.19). HTML-страницы в
этой папке **сгенерированы** — правки вносятся в `src/`, затем:

```bash
python3 site/build.py              # пересобрать страницы в site/
python3 site/build.py --dist DIR   # самодостаточная папка для публикации
```

- `src/data.py` — весь текст: направления, продукты, роли, сцены-превью.
- `src/pages.py` — сборка страниц, `src/lib.py` — шапка, подвал, хелперы.
- `css/site.css` — стили страниц, только токены дизайн-системы.
- `icons/` — дополнительные иконки Solar (дизайн-система не тронута);
  пересборка: `python3 site/icons/build_extra.py <@iconify-json/solar>/icons.json`.

Открыть локально: `python3 -m http.server` из корня репозитория →
`http://localhost:8000/site/index.html`.

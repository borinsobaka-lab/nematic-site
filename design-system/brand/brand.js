/* =====================================================================
   NEMATIC — ФИРМЕННЫЙ СТИЛЬ: список материалов
   Один источник правды: что нужно, где лежит, в каком формате и готово ли.
   Готовый файл кладите на место заглушки с тем же именем, затем поменяйте
   status: 'placeholder' → 'ready'. Витрина (раздел «Фирменный стиль») берёт
   статусы отсюда. Правила (rules) — черновик, утвердите вместе с логотипом.
   ===================================================================== */
window.NM_BRAND = {
  rules: {
    clearSpace: 'Не меньше X со всех сторон, где X — высота знака',
    minScreen: 'Знак — 16 px, логотип с названием — 20 px по высоте',
    minPrint: 'Знак — 6 мм, логотип с названием — 8 мм по высоте',
    status: 'draft'
  },
  assets: [
    { id: 'logo-horizontal',         group: 'Логотип',        title: 'Основной: знак + название',      file: 'logo/logo-horizontal.svg',          spec: 'SVG, тёмный, для светлого фона; текст в кривых', status: 'placeholder' },
    { id: 'logo-horizontal-inverse', group: 'Логотип',        title: 'Основной инверсный',             file: 'logo/logo-horizontal-inverse.svg',  spec: 'SVG, белый, для тёмного и цветного фона',        status: 'placeholder' },
    { id: 'logo-mark',               group: 'Логотип',        title: 'Знак',                           file: 'logo/logo-mark.svg',                spec: 'SVG, тёмный; аватары, фавикон, мелкие размеры',   status: 'placeholder' },
    { id: 'logo-mark-inverse',       group: 'Логотип',        title: 'Знак инверсный',                 file: 'logo/logo-mark-inverse.svg',        spec: 'SVG, белый',                                     status: 'placeholder' },
    { id: 'logo-mono',               group: 'Логотип',        title: 'Одноцветный',                    file: 'logo/logo-mono.svg',                spec: 'SVG, 100 % чёрный; печать, гравировка, факс',     status: 'placeholder' },
    { id: 'favicon-svg',             group: 'Фавикон',        title: 'Фавикон векторный',              file: 'favicon/favicon.svg',               spec: 'SVG 32 × 32, читается в 16 px',                  status: 'placeholder' },
    { id: 'favicon-ico',             group: 'Фавикон',        title: 'Фавикон для старых браузеров',   file: 'favicon/favicon.ico',               spec: 'ICO 16 + 32 + 48',                               status: 'placeholder' },
    { id: 'apple-touch-icon',        group: 'Фавикон',        title: 'Иконка iOS',                     file: 'favicon/apple-touch-icon.png',      spec: 'PNG 180 × 180, без прозрачности и скруглений',   status: 'placeholder' },
    { id: 'icon-192',                group: 'Фавикон',        title: 'Иконка Android',                 file: 'favicon/icon-192.png',              spec: 'PNG 192 × 192',                                  status: 'placeholder' },
    { id: 'icon-512',                group: 'Фавикон',        title: 'Иконка Android, крупная',        file: 'favicon/icon-512.png',              spec: 'PNG 512 × 512',                                  status: 'placeholder' },
    { id: 'icon-maskable',           group: 'Фавикон',        title: 'Иконка с безопасной зоной',      file: 'favicon/icon-maskable-512.png',     spec: 'PNG 512 × 512, знак в центральных 80 %',         status: 'placeholder' },
    { id: 'og-default',              group: 'Превью ссылок',  title: 'По умолчанию',                   file: 'og/og-default.png',                 spec: 'PNG или JPG 1200 × 630, до 300 КБ',              status: 'placeholder' },
    { id: 'og-article',              group: 'Превью ссылок',  title: 'Статья блога (шаблон)',          file: 'og/og-article.png',                 spec: 'PNG 1200 × 630; место под заголовок статьи',     status: 'placeholder' },
    { id: 'og-event',                group: 'Превью ссылок',  title: 'Мероприятие (шаблон)',           file: 'og/og-event.png',                   spec: 'PNG 1200 × 630; место под дату и название',      status: 'placeholder' },
    { id: 'illustration-01',         group: 'Иллюстрации',    title: 'Иллюстрация 1',                  file: 'illustrations/illustration-01.svg', spec: 'SVG или PNG 2×, 16 : 10',                        status: 'placeholder' },
    { id: 'illustration-02',         group: 'Иллюстрации',    title: 'Иллюстрация 2',                  file: 'illustrations/illustration-02.svg', spec: 'SVG или PNG 2×, 16 : 10',                        status: 'placeholder' },
    { id: 'illustration-03',         group: 'Иллюстрации',    title: 'Иллюстрация 3',                  file: 'illustrations/illustration-03.svg', spec: 'SVG или PNG 2×, 16 : 10',                        status: 'placeholder' },
    { id: 'photo-01',                group: 'Фото',           title: 'Фото 1',                         file: 'photos/photo-01.jpg',               spec: 'JPG от 1500 × 1000, 3 : 2, до 400 КБ',           status: 'placeholder' },
    { id: 'photo-02',                group: 'Фото',           title: 'Фото 2',                         file: 'photos/photo-02.jpg',               spec: 'JPG от 1500 × 1000, 3 : 2',                      status: 'placeholder' },
    { id: 'photo-03',                group: 'Фото',           title: 'Фото 3',                         file: 'photos/photo-03.jpg',               spec: 'JPG от 1500 × 1000, 3 : 2',                      status: 'placeholder' },
    { id: 'email-logo',              group: 'Письма',         title: 'Логотип для писем',              file: 'email/email-logo.png',              spec: 'PNG 280 × 64 (в письме 140 × 32), белый фон',    status: 'placeholder' },
    { id: 'email-hero',              group: 'Письма',         title: 'Обложка письма',                 file: 'email/email-hero.png',              spec: 'PNG или JPG 1200 × 600 (в письме 600 × 300)',    status: 'placeholder' }
  ]
};

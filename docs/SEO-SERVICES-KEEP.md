# Живые адреса услуг

Проверено 16 декабря 2026. Эти семь страниц уже в поиске. Их нельзя заменить на «Упс», нельзя отдать ошибку «не найдено», нельзя закрыть от поиска и нельзя убрать из карты сайта.

| Адрес | Файл | Заголовок вкладки |
| --- | --- | --- |
| https://dev2026.ru/services/ | `services/index.html` | Услуги — разработка Telegram-ботов и внедрение ИИ \| dev2026.ru |
| https://dev2026.ru/services/telegram-bots/ | `services/telegram-bots/index.html` | Разработка Telegram-ботов на заказ под ключ — от 10 000 ₽ \| dev2026 |
| https://dev2026.ru/services/telegram-bots/ai-bots/ | `services/telegram-bots/ai-bots/index.html` | Разработка AI-ботов для Telegram на заказ — dev2026 |
| https://dev2026.ru/services/ai-implementation/ | `services/ai-implementation/index.html` | Внедрение ИИ в бизнес под ключ — dev2026 |
| https://dev2026.ru/services/ai-assistants/ | `services/ai-assistants/index.html` | Разработка AI-ассистентов для бизнеса — dev2026 |
| https://dev2026.ru/services/ai-agents/ | `services/ai-agents/index.html` | Разработка ИИ-агентов для бизнеса — dev2026 |
| https://dev2026.ru/services/web-development/ | `services/web-development/index.html` | Разработка сайтов и веб-сервисов под ключ — dev2026 |

Все семь есть в `sitemap.xml`. В `robots.txt` стоит `Allow: /` и ссылка на карту. Строки `Disallow` для услуг нет.

Рядом лежат черновики, это не седьмая услуга и в карту их не класть: `services/_template.html`, `services/ai-assistants/matrix.html`, `services/ai-assistants/wow.html`. У двух последних уже стоит запрет индексации.

Блок «Направления» на будущей главной (`#dirs` и сетка `.gm-seo` в `hud-main.html`) убирает ветка главной. Подвал сайта при этом остаётся. Текущий `index.html` пока старый, его в этой проверке не меняли.

## Новый адрес для рекламы

Узкая страница под объявление, которой ещё нет в поиске, получает свой путь. Семь адресов выше не занимать.

Шаблон:

`services/<направление>/<ниша>/index.html`

Адрес в браузере:

`https://dev2026.ru/services/<направление>/<ниша>/`

`<направление>` — папка уже живой услуги: `telegram-bots`, `ai-implementation`, `ai-assistants`, `ai-agents`, `web-development`. Для темы про ботов с ИИ можно глубже: `telegram-bots/ai-bots/<ниша>/`. Файл `index.html` самой услуги при этом не переписывать.

`<ниша>` — короткое имя латиницей, маленькими буквами, слова через дефис.

Пример (стоматология, ветка текстов позже):

`https://dev2026.ru/services/ai-implementation/stomatologiya/`

Пока текста нет, на этом новом пути можно поставить макет «Упс». Когда текст готов, он встаёт в ту же папку, адрес не меняется. У страницы свой заголовок вкладки, без запрета индексации, и отдельная строка в `sitemap.xml`.

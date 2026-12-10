# Решения Ф8 · шаг B (прочие тесты раннера)

Тестов до → после: 940 → 909 (`CI=true bun test ./runners/u7-bot/src ./scripts ./tests/helpers ./tests/worlds` + три файла совместимости, запуск из `runners/u7-bot`); объявлений `it`/`test`: 491 → 460 (−31; 1 файл удалён целиком). `Bun.sleep` до → после: 5 → 5 (удалённые тесты пауз не содержали; `test-app` 2, `data-capsule` 1, `open-school-bot-questionnaire` 2). Время прогона файлов шага: 4,07 → 3,97 с.

Проверки: `bunx biome check runners/u7-bot` — без ошибок; `bun run tslint` — без ошибок; `bun run docs:gen --check` и `bun run arch:check` на итоговом дереве — чисто (мутации откатывались, `git status` — только тесты шага и этот отчёт).

## Мутации

Все — под `flock /tmp/claude-1000/tau7-f8-mutation.lock`, одной командой с откатом копией файла. Прогон — набор шага B. «До» — на исходных тестах, «после» — на оставшихся.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| Ma | `src/shared/markdown.ts`: `safeConvert` без `convert()` | `markdown.test`: blockquote со ссылкой, hard break в списке, перенос в bash-блоке, таблица, «точка экранируется», «! экранируется» | `markdown.test`: blockquote со ссылкой, hard break в списке, перенос в bash-блоке, таблица |
| Mb | `src/shared/markdown-validator.ts`: ветка `\X` вне кода всегда «ошибка» (`if (true)`) | валидатор: `\( \)`, `\[ \]`, `\#`, `\{ \}`, `\!`, `\\*bold*`, `\>`; `markdown.test`: blockquote, hard break | валидатор: `\( \)`, `\\*bold*`, `\>`; `markdown.test`: blockquote, hard break |
| Mc | `src/shared/markdown-validator.ts`: ссылка `[t](url)` не распознаётся | валидатор: оба `it` про ссылки; `markdown.test`: blockquote, «реальный контент» | валидатор: «зарезервированные символы внутри URL ссылки»; `markdown.test`: blockquote |
| Md1 | `frontend/school/chat/.../school-reviews.view.ts:20`: `index + 1` → `index + 2` в «· i/N» | `open-school-bot-screens`: «Отзывы — карточка 1/N…», «След. → Назад → хаб»; снимок `schoolReviews middle`; `data-capsule`: «След. ▶️ на отзывах из капсулы…» | снимок `schoolReviews middle`; `data-capsule`: «След. ▶️ на отзывах из капсулы…» |
| Md2 | `frontend/school/logic/.../school-reviews.scode.ts:49`: «След.» ведёт на `index + 2` | те же два `it` `screens` + `scode`: «След. — moved на страницу + 1» + `data-capsule` | `scode`: «След. — moved на страницу + 1»; `data-capsule`: «След. ▶️ на отзывах из капсулы…» |
| Md3 | `frontend/school/chat/.../school-info.view.ts`: подпись «📞 Телефон:» → «📞 Тел:» | `screens`: «Назад из отзывов — хаб, Инфо — сведения»; снимки `schoolInfo noSite`, `withSite` | снимки `schoolInfo noSite`, `schoolInfo withSite` |
| Me | `src/ui/telegram-guests.ts`: убрана ветка `TELEGRAM_ID_TAKEN` | `telegram-guests.test`: TELEGRAM_ID_TAKEN; `telegram-guests.community.test`: TELEGRAM_ID_TAKEN | `telegram-guests.test`: TELEGRAM_ID_TAKEN |
| Mf | `frontend/school/chat/.../school-hub.view.ts`: заголовок «🏫» → «🏠» | `open-school-bot-home`: «Школа правит то же сообщение…»; `screens`: хаб, «Назад из отзывов», «След. → Назад», «Сообщество → /back»; снимки `schoolHub`; `хаб школы — представление`; `data-capsule`: «Назад на отзывах из капсулы» | `screens`: хаб, «Сообщество → /back»; снимки `schoolHub full`/`noMentors`; `хаб школы — представление`; `data-capsule`: «Назад на отзывах из капсулы» |
| Mh | `tests/worlds/materializer.ts:386`: `cleanupWorldFixtures` ничего не удаляет | `fixture-loader`: «создает изолированные копии…» (единственный) | `fixture-loader`: «cleanupFixtures снимает каталог копии» (единственный) |
| Mi | `scripts/dev-persona.ts`: `/persona <ключ>` не меняет роль | `dev-persona.test`: два `it` + `dev-persona-world`: «DevPersonaSwitch поддерживает персоны из мира…» | `dev-persona.test`: «/persona <ключ> — переключение…», «/persona от dev: ответ команды, роль сменилась» |
| Mj | `tests/worlds/materializer.ts`: не пишется `world.json` | `manifest-and-seed` ×2, `materializer` ×2; **`minimal`: «успешно материализуется на диск» не падает** | те же четыре |
| Mk | `src/ui/update-dispatcher.ts:46`: очередь чата не используется | `update-dispatcher`: «апдейты одного чата — по одному…», «`/persona` ждёт», «команда админа ждёт», «второй апдейт группы сообщества ждёт» | те три, кроме удалённого |
| Ms | `open-school-student-group.community.ts`: `strangers: true` у сигналов | `community.test`: «сигналов ровно четыре, и ни у одного нет strangers» (единственный; исполняющих тестов нет) | то же имя переписано: «ни у одного сигнала нет strangers…» |
| Mo | `src/ui/open-school-bot.ts`: `guests.register` после `telegram.receive` | `story`: «незнакомый человек зарегистрирован до приёма»; `community`: «вступил незнакомый», «бота добавил незнакомый» | `story`, `community`: «бота добавил незнакомый» (оба оставлены) |
| Mw | `runners/assembly/src/u7-app.ts`: `ReviewJsonRepo` на файл `user` (проводка отзывов) | не прогонялась до правок; `screens`-тесты отзывов роняла по Md1/Md2 | `data-capsule`: «След. ▶️ на отзывах из капсулы…»; `open-school-bot-reviews` ×2 |

Мутации объявлений (под `flock`, откат; проверяют `bun run docs:gen --check` и `bun run arch:check`, а не тесты):

| Буква | Мутация | `docs:gen --check` | `arch:check` |
|---|---|---|---|
| Dd | `open-school-student-group.community.ts`: имя сигнала `studentLeft` → `studentJoined` (дубль, CH-03) | падает (граф не собирается) | падает (граф не собирается) |
| Dr | `open-school-communities.community.ts`: `reactions: []` | красный, расхождений 7 | чисто |
| Ds | `open-school-communities.community.ts`: нет сигналов группы студентов | красный, расхождений 5 | чисто |
| Dn | `open-school-student-group.community.ts`: переименована реакция `alumniRemovalExclusion` | красный, расхождений 3 | чисто |
| Do | `open-school-student-group.community.ts`: `operation: 'exclude'` → `'approve'` | красный | чисто |
| Di | `open-school-student-group.community.ts`: `input: { userId: 'person' }` → `'other'` | **чисто** | чисто |
| Dt | `open-school-student-group.community.ts`: `targets.person` → `'x'` | **чисто** | чисто |
| Dq | `open-school-student-group.community.ts`: `strangers` у сигнала | **чисто** | чисто |
| Dp | `open-school-communities.community.ts`: порядок «сигналы студентов, затем школы» | **чисто** | чисто |

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `src/shared/markdown.test.ts`: «ссылка `[text](url)` с _ в URL — не ломается» | Б-9 | `convert()` пакета оставляет ссылку с `_` | свой код — `markdown.test.ts`: «blockquote со ссылкой — сохраняет > и ссылку» (ссылка с `_` в URL + валидатор), Ma, Mc; ветка ссылки — пакет |
| `markdown.test.ts`: «**bold** → *bold*» | Б-9 | `convert()` пакета | проводка «наш вызов дошёл до пакета» остаётся: «таблица преобразуется в список с \| разделителем» (экранированный `\|` даёт только `convert`), Ma |
| `markdown.test.ts`: «`code` сохраняется» | Б-9 | то же | то же, Ma |
| `markdown.test.ts`: «```code block``` сохраняется» | Б-9 | то же | то же; наша ветка «таблица внутри кодового блока» и «перенос в bash-блоке» остаются |
| `markdown.test.ts`: «точка экранируется» | Б-9 | экранирование `.` пакетом | Ma (после: таблица, blockquote, hard break, bash-блок) |
| `markdown.test.ts`: «! экранируется» | Б-9 | экранирование `!` пакетом | то же |
| `markdown.test.ts`: «реальный контент с blockquote + ссылкой + кодом» | Б-6 | ссылка с `_` в blockquote + код, проверка `_` через валидатор | «blockquote со ссылкой — сохраняет > и ссылку» (тот же класс входа; проверяет `valid` целиком — строже), Mc |
| `src/shared/markdown-validator.test.ts`: «экранированные "\[ \]" — OK» | Б-6 | пара `\X` вне кода | «экранированные скобки "\( \)" — OK» (та же ветка пары), Mb |
| `markdown-validator.test.ts`: «экранированный "\#" — OK» | Б-6 | то же | то же, Mb |
| `markdown-validator.test.ts`: «экранированные "\{ \}" — OK» | Б-6 | то же | то же, Mb |
| `markdown-validator.test.ts`: «\\. — invalid» | Б-6 | слепая зона `\\X` для `.` | «\\! — литеральный \ + голой ! — invalid» (та же ветка: пара `\\`, затем голый зарезервированный символ из того же набора) |
| `markdown-validator.test.ts`: «\! — корректное экранирование — valid» | Б-6 | пара `\X` | «экранированные скобки "\( \)" — OK», «\\*bold* — формально валидный жирный», Mb |
| `markdown-validator.test.ts`: «ссылка [t](https://a.b/c) — valid» | Б-6 | распознавание ссылки | «зарезервированные символы внутри URL ссылки не считаются ошибкой» (та же ветка, URL с `_ - .` — строже), Mc |
| `src/ui/open-school-bot-home.test.ts`: ««🏫 Школа» правит то же сообщение: на экране хаб школы» | Б-6 | меню → хаб правкой того же сообщения, заголовок | `open-school-bot-screens.test.ts`: «/start → «🏫 Школа» — хаб…» (надмножество: тот же вход, `editMessageText`, `message_id`, заголовок, сущности, кнопки), Mf |
| `open-school-bot-screens.test.ts`: ««Отзывы» — карточка 1/N, «След.» правит то же сообщение, последняя без «След.», «Пред.» назад» | Б-4 | счётчик «i/N», доступность «След./Пред.», правка на месте | счётчик — `school-reviews.view` + снимки `schoolReviews` (Md1); доступность и листание — `school-reviews.scode.test.ts`: «первая из трёх… / средняя… / последняя…», «След. — moved на страницу + 1» (Md2); проводка хранилища отзывов — `data-capsule.test.ts`: «След. ▶️ на отзывах из капсулы…» (Md1, Md2, Mw); правка на месте — тот же механизм, что в оставленном «/start → «🏫 Школа»» |
| `open-school-bot-screens.test.ts`: ««Назад» из отзывов — хаб, «ℹ️ Инфо» — сведения, оттуда снова хаб» | Б-4 | переходы хаб ↔ отзывы/сведения, текст сведений, автокнопка «Назад» | переход «След. → хаб» и данные — `school-hub.scode.test.ts` (хаб, «Отзывы — moved»), `school-info.scode.test.ts`; текст сведений — снимки `schoolInfo` (Md3); «Назад» на отзывах — `data-capsule`: ««Назад» на отзывах из капсулы — хаб школы» (Mf); автокнопка (D-UI-108) — `dmg-ui/chat-ui`; оставленный «хаб → Сообщество → /back → хаб» проверяет метку «Назад» |
| `open-school-bot-screens.test.ts`: «отзывы: «След.» → «Назад» → хаб — замена страницы, а не возврат на предыдущую» | Б-4 / Б-9 | переход на тот же экран с другими параметрами не растит путь | `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-path.test.ts:800` «переход на тот же экран с другими параметрами путь не растит» (тот же код `chat-ui`, который зовёт `OpenSchoolBot`); `moved` на тот же экран — `school-reviews.scode.test.ts` |
| `src/ui/open-school-communities.community.test.ts`: «реакций ровно семь…» | Б-7 | состав реакций манифеста | `docs:gen --check` красный при потере или переименовании реакции (Dr, Dn); каждая реакция — свой `it` оставлен |
| то же: «сигналы = сигналы школы + сигналы группы студентов, в этом порядке, те же объекты» | Б-7 | состав объединения | `docs:gen --check` красный без сигналов группы студентов (Ds); порядок — Dp: не держит никто, но порядок читает только граф, и он сортируется |
| то же: «реакции = реакции группы студентов, у школы реакций нет» | Б-7 | состав реакций объединения | Dr, Ds |
| то же: «имена сигналов и реакций в объединении уникальны (CH-03)» | Б-7 | CH-03 и перечень 14 имён | Dd: красны `docs:gen --check` и `arch:check`; перечень имён — `docs:gen --check` (Dr, Ds, Dn) |
| `src/ui/open-school-bot-community.test.ts`: «вступил незнакомый — зарегистрирован гостем и стал подписчиком» | Б-6 | порядок «регистрация гостя → сигнал» на сборке `OpenSchoolBot` для `chat_member` | регистрация по `chat_member` — `telegram-guests.community.test.ts`: «вступил незнакомый — зарегистрирован гостем с именем «Тест»»; порядок — `open-school-bot-community.test.ts`: «бота добавил незнакомый…» и `open-school-bot-story.test.ts`: «незнакомый человек зарегистрирован до приёма…» (Mo) |
| `src/ui/telegram-guests.community.test.ts`: «TELEGRAM_ID_TAKEN (гонка) — успех, записи об ошибке нет» | Б-6 | ветка `ensure` для гонки | `telegram-guests.test.ts`: «TELEGRAM_ID_TAKEN (гонка)…» — тот же `ensure`, различие только в извлечении отправителя (Me) |
| `src/ui/update-dispatcher.test.ts`: «апдейты одного чата — по одному, в порядке прихода» | Б-6 | очередь чата в диспетчере | та же строка кода держат «второй апдейт группы сообщества ждёт, пока беседа держит первый», «`/persona` ждёт…», «команда админа ждёт…» (Mk); свой класс очереди — `chat-queues.test.ts` |
| `tests/worlds/equivalence.test.ts` целиком (5): ключевые пользователи / курсы / потоки / студенты / кампании и отзывы | Б-7, Б-11 | uuid-перечень мира `core-education`, «эквивалентность templates» | перечень — копия литералов `core-education.ts`: сверять не с чем (каталога `templates` нет); потребитель сущности падает на своём месте (`data-capsule`, `open-school-bot-*.test` на людях 1001/1003/1004/1005 и трёх отзывах); внутренняя целостность — `core-education.test.ts`, `invariants.test.ts` |
| `tests/worlds/minimal.test.ts`: «успешно материализуется на диск» | Б-6 | `materializeWorld('minimal')` | Mj: мутация материализации его не роняет; материализация — `materializer.test.ts`, `manifest-and-seed.test.ts`; валидность мира — оставленный «успешно проходит все инварианты мира» |
| `tests/worlds/dev-persona-world.test.ts`: «DevPersonaSwitch поддерживает персоны из мира и переключение между ними» | Б-6 | переключение персон | `scripts/dev-persona.test.ts`: «/persona <ключ> — переключение; домен дальше видит персону» (Mi); персоны мира — оставленный «извлекает персон dev-режима из мира» |

## Переписанные и перенесённые

| Тест | Было → стало | Почему |
|---|---|---|
| `open-school-communities.community.test.ts`: «сигналов ровно четыре, и ни у одного нет strangers» | перечень имён + `strangers` → «ни у одного сигнала нет strangers…» | имена держит `docs:gen --check` (Dd, Dr, Ds, Dn); `strangers` не держит ни он, ни `arch:check`, ни исполняющий тест (Dq, Ms) |
| `open-school-communities.community.test.ts`: шапка | переписана | граница: `input` и `targets` не в состоянии (Di, Dt) — их держит этот файл |
| `tests/helpers/fixture-loader.test.ts`: «создает изолированные копии для разных тегов» | → «cleanupFixtures снимает каталог копии» | изоляцию копий по тегу держит `materializer.test.ts`: «copy-on-write раздача копий…»; удаление каталога после `cleanupFixtures` не проверял никто, кроме этого `it` (Mh) |
| `open-school-bot-screens.test.ts`, `open-school-bot-home.test.ts`, `telegram-guests.community.test.ts`, `minimal.test.ts`, `dev-persona-world.test.ts` | убраны ставшие неиспользуемыми `counterOf`, `HUB_TITLE`, `UserErrors`, `materializeWorld`, `DevPersonaSwitch`; шапка `screens` указывает, где теперь отзывы | |

## Оставлено вопреки разметке (разметка предлагала удалить, слить или переписать)

| Тест | Разметка | Почему оставлен (мутация) |
|---|---|---|
| `scripts/dev-persona.test.ts`: «редирект покрывает всех персон (белый список)» | Б-11 | не тавтология: карта `redirects` строится из того же списка, но тест — единственный, роняющий «персона выпала из редиректа» (`slice(0, -1)`) и «в редиректе лишний id 1006» (две ручные мутации на `redirects`: падает только он); остальные тесты роняет лишь потеря первой персоны |
| `src/infra/telegram-webhook.test.ts`: «install — setWebhook с адресом, secret_token и allowed_updates пакета» | Б-11 | `secret_token: ""` и `allowed_updates: []` в `install` роняет **только он** из 873 тестов набора — это единственная защита регистрации секрета у Telegram |
| `open-school-bot-story.test.ts`: «незнакомый человек зарегистрирован до приёма» | Б-4 | единственный `it` порядка «регистрация → приём» в личном чате на `OpenSchoolBot.receive` (Mo); `telegram-guests.test.ts` порядок не видит |
| `open-school-bot-story.test.ts`: «апдейт dev-чата с персоной…» | Б-4 | оставлен: сомнение 1 |
| `open-school-bot-story.test.ts`: «лог без данных: ни telegramId, ни имени, ни текста меню» | Б-4 | единственный, роняющий лог с данными на **успешном** пути регистрации (`logger.info` с именем и id при `result.ok` — падает только он); `bot.catch` в диспетчере и `telegram-guests.test.ts` смотрят отказные пути |
| `open-school-bot-story.test.ts`: «publishMenu: один setMyCommands — start, study, cancel, help, link…» | Б-7 | описания команд — константы `OPEN_SCHOOL_BOT_RESERVED_COMMANDS` и точки `menu`, в состоянии (`docs/state`) их текстов нет; тест проверяет сборку списка из двух источников |
| `open-school-communities.test.ts`: «повтор ухода участника группы студентов в окне — отсеян» | Б-4 | проводка `OpenSchoolCommunities` → `RepeatSignals` для исполнителя группы студентов; `repeat-signals.test.ts` — класс, а не подключение (рядом парный «школьный исполнитель повторов не отсеивает») |
| `telegram-guests.student-group.test.ts` (все 11) и `telegram-guests.test.ts`: «TELEGRAM_ID_TAKEN» | Б-6 | первый — ветки `requested`/`inStudentGroup`/`joined` для id группы студентов, которых нет в `.community.test.ts` (в нём заявка — только в группу сообщества); второй — владелец ветки (Me) |
| `src/config.test.ts` (22) | Б-6 слить в `each` | поля схемы — разные строки кода (`optional`, `nonEmpty`, список значений); таблица по полям даёт тот же счёт тестов, без выгоды; отказ каждого поля роняет только своё |
| `tests/helpers/fixture-loader.test.ts`: «предоставляет все ожидаемые пути и сущности» | Б-7, Б-11 | проверяет запись файлов материализатором, а не декларацию; потерю записи `reviews` роняют и другие тесты набора, а `steps`/`lessons`/`modules`/`campaigns` в наборе шага B держит только он (выше — e2e) |
| `tests/helpers/test-app.test.ts`: «Job sweepAbandonedQuestionnaires после advance(3 ч)…» | Б-23, переписать на `waitUntil` | запрещено брифом (В-5 = A); оставлен без изменений |
| 35 тестов валидатора и 15 `dev-clock`, `open-school-bot.preview.test.ts` (59, снимки), `snapshot-*-compat`, `data-capsule`, остальное — по разметке «оставить» | | см. «Сомнения» |

## Новые якоря (тесты шага B, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `runners/u7-bot/tests/data-capsule.test.ts`: «След. ▶️ на отзывах из капсулы правит то же сообщение…», ««Назад» на отзывах из капсулы — хаб школы» | удалённые `open-school-bot-screens.test.ts`: «Отзывы — карточка 1/N…», «След. → Назад…», «Назад из отзывов…» (мутация `DATA_FILES.review` → `.user` из таблицы брифа: остаётся падать эти `it` + `open-school-bot-reviews`) |
| `runners/u7-bot/src/ui/open-school-bot-screens.test.ts`: «/start → «🏫 Школа» — хаб…», «хаб → Сообщество → /back → хаб» | удалённый `open-school-bot-home.test.ts`: ««🏫 Школа» правит то же сообщение…» |
| `runners/u7-bot/src/ui/telegram-guests.test.ts`: «TELEGRAM_ID_TAKEN (гонка)…» | удалённый `telegram-guests.community.test.ts`: тот же |
| `runners/u7-bot/src/ui/open-school-bot-community.test.ts`: «бота добавил незнакомый…», `open-school-bot-story.test.ts`: «незнакомый человек зарегистрирован до приёма…» | удалённый `open-school-bot-community.test.ts`: «вступил незнакомый…» |
| `runners/u7-bot/src/ui/update-dispatcher.test.ts`: «второй апдейт группы сообщества ждёт…», «`/persona` ждёт…», «команда админа ждёт…» | удалённый «апдейты одного чата — по одному…» |

Якоря брифа не затронуты: `open-school-bot-screens`: «/start → «🏫 Школа» — хаб…» (оставлен), снимки `open-school-bot-home.test.ts` (оставлены), `open-school-bot-questionnaire.test.ts` (не правился), `open-school-bot.preview.test.ts` и снимки (не правились), `snapshot-*-compat`, `data-capsule` (не правились).

## Дыры, дубли вне границ, сомнения

**Сверка с отчётами A (`decisions-e2e-a.md`, `decisions-e2e-b.md`).** На момент сдачи файлов шагов A ещё нет — сверить «Новые якоря» A с удалёнными выше `it` нельзя. Удалённые мной `it`, на которые могла бы сослаться разметка e2e (§ 5.1): `open-school-bot-home.test.ts`: ««🏫 Школа» правит то же сообщение…» (в § 4 для `school.e2e:67` указан владелец `open-school-bot-screens.test.ts:45` — он оставлен), `update-dispatcher.test.ts`: «апдейты одного чата — по одному…» (§ 4 ссылается на `update-dispatcher.test.ts:332`, `:411` — оставлены). Оркестратору — прогнать `grep` по отчётам A ещё раз.

**Дыры.**
1. **Владельца «↩️ Главное меню» из `open-school-bot-home.test.ts:101` нет.** Разметка § 4 и § 5.1 называет `open-school-bot-home.test.ts:101` («`each` 4») единственным юнитом возврата по кнопке «↩️ Главное меню» и ссылается на него в удалениях `courses.e2e:109`, `entry.e2e:266`, `peer-review-write.e2e:415`, `study-hub.e2e:245`. Там (стр. 101) — `test.each` «/start — меню: %s видит свои кнопки по порядку» (студент, ментор, админ); нажатия «↩️ Главное меню» нет ни в одном тесте шага B (метка есть только в снимках `preview`). Возврат в меню по кнопке держат только e2e (`entry.e2e:315` и др.). Шаг A не должен удалять такие `it` со ссылкой на `home.test.ts:101`: остаются «Сомнение» на стороне A.
2. `docs:gen --check` и `arch:check` не держат `input` и `targets` манифестов сообщества (Di, Dt) и `strangers` (Dq): держит их только `open-school-communities.community.test.ts`; исполняющего теста «сигнал → UC с таким входом» на живом домене по группе студентов нет (проверяется объявление `toMatchObject`, а не вызов).
3. Порядок сигналов в `OPEN_SCHOOL_COMMUNITIES` (Dp) не держит ничто; влияет только на порядок в графе, который сортируется. Не дыра, если порядок не нужен.

**Сомнения.**
1. `open-school-bot-story.test.ts`: «апдейт dev-чата с персоной…» — разметка предлагала удалить (Б-4); я его оставил: `DevPersonaSwitch`/`DevPersonaBotApi` по половинам покрыты (`scripts/dev-persona.test.ts`: подмена, редирект на dev-чат, `redirects`), а склейка «беседа хранится под персоной и правка идёт в dev-чат» держится только им и e2e-тестом `dev-persona.e2e:60` (его трогает A). Удалить можно после решения A по `dev-persona.e2e:60`; мутация-вердикт — нет (выживающей мутации не нашёл, поведение следует из построения подмены).
2. `markdown.test.ts`: пакет `markdown-to-telegram` в `node_modules` без собственных тестов — ссылку Б-9 «покрыто в пакете» дать не на что. Я удалил 6 `it` на поведение пакета (жирный, код, блок, `.`, `!`, ссылка с `_`) и оставил проводку («таблица», blockquote со ссылкой, hard break, bash-блок — все роняет `safeConvert` без `convert()`, Ma). Риск: обновление пакета с изменённым экранированием `.`/`!` обнаружит только `таблица` (`\|`) и blockquote (валидатор). Альтернатива — один `test.each` по 4 видам разметки (разметка § 5.3 п. 5): выгода — страховка обновления пакета; цена — снова поведение пакета в нашем наборе.
3. `src/shared/markdown-validator.ts` — по шапке «оракул тестов `safeConvert`», прод-кода импортирует только `markdown.test.ts`; `grep` — иных импортов нет (кроме сканера импортов `scripts/legacy-ui-import-scanner.test.ts`, строка-литерал). Б-13 не применил: файл — тестовый инструмент в `src/`, а его 29 тестов и два `it` в `markdown.test.ts` — единственная проверка «выход конвертера — валидный MarkdownV2». Альтернатива: перенести валидатор в `tests/helpers/` (выгода: `src/` — только прод; цена: правка прод-раскладки и импорта в `markdown.test.ts`, вне границ).
4. `tests/helpers/fixture-loader.test.ts`: «предоставляет все ожидаемые пути и сущности» оставлен: при мутации «не пишется один файл» его роняют отзывы-тесты, но не файл шагов — это единственный юнит набора, проверяющий запись `steps`/`lessons`/`modules`/`campaigns`; без него такую порчу ловят только e2e (выше по пирамиде).
5. Разметка `open-school-bot-story.test.ts` (4 «удалить/переписать»), `update-dispatcher.test.ts:145` (рационале «очередь — `chat-queues.test.ts`» неверно: диспетчер подключает очередь строкой 46, `chat-queues.test.ts` её не видит; удалён по другой причине — те же строки роняют ещё три `it`, Mk), `open-school-communities.test.ts:103`, `telegram-guests.student-group.test.ts` — в разметке перепутаны владельцы; пересмотрено по коду и мутациям (таблицы выше).
6. Тесты `markdown-validator.test.ts` («(» и «)», «[» и «]», «{» и «}» по `it` на один символ набора) оставлены парами: символ набора `NEVER_FORMATTING` — своя строка кода.

**Дубли вне границ.**
- `tests/wish/wish-legacy-records.integration.test.ts`: «чтение: запись без updatedAt и version…» — Б-9 по разметке § 3 (фолбэк схемы `dmg-core`) — шаг A2.
- Дубль `tests/e2e/entry.e2e.test.ts:339,353,367` ↔ `src/ui/stale-buttons.test.ts` — шаги A.

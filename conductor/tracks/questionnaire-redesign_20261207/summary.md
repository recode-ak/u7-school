# Итог: `questionnaire-redesign_20261207` — анкета заново

> Трек выполнен 2026-12-07 в ветке `questionnaire-redesign` (слияние в `main` и выкатка — Нурболат). [Spec](./spec.md), [план](./plan.md), хвосты приёмки — [summary-tails.md](./summary-tails.md).

## Было → стало

| Что | Было | Стало |
|---|---|---|
| «Хочу» на курсе с анкетой | два сообщения с кнопками: экран желания и приглашение старого механизма | одно сообщение — экран «Анкета» в состоянии «Приглашение» (модуль UI `questionnaire` на `dmg-ui`) |
| Ответ на вопрос | домен `handleAction`/`getCurrent`, черновик `draftAnswers` в агрегате; выбор — через «✍️ Ответить» | одна команда `answer` с кодом вопроса; одиночный выбор — одно нажатие, множественный — отметки-строки и «След. ▶️», текст — сообщением; старые записи читаются без миграции |
| Повтор нажатия | `stale_answer` старого механизма | ответ на закрытый вопрос не пишется: код вопроса в команде и ревизия экрана |
| Напоминания простоя 3/6/9 ч | кнопки старого механизма, «Прервать» | уведомления со ссылкой на экран, без «Прервать» |
| Старый механизм UI | `legacy-ui/`, мост `bridge/`, `core/`, мост-контроллеры, `BotTransport` с сессиями `data/bot` | снят; все апдейты — `UpdateDispatcher`; старые кнопки — «Кнопка устарела.» и меню; `arch:check` не даёт вернуть путь (D-OS-14) |
| Пакеты | `dmg-core` `0.13.0`, `dmg-ui` `0.19.0` | `dmg-core` `0.14.0` (D-120, Ф2а), `dmg-ui` `0.21.0` (D-UI-152, D-UI-153 — порт выхода беседы снят) |
| Документы | руководства старого UI (`ui/bot-*`, `controller-to-dmg-ui.md`), заготовки перехода | `ui/ui-module.md` — соглашения UI-модуля без моста; этап 3 роадмапа закрыт |

## Финальный гейт (Ф7)

| Что | Базовая линия (Ф1) | Финал (`3b940f5`) |
|---|---|---|
| `CI=true bun test` | 6801 pass, 553 файла, 57,5 с | 6178 pass, 0 fail, 520 файлов, 328 снимков, 54 с |
| `bun run check` | зелёный | зелёный |
| `bun run graph` | 575 узлов, 956 рёбер, нарушений нет | 593 узла, 997 рёбер, нарушений нет |

Тестов на 623 меньше без потери поведения: снят старый механизм с мостом (≈700 тестов `legacy-ui`, `core`, `bridge`, `BotTransport`, e2e мостов — Ф4–Ф5), лишние тесты удалены по ревью (Ф2–Ф6), мёртвый markdown (−13, Ф7); новое поведение — домен `answer`, модуль UI `questionnaire`, диспетчер апдейтов, заглушка старых кнопок, правило D-OS-14. Каждое удаление — таблица «Удалённые тесты». Время `bun test` не выросло (54 с против 57,5 с).

## Чек-лист ручной проверки

Кейсы релиза и чек-лист выкатки — [release-check.md](../../release-check.md), «Порядок»: приглашение и «Я передумал», три вида вопроса, повтор нажатия, `/cancel` и `/start` посреди анкеты, напоминания простоя, Лайкерт, старые кнопки, апдейты групп и команды; выкатка — `bun run backup`, счёт `pending`-желаний, `data/bot/` по Р-8.

## Базовая линия (Ф1, 2026-12-07)

Код — `73451a0` (ветка `questionnaire-redesign` от `main` `c072b88`; после сверки менялись только документы трека).

| Что | Значение |
|---|---|
| `dmg-core` / `dmg-ui` | `0.13.0` / `0.19.0` |
| `bun run check` | зелёный, 67 с |
| `CI=true bun test` | 6801 pass, 0 fail, 553 файла, 311 снимков, 14835 `expect()`, 57,5 с |
| `bun run graph` | узлов — 575, рёбер — 956, внешних ссылок — 0; нарушений нет |

## Пилот ролей

| Фаза | Шаг | Роль, модель | Примечание |
|---|---|---|---|
| Ф1 | Сверка, базовая линия | оркестратор, Opus | без субагентов |
| Ф1 | бриф-спайк | `dmg-tech-lead`, Sonnet `high` | 292 тыс. токенов, 70 вызовов, 9 мин; принят без доработки: В2, В4, В5, В8 сняты чтением, 5 опытов, пробелы П-1…П-4 |
| Ф1 | спайк Э1–Э5 | `dmg-tech-lead`, Sonnet `high` | 372 тыс. токенов, 129 вызовов, 20 мин; 36 тестов опытов; все 8 вопросов сняты, правка пакета не нужна; новые пробелы П-5…П-7; найдено «Хочу» на карточке курса |
| Ф2 | бриф | `dmg-tech-lead`, Sonnet `high` | 258 тыс. токенов, 54 вызова, 9 мин; принят без доработки; расхождения со spec: `view()` занят базой, `visible` — в Ф3, две ошибки ответа |
| Ф2а | бриф | `dmg-tech-lead`, Sonnet `high` | 154 тыс. токенов, 36 вызовов, 5 мин; принят без доработки; параллельно red Ф2 |
| Ф2 | red | `dmg-test-designer`, Sonnet `high` | 197 тыс. токенов, 60 вызовов, 7 мин; без доработки; ссылки «Р-N» в тестах — правка на шаге API |
| Ф2 | домен | `dmg-domain-author`, Sonnet | 90 тыс. токенов, 17 вызовов, 3 мин; зелёный с первого раза |
| Ф2 | прикладной слой | `dmg-api-author`, Sonnet | 50 тыс. токенов, 11 вызовов, 7 мин; гейт зелёный с первого раза |
| Ф2 | данные | `dmg-data-keeper`, Sonnet | 52 тыс. токенов, 8 вызовов, 1 мин; миграция не нужна |
| Ф2 | ревью | `dmg-reviewer`, Opus `high` | 145 тыс. токенов, 30 вызовов, 4 мин; блокирующих нет; CODE-04 «Ф2/критерий» (признак ловит только «Р-N»), TST-08 — 23 дубля |
| Ф2 | правки ревью | `dmg-domain-author` + `dmg-api-author`, Sonnet | 37 + ≈60 тыс. токенов, параллельно; один круг |
| Ф2а | red `dmg-core` | `dmg-test-designer`, Opus | 145 тыс. токенов, 39 вызовов, 6 мин |
| Ф2а | код `dmg-core` | general-purpose, Opus | 121 тыс. токенов, 32 вызова, 5 мин |
| Ф2а | документы `dmg-core` | general-purpose, Sonnet | 91 тыс. токенов, 21 вызов, 2 мин |
| Ф2а | `documentarian` | Sonnet | 66 тыс. токенов, 9 вызовов, 1 мин; 7 мелких |
| Ф2а | ревью `dmg-core` | `dmg-reviewer`, Opus `high` | 129 тыс. токенов, 29 вызовов, 4 мин; блокер: шире тип `GraphRule.check` у читающих — решено «A»: тесты `dmg-ui` в его шаге, слом — в D-120 |
| Ф3 | бриф | `dmg-tech-lead`, Sonnet `high` | 345 тыс. токенов, 90 вызовов, 12 мин; принят без доработки; UI-37 в Ф3 не возникает — запись долга в Ф4; шкала Лайкерта колонкой; Ф3 правит `CONVERSATION_EXITS` моста |
| Ф3 | каркас (генератор, подключение) | flash (`dmg-ui-author`) | $0.06, 2 запуска; эскалация — `event` шаблонных уведомлений |
| Ф3 | red | `dmg-test-designer`, Sonnet `high` | 294 тыс. токенов, 94 вызова, 14 мин; 105 тестов; одна гонка в мире — правка flash $0.01 |
| Ф3 | экраны и уведомления | `dmg-ui-author`, Sonnet | 201 тыс. токенов, 50 вызовов, 8 мин; гейт зелёный с первого раза (кроме гонки red) |
| Ф3 | снимки | flash (`dmg-ui-author`) | $0.014; 17 снимков |
| Ф3 | ревью | `dmg-reviewer`, Opus `high` | 196 тыс. токенов, 48 вызовов, 6 мин; блокеров нет, 5 major — лишние тесты (≈20) |
| Ф3 | правки ревью | `dmg-ui-author`, Sonnet | 229 тыс. токенов, 14 вызовов, 6 мин; один круг; тестов 105 → 83 |
| Ф4 | бриф | `dmg-tech-lead`, Sonnet | 334 тыс. токенов, 74 вызова, 11 мин; принят с правками: H7-1 снят ответом Нурболата (C), `controllers/` целиком в Ф4, исключение grep для тестов Р-9 |
| Ф4 | red | `dmg-test-designer`, Sonnet | 261 тыс. токенов, 99 вызовов, 12 мин; 26 красных по существу; + правка трёх e2e после реализации (хелпер приглашения, «Назад» на итоге, удаление `/cancel` старой сессии) |
| Ф4 | домен и backend | `dmg-domain-author`, Sonnet | 66 тыс. токенов, 13 вызовов, 4 мин; зелёный с первого раза; параллельно UI |
| Ф4 | UI `courses` | `dmg-ui-author`, Sonnet | 75 тыс. токенов, 12 вызовов, 4 мин; UI-37 снят записью C-DEBT-75 |
| Ф4 | раннер и удаление | `migrator`, Sonnet | 48 тыс. токенов, 7 вызовов, 5 мин; удаление 28 файлов — вместо flash (удаление сцеплено с правками раннера) |
| Ф4 | данные | `dmg-data-keeper`, Sonnet | 69 тыс. токенов, 20 вызовов, 1 мин; миграция не нужна, бэкап до выкатки (откат на старый код не читает новые записи) |
| Ф4 | ревью | `dmg-reviewer`, Opus | 198 тыс. токенов, 47 вызовов, 4 мин; блокеров нет; 1 major (дубль e2e), 9 minor — один круг правок (test-designer + ui-author) |
| Ф5 | бриф | `dmg-tech-lead`, Sonnet `high` | 426 тыс. токенов, 119 вызовов, 19 мин; принят без доработки; долг закрывается в Ф5, сканер сужается, DEBT-UI-45 — в Ф7 |
| Ф5 | шаг 0, переименование мира | flash (`migrator`) | $0.02, 21 ход; 41 файл, тесты без изменений |
| Ф5 | red | `dmg-test-designer`, Sonnet `high` | 473 тыс. токенов, 165 вызовов, 25 мин; 66 красных + 4 модуля по существу; `UiChatPerson.last` забыт — добавил автор оболочки |
| Ф5 | оболочка | `dmg-ui-author`, Sonnet | 139 тыс. токенов, 29 вызовов, 4 мин; red зелёные с первого раза |
| Ф5 | удаление | flash (`migrator`) | $0.11, 73 хода, 8 мин; ≈100 файлов; `check` зелёный с первого раза; `markdown-validator` оставлен — оракул тестов `safeConvert` |
| Ф5 | данные | flash (`dmg-data-keeper`) | $0.09; `error` нет, миграция не нужна, бэкап до выкатки |
| Ф5 | аудит | `dmg-security-auditor`, Sonnet | 96 тыс. токенов, 29 вызовов, 2 мин; `error` нет, 4 `warn` (окно повтора — вопрос Нурболату, C) |
| Ф5 | ревью | `dmg-reviewer`, Opus `high` | 243 тыс. токенов, 62 вызова, 6 мин; блокеров нет, 3 major (лишние e2e) |
| Ф5 | правки ревью | `dmg-ui-author` + `dmg-test-designer`, Sonnet | 43 + 72 тыс. токенов, последовательно; один круг; тестов 6198 → 6165 |
| Ф6 | бриф | `dmg-tech-lead`, Sonnet | 77 тыс. токенов, 12 вызовов, 2 мин; принят с поправкой: ID D-OS-14 выдан сразу |
| Ф6 | red | `dmg-test-designer`, Sonnet | 42 тыс. токенов, 6 вызовов, 0.7 мин; 34 теста, падение на отсутствии модуля |
| Ф6 | реализация | `general-purpose`, Sonnet | 63 тыс. токенов, 6 вызовов, 2 мин; кругов 0; ручной красный прогон — код 1 |
| Ф6 | ревью | `dmg-reviewer`, Opus | 63 тыс. токенов, 12 вызовов, 2.5 мин; `error` нет, 4 warn |
| Ф6 | правки ревью | `general-purpose`, Sonnet | 52 тыс. токенов, 4 вызова, 1.5 мин; один круг; тесты сканера 34 → 26, `check` 6191 |
| Ф7 | бриф | оркестратор, Opus | без `dmg-tech-lead` (режим «По образцу») — [slices/f7-docs-summary.md](./slices/f7-docs-summary.md) |
| Ф7 | `dmg-ui` 0.21.0 — снятие порта `exits` | `dmg-ui-author`, Sonnet | 78 тыс. токенов, 23 вызова, 2,3 мин; гейт пакета зелёный с первого раза (7773); сверх брифа — мёртвые `release()`, константы версий |
| Ф7 | `markdown.ts` — только живое | flash (`migrator`) | $0.06, 2 запуска (30 ходов); второй — «Сомнение» отчёта принято (мёртвые экспорты валидатора) |
| Ф7 | документы, хвосты, итог | оркестратор, Opus | `documentarian` не звался: документы `dmg-core` в Ф7 не менялись, `docs --check` обоих репо зелёный |

## Удалённые тесты (TST-08)

| Фаза | Тест | Что защищал → где покрыто |
|---|---|---|
| Ф2 | `questionnaire.state.test.ts` — «даты и фолбэки» (2 теста, 3 прогона) | фолбэки `updatedAt → createdAt`, `version → 0` и числа дат (`warnedAt`, `continueInvitedAt`, `completedAt`) — поля `BaseEntityFields`/`F.timestamp` фреймворка (TST-09); через разбор записи — `questionnaire.json-repo.test.ts` («нет updatedAt и version…»), даты простоя — `questionnaire.ar.idle.test.ts` |
| Ф2 | `answer.uc.test.ts` — Лайкерт и баллы, `draftAnswers` не меняется, `NOT_IN_PROGRESS` ×3 из 4 статусов, код не из пула, массив на одиночном | правила агрегата — `questionnaire.ar.answer.test.ts`, `questionnaire.ar.likert.test.ts`; у UC — по одному коду на ошибку |
| Ф2 | `get-respondent-view.uc.test.ts` — нет `answers`/`ownerInfo`, `completed`, шкала Лайкерта | `questionnaire.ar.view.test.ts` (`toStrictEqual` по состояниям) |
| Ф2 | `questionnaire.json-repo.test.ts` — `answer` на likert-записи с черновиком | соседний «`answer` поверх записи с черновиком» и «файл с записями обоих видов» |
| Ф2 | `questionnaire.ar.view.test.ts` — запрещённые поля ×4 статуса; «`view()` базы — состояние» | `toStrictEqual` в тестах по состояниям и тесты с непустыми `answers`/`draftAnswers`; `view()` — фреймворк (TST-09), потребители — `get-questionnaire.uc`, e2e |
| Ф2 | `questionnaire.ar.likert.test.ts` — вне шкалы `0`, `3.5`, `да`, пусто; массив; ответ раньше первого | одна строка `6` осталась; общая таблица `INVALID_ANSWER`/`QUESTION_NOT_CURRENT` в `.ar.answer.` |
| Ф2 | `questionnaire.ar.answer.test.ts` — «ветка по пулу», «отклонённый ответ черновик не трогает» | `questionnaire-engine.test.ts` (`jumpQuestions`) и скачок M в `.ar.view.`; снимок «ничего не меняет» в таблице `INVALID_ANSWER` |
| Ф4 | `questionnaire.ar.answers.test.ts` (весь, 21) | `handleAction`: выбор, текст, завершение, повреждённая запись → `questionnaire.ar.answer.test.ts`; `CHOICE_EXPECTED` → `INVALID_ANSWER` там же; черновик и устаревший ответ — отменённое поведение |
| Ф4 | `questionnaire.ar.test.ts` — `screen` (3); `.ar.idle.` — `handleAction` и «после возобновления»; `.ar.likert.` — «завершение», «вопросы по шкале»; `.ar.answer.` — `draftAnswers` (3); `.ar.view.` — черновик (2) | состояния экрана → `.ar.view.test.ts`; сброс флагов простоя → блок «принятым answer» и `start`; баллы и веса Лайкерта → блок `answer` в `.ar.likert.`, шкала → `.ar.view.`; черновик → Р-9 в `questionnaire.state.test.ts` и `questionnaire.json-repo.test.ts` |
| Ф4 | `questionnaire-screen.test.ts`; backend `handle-action.uc.test.ts` (3), `get-current.uc.test.ts` (2) | удалены с кодом; UC — `answer.uc.test.ts`, `get-respondent-view.uc.test.ts`; сквозной smoke — `backend/questionnaire/src/questionnaire.module.test.ts` на `Answer`/`GetRespondentView` |
| Ф4 | `runners/u7-bot/src/controllers/questionnaire/stories/*.test.ts` (67) | старые сторис удалены; заполнение, отказы UC, уведомления, Лайкерт-приглашение → `questionnaire.scode.test.ts`, `*.ncode.test.ts`, `open-school-bot-questionnaire.test.ts`; экран ошибки старой сторис — `legacy-ui/bot/bot-ui-story.test.ts` до снятия старого механизма |
| Ф4 | e2e `questionnaire-ux` (21), `questionnaire-events` (8) | вход и путь — e2e `wish-questionnaire` (беседа) и мир `open-school-bot-questionnaire`; события → сообщения — `*.ncode.test.ts`; простой 3/6/9 ч — `sweep-abandoned-questionnaires.job.test.ts`, `.ar.idle.`, `tests/helpers/test-app.test.ts` |
| Ф4 | e2e `entry-bridge`: «`/start` при живой анкете» (4), «при живой анкете — старый» (3), «прерывание анкеты → меню», «`/cancel` анкеты без ответа-экрана» | живая старая анкета отменена; `/start` посреди анкеты — e2e `wish-questionnaire`; команды при брошенной сессии анкеты — `update-routes.test.ts` («беседе при любом диалоге»), «сессия %s: /help, /cancel, /link» в `entry-bridge` |
| Ф4 | e2e `courses-bridge`: выходы в старый механизм (2), «якорь hold при анкете» (2) | «Хочу» → «Приглашение», продолжение — e2e `wish-questionnaire`; старая сессия анкеты без контроллера — `update-routes.test.ts` |
| Ф4 | e2e `ui-errors` P8-33/34/35 | отказ UC через старые маршруты — `legacy-ui/bot/bot-ui-story.test.ts` (`validation`, `internal`, `conflict`) |
| Ф4 | `legacy-exits.test.ts` — «желание → questionnaire», «данные не по схеме»; `update-routes.test.ts` — диалоги анкеты | приёмник выхода удалён (`LEGACY_EXIT_CODES` пуст); чужой выход старых снимков — «чужой экран или неизвестный выход»; команды — «беседе при любом диалоге» |
| Ф4 | ревью: e2e `wish-questionnaire` «старая кнопка прошлого вопроса», `json-repo.test.ts` — первый тест Р-9 | повтор нажатия — `open-school-bot-questionnaire.test.ts` («повтор нажатия на прошлый вопрос не пишет второй ответ»); чтение старой записи — слито со вторым тестом Р-9 (чтение → `answer` → файл без ключей) |
| Ф5 | `src/legacy-ui/**` (146), `src/core/**` (56), `create-ui-app.test.ts` (11) | старый механизм, `U7BotUiApp`, `/help`/`/cancel` и коды `app:*`, сборка контроллеров → механизма нет; команды — e2e `entry` на `BotWorld` и `conversation-help` пакета; `VisitorId` — читателя нет |
| Ф5 | `src/bridge/**` (≈300, кроме переехавших `chat-queues` и кейсов `chat`/`isPrivate` → `update-keys.test.ts`) | «чей апдейт», передачи, якорь `hold`, таблицы «старый код → экран», выходы в старый механизм → отменено Р-4: любой старый код — заглушка (`stale-buttons.e2e`, представитель на контроллер, включая подтверждающие коды); порядок чата, группы, dev — `update-dispatcher.test.ts`; роли групп — `community-groups.e2e`, `open-school-bot-community.test.ts` |
| Ф5 | `infra/bot-transport{,-persist}.test.ts` (113), `json-bot-session-repo`, `json-file-repo`, `short-id` (46), `tests/helpers/screen.test.ts` (4) | сессии, штампы, shortId, рендер `DialogResponse`, хранилище `data/bot` → формат не читается (Р-8); очередь чата — `chat-queues.test.ts` |
| Ф5 | e2e `ui-errors` (4), `update-replay` (3) | экран ошибки старого механизма → `observer` `dmg-ui`; повтор апдейта → `SeenIds` беседы (`entry`: повтор `update_id`); «UC не исполнен повторно после падения» — пункт аудитора |
| Ф5 | e2e `learning-bridge` (13), `mentor-bridge` (10), `streams-bridge` (37); из `courses`, `peer-review-write`, `entry`, `stream-lifecycle`, `streams-create`, `streams-enroll`, `streams-inactivity` — тесты старых кодов и сессий (≈30) | старые коды → заглушка; `/link` хаба — `study-hub`; тумблеры каталога — `streams-catalog`; запись и слово — `streams-enroll`; права на студента — `mentoring` через каталог; «текст при старой сессии» и `/cancel` без экрана — `entry`; `want` модуля — `module-wish.scode.test` |
| Ф5 | `open-school-bot-story.test.ts` — `enter` (2); `telegram-guests.community.test.ts` — «личный чат при заданной группе»; `ui-code-scanner.test.ts` — «прежний UI раннера» | `enter` снят; повтор — `entry`, `stale-buttons.e2e`; дубль `telegram-guests.test.ts` (T-DEBT-19); запрет пути `legacy-ui` — правило Ф6 |
| Ф5 | ревью: `community-groups.e2e` (6), `dev-persona.e2e` (8), `streams-catalog.e2e` — тумблеры, `update-dispatcher.test.ts` (2), `stale-buttons.test.ts` (5 кодов), `log-level-command.test.ts` — «список админов пуст», `stale-buttons.e2e` (11 кодов, «живая кнопка без `:`»), `entry.e2e` — `/help`, `/cancel` нового человека | роли групп — `open-school-bot-community.test.ts`, `telegram-guests.{community,student-group}.test.ts`; права `/log_level` и очередь чатов — `log-level-command.test.ts`, `update-dispatcher.test.ts`; тумблеры — `stream-catalog.scode.test.ts`; класс «код с `:`» — оставшиеся представители; регистрация гостя — `telegram-guests.test.ts` |
| Ф7 | `dmg-ui`: `conversation-exit.test.ts` (10), сценарии порта в `conversation-outcomes` (5), `conversations` (2), `conversation-help` (1), `conversation-links` (1), `acceptance/channels-story` (1) | порт выхода беседы снят (D-UI-153); выход без приёмника — `conversation-outcomes.test.ts` (цель исхода), `conversation-path.test.ts`, тесты `ExitTargets`; «нет живого экрана» — тесты «до первого входа» |
| Ф7 | `markdown.test.ts` — `md`, `mdRaw`, `mdConcat`, `mdJoin`, `escapeMarkdown` (11); `markdown-validator.test.ts` — `assertMarkdownV2Safe` (2) | экспорты без читателей после снятия старого UI; `safeConvert` и `validateMarkdownV2` проверены оставшимися 50 тестами |

## Решения оркестратора (очевидные)

| Вопрос | Выбрано | Почему | Переиграть |
|---|---|---|---|
| Н-2: множественный выбор (спайк Ф1) | отметки-строки + «След.», без мастера | k + 1 нажатий, как прежде; нет дефекта П-7; пакет не правится | дёшево — мастер + `questionCode` в параметрах экрана |
| Н-3: исходы и `completionText` (спайк Ф1) | один экран «Анкета» с состояниями (А2) | единственный вариант без устаревших экранов под «Назад» и без правки пакета | средне — экраны Ф3 |

## Хвосты для Ф7

Разобраны — [summary-tails.md](./summary-tails.md).

## Решения без ответа

Нет: на все вопросы Ф7 Нурболат ответил — T-DEBT-15 → кандидат «Аудит тестов» (`q_5cf7wg0en0` — A), push `dmg-ui` `v0.21.0` (`q_cgh6bm0f9y` — A, слово в терминале).

## Открытые вопросы

Нет. Р-12 закрыт: `q_f75g5p9lcv` — A, отступление D-111 обобщается на правила графа в пакетах (Ф2а).

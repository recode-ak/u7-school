# Итог: `questionnaire-redesign_20261207` — анкета заново

> Заполняется по ходу трека; итог — Ф7. [Spec](./spec.md), [план](./plan.md).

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

## Решения оркестратора (очевидные)

| Вопрос | Выбрано | Почему | Переиграть |
|---|---|---|---|
| Н-2: множественный выбор (спайк Ф1) | отметки-строки + «След.», без мастера | k + 1 нажатий, как прежде; нет дефекта П-7; пакет не правится | дёшево — мастер + `questionCode` в параметрах экрана |
| Н-3: исходы и `completionText` (спайк Ф1) | один экран «Анкета» с состояниями (А2) | единственный вариант без устаревших экранов под «Назад» и без правки пакета | средне — экраны Ф3 |

## Хвосты для Ф7 (копятся по ходу)

| Пункт | Откуда | Куда |
|---|---|---|
| Лайкерт на экране «Анкета» видит тексты про желание и курс («🎓 К курсу», подтверждения, заметки исходов) | ревью Ф3 | вход трека потребителей Лайкерта (тексты по `kind` или из пула) |
| П-2, П-5, П-6, П-7; DISC-UI-15 — восьмая копия `foreign`; формулировка UI-38 в `docs/reference/rules.md`; DISC-UI-33 — второй тест «`hint` повторяет `label`/`description`» (кандидат в правило графа) | спайк Ф1, бриф и ревью Ф3 | `discussion.md` `dmg-ui` |
| Автокнопка «Назад» на итоге анкеты рядом с «🎓 К курсу» (исход `back`), когда вход с карточки курса | Ф4, e2e | `discussion.md` `dmg-ui` (скрывать «Назад» на итоговом состоянии с исходом `back`) |
| Старые кнопки `questionnaire:fill:*`/`invite:*` и текст при сессии `questionnaire/*` → «Неизвестная команда» / подсказка ввода; `/cancel` без живого экрана беседы — без ответа | Ф4, `dmg-data-keeper`, migrator | вход брифа Ф5 (заглушка Р-4, тест на старые коды анкеты) |
| Старый снимок `courseWish` с действием `questionnaire` без `questionnaireId` — защита только доступностью (бросок в `done` недостижим), сквозного теста нет | Ф4, `dmg-data-keeper` | вход брифа Ф5 (аудитор) |
| Чтение полных записей анкет экраном желания ради id | приёмка брифа Ф4 | пункт `dmg-security-auditor` Ф5 |
| Р-8 (`q_2ok5zp0cj5` — A): после подтверждения выкатки Ф5 — `bun run backup:adhoc "bot-sessions" data/bot`, затем удалить `data/bot/sessions.json`, `short-ids.json` (вопрос Нурболату перед действием); до того файлы не трогать — откат на код до Ф5 их читает | Ф5, ответ Нурболата | Ф7: `docs/backup.md`, чек-лист выкатки |
| Выкатка: `bun run backup` до выкатки обязателен — откат на код до Ф4 не читает переписанные записи `data/questionnaires`; перед выкаткой — счёт `pending`-желаний без `in_progress`-анкеты (с разрешения) | Ф4, `dmg-data-keeper` | Ф7, `release-check.md` и чек-лист выкатки |
| Руководства `conductor/architecture/ui/{bot-ui-story,bot-test,bot-controller,bot-architecture}.md` ссылаются на удалённые `controllers/` как на образец | бриф Ф4 | Ф5/Ф7 — со старым механизмом |
| Комментарии мёртвого пути: `bridge/legacy-exits.ts:5-9` (передача в старое и разбор данных выхода при пустой карте), `tests/helpers/waiting-input.story.ts:23`, `test-bot-transport.ts:230` («живая анкета», `questionnaire:start`) | ревью Ф4 | Ф5 — удаляются с мостом |
| `shared/markdown.ts` с мёртвыми `md`, `mdRaw`, `MdText`; `markdown-validator.ts` — только оракул тестов `safeConvert` (читатель — `scripts/distribute-lesson.ts`) | бриф и удаление Ф5 | Ф7: сузить до `safeConvert` и перенести к потребителю или долг |
| Два мира тестов бота — `UiChatWorld` (без grammy) и `BotWorld` (grammy) — дублируют сборку; теги миров `*-bridge` в `peer-review-notifications`, `wish-notifications` | бриф и удаление Ф5 | Ф7: слить или T-DEBT; теги — мелкая правка |
| Действие `want` экрана желания модуля (`module-wish.screen.ts`) без живой двери в чате: экран достижим только из приглашения, где `want` недоступно | red Ф5 | Ф7: решить — убрать действие или дать дверь |
| DEBT-UI-18 `dmg-ui` (повтор команды после падения до записи снимка беседы): Нурболат — C, оставить до первого замеченного дубля (`q_w5x7pic8mu`); `FileReplayStore` в `main.ts` при случайном `requestId` беседы ничего не отсеивает | аудит Ф5 | Ф7: в `debt.md` `dmg-ui` триггер DEBT-UI-18 — только «первый замеченный дубль» (часть «подключение мессенджера» сработала), заметка про `FileReplayStore`; выпуск 0.21.0 |
| Карточка курса не перечитывается по `WishEvents.abandoned`/`confirmed`: после «Я передумал» или итога анкеты возможна устаревшая «Моё желание», пока не пришла реакция (безвредно, экран желания перечитывает сам); текст `pending` «Продолжи её…» при скрытой кнопке в том же окне | ревью Ф4, «Сомнение» | Ф7 — решить: `refresh` карточки по событиям желания (одна строка Def) или принять |

## Решения без ответа

Пока нет.

## Открытые вопросы

Нет. Р-12 закрыт: `q_f75g5p9lcv` — A, отступление D-111 обобщается на правила графа в пакетах (Ф2а).

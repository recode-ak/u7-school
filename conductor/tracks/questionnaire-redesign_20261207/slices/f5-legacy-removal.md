# Бриф среза: questionnaire / Ф5 «Снятие старого механизма» (ФР-5, Р-1, Р-4, Р-8; H8)

> Черновик — `dmg-tech-lead` (Sonnet, 2026-12-07); приёмка — оркестратор (Opus). Режим фазы — «Стандарт» (граница доверия: маршрутизация всех апдейтов). Рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire`, ветка `questionnaire-redesign`, база — `293becb` (конец Ф4). Пакеты — `dmg-core` v0.14.0, `dmg-ui` v0.20.0. [Spec](../spec.md), [план](../plan.md), [бриф Ф4](./f4-entry-switch.md). База тестов — 6832 pass; граф — 593 узла, 997 рёбер (конец Ф4). Новые серийные ID — только вместе с записью в реестре (DOC-07): в документах до записи — `C-DEBT-новый`.

## Расхождения spec и плана с кодом

1. **`BotTransport` — не «в части старого UI», а целиком старый UI.** Все 1043 строки (`infra/bot-transport.ts`) — сессии, штампы, сжатие uuid, рендер `DialogResponse`, проактив `notify/invite`, `execute`, `kickFromGroup` (`:588`, потребителей нет вне самого файла и его тестов). `handleChatMember`/`handleMyChatMember` (`:373-455`) зовут `uiApp.handleMessengerEvent`; ни один контроллер его не реализует (`legacy-ui/bot/bot-controller.ts:129` — необязательный хук, переопределений нет) — это пустой ход. Удаляется файл целиком вместе с тем, что жило ради него: `json-bot-session-repo`, `json-file-repo` (единственный читатель — репозиторий сессий), `short-id`, `shared/{app-codes,markdown-validator,serialize-error}.ts`, `infra/legacy-bot-routes{,.types}.ts`.
2. **`shared/markdown.ts` остаётся.** `scripts/distribute-lesson.ts:64` импортирует `safeConvert` оттуда — это живой потребитель вне старого UI. `md`, `mdRaw`, `MdText` без читателей, но в Ф5 файл не сужается (хвост Ф7: оставить одну `safeConvert`). Удаляется только `markdown-validator.ts` (читатель — один транспорт).
3. **`scripts/ui-code-scanner*` — не только «старый UI».** Сканер держит ещё D-OS-7: канал `runners/<r>/src/ui/` не выходит относительным путём за свой каталог (`ui-code-scanner.ts:94-122`) и текстовые запреты `MdText`, `init(resolve)`, `!:`, `AsyncLocalStorage` для фронта и канала (`:40-62`); экспорт `TEST_FILE` читает `scripts/mentor-role-scanner.ts:9`. Удалить сканер целиком = потерять защиту, которой Ф6 не заменяет (Ф6 — один запрет путей снятого UI). Решение 9: Ф5 снимает только ветку `LEGACY_UI_DIR` (`:35`, `:104-106`) и тест на неё.
4. **Долг шире плана и закрывается в Ф5, а не в Ф7.** `arch:check` (ARC-12) красный на устаревшем «Месте» (glob не находит файлов) и на «погашенном» долге (признака нет в Месте): после `git rm` без правки реестров гейт Ф5 не пройдёт. Запись удаляется (`conductor/debt/README.md` §1: закрытая запись удаляется, след — коммит `закрыть <ID>`). К списку плана добавляются **C-DEBT-57** (`VisitorId` — единственный читатель `core/dispatch-uc.ts`, решение 10), правка «Мест» **C-DEBT-62** (`legacy-ui/**`, `bot-transport{,.test}.ts`) и **T-DEBT-15** (в «Файлах» `bot-transport.test.ts`); подробно — раздел «Документы».
5. **ФР-5: «точки входа графа (`open-school-bot{,.graph}.ts`)» — в этих файлах моста нет.** `OPEN_SCHOOL_BOT_ENTRY_POINTS` (`ui/open-school-bot.const.ts:24-30`) — настоящие входы `/start`, ссылок и меню; `open-school-bot.graph.ts` моста не касается (проверено чтением). Из них удаляются только `OpenSchoolBot.enter` (`ui/open-school-bot.ts:241`), `open` (`:262`), поле `exits` (`ui/open-school-bot.types.ts:37`, `open-school-bot.ts:122`). Граф после Ф5 — прежние 593/997.
6. **Grep-критерий плана реалистичен с поправками.** `grep -rnE "legacy-ui|LEGACY_EXIT_CODES|U7BotUiApp|U7BotController|dialogOf|BotRequestContext|UiEventContext" runners scripts tests` (каталога `tests/` в корне нет — работает `runners/u7-bot/tests`) сейчас даёт, кроме удаляемого, ещё: `runners/u7-bot/README.md` (переписать), `scripts/ui-code-scanner{,.test}.ts` (решение 9), `scripts/ui-app-test-scanner.test.ts:66` (путь-пример `…/legacy-ui/bot/ui-app.test.ts` → нейтральный `…/ui/ui-app.test.ts`), 14 e2e и `data-capsule.test.ts` (шаг «мир тестов»). Критерий расширен — «Критерии приёмки» п. 2.
7. **Мир `BridgeWorld` — не только `*-bridge.e2e`.** Его используют 24 файла `tests/e2e`, `data-capsule.test.ts`, `snapshot-draft-compat.test.ts` (вместе — 26 файлов тестов). Это боевая сборка на grammy с `MemoryBotApi`: перезапуск, файловые хранилища, dev-подмена, группы. Он остаётся, но без моста и без слова `bridge` в имени (Ф6 запрещает путь `bridge`): `BotWorld`, `tests/helpers/bot-world.ts` (решение 8).
8. **Тип `U7BotActor` нужен тестам вне старого UI**: `tests/helpers/test-app.ts:11`, `tests/e2e/student-dmg.e2e.test.ts:10`, `tests/mentor/mentor.integration.test.ts:8`, `tests/wish/wish-legacy-records.integration.test.ts:8`. Тип переезжает в `tests/helpers/test-app.ts` как `TestActor = UserCaller<ReadonlyAr<UserAr>>`.
9. **`docs/ux.md:51` («кнопка прошлого сообщения ведёт к ближайшему эквиваленту, а не к «устарело») противоречит Р-4.** Решение Нурболата (Р-4) выше принципа: правка принципа — Ф7 («Документы»); в «Сохраняемом поведении» это — отменяемое поведение.
10. **Фикстуры мира пишут файлы старого механизма**: `tests/worlds/materializer.ts:139,212-219` создаёт `bot/sessions.json`, `bot/short-ids.json`, поля `botSessions`, `shortIds` в `WorldState` (`tests/worlds/{types.ts:71-72,builder.ts:472-473}`). После снятия они пишутся впустую — убрать (решение 12).
11. **C-DEBT-58 «Критерий снятия» включает «в пакете закрыт DEBT-UI-45»** — зависимость от выпуска пакета; решение 11 разводит это с Ф5.

## Границы

Пишется:
- Раннер `runners/u7-bot`: `src/` (кроме `ui/` — только перечисленное ниже и новые файлы оболочки), `scripts/dev-persona{,.test}.ts`, `tests/` (миры, e2e, капсула, фикстуры капсулы), `README.md`.
- Оболочка `src/ui/`: новые `update-dispatcher.ts`, `update-keys.ts`, `chat-queues.ts` (переезд из `bridge/`), `stale-buttons.ts` (+ типы и тесты); правки `open-school-bot.ts`, `.types.ts`, `.const.ts`.
- `scripts/`: `ui-code-scanner{,.test}.ts` (сужение), `ui-app-test-scanner.test.ts` (строка), `ui-file-names.test.ts` (убрать `bridge`), `test-preload.ts` (убрать `VisitorId`).
- Корень: `biome.json` (строки 441-443), `README.md:39`.
- Документы и реестры (пишет оркестратор): раздел «Документы».

Не трогать:
- `data/**` (включая `data/bot`, `data/conversations`, `data/links`); `tests/fixtures/data-capsule/db/**` и `telegram.json` (капсула неизменна — её README).
- Домен, backend, фронт модулей, описание UI (`platform/**`, `backend/**`, `frontend/**`); `runners/assembly/**` (потребителей снятого кода нет — проверено grep); меню `home`; экран и модуль `questionnaire`.
- Пакеты `dmg-core`, `dmg-ui` (решение 11: правка пакета — не в Ф5).
- Новых `dependsOn` и npm-зависимостей нет (из `runners/u7-bot/package.json` ничего не убирается: `grammy`, `markdown-to-telegram` и пакеты фронта нужны оболочке и скриптам).

## Решения брифа

1. **Состав удаления** — таблица «Было → станет». Каждая строка проверена: после Ф4 читателей вне удаляемого набора нет (`git grep` по `runners scripts platform backend frontend` на конец Ф4); исключения — перечислены в расхождениях 2, 3, 8.
2. **Приём апдейтов — `UpdateDispatcher` в `src/ui/update-dispatcher.ts`.** Один корневой middleware grammy: `bot.use((ctx) => dispatcher.receive(ctx.update))` + `bot.catch` (лог `error`, как `legacy-bot-routes.ts:58`). Единственная точка установки — `UpdateDispatcher.install(bot, spec)`; её зовут `main.ts` и `BotWorld` (сборка боевая и тестовая не расходятся). Порядок внутри слота очереди чата:
   1. ключ очереди — `UpdateKeys.chat(update, community, studentChat)` (чат сообщения/нажатия; нажатие без сообщения — отправитель; апдейт участников своей группы — `chat.id` группы; прочие группы — без очереди). `ChatQueues` переезжает без изменения поведения: порядок обработки по чату сохраняется и при вебхуке (запросы приходят параллельно), а регистрация гостя идёт раньше собственной очереди беседы;
   2. dev (только `devPanel`): личный апдейт от dev-чата — команда панели (`/persona`, `/clock`) → ответ в реальный чат и **апдейт дальше не идёт**; иначе `seen = devPanel.substitute(update)` (автор и чат — текущая персона). Групповые апдейты — без подмены (как `bot-dispatcher.test.ts:375-427`);
   3. `/log_level` — по `seen` (решение 5);
   4. `OpenSchoolBot.receive(seen)` — заглушка старых кнопок, регистрация гостя (`TelegramGuests`), приём (`TelegramUpdates`); не бросает.
   `/start` (с любыми аргументами и `@бот`), команды точек входа, `/help`, `/cancel`, `/back`, `/link`, текст, вложения, события групп сообщества и студентов, заявки, `my_chat_member` — всё идёт беседе или сообществу `dmg-ui` без правил «чей апдейт»: разбор команд — `TelegramSignals` пакета (`telegram-signals.ts:143-190`). Прочие группы: `TelegramGuests` их не регистрирует, `communities.receive` игнорирует — `open-school-bot-community.test.ts` «чужая группа». `UpdateRoutes.owner`, `Handoffs`, `ChatWrites`, якорь `hold` не переезжают.
3. **Место и зависимости.** Код оболочки — в `src/ui/` (NM-01, CODE-02 включён). Канал `ui/` не импортирует `../infra` и `../context` (D-OS-7, `UiCodeScanner`), поэтому `LogLevelCommand` и панель dev приходят в диспетчер портами через конструктор (`UpdateDispatcherSpec`: `bot: Pick<OpenSchoolBot,'receive'>`, `communityChat`, `studentChat`, `reply(chat, text)`, `logger`, `dev?`, `admin?`); сборка — в `main.ts` и `BotWorld`. Вариант Б — `src/infra/` (прецедент: `LogLevelCommand`, `BotCommandMenu`, `TelegramWebhook`): не рекомендуется — каталог исключён из CODE-02 (C-DEBT-60), новый код попал бы под исключение.
4. **Заглушка старых кнопок (Р-4) — в `OpenSchoolBot.receive`, класс `StaleButtons` (`ui/stale-buttons.ts`).** Правило «старая кнопка» — то же, что знает мост: `callback_query.data` — строка с `:` (`bridge/update-routes.ts:46`); ссылки беседы — `[a-z0-9]` без `:` (`ref-table.ts`, `REF_PATTERN` пакета), поэтому ложных срабатываний нет. Условия: нажатие в личном чате, `chat.type === 'private'`, `from.id === chat.id`, `chat.id > 0`; иначе апдейт идёт как есть (пакет отвергнет: `TelegramSignals.press`). Действие: (а) `answerCallbackQuery` с текстом «Кнопка устарела.» — ровно один раз; (б) апдейт заменяется входом `/start`: `{ update_id, message: { chat, from, text: '/start', entities: [{ type: 'bot_command', offset: 0, length: 6 }] } }` (`chat`, `from` — из нажатия; схема пакета `telegram-update-schema.ts` другого не требует) и идёт дальше обычным путём: `guests.register`, `telegram.receive` → беседа открывает меню `home`. Ничего из данных кнопки не читается, не пишется в лог и не исполняется (ERR-07; старые коды несут uuid). Повтор апдейта (вебхук) — тот же `update_id`: беседа отсеивает повтор по `SeenIds`, второй `answerCallbackQuery` — отказ порта без броска. Отдельная константа текста в `open-school-bot.const.ts` — прежний `STALE_BUTTON` (`:55`, «Наберите /start…») остаётся для кнопок самой беседы: меню после него не открывается. Вариант Б — опция пакета «на неизвестную ссылку — вход `start`»: правка контракта `dmg-ui`, меняла бы и устаревшие кнопки беседы; не рекомендуется. `OpenSchoolBot.enter/open` для заглушки не нужны.
5. **H8 — подмена персоны до `/log_level`.** `/log_level` разбирается диспетчером по `seen` (после подмены), а не grammy-командой до моста: `LogLevelCommand.install(bot)` (`infra/log-level-command.ts:17`) → метод приёма апдейта с автором из `seen`; ответ — в чат исходного апдейта (реальный dev-чат), порт `reply`. Инварианты `log-level-command.test.ts` сохраняются (админ по `adminTelegramIds`, личный чат, не админ — тишина и апдейт дальше не идёт, `@бот`, регистр уровня, простой текст без `parse_mode`, лог без telegramId и текста, сбой отправки — имя ошибки). Новое: на стенде dev автор — персона; персона вне `adminTelegramIds` — тишина. Альтернатива (оставить grammy-команду, подставлять автора функцией панели) — допустима, если порядок «подмена → `/log_level`» тот же и `/persona` по-прежнему ждёт предыдущий апдейт чата (`transition-bridge-story.test.ts:151`).
6. **`/help`, `/cancel`, текст при старой сессии.** Всё идёт беседе. Старая сессия `data/bot` не читается; человек без снимка беседы получает меню (текст → `screens.home`, `conversation.ts:332-335`), `/help` — общую справку беседы, `/cancel` без живого экрана — тишина (`conversation-input.ts:242-246`, `screens.show` без экрана ничего не пишет). Хвост Ф4 («`/cancel` без живого экрана — без ответа») закрывается характеризационным тестом, не кодом: новый гость получает то же; поведение пакета.
7. **Панель dev (`scripts/dev-persona.ts`).** `DevPersonaPanel`: убрать `wrapApi`, `installCommandInterceptor`, `DevPersonaSwitch.applyFrom`, `wrapApi` (читатели — только транспорт и старый мир); добавить `command(update): string | null` — ответ команды `/persona` или `/clock` для личного апдейта от dev-чата, иначе `null` (сборка `handlers` та же). `substitute`, `wrapBotApi`, `listText` остаются. Типы `LegacyCommandInterceptor` уходят с `legacy-bot-routes.types.ts`.
8. **Мир тестов.** `tests/helpers/bridge-world.ts` → `bot-world.ts`: `BotWorld`, `BotPerson` (шаг 0 — переименование, шаг 2 — правка: нет `TransitionBridge`, `createUiApp`, `BotTransport`, `JsonBotSessionRepo`, `dialogOf`, `plantLegacyScreen`, `saveSession`, `BotSession`/`DialogState`; сборка — `UpdateDispatcher.install`). Остаются `send/receive/restart/cleanup/person/lastAnswer/api/logger/dbDir/conversations`, `BotPerson.say/press/tap/tapInGroup/pressHeld/lines/last`, `buttonData`. Переименование в 24 e2e, капсуле и `helpers/{data-capsule,forwarded-stream-topics}.ts` — механическое (шаг 0, flash). Второй мир `UiChatWorld` (без grammy) не сливается с `BotWorld`: объединение — хвост Ф7 (кандидат T-DEBT).
9. **Сканер.** `ui-code-scanner.ts` — убрать `LEGACY_UI_DIR`, ветку «прежний UI» и слова про `legacy-ui` в шапке; изоляция канала и текстовые запреты остаются; в `ui-code-scanner.test.ts` удалить тест «прежний UI раннера» (`:32-56`), в примерах путей заменить `legacy-ui`, `core/u7-bot-ui-story`, `controllers/y` на нейтральные (`infra/x`). Ф6 добавляет запрет путей снятого UI поверх.
10. **`VisitorId` (C-DEBT-57).** Единственный читатель `VisitorId.installed()` — `core/dispatch-uc.ts:51`; в новом пути личности человека в `trace` нет. Удаляются `core/visitor-id{,.test}.ts`, `VisitorId.install` в `main.ts:76`, `scripts/test-preload.ts:10,16`, `tests/fixtures/data-capsule/generate.ts:12,45` (генератор удаляется целиком — решение 14). Запись C-DEBT-57 закрывается в том же коммите.
11. **DEBT-UI-45 (порт `ConversationsSpec.exits`) — рекомендация: не в Ф5, одним выпуском пакета в Ф7.**
    - Второго потребителя нет: в `dmg-ui` порт читают только `chat-ui` (`conversations.ts`, `conversation.ts:162`, `conversation-outcomes.ts:242-249`, `exit-handoff.ts`) и собственные тесты и `acceptance/support/acceptance-world.ts:94,170,189`; других репо с `dmg-ui` в `~/dev` нет (`grep recode-ak/dmg-ui` по `package.json`).
    - Что делает правка (по `platform-edit.md`): удалить `exit-handoff.ts`, `ConversationExits`, `ConversationExit`, `exits` из `ConversationsSpec`/`ConversationSpec` (`conversation.types.ts:434-446,515,549`) и экспорт в `index.ts`; ветка `exited` беседы — только по цели исхода (`conversation-outcomes.ts:245`); тесты `conversation-exit.test.ts` и строки в `conversation-{outcomes,help,links,path}.test.ts`, `conversations.test.ts`, `acceptance/**`; D-UI-90 — «заменено», строки `docs/guides/messenger-package.md:29,42,43,143`, запись DEBT-UI-45 из `debt.md`; версия 0.21.0, тег; push — **вопрос Нурболату без таймаута**; в u7-school — `#v0.21.0` в 28 `package.json`, `bun install`, `dmg:sync`, `agents:sync`, `check`.
    - Почему откладывать: поведение u7-school не меняется (приёмник уже сейчас всегда отвечал `false`, `bridge/legacy-exits.ts:15-21`); Ф5 не должна ждать выпуска и вопроса без таймаута; в Ф5 проект просто перестаёт передавать `exits`, порт неиспользуем; в Ф7 тот же выпуск закрывает хвосты пакету (п. 35 `discussion.md` и записанные пробелы П-2, П-5…П-7). Если оркестратор берёт правку в Ф5 — шаги выше, перед push один вопрос без таймаута.
    - **C-DEBT-58 закрывается в Ф5 целиком** (всё «Место» удалено): пункт критерия про DEBT-UI-45 не держит запись u7-school — у него есть своя запись в `debt.md` пакета с сработавшим триггером; в коммите закрытия — ссылка на неё. Если оркестратор предпочтёт держать C-DEBT-58 до выпуска пакета, `arch:check` это не заметит (проверяет Место и признак, не критерий), но запись останется без Места — не рекомендуется.
12. **Данные и фикстуры.** Файлы `data/bot/*` Ф5 не трогает (Р-8, вопрос ниже). Код перестаёт их читать и писать. `tests/worlds`: убрать `botSessions`, `shortIds`, каталог `bot/` из материализатора и проверки в тестах мира (`materializer.test`, `manifest-and-seed.test` — по результату прогона). Живые файлы не читать (расклад Р-8 — только по схеме `json-bot-session-repo.ts:33-68` и фикстурам).
13. **Долг.** Закрываются записи, чьё «Место» целиком удаляется: C-DEBT-41, C-DEBT-45, C-DEBT-57, C-DEBT-70, T-DEBT-17, T-DEBT-19; C-DEBT-58 (решение 11). Правятся: C-DEBT-60 (убрать `legacy-ui/**` и `core/**` из Места — каталогов нет; `infra/**` (останутся три файла `infra/logger/*`) и `assembly/src/**` (семь файлов) остаются, итого 10 файлов вместо 20; в `biome.json:441-443` убрать строки `core` и `legacy-ui`, `infra` оставить), C-DEBT-62 (убрать два места про `legacy-ui` и `bot-transport`), T-DEBT-15 («Файлы»: убрать `bot-transport.test.ts`; триггер «погашение C-DEBT-58» сработал — аудит e2e раннера: в Ф7 «в план или в долг»). Номер долга новый не нужен.
14. **Капсула данных.** `tests/fixtures/data-capsule/db/**` и `telegram.json` не меняются; `generate.ts` удаляется (он собирает `BridgeWorld`, `JsonBotSessionRepo`, `VisitorId`; README и так запрещает запуск на новом коде) — в README строка про генератор и таблица файлов `db/bot/*` («читается старым механизмом» → «не читается; лежит как данные прошлой жизни бота»). `DataCapsule.mount` по-прежнему копирует `db/bot` в мир: это и есть проверка, что лежащие рядом файлы старой сессии не мешают.
15. **Комментарии и имена в переносимых тестах** — без «П-N», «Р-N», «Ф-N», «P8-NN» трека (CODE-04): `peer-review-bridge.e2e` (`П-55`), `snapshot-draft-compat` (`Р-20`) и т. п. чистятся при переносе. Файлы без слова `bridge`: `entry`, `courses`, `peer-review`, `streams-enroll` и т. д. по предмету (имя — на усмотрение автора, `git mv`).

## Шаги

Порядок: переименование мира → red → оболочка → удаление → данные/аудит → ревью; red и реализация — одним коммитом при зелёном `check` (гейт зелёный только после удаления).

0. **flash** (Sonnet; механика) — переименование мира до red, чтобы красные тесты падали по поведению, а не по отсутствию файла: `git mv tests/helpers/bridge-world.ts tests/helpers/bot-world.ts`, `BridgeWorld`/`BridgePerson` → `BotWorld`/`BotPerson` во всех файлах (26 файлов тестов, `helpers/{data-capsule,forwarded-stream-topics}.ts`), `U7BotActor` → `TestActor` в `tests/helpers/test-app.ts` и четырёх тестах (расхождение 8). Внутренности мира не меняются (мост пока стоит). Критерий: `bun run check` зелёный, число тестов 6832 без изменений, `git diff --stat` — только переименования и импорты.
1. **`dmg-test-designer`** (Sonnet `high`, TST-08) — красные тесты и пересмотр:
   - `stale-buttons.test.ts` (юнит): нажатие в личном чате с `:` — заменяется на `/start` с нужными `chat`/`from`; без `:`, в группе, `from.id !== chat.id`, без `message`, без `data`, не строка, не нажатие — апдейт как есть.
   - e2e на `UiChatWorld` (`bot.receive` — заглушка живёт в узле): таблица старых кодов по одному представителю на контроллер старого механизма — `school:hub:open`, `app:main-menu`, `app:help`, `course:course-catalog:apply:<uuid>`, `~`-сжатый код, `stream:view-stream:enroll:<id>`, `stream:inactivity:drop-student-confirm:<id>`, `mentor:activate-stream:activate:<id>`, `learning:step-view:complete:<поток>:<шаг>`, `peer-review:campaign:list:<id>`, `questionnaire:fill:*`, `questionnaire:invite:*`, код без штампа и со штампом. Для каждого: ровно один `answerCallbackQuery` «Кнопка устарела.», затем меню `home` новым сообщением (по подписям кнопок), **домен не тронут** (по oplog/репозиториям: студент не снят, шаг не отмечен, запись на поток не создана, ответ анкеты не принят, желание не создано), в логе ни `callback_data`, ни uuid, ни telegramId. Без регистрации чужих: нажатие со `:` в сообщении группы и нажатие с `from.id !== chat.id` — меню не открывается. Повтор того же `update_id` — одно меню, ошибка второго `answerCallbackQuery` не бросает. Человек без записи (никогда не открывал беседу) с `:`-нажатием — зарегистрирован гостем и видит меню.
   - `update-dispatcher.test.ts` (юнит, подставные `OpenSchoolBot.receive`, `reply`): порядок задач одного чата и независимость чатов; апдейты групп сообщества и студентов идут беседе исходными (без подмены dev) и в своих очередях (очереди групп независимы); апдейт прочей группы — беседе, очередь не ждёт; dev: `/persona` ждёт, пока предыдущий апдейт того же чата обработан, ответ в реальный чат, беседе команда не доходит; личный апдейт dev — подменённая копия; бросок `OpenSchoolBot.receive` (недостижим по контракту) не роняет очередь; `bot.catch` — запись без данных.
   - `update-keys.test.ts`: `chat` и `isPrivate` (переезд кейсов `update-routes.test.ts:324-368` и `update-routes.community.test.ts:85-129`).
   - H8 e2e на `BotWorld` (`dev`, `adminTelegramIds`): персона вне админов — `/log_level debug` молчание, уровень не меняется; персона-админ — ответ в dev-чат, уровень меняется; не dev-пользователь-админ — как раньше.
   - Сквозные на `BotWorld` (переезд из `entry-bridge`/`transition-bridge-story`): новый человек `/start` → гость с именем и ником, меню, лог без данных; повтор `update_id`; `/START`, `/start@бот x y`, `/Help@бот`; `/help`, `/cancel`, `/link`, `/back` при живом экране; `/start <код>` и `/link` между двумя людьми; «чужая кнопка» (ссылка беседы другого собеседника в моём чате; ссылка, нажатая в группе); текст при человеке со старой сессией (смонтирована `db/bot` капсулы) → меню; `/cancel` без живого экрана — тишина (характеризация); гость вступает в группу сообщества и в группу студентов через grammy-путь; `my_chat_member` бота в сообществе; `/log_level` не админом.
   - Капсула: тест 4 (`«1. Синтаксис»` карточки курса из капсулы) — старый код из `telegram.json` → «Кнопка устарела.» и меню; остальные — без `dialogOf`.
   - Снимок беседы до Ф4 (дыра Ф4): синтетический снимок `courseWish` с действием `questionnaire` без `questionnaireId` в `FileConversationStore` → нажатие «Продолжить анкету» не бросает; результат — свежий экран или «Эта кнопка устарела.», анкета не открыта чужая; точную форму поведения фиксирует `dmg-data-keeper` чтением `conversation-snapshot.ts` и пакета.
   - Пересмотр существующих тестов затронутых зон — таблицы «Судьба тестов»; каждое удаление — со строкой «что защищал → где покрыто». Красные падают по существу (нет `StaleButtons`, `UpdateDispatcher`, старая кнопка уходит старому), не опечаткой; `tsc` красный допустим до шага 3 (ссылки на `UpdateDispatcher`, `StaleButtons`).
2. **`dmg-ui-author`** (Sonnet) — оболочка: `UpdateKeys`, `ChatQueues` (перенос), `StaleButtons`, `UpdateDispatcher` (+ `.types.ts`), правки `OpenSchoolBot` (`receive` с заглушкой; без `enter`, `open`, `exits`), `LogLevelCommand`, `scripts/dev-persona.ts`, `main.ts` (сборка без моста), `BotWorld` (внутренности: `UpdateDispatcher.install` вместо моста, без `BotTransport`/`createUiApp`/`JsonBotSessionRepo`/`dialogOf`/`plantLegacyScreen`/`saveSession`). Критерий: красные шага 1 зелёные; новый код — без `#`, `public`, `!:`, `MdText`.
3. **`migrator`/flash** (Sonnet, механика по списку) — после зелёного шага 2: удаление ассертов `dialogOf`/`BRIDGE_PATHS`/`plantLegacyScreen` и тестов по таблице судьбы; `context.ts` (без re-export `BotSession`); `biome.json`, `ui-file-names.test.ts`, `ui-app-test-scanner.test.ts`, сканер (решение 9), `test-preload.ts`, `tests/worlds`, README раннера и корня; затем `git rm` списка «Было → станет». Критерий: grep-критерии «Критерии приёмки» п. 2–4 пусты; `bun run check` зелёный.
4. **Оркестратор** — реестры долга и документы по разделу «Документы» (субагенты `conductor/` не правят) — в одном коммите с удалением; `bun run agents:sync` после правки `.agents-core/common.md`.
5. **`dmg-data-keeper`** (Sonnet) — по схемам и фикстурам, живые данные не читать: (а) файлы `data/bot/*` после Ф5 не читаются и не пишутся, ничего другого от них не зависит (`grep` по `sessions.json|short-ids`); перезапуск на прод-копии не ищет их; (б) снимки `data/conversations/` с экраном желания: старый `courseWish` (до Ф4) читается (`LegacySnapshot`, `ConversationSnapshotSchema` — `instance` пакет не проверяет, значит ответственность за совместимость на `restore` экрана); вердикт — по красному тесту шага 1; (в) состав `data/` в бэкапе не меняется (`docs/backup.md`); (г) нет данных человека в новых логах заглушки; (д) вердикт по Р-8 — расклад для вопроса: что в файлах (по схеме: на каждого человека, открывавшего диалог старого механизма, запись `{ tgId, session: { dialog: { path, seq, input? }, screen?: { messageId, ownerSeq, text, keyboard } } }` — это идентификатор Telegram и текст последнего экрана; в `short-ids.json` — пары «короткий код → uuid» без срока, `C-DEBT-70`), число записей и размер — снимает оркестратор по ssh **без чтения содержимого** (`ls -l`, не `cat`), `bun run backup` до любого действия.
6. **`dmg-security-auditor`** (Sonnet) — маршрутизация апдейтов и заглушка: (а) каждый вид апдейта (`message`, `callback_query`, `chat_member`, `my_chat_member`, `chat_join_request`, прочее) → ровно один путь; нет апдейта, который миновал бы очередь и подмену dev или попал в домен мимо беседы; (б) заглушка: не читает и не исполняет данные кнопки, не логирует их, отвечает на нажатие один раз, условия `private`/`from.id === chat.id`; (в) dev-подмена только вне production и только для `devTelegramId`; `/persona`, `/clock`, `/log_level` не доходят до беседы; персона не повышает права реального админа в проде; (г) команда `answer` (чужая анкета, закрытый вопрос, повтор нажатия, `questionCode`) и **чтение полных записей анкет экраном желания** (`getQuestionnairesByUser` с `userId = subject.uuid`; политика `canListFor` — свой список или администратор; в `data` экрана ответов нет — ERR-07); (д) уведомления простоя: получатель — владелец анкеты, название курса и число вопросов из `respondentView()`/`ownerInfo` без чужих данных; (е) ремарка: у беседы `requestId` — `crypto.randomUUID()` (`conversations.ts:103`), отсев повторов команд DMG по `update_id` старого пути (`update-replay.e2e`) снят вместе с ним; повтор доставки апдейта закрывает `SeenIds` в снимке беседы (`seen-ids.ts`) — окно «UC исполнен, снимок не записан, процесс упал» остаётся; оценить и вынести в отчёт (`main.ts` продолжает открывать `FileReplayStore`: посмотреть, кто его читает после Ф5). Находок `error` нет или закрыты.
7. **Вопрос Нурболату по Р-8** — раздел «Открытые вопросы».
8. **Ревью** (Opus `high`) и гейт: `bun run check` целиком, `bun run graph` (593/997 до — те же после), число тестов — в отчёт.

## Было → станет

### Удаляется (`git rm`, шаг 3)

Проверка читателей — на конец Ф4: вне удаляемого набора ссылок нет (кроме перечисленных в «Расхождениях»).

| Путь (`runners/u7-bot/…`) | Что | Проверка |
|---|---|---|
| `src/legacy-ui/**` (30 файлов, 4981 строка, 146 тестов) | старый механизм UI | читают только `core/`, `bridge/`, `infra/bot-transport*`, `infra/json-bot-session-repo*`, `context.ts:4`, `tests/helpers/*`, сканер; живых контроллеров нет (`create-ui-app.ts` собирает только мост-контроллеры) |
| `src/bridge/**` (38 файлов, 311 тестов) | диспетчер, `UpdateRoutes`, `Handoffs`, `ChatWrites`, `LegacyExits`, `bridge.{const,codes,types}`, шесть мост-контроллеров и тесты | читают `main.ts`, `create-ui-app.ts`, `core/ui-app.ts` (`SCHOOL_BRIDGE_ANCHOR`), `tests/helpers/bridge-world.ts`, 6 e2e (`BRIDGE_PATHS`); **переезжают** `chat-queues{,.test}.ts` и часть `update-routes` (`chat`, `isPrivate`, схема разбора) в `src/ui/` |
| `src/core/**` (12 файлов, 56 тестов) | `U7BotUiApp`, `U7BotController`, `U7BotUiStory`, `U7BotUiAppResolve`/`U7BotActor`, `dispatch-uc`, `visitor-id`, test-kit'ы | читают `create-ui-app`, `bridge`, тесты; `U7BotActor` — тесты (расхождение 8) |
| `src/create-ui-app.ts`, `.test.ts` (11 тестов) | сборка `U7BotUiApp` | читает `main.ts` и `BridgeWorld` |
| `src/infra/bot-transport.ts`, `.test.ts`, `-persist.test.ts`, `.test-kit.ts` (113 тестов) | `BotTransport`, `parseCommandText`, сессии, штампы, shortId | читают `main.ts`, `core`, `bridge`, `tests/helpers/{bridge-world,test-bot-transport}` |
| `src/infra/{json-bot-session-repo,json-file-repo,short-id}{,.test}.ts` (46 тестов) | хранилище сессий и сжатие uuid | читают `bot-transport`, `main.ts:24`, `tests/helpers/bridge-world.ts` |
| `src/infra/legacy-bot-routes{,.types}.ts` | маршруты grammy старого механизма | читает `bridge/transition-bridge.ts` |
| `src/shared/{app-codes,markdown-validator,serialize-error}.ts`, `markdown-validator.test.ts` (37 тестов) | коды `app:*`, валидатор MarkdownV2, `serializeError` | читают `core`, `bot-transport`, `legacy-bot-routes` |
| `tests/helpers/{test-bot-transport,waiting-input.story,screen}.ts`, `screen.test.ts` (4) | стенд старого мира: `StandUiApp`, `TestBotTransport`, `RecordingBotApi`, `WaitingInputStory`, `Screen` над `DialogResponse` | читают `ui-errors.e2e`, `update-replay.e2e` (оба удаляются), `test-app.ts` (только комментарий) |
| `tests/e2e/{ui-errors,update-replay}.e2e.test.ts` (7) | ошибки экранов и повтор апдейта на старом транспорте | таблица ниже |
| `tests/fixtures/data-capsule/generate.ts` | генератор капсулы | собирает `BridgeWorld`; README запрещает запуск на новом коде |

### Остаётся и правится

| Файл:строка | Станет |
|---|---|
| `src/main.ts:18-25,76,114-130,155-160,197-202,251-264,346` | без `TransitionBridge`, `VisitorId`, `createUiApp`, `JsonBotSessionRepo`, `BotTransport`, `transport.restore`, `uiApp.init/start/stop`; `OpenSchoolBot` без `exits` и `bridge.botApi(...)` (порт беседы — `devPanel ? devPanel.wrapBotApi(openSchoolApi) : openSchoolApi`); `UpdateDispatcher.install(bot, …)` вместо `LogLevelCommand.install` + `bridge.install`; проверка `BOT_ADMIN_UUID` (`:230-246`) остаётся единственной (её дублирует `create-ui-app.ts:78-82`); `openSchoolBot.start()` по-прежнему до `app.start()`; `BotCommandMenu.clear()`, `StartGuard`, вебхук, `TelegramLogger` — без изменений |
| `src/context.ts:3-4` | `BotContext = Context`; без re-export `BotSession` |
| `src/ui/open-school-bot.ts:122,241-275` | без `exits`, `enter`, `open`; `receive` — заглушка перед `guests.register` (`:225-236`); шапка класса — без «приём апдейтов моста» |
| `src/ui/open-school-bot.types.ts:36-37`, `…const.ts:55-62` | без `exits`; новый текст заглушки рядом с `STALE_BUTTON` |
| `src/infra/log-level-command.ts` | приём апдейта с автором из `seen` (решение 5); шапка без «до диспетчера моста» |
| `scripts/dev-persona.ts:107,135,257-263,281-300` | решение 7; `scripts/dev-persona.test.ts` (17) — переписать под `command`, удалить `applyFrom`, `wrapApi`, перехватчик |
| `scripts/ui-code-scanner{,.test}.ts`, `ui-app-test-scanner.test.ts:66`, `ui-file-names.test.ts:14,22`, `test-preload.ts:10,16`, `biome.json:441-443` | решения 9, 10, 13 |
| `tests/helpers/bridge-world.ts` → `bot-world.ts` | решение 8; `data-capsule.ts`, `test-app.ts:11,43` (`TestActor`; комментарий про `TestBotTransport`), `forwarded-stream-topics.ts` (комментарий) |
| `tests/{worlds/{materializer,builder,types}.ts, mentor/mentor.integration.test.ts, wish/wish-legacy-records.integration.test.ts, e2e/student-dmg.e2e.test.ts}` | `TestActor`; мир без `botSessions`/`shortIds` |
| `README.md:39`, `runners/u7-bot/README.md` | переписать структуру: оболочка `src/ui/`, `config`, `infra` (`log-level-command`, `bot-command-menu`, `telegram-webhook`, `start-guard`, `logger`), тесты, мир `BotWorld`; без `legacy-ui`, `bridge`, `core`, `BotTransport` |

### Новое (`src/ui/`)

| Класс / файл | Зона |
|---|---|
| `UpdateDispatcher` (`update-dispatcher.ts`, `.types.ts`) | порядок приёма: очередь чата → dev → `/log_level` → беседа; `install(bot, spec)` |
| `UpdateKeys` (`update-keys.ts`, `.const.ts` — схема разбора апдейта) | `chat(update, community, studentChat)`, `isPrivate(update)`; чистые статические разборы, тесты — перенос кейсов |
| `ChatQueues` (`chat-queues.ts`) | перенос без изменения поведения |
| `StaleButtons` (`stale-buttons.ts`) | решение 4 |

## Судьба тестов (TST-08)

Каждая строка «что защищал → где покрыто» проверяется автором **до** удаления: нет покрытия — тест переписывается, а не удаляется. Числа — прогон `CI=true bun test <путь>` на `293becb`.

### Старый механизм и транспорт (весь набор уходит)

| Файлы | Тестов | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|---|
| `src/legacy-ui/**` (11 файлов) | 146 | удалить | контроллер, стори, контекст запроса, пагинация, ответы `DialogResponse` старого механизма → механизма нет; поведение человека — экраны `dmg-ui` (`frontend/*`) и e2e беседы |
| `src/core/{ui-app,u7-bot-ui-story}.test.ts` | ≈44 | удалить | команды `/help`, `/cancel`, коды `app:*` и общая справка старого → беседа (`conversation-help.test` пакета; e2e `/help`, `/cancel`, `/link`, `/back` на `BotWorld`); след запроса `dispatchUc` → у беседы свой (`requestIds`, `conversations.ts:103`) |
| `src/core/visitor-id.test.ts` | ≈12 | удалить | HMAC посетителя для `trace.channel.visitorId` → читателя нет (решение 10) |
| `src/create-ui-app.test.ts` | 11 | удалить | сборка и порядок контроллеров старого → сборка мира — `BotWorld`, `main.ts` |
| `src/infra/bot-transport{,-persist}.test.ts` | 113 | удалить | сессии, штампы, shortId, рендер, очередь на чат, проактив, события групп, восстановление → очередь чата — `chat-queues.test.ts`, `update-dispatcher.test.ts`; события групп — `telegram-guests*.test.ts`, `open-school-bot-community.test.ts`; остальное — отменено; T-DEBT-17 («`dialogOf` не создаёт сессию») закрывается — тест внутреннего поля |
| `src/infra/{json-bot-session-repo,json-file-repo,short-id}.test.ts` | 46 | удалить | чтение/запись `data/bot`, fail-fast на битом JSON, сжатие uuid → формат больше не читается (Р-8); «битый файл не создаёт тихо новый» защищал старт старым кодом — читателя нет |
| `src/shared/markdown-validator.test.ts` | 37 | удалить | MarkdownV2-валидатор исходящих старого → `dmg-ui` собирает сообщения сам |
| `tests/helpers/screen.test.ts` | 4 | удалить | `Screen` над `DialogResponse` → класса нет |
| `tests/e2e/ui-errors.e2e.test.ts` | 4 | удалить | экран ошибки, исключение стори в pipe, `errorNotify` при вводе старого → `dmg-ui`: дефект экрана — `observer`/`UiObserver` (`open-school-bot-story.test.ts`), отказ UC — тесты кода экранов; «неизвестный префикс контроллера → «Неизвестная команда»» отменено Р-4 (→ таблица заглушки) |
| `tests/e2e/update-replay.e2e.test.ts` | 3 | удалить | `requestId` из `update_id`, повтор UC после падения, общий `correlationId` старого пути → повтор апдейта беседой — `SeenIds` (`entry`: «повтор апдейта с тем же `update_id` — ничего не дублирует»); **сквозной «UC не исполнен повторно после падения» на новом пути не воспроизводится** — пункт аудитору (шаг 6, е) |
| `tests/fixtures/data-capsule/generate.ts` | — | удалить | генерация капсулы 0.5.0 → капсула неизменна, генератор запускался только на коде 0.5.0 |

### Мост (`src/bridge/**`, 311 тестов)

| Файлы | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `bot-dispatcher.test.ts` — «кому апдейт», «передачи» (6), «якорь hold» (7) | удалить | «чей апдейт», передачи между механизмами, якорь `hold` → механизм один; отмена поведения |
| `bot-dispatcher.test.ts` — «апдейты групп» (3), «общая очередь чата» (1) | переписать → `update-dispatcher.test.ts` | подмена dev только для личных, группы — исходными, порядок чата → то же на новом диспетчере |
| `bot-dispatcher.community.test.ts` | переписать | группы сообщества/студентов идут беседе, очереди независимы; «прочие группы — старой ветке» → теперь беседе, игнор — `open-school-bot-community.test.ts` «чужая группа» |
| `update-routes.test.ts`, `update-routes.community.test.ts` (37) | `chat`, `isPrivate` — переехать в `update-keys.test.ts`; `owner`, `person`, `updateId` — удалить | правила «чей апдейт» отменены; разбор команд — `TelegramSignals` пакета (`telegram-signals.test.ts`); e2e команд — шаг 1 |
| `chat-queues.test.ts` (3) | переехать | без изменений |
| `chat-writes.test.ts` (8) | удалить | отметки «беседа написала в чат» для якоря `hold` → якоря нет |
| `transition-bridge.test.ts`, `transition-bridge-story.test.ts` (22) | удалить, кроме трёх | «чужая кнопка: ссылка беседы другого собеседника в моём чате», «ссылка, нажатая в группе», «лог без данных» → переписать на `BotWorld`; «подмена личности в dev-чате» → H8 e2e; остальное (штампы, `/start` при якоре, пути сессии) — отменено |
| `transition-bridge.community.test.ts` (7) | удалить | роли при вступлении, выходе, добавлении бота → `open-school-bot-community.test.ts`, `telegram-guests*.test.ts`, `streams-group.e2e`; пересечение через диспетчер — `update-dispatcher.test.ts` (T-DEBT-19 закрыт) |
| `{school,course,peer-review,stream,learning,mentor}-bridge-controller.test.ts`, `legacy-exits.test.ts`, `bridge.const.test.ts` (≈190) | удалить | таблицы «старый код → экран беседы», неисполнение подтверждающих кодов, выходы в старый механизм, «выходы приложения = мост ∪ беседа» → поведение отменено Р-4: любой старый код — заглушка (таблица шага 1 — по представителю на контроллер, включая подтверждающие коды, которые ничего не исполняют); выходы исполняет беседа (`conversation-exit.test.ts` пакета) |

### e2e и миры на `BridgeWorld` (→ `BotWorld`)

Правило отбора для каждого теста: нажатие или сообщение «старого кода» (`plantLegacyScreen`, `saveSession`, коды с `:` и штампом `:~`, `school/bridge`, `BRIDGE_PATHS`, ввод старой сессии) — **удалить** с пометкой «→ таблица заглушки»; ассерты `dialogOf(...)`, `BRIDGE_PATHS.toContain(...)` — **снять** (тест о беседе остаётся); остальное — **оставить без правок поведения** (только имя мира, комментарии без «П-N»/«Р-N»). Перед удалением — проверка, что экранный запрет (чужая запись, нет прав) покрыт тестом кода экрана или e2e по ссылке; нет — переписать на ссылку `/link` или `/start <код>`.

| Файл | Тестов (было) | Ориентир судьбы |
|---|---|---|
| `entry-bridge.e2e.test.ts` | 25 | оставить `/start` нового человека, регистр и `@бот`, `/help`/`/link`/`/back`/`/cancel`, лог без данных; удалить `app:main-menu`/`app:help`, «выходы модулей в меню» через старый код, «прежние сессии и кнопки», «брошенная сессия» — в таблицу заглушки |
| `courses-bridge.e2e.test.ts` | 10 | оставить «📖 Курсы» и «↩️ Главное меню» каталога, кнопки уведомлений `learning` (желание модуля), `/link` и `/start <код>`, ссылку уведомления затем `/link`; удалить «прошлая кнопка каталога», `apply` со сжатым uuid |
| `learning-bridge.e2e.test.ts` | 13 | удалить (таблица «`learning:*` → экран»); `/link` после входа — повторить через меню «Моя учёба», если тест `/link` на хабе единственный |
| `mentor-bridge.e2e.test.ts` | 10 | удалить (таблица «`mentor:*` → экран»); «кнопка подменю у не-ментора» — проверить покрытие в `mentoring.e2e`/`mentor-streams.scode.test.ts` |
| `streams-bridge.e2e.test.ts` | 37 | удалить таблицу кодов, подтверждающие коды (→ заглушка), «старая сессия с ожиданием слова»; `/link` на карточке — оставить, если нет в `streams-catalog` (`«/link на карточке»`) |
| `peer-review-bridge.e2e.test.ts` | 19 | оставить «отзывы потока из карточки», «написать отзыв из хаба» (5, 7, 7а, 8, 11, 14), «хаб на две страницы»; удалить «не тому адресату: ссылка, затем текст при вводе старой сессии», «прошлые кнопки приглашений», «сессия прошлой версии» |
| `streams-enroll`, `stream-lifecycle`, `streams-create`, `streams-catalog`, `streams-inactivity`, `school` (e2e) | 13, 13, 11, 8, 10, 4 | снять `dialogOf`; удалить только тесты с `plantLegacyScreen`/`saveSession` (`streams-enroll` 7 «ввод старой сессии», `streams-create` ×2 «старая кнопка `mentor:create-stream:start`», `streams-inactivity` «старая кнопка «Снять с учёбы»», `stream-lifecycle` «P4-15 старый код карточки…» ×3) |
| `learning-{program,step}`, `mentoring`, `peer-review-notifications`, `streams-{alumni-review,group,next,topic}`, `study-{hub,outcome,session-notifications}`, `wish-notifications` (e2e) | — | только имя мира и импорты |
| `tests/data-capsule.test.ts` | 8 | тест 4 — переписать (старый код → «Кнопка устарела.» и меню); тест 2 — без `dialogOf`; остальное — без правок |
| `tests/snapshot-draft-compat.test.ts` | 1 | только имя мира |
| `tests/e2e/wish-questionnaire.e2e.test.ts` | 9 | без правок (мир `UiChatWorld`) |
| `src/ui/open-school-bot-questionnaire.test.ts`, `tests/helpers/ui-chat-world.ts` | — | без правок |

### Скрипты

| Файлы | Судьба | Что защищал → где покрыто |
|---|---|---|
| `scripts/ui-code-scanner.test.ts` (12) | 11 остаются | убрать тест «прежний UI раннера»; остальное (изоляция канала, запреты текста) остаётся — решение 9 |
| `scripts/ui-app-test-scanner.test.ts` | правка строки | путь-пример без `legacy-ui` |
| `scripts/ui-file-names.test.ts` | правка | `shells`/`DIRS` без `bridge` |
| `scripts/dev-persona.test.ts` (17), `src/infra/log-level-command.test.ts` (13) | переписать | решения 5 и 7; инварианты сохраняются |

**Ориентир числа тестов:** 6832 → ≈ 6050–6150: удаляется ≈ 800 (legacy-ui 146, core 56, bridge ≈ 290 за вычетом переезжающих ≈ 13, транспорт и хранилище 159, валидатор 37, `create-ui-app` 11, `screen` 4, `ui-errors`/`update-replay` 7, сканер 1, e2e мостов ≈ 85), добавляется ≈ 70–90 (заглушка ≈ 25, диспетчер ≈ 20, ключи ≈ 10, H8 и сквозные ≈ 15, капсула/снимок ≈ 3). Расхождение с ориентиром больше ±100 — объяснить в отчёте; рост без нового поведения — признак дубля.

## Сохраняемое поведение

- Регистрация гостя до приёма апдейта (личный чат, `chat_member`/`chat_join_request`/`my_chat_member` групп школы) — `TelegramGuests` в `OpenSchoolBot.receive`, не меняется; `telegram-guests{,.community,.student-group}.test.ts` и `open-school-bot-community.test.ts`, `open-school-bot.student-group.test.ts` зелёные без правок. Исключение — T-DEBT-19: «личный чат при заданной группе» (`telegram-guests.community.test.ts:246`) — копия соседнего теста без нового класса входа; удалить при правке (если файл правится).
- События групп сообщества и студентов — беседе/сообществу `dmg-ui`; прочие группы — игнор; очереди двух групп независимы; в группах подмена dev не применяется.
- `/start` (любые аргументы, `@бот`, регистр), команды точек входа, `/help`, `/cancel`, `/back`, `/link` — беседе всегда. Изменение для человека: `/study <текст>` теперь открывает «Моя учёба» (раньше — «Неизвестная команда»: `update-routes.test.ts:223`); тест отменённого поведения удаляется.
- `/persona`, `/clock` — только dev, ответ в реальный чат; `/log_level` — только админ в личном чате, остальным тишина (H8 — по персоне).
- Порядок обработки апдейтов одного чата; чаты друг друга не ждут (`ChatQueues`).
- Беседа: «чужая кнопка» (ссылка другого собеседника, нажатая в моём чате или в группе) не открывает чужое; «Эта кнопка устарела. Наберите /start — откроется главное меню.» на нажатие устаревшей кнопки самой беседы — без изменений.
- Лог без данных: ни telegramId, ни текстов, ни `callback_data` (ERR-07) — для заглушки, диспетчера и регистрации гостя.
- Отменяемое (для `summary.md`, «было → стало»): старые кнопки и сессии любого модуля больше не ведут «к ближайшему эквиваленту» (`docs/ux.md:51`) — «Кнопка устарела.» и меню (Р-4, Нурболат); текст при живой старой сессии — не «работаю с кнопками», а ответ беседы; `/cancel` без живого экрана — тишина.
- Тесты, закрепляющие состав и порядок: `create-ui-app.test.ts` (порядок контроллеров), `bridge.const.test.ts` (выходы и пути-якоря), `update-routes.test.ts` (перечни команд), `scripts/ui-file-names.test.ts` (зоны `bridge`), `tests/worlds/{materializer,manifest-and-seed}.test.ts` (каталог `bot/`, если проверяют), `scripts/open-school.graph.test.ts` и `arch-check.test.ts` (без изменений — граф прежний). Все — в границах Ф5; вне границ закрепляющих состав тестов не найдено (`git grep` по `*.test.ts` на `controllers|bridge|BridgeWorld|botSessions`).

## Внешние зависимости

- `dmg-ui`: `OpenSchoolBot.receive` → `TelegramUpdates.receive` (`tg-bot`), `Conversations.receive`; `TelegramSignals` (разбор команд и нажатий), `SeenIds` (повтор апдейта), `CONVERSATION_TEXTS`/`ConversationTextOverrides` (`closed`, `unknownRef`), порт `BotApi.answerCallbackQuery` (`dmg-ui/tg-bot`). Новых портов и правок пакета нет.
- Чужие модули домена и бэка: не затрагиваются; `TelegramGuests` по-прежнему зовёт `RegisterGuestUcDef` модуля `user`; `main.ts` — `app.callers.resolve` для проверки админа.
- Inbound: Telegram (polling / вебхук), `scripts/seed-fixtures.ts`, `dev:fixtures` (панель dev), `scripts/distribute-lesson.ts` (`shared/markdown.ts`).
- Потребители снятого, проверенные поиском: скрипты `package.json` (`dev:fixtures`, `test:bot`, `gen:e2e`, `start:prod*`, `pm2.config.cjs`, `scripts/{backup,deploy,release}.sh`) старый механизм не называют; `runners/assembly` и `docs/` (`backup.md`, `ux.md`, `index.md`) кода не читают — только текст `docs/ux.md:51` и `docs/backup.md` (`data/bot/` — не перечислен, бэкапится «всё, что не исключено»).

## Открытые вопросы

**Нурболату — Р-8: судьба `data/bot/sessions.json` и `data/bot/short-ids.json`** (вопрос без таймаута, `herald ask`, `decide` не применять; перед любым действием — `bun run backup`). Что известно по схеме: после Ф5 файлы не читаются и не пишутся (остановятся на состоянии выкатки Ф5); в них — идентификатор Telegram каждого, кто открывал диалог старого механизма, путь экрана и текст последнего экрана (может нести личные данные: имена, названия потоков, тексты отзывов в показанных экранах), и бессрочные пары «короткий код → uuid»; оба файла входят в ежедневный бэкап. Число записей и размер оркестратор снимает на сервере без чтения содержимого (`ls -l`; число записей — не снимать, содержимое не читать).
- **A (рекомендован):** оставить файлы на месте до подтверждения выкатки Ф5 (откат на код до Ф5 их читает), затем отдельным действием после `bun run backup:adhoc "bot-sessions" data/bot` убрать из `data/bot/` — личные данные не лежат без пользы, копия есть.
- **B:** оставить навсегда (не читаются, лежат в бэкапе) — ничего не теряется, но личные данные и файл без срока остаются; `docs/backup.md` получает пометку.
- **C:** удалить после `bun run backup` без ad-hoc копии — дёшево и чисто, откат на код до Ф5 потеряет старые сессии (кнопки и так в Ф5 перестают работать).
Что делает Ф5 при любом ответе: код не читает файлы; действие с `data/` — только по ответу и после бэкапа; нет ответа — файлы не тронуты, это записывается в `summary.md`.

**Оркестратору** (тактика, решено в брифе — на приёмку):
1. Закрытие записей долга в Ф5, а не Ф7 (расхождение 4) — требование гейта `arch:check`; план правится (задача Ф7 «Долг» сокращается до правки T-DEBT-15 — аудит e2e раннера — и итогового разбора; C-DEBT-58 закрывается в Ф5).
2. Сканер сужается, а не удаляется (решение 9).
3. `VisitorId` и C-DEBT-57 — в объёме Ф5 (решение 10).
4. DEBT-UI-45 — отдельным выпуском пакета в Ф7 (решение 11); если нужен в Ф5 — вопрос Нурболату перед push без таймаута.
5. Новые имена оболочки (`UpdateDispatcher`, `UpdateKeys`, `StaleButtons`) и мира (`BotWorld`).

## Правила (ID)

- `dmg-core` (`reference/rules.md`): ARC-12 (долг ↔ код: «Места», признаки, `T-DEBT` «Файлы»), ARC-08/14/15 (раннер — единица, импорты объявлены), ERR-01 (приём апдейта не бросает), ERR-07 (данные кнопки, uuid, telegramId, текст — не в логах и не в сообщениях), CODE-01/02/04 (классы с API; `private`, без `#`; комментарии — только то, чего не видно из кода; без ссылок на требования трека), DOC-07 (ID долга — только с записью), TST-01…TST-05 (red падает по существу; линтер не глушится), TST-08 (удаление дублей, строка «что защищал → где»), TST-09.
- `dmg-ui`: TG-04 (зарезервированные команды — сигналы беседы раньше таблицы), TG-05 (точки входа), D-UI-62 (приём апдейтов: личность на подлинности апдейта), D-UI-90 (порт выходов — снимается позже), D-UI-92 (тексты устаревшей кнопки), NM-01 (имена файлов оболочки), UI-28…UI-34 (слои).
- Проект: D-OS-5 (старый механизм — снимается), D-OS-7 (канал не выходит за `ui/`, запреты текста), D-41 (чужое состояние — не через фасад), C-DEBT-58/41/45/57/60/62/70, T-DEBT-15/17/19, Р-4, Р-8, H8 spec, `conductor/architecture/rules.md` (ARC-01, NM-01 — «Документы»), живые данные — раздел «Сервер и данные пользователей» `AGENTS.md`.

## Документы

Пакеты `dmg-core`/`dmg-ui` в Ф5 не правятся (решение 11). Проектные — пишет оркестратор.

**Ф5, в одном коммите с удалением (иначе красный `arch:check`, `docs:check`, `agents:check`):**
- `conductor/debt/code.md` — удалить C-DEBT-41, C-DEBT-45, C-DEBT-57, C-DEBT-58, C-DEBT-70 (след — коммит `закрыть <ID>`); C-DEBT-60 — убрать `legacy-ui/**` и `core/**` из Места, число файлов — 10 (`infra/logger/*` — 3, `assembly` — 7; проверено по признаку); C-DEBT-62 — убрать места `legacy-ui/**`, `bot-transport{,.test}.ts`; «Последний выданный ID» — не меняется (новых нет).
- `conductor/debt/tests.md` — удалить T-DEBT-17, T-DEBT-19; T-DEBT-15 — «Файлы» без `bot-transport.test.ts`.
- `.agents-core/common.md:42` (мост и `legacy-ui` в «Зоне» `dmg-ui-author`) → `bun run agents:sync` (генерируемые `.claude/agents/*`, `.pi/agents/*`, `.pi/skills/architecture/SKILL.md:16` — не править руками).
- `runners/u7-bot/README.md`, `README.md:39` — структура без старого механизма (делает автор шага 3 по списку выше).
- `conductor/architecture/frontend.md` § 4 (строки 28-35) и § 6 (тесты моста) — «моста нет».
- Прогнать `bun run docs:check`: битые ссылки на удалённые пути — править здесь же.

**Ф7 (план):** `conductor/architecture/{layout.md:17,27, rules.md (ARC-01, D-OS-7, NM-01), decisions.md (D-OS-5, D-76 — пометка «снят»), index.md:39-40, ui-manifests.md, deepseek.md}`; руководства старого UI — `ui/{bot-architecture,bot-controller,bot-test,bot-ui-story,controller-to-dmg-ui}.md`, `guides/bot-ui-concept.md` (и строка в `conductor/index.md:26`) — удалить (хвост Ф4: ссылаются на удалённые `controllers/`), `guides/test-worlds.md`; `roadmap/controllers-transition.md`, `roadmap/docs-layout.md`, `roadmap/questionnaire-redesign.md`; `docs/ux.md:51` (принцип Р-4), `docs/backup.md` (`data/bot/` по Р-8); `release-check.md` (старые кнопки → «Кнопка устарела.» и меню, апдейты групп, `/log_level` на dev, `/cancel` и `/start` посреди анкеты); `tech-stack.md`; `workflow.md:66` (`ui-spec.md` контроллера старого UI); `CHANGELOG.md` — при выпуске.

## Критерии приёмки

1. `bun run check` зелёный (с `arch:check`, `dmg:check`, `docs:check`, `agents:check`, `gen:e2e`, всеми тестами); `bun run graph` — 593/997, без нарушений; число тестов сравнено с 6832, расхождение с ориентиром объяснено таблицей «Судьба тестов».
2. Старое имя не осталось: `grep -rnE "legacy-ui|LEGACY_EXIT_CODES|U7BotUiApp|U7BotController|U7BotUiStory|U7BotActor|dialogOf|BotRequestContext|UiEventContext|BotTransport|TransitionBridge|BridgeWorld|BridgePerson|JsonBotSessionRepo|VisitorId|BRIDGE_PATHS|SCHOOL_BRIDGE|plantLegacyScreen" runners scripts` пуст; `grep -rnE "мост[а-я]* перехода|мост-контроллер" runners scripts` пуст (комментарии очищены).
3. Каталогов нет: `runners/u7-bot/src/{legacy-ui,bridge,core,controllers}`; файлов нет: `infra/{bot-transport*,json-bot-session-repo*,json-file-repo*,short-id*,legacy-bot-routes*}`, `shared/{app-codes,markdown-validator,serialize-error}*`, `create-ui-app*`, `tests/helpers/{bridge-world,test-bot-transport,waiting-input.story,screen}*`; `shared/markdown.ts` — есть (`distribute-lesson.ts`).
4. `OpenSchoolBot` без `enter`, `open`, `exits` (`grep -nE "async (enter|open)\(|exits" runners/u7-bot/src/ui` пуст); `ConversationsSpec` не получает `exits` из проекта.
5. Заглушка: таблица старых кодов — каждый даёт один «Кнопка устарела.», меню, ни одной записи в домене, лог без данных; нажатие в группе и `from.id !== chat.id` — без меню (e2e шага 1).
6. Диспетчер: тесты порядка чата, групп, dev (`/persona` ждёт предыдущий апдейт, команды панели беседе не доходят); регистрация гостя, события групп сообщества и студентов, `/start@бот`, `/persona`, `/log_level` — зелёные на `BotWorld`/`UiChatWorld`.
7. H8: на стенде с `dev` персона вне `adminTelegramIds` — `/log_level` молчит и уровень не меняется; персона-админ — отвечает и меняет (e2e).
8. Данные: `git diff --stat` не затрагивает `data/**`, `tests/fixtures/data-capsule/db/**`; в `tests/worlds` нет `botSessions`/`shortIds`; вердикт `dmg-data-keeper` и вопрос Р-8 с ответом (или запись «не тронуто» в `summary.md`).
9. Долг: записи по «Документам» закрыты/исправлены в том же коммите; `arch:check` чист без записей-призраков; T-DEBT «Файлы» находят файлы.
10. `dmg-security-auditor`: находок `error` нет или закрыты; пункт (е) про отсев повторов — в отчёте.
11. Ревью Opus: замечаний «блокирует» нет; `git diff --stat` не затрагивает `platform/**`, `backend/**`, `frontend/**`, `runners/assembly/**`, пакеты.
12. В тестах и комментариях нет ссылок вида «П-N», «Р-N», «Ф-N», «P8-NN», «H8» трека (CODE-04): `grep -rnE "(^|[^А-Яа-яЁё])(П|Р|Ф)-[0-9]+|H8" runners/u7-bot/{src,tests,scripts}` пуст.

## Риски

- **Граница доверия.** Диспетчер — единственная дверь для всех апдейтов: пропущенный вид апдейта (`edited_message`, `inline_query`) уйдёт в `TelegramSignals` и будет проигнорирован (`IGNORED`) — это нужно подтвердить тестом и аудитом, а не предполагать.
- **Одиночный `bot.use` вместо цепочки.** Старый порядок (`LogLevelCommand` → диспетчер → маршруты) заменяется одним middleware; ошибка в нём не должна оставить апдейт без ответа Telegram (иначе повтор доставки): `receive` не бросает, `bot.catch` логирует.
- **Потеря перехода по старым кнопкам.** До Ф5 кнопка прошлых сообщений вела на ближайший экран; после — на меню. Новых сообщений со старыми кодами не появляется (беседа выдаёт ссылки `[a-z0-9]`), старые — в чатах людей; решение Нурболата (Р-4). Выкатка — после `bun run backup`, остановки бота и ручной проверки по `release-check.md` (старая кнопка на стенде).
- **Откат кода.** Ветка Ф5 не читает `data/bot`: откат на код до Ф5 возвращает чтение файлов — пока Р-8 не выполнен, файлы остаются (вариант A).
- **Окно «UC исполнен — снимок не записан — падение»** (шаг 6, е): в старом пути закрывалось `requestId` из `update_id`; у беседы `requestId` случайный. Не новая дыра Ф5 (так с перевода меню), но снятие `update-replay` делает её видимой; решение — по заключению аудитора.
- **Объём переименования мира.** 26 файлов тестов меняют импорт одной подстановкой; риск — потерять тест при `git mv`: после шага 3 число `test(` по `tests/e2e` сверяется с таблицей судьбы.
- **Расхождение числа тестов с ориентиром** — оценка, не обещание: фактическое число — по прогону, сравнивается по таблице.
- **Сканер.** Если оркестратор предпочтёт удалить `ui-code-scanner` целиком — `TEST_FILE` переезжает в `mentor-role-scanner.ts`, а Ф6 обязана вернуть запреты D-OS-7 (изоляция канала, `MdText`, `init(resolve)`, `!:`, `AsyncLocalStorage`).

## Приёмка (оркестратор, Opus, 2026-12-07)

Бриф принят без доработки. Правки приёмки главнее текста выше.

1. **Пункты «Оркестратору» 1–5 — приняты.** Долг закрывается в Ф5 (гейт `arch:check`); задача Ф7 «Долг» сокращается до T-DEBT-15 (аудит e2e раннера) и выпуска `dmg-ui` с DEBT-UI-45. Сканер `ui-code-scanner` сужается (D-OS-7 остаётся). `VisitorId` и C-DEBT-57 — в Ф5. Имена `UpdateDispatcher`, `UpdateKeys`, `StaleButtons`, `BotWorld`, `TestActor` — приняты.
2. **Заглушка (решение 4).** Подмена нажатия на вход `/start` принята. Если схема апдейта пакета потребует `message_id`/`date` — брать из `callback_query.message`; нажатие без `message` (inline) — апдейт как есть. Сообщение со старой кнопкой не правится и не удаляется (Р-4 — только ответ и меню).
3. **Исполнители.** Шаг 0 — flash (`scripts/pi-role.ts migrator`). Шаг 1 — `dmg-test-designer` Sonnet `high`. Шаг 2 — `dmg-ui-author` Sonnet. Шаг 3 — flash (`migrator`) по таблицам брифа; два красных круга по одной причине — Sonnet. `dmg-data-keeper` — flash, `dmg-security-auditor` — Sonnet, ревью — Opus `high`.
4. **Р-8** задаётся сразу после приёмки (без таймаута), чтобы ответ шёл параллельно работе; расклад — `ls -l` на сервере, без чтения содержимого.
5. **Критерий плана «Удаление»** заменяется п. 2–4 «Критериев приёмки» брифа (расширенный grep, сканер остаётся).

## Отчёты

### Бриф — `dmg-tech-lead` (Sonnet `high`, 2026-12-07)

426 тыс. токенов, 119 вызовов, 19 мин. Главное — в «Расхождениях» и «Решениях брифа» выше. Сомнения: сканер сужается (принято); два мира тестов `UiChatWorld` и `BotWorld` — слияние хвостом Ф7 (кандидат T-DEBT); `shared/markdown.ts` с мёртвым `MdText` — сузить до `safeConvert` хвостом Ф7.

### Шаг 0 — flash (`migrator`, 2026-12-07)

$0.02, 21 ход, hitRate 96 %. 41 файл, 1816 тестов раннера до и после. `U7BotActor` нашёлся ещё в трёх файлах (`update-replay.e2e`, `waiting-input.story.ts`, `test-bot-transport.ts`) — заменён там же; расхождение 8 перечисляло не все. Коммит `f79c0e9`.

### Шаг 1 — `dmg-test-designer` (Sonnet `high`, 2026-12-07)

473 тыс. токенов, 165 вызовов, 25 мин. Раннер и скрипты: 1945 pass / 66 fail + 4 файла без модуля (`update-keys`, `update-dispatcher`, `stale-buttons`, `chat-queues`) — все по существу. Новое: `src/ui/{stale-buttons,update-dispatcher,update-keys}.test.ts`, `chat-queues.test.ts` (`git mv`), e2e `stale-buttons` (21), `dev-persona` (15, H8), `community-groups` (9), `entry` (из `entry-bridge`, 27), `tests/snapshot-wish-compat.test.ts`; переписаны `log-level-command.test.ts` (`matches/answer`), `dev-persona.test.ts` (`command`); `ui-chat-world.ts` получил `receive(update)` (вне перечня брифа — нужно для e2e заглушки). Удалены e2e `learning-bridge`, `mentor-bridge`, `streams-bridge`; `courses-bridge` → `courses`, `peer-review-bridge` → `peer-review-write`; таблица «что защищал → где покрыто» — перенос в `summary.md` при коммите.

Контракты для шага 2 (выбор автора тестов, принят): `UpdateKeys.chat/isPrivate`; `StaleButtons({ api, logger }).intercept(update)` (не старая кнопка — тот же объект); `UpdateDispatcher(spec).receive`, `static install(bot, spec)`, `UpdateDispatcherSpec` с портами `dev?: { command, substitute }`, `admin?: { matches, answer }`; `LogLevelCommand.matches(update)`, `.answer(update)`; `DevPersonaPanel.command(update)`; `BotWorld.create(tag, { dev?, adminTelegramIds? })`.

Сомнения → оркестратор: (1) действие `want` экрана желания модуля (`module-wish.screen.ts`) без живой двери в чате — хвост Ф7; (2) снимок `courseWish` до Ф4 с `pending` без открытой анкеты — «Продолжи её…» без кнопки, тупик для человека — `dmg-data-keeper` шага 5; (3) тест «кнопки уведомлений `learning`» шёл через старый код — удалён по правилу отбора, логика `want` — `module-wish.scode.test`.

### Шаг 2 — `dmg-ui-author` (Sonnet, 2026-12-07)

139 тыс. токенов, 29 вызовов, 4 мин. Новое `src/ui/{update-keys,update-keys.const,stale-buttons,stale-buttons.types,update-dispatcher,update-dispatcher.types}.ts`, `chat-queues.ts` (`git mv`); `OpenSchoolBot.receive` — заглушка → гость → приём, без `enter`/`open`/`exits`; `LogLevelCommand.matches/answer` (без `install`); `DevPersonaPanel.command`; `main.ts` и `BotWorld` — через `UpdateDispatcher.install`; `UiChatPerson.last()` (по просьбе оркестратора: e2e заглушки его звали). Раннер и скрипты: 2076 pass / 11 fail (мост `transition-bridge-story` — 10, `arch-check` — погашенный C-DEBT-58); граф 593/997. Вне брифа: вход `/start` заглушки с `message_id: 0`, `date: 0` (данные нажатия в апдейт не идут). Сомнение `noStaticOnlyClass` у `UpdateKeys` → объект-константа по образцу `backend/stream/src/enrollment-attempt/enrollment-attempt-id.ts` (поручено шагу 3).

### Шаг 4 — оркестратор (2026-12-07)

Закрыты C-DEBT-41, -45, -57, -58, -70, T-DEBT-17, -19; C-DEBT-60 — Место `infra/**` и `assembly/src/**` (10 файлов), без триггера по C-DEBT-58; C-DEBT-62 — без места старого механизма; T-DEBT-15 — без `bot-transport.test.ts`, триггер сработал (разбор — Ф7). Ссылки на закрытые ID сняты из `layout.md`, `decisions.md`, `frontend.md`, `ui/controller-to-dmg-ui.md`, `roadmap/{controllers-transition,docs-from-graph,ui-screen-logic,discussion,metrics/metrics-system}.md`; полная правка этих документов — Ф7. `frontend.md` § 4 — «Приём апдейтов» вместо «Старый механизм и мост». `.agents-core/common.md` (зона `dmg-ui-author`) → `agents:sync`; скил `architecture` — без строки «UI (старый)».

### Шаг 3 — flash (`migrator`, 2026-12-07)

$0.11, 73 хода, 8 мин. ≈100 файлов удалено; grep-критерии п. 2, 3 (кроме `markdown-validator`), 12 пусты; `tsc`, biome чистые; `check` 6198/0 с первого раза. Отклонение — `shared/markdown-validator{,.test}.ts` оставлены: оракул тестов живой `safeConvert` (`markdown.test.ts`), удалить — потерять 63 теста; принято, сужение `markdown.ts` — хвост Ф7. `tests/worlds/*.test.ts` правок не потребовали. README капсулы — раздел «Как получена капсула» вместо «Перегенерация». Коммит `27dc14b`.

### Данные — `dmg-data-keeper` (flash, 2026-12-07)

$0.09. `error` нет. (а) `data/bot/*` никто не читает и не пишет; старт их не ищет. (б) Снимки бесед — формат не тронут, мост снимков не писал; старый `courseWish` до Ф4 → «Экран обновился.» и свежий вид. (в) Бэкап не меняется. (г) Логи заглушки и диспетчера без данных человека. (д) Откат на код до Ф5 безопасен при Р-8 A. (е) `bun run backup` до выкатки обязателен (Ф4 переписывает `data/questionnaires`), миграция не нужна. `warn`: экран `pending` без открытой анкеты — «Продолжи её…» без действий (появилось в Ф4) — реальность проверяется счётом на проде перед выкаткой (хвост «Выкатка» в `summary.md`). `info`: `platform/domain/docs/stream.md:77` ссылается на `data/bot/sessions.json` — Ф7.

### Безопасность — `dmg-security-auditor` (Sonnet, 2026-12-07)

96 тыс. токенов, 29 вызовов, 2 мин. Находок `error` нет. (а) один путь на каждый вид апдейта, `main.ts` и `BotWorld` собирают одинаково; апдейты вне `allowed_updates` идут беседе без очереди — допустимо. (б) заглушка данных кнопки не читает и не логирует, чужого не регистрирует. (в) dev-подмена только вне production; `/log_level` — по автору после подмены. (г) `answer`: чужая анкета, закрытый вопрос, повтор, подделанный `questionCode` — отказ, тесты есть; экран желания читает только свой список. (д) уведомления простоя — респонденту, без чужих данных. `warn`: (1) окно повтора команды после падения — DEBT-UI-18 пакета, триггер сработал, `FileReplayStore` при случайном `requestId` беседы ничего не отсеивает — вопрос Нурболату `q_w5x7pic8mu`; (2) `String(err)` в `main.ts:314` при остановке; (3) нет теста UC `getQuestionnairesByUser` на чужого и гостя; (4) получатель уведомлений простоя (`respondentId`) — проверить тест. (2)–(4) — круг правок после ревью.

### Ревью — `dmg-reviewer` (Opus `high`, 2026-12-07)

Блокирующих нет. `major` (TST-08): `community-groups.e2e` повторяет `open-school-bot-community.test.ts` и `telegram-guests*` — оставить три сквозных (вступление в сообщество, в группу студентов, `my_chat_member`); `dev-persona.e2e` — блок «без dev» и :134, :184, :202, :217, :257 дублируют юниты — оставить :113, :174, :193; `streams-catalog.e2e:72` — дубль `stream-catalog.scode.test.ts`. `minor`: дубли `update-dispatcher.test.ts:348,379`, параметры `stale-buttons.test.ts:69-79`, `log-level-command.test.ts:217`, `stale-buttons.e2e:281`, `entry.e2e:119,127`; `UiChatPerson.last()` не используется (в e2e свой `lastOf`); `parse` в `update-keys.ts` — член объекта; `UpdateKeys.chat` дважды в диспетчере; комментарий `main.ts:73-74` о `FileReplayStore` неверен; «два механизма» в трёх e2e; README раннера и корня; пути-примеры `core`/`bridge` в `ui-app-test-scanner.test.ts`. Вопросы: таблица 15 кодов e2e заглушки → сжать до 3–4 представителей (решение оркестратора: сжать — код смотрит только на `:`); `reply` собран дважды (`main.ts`, `BotWorld`) → строить в `UpdateDispatcher.install` из `bot.api` (решение: да).

Круг правок: код — `dmg-ui-author`, затем тесты — `dmg-test-designer`; плюс `warn` аудитора (2)–(4).

### Правки ревью (2026-12-07)

`dmg-ui-author` (43 тыс. токенов): `UpdateKeys.parse` — член объекта; ключ очереди считается один раз; `reply` строится в `UpdateDispatcher.install` из `bot.api` (`UpdateDispatcherInstallSpec`), `main.ts` и `BotWorld` его не собирают; комментарий `FileReplayStore` в `main.ts` верен (решение C по повтору); `String(err)` при остановке → имя ошибки; README; пути-примеры сканера. `dmg-test-designer` (72 тыс. токенов): −37 тестов по замечаниям, +2 UC `getQuestionnairesByUser` (чужой — `ACCESS_DENIED`, гость — `UNAUTHORIZED`), +1 `test.each` получателя уведомлений простоя (`respondentId`). `check` 6165/0.

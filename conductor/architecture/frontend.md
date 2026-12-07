# Фронт на `dmg-ui` в u7-school

**Назначение:** как устроен фронт на `dmg-ui` именно в этом проекте — эталон, оболочка бота, мост к старому механизму, понятия и запреты кода. Модель `dmg-ui` (сторис, экран, канал) — в пакете: `node_modules/dmg-ui/llms.txt`; слои фронта и пакеты — D-OS-7 ([decisions.md](./decisions.md)); раскладка, генератор и новый канал — [naming.md](./naming.md), «Фронт».

---

## 1. Слои и входы

- Описание — `@u7-scl/ui`, код модуля — `@u7-scl/fe-<m>`, канал — `@u7-scl/fe-<m>-<канал>`; ядро платформы для описания — `@u7-scl/kernel`. `@u7-scl/assembly` в пакетах фронта не импортируется.
- Общий код над доменом двух и более фронт-модулей — `@u7-scl/fe-app` (`frontend/app`, слой `fe-app`, D-OS-8): `CardGuard`, `ListPlace`, `Visible`, `LevelTitle`, `CountedNoun`, `ProgramTitle`, `StreamStatusMarks`, `RowLabel`, `PageWindow`, `StudyRecordStates`, `StudyStatus`, `StudyStatusLines`, `ProgressBar`; помощники тестов — только вход `@u7-scl/fe-app/testing` (`ReadStub`, ARC-15). Обратного импорта нет: `fe-app` не знает модулей и каналов (UI-29…31); исключение — слова чата `RowLabel`, `StudyStatusLines`, `ProgressBar` (общие для двух модулей, D-OS-8).
- Домен фронт видит только через входы пакета `@u7-scl/domain`: корень, `<m>/contract`; в тестах — ещё `<m>/testing` (`exports` в `platform/domain/package.json`).
- Разрешённые npm-пакеты по слоям — `overrides` в `biome.json`; места слоёв — секция `layers` `.dmg/config.json`.

## 2. Эталон — UI-модуль `school`

- Описание — `platform/ui/src/school/`: `school.ui-module.ts`, `explore-school/explore-school.story.ts`, `explore-school/school-*.screen.ts`.
- Код — `frontend/school/logic/src`: `school-codes.ts`, `explore-school/school-*.scode.ts`.
- Канал — `frontend/school/chat/src`: `school-chat.views.ts`, `explore-school/school-*.view.ts`.
- Сторис `explore-school` — хаб и три экрана («Инфо», «Отзывы», «Сообщество»): почему это экраны, а не сторис, — [school.md](../../platform/ui/docs/school.md) § 3.

## 3. Оболочка бота

- Каталог — `runners/u7-bot/src/ui/`: `open-school-bot.ui-app.ts`, `open-school-bot.graph.ts` (`OpenSchoolBotGraph`), `open-school-bot-codes.ts`, `open-school-bot-views.ts`. Вход графа проекта — `scripts/open-school.graph.ts` (`bun run graph`).
- Сигналы сообщества — `open-school-bot.community.ts`; действие сигнала — UC от имени системы (его пишут роли домена).
- Ссылки на экраны (`/link`, `/start <код>`) — `FileLinkStore` (`ui/file-link-store.ts`) за портом `LinkStore` пакета; каталог `${DB_DIR}/links/open-school-bot` (`OPEN_SCHOOL_BOT_LINKS`), файл `<код>.json` с адресом. Код — имя файла, поэтому формат (`LINK_CODE`) проверяет и хранилище; запись — временный файл и `rename`. Предела и срока нет: в хранилище попадает только адрес экрана, который домен человеку открыл (D-UI-132), — сотни записей. Пересмотр — экран со свободным параметром (поиск, текст).
- Тесты оболочки — `runners/u7-bot/tests/` (вне зон `NM-01`).

## 4. Старый механизм и мост

- Старый механизм — `runners/u7-bot/src/legacy-ui` (D-OS-5): оболочка `src/ui/` его не импортирует.
- Мост — `runners/u7-bot/src/bridge/`: `TransitionBridge` (порядок сборки), `SchoolBridgeController`, `CourseBridgeController`, `PeerReviewBridgeController`, `StreamBridgeController`, `LearningBridgeController`, `MentorBridgeController`; из старых контроллеров на нём остался один — `QuestionnaireController` (анкета). Выход сторис в старый механизм — строка `LEGACY_EXIT_CODES` (`bridge.const.ts`), выход внутри беседы — `CONVERSATION_EXITS`; чей апдейт — `UpdateRoutes` по пути старой сессии: на якоре моста — живому экрану беседы, иначе старому (в том числе его ожидающему вводу). Коды кнопок старых контроллеров, ведущих в беседу, — `bridge.codes.ts` (без импортов набора UI): `MENTOR_CODES.streams` — код кнопки «🛠️ Менторинг» прежних сообщений (список потоков ментора), `STREAM_BRIDGE_ANCHOR` и `MENTOR_BRIDGE_ANCHOR` — пути якорей мостов `stream` и `mentor`, их собирают оба моста; `LEARNING_CODES.hub` — код кнопки «🎓 Моя учёба» прежних сообщений, он же выход `study` экрана «Вы записаны» и «❌ Остаться» прежнего подтверждения ухода; якорь моста `learning` (`LEARNING_BRIDGE_ANCHOR`) — рядом со своим `LEARNING_BRIDGE` в `bridge.const.ts`: чужие контроллеры его не читают; `PEER_REVIEW_CODES` удалён вместе с кнопкой «💬 Отзывы» — она стала переходом между модулями.
- Следствия моста: `/start` (с любыми аргументами), команды точек входа и зарезервированные беседой `/help`, `/cancel`, `/back`, `/link` идут беседе, пока анкета не жива (`/link@бот`, `/link <текст>` — то же правило); при живой анкете (путь сессии `questionnaire/*`) `/help` и `/cancel` — у старого механизма, прочие команды — «Неизвестная команда»; старые кнопки `app:main-menu`/`app:help` ведут в меню беседы через мост `school`. Мост-контроллер `learning` ведёт старые коды учёбы на ближайший экран своего модуля — хаб, хаб и прогресс записи, — а программу и карточку потока — `delegate` мосту `stream` по живой записи актора (общий `ActiveStreamLookup`); ничего не исполняется: шаг не отмечается, «Да, покинуть» запись не снимает.
- Вход в беседу мимо моста (ссылка уведомления, кнопка беседы, `/start <код>`) ставит путь старой сессии на якорь `school:bridge:hold`, если беседа в этом апдейте написала в чат собеседника (`ChatWrites`, `chat-writes.ts`): иначе путь прежний и `/link` с текстом ушли бы старому — в том числе его ожидающему вводу — при живом экране беседы. Кнопка ушедшего экрана беседы (ничего не написано) якоря не ставит. Мост-контроллер `peer-review` открывает кампанию по коду прошлого сообщения, только если она среди живых кампаний человека, иначе хаб. Мост-контроллер `course` собирает адрес экрана из кода прежней кнопки каталога (`course:*`), id — только uuid, иначе каталог. Мост-контроллер `stream` ведёт старые коды потоков на ближайший экран и ничего не исполняет: подтверждающие коды (`…-confirm`, `activate`) открывают экран, где действие и подтверждение уже есть; `inactivity` поток ищет доменом (живая запись актора, прогресс студента) — не нашёл или id не uuid — каталог; «Студенты» и карточка студента — `delegate` якорю моста `mentor`. Мост-контроллер `mentor` ведёт коды прошлых сообщений менторинга (`mentor:*`: прежние «Мои потоки», монитор, карточка ментора) на ближайший экран — «Мои потоки» с фильтром, студентов потока, прогресс записи; карточку, программу, детали и мастер создания потока — `delegate` мосту `stream`; ничего не читает и не исполняет (итог и снятие открывают экран, где действие есть), битый код — «Мои потоки».
- Долг моста — `C-DEBT-58` ([code.md](../debt/code.md)). ID долга в строке кода вне `biome-ignore` ловит `DebtChecker` (ARC-12): в сообщениях проверок ссылайся на решения, а не на долг; точка входа графа, которую держит старый механизм, — комментарий «долг моста перехода» без ID.
- Тесты моста: сценарий туда и обратно — рядом с кодом моста по образцу `transition-bridge-story.test.ts`; e2e контроллера — на мост-контроллере (`runners/u7-bot/tests/e2e/school.e2e.test.ts`). Перенос следующего контроллера — [controller-to-dmg-ui.md](./ui/controller-to-dmg-ui.md).

## 5. Понятия и запреты кода

- Дата и время — `LocalZone` по зоне места (D-90); тексты — `TextBuilder`, без `MdText`; примеры вместо спеки — D-80.
- Данные приложения (сведения школы) — в конструктор кода через `<M>Codes.of(facts)`; тип данных сборки — в `logic` ([naming.md](./naming.md), «Фронт»).
- Запреты кода фронта (`UiCodeScanner`, `scripts/ui-code-scanner.ts`, в `arch:check`): `MdText`, `init(resolve)`, поля с `!:`, `AsyncLocalStorage` — данные и контекст идут в конструктор и параметром.

## 6. Ревью среза UI

- Машина: правила `UI`, `CH`, `TG` исполняет `bun run arch:check` (поставщики `dmg-ui` — во входе графа проекта), `NM-01` — тест; вручную их не перепроверяй. Состав гейта среза — `node_modules/dmg-ui/docs/process.md` § 4.
- Читаемость решения в графе (входы, общий экран, что граф не покажет) — `node_modules/dmg-ui/docs/process.md` § 3; ревью сверяет по рёбрам графа среза.
- Глазами — то, чего машина не видит: чеклист `node_modules/dmg-ui/docs/guides/frontend-tasks-status.md` § 5 и принципы [docs/ux.md](../../docs/ux.md).

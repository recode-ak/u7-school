# План: `main-menu-dmg-ui_20261207` — главное меню и `/start` на `dmg-ui`

> Черновик фаз — техразведка `dmg-tech-lead` (Sonnet, 2026-12-07), сборка и приёмка — Opus, 2026-12-07.

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md), токены — [token-economy.md](../../architecture/token-economy.md), перевод контроллера — [ui/controller-to-dmg-ui.md](../../architecture/ui/controller-to-dmg-ui.md). Образец — `mentoring-dmg-ui` ([spec](../../archive/mentoring-dmg-ui_20261206/spec.md), [итог](../../archive/mentoring-dmg-ui_20261206/summary.md)). Гейт фазы — `bun run check` (с `arch:check`, `dmg:check`), `graph` без нарушений. Коммиты — только файлы трека, явными путями, ветка `main-menu-dmg-ui`, без push. Пакеты — `dmg-core` `v0.13.0`, `dmg-ui` `v0.19.0`; правка пакета — только если спайк Ф1 найдёт пробел ([platform-edit.md](../../architecture/platform-edit.md)).

## Модели и усилие

- **Бриф — Sonnet** (`dmg-tech-lead`), **приёмка брифа — Opus**. **Red — Sonnet** (`dmg-test-designer`).
- **UI с видимым поведением — Sonnet** (`dmg-ui-author`). **Flash** — механика: удаление старого, перенос тестов, примеры и снимки по готовым экранам.
- **Ревью фазы — Opus.** Два красных круга flash по одной причине — шаг на Sonnet; по разным — разбор оркестратора.
- После каждого автора — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии брифа; перед коммитом — полный `bun run check`; строка расхода — «Пилот ролей» `summary.md`.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 База и спайк | Спайк — снимает запуск: доступность по `isSchoolMentor()`, изоляция отказа двери, `TelegramMenu`, `/start` при живой анкете, связь `home` ↔ модули | Sonnet `high` | — | спайк Sonnet `high` (код выбрасывается) | Opus (приёмка вывода) |
| Ф2 Модуль `home` | Стандарт — новый модуль UI, точка входа приложения | Sonnet `high` | Sonnet `high` | `gen ui-module` и примеры — flash; экран и доступность — Sonnet | Opus `high` |
| Ф3 Отзывы на хабах и C-DEBT-72 | По образцу — двери на готовых экранах по чтению UC | оркестратор | Sonnet | Sonnet | Opus |
| Ф4 Переключение входа | Стандарт — граница доверия: маршрутизация апдейтов, регистрация, админ-команда | Sonnet `high` | Sonnet `high` | Sonnet | Opus `high`; `dmg-security-auditor`, `dmg-data-keeper` |
| Ф5 Снятие старого меню | По образцу — механика по списку брифа | Sonnet | Sonnet (TST-08) | flash | Opus |
| Ф6 Машинные проверки | Стандарт — правило без образца, ложные срабатывания | Sonnet | Sonnet (пример нарушения) | Sonnet | Opus |
| Ф7 Документы и итог | По образцу | оркестратор | — | оркестратор; `documentarian` Sonnet | Opus |

Нурболата спрашиваем только о стратегическом (herald, таймаут 180 с, Автопилот).

## Риски

- **Связь `home` ↔ модули:** меню ведёт в хабы `school`, `courses`, `learning`, `mentoring`, а их «🏠 Меню» — обратно в `home`. Встречные связи модулей UI уже есть (`learning` ↔ `streams`); спайк Ф1 проверяет `arch:check` и граф (UI-37, DISC-UI-28). Запасной путь — выход `mainMenu`, разрешаемый в сборке раннера.
- **Отказ чтения одной двери:** сейчас упавший мост скрывает только свою кнопку; в `dmg-ui` отказ `load` может уронить весь экран меню. Спайк Ф1; без изоляции — меню без двери с `warn`, а не ошибка экрана.
- **`/start` посреди анкеты:** беседа отвечает, диспетчер ставит якорь `hold` — ввод анкеты снимается, как прежний `reopen`. Сценарий-тест в Ф4.
- **Старые кнопки прошлых сообщений:** `app:main-menu`, `app:help`, коды мост-контроллеров. Мост-контроллеры остаются приёмниками (Р-6); `app:*` — передача в беседу.
- **Сессии `data/bot`:** пути `app/menu`, якоря мостов после снятия меню не падают — тест на синтетической сессии; `data/` не читаем.
- **Снимки `data/conversations/`, ссылки `data/links/`:** смена входа `start` с хаба школы на меню — `dmg-data-keeper` в Ф4.
- **Регистрация гостя:** `ensure-registered.ts` срабатывал и на события групп старого механизма; `TelegramGuests` покрывает личный чат, группы сообщества и студентов — бриф Ф4 сверяет покрытие до удаления (T-DEBT-16).
- **`TelegramMenu` против `BotCommandMenu`:** раннер снимает списки областей «по умолчанию» и «личные чаты» (там команды пробных запусков на том же токене); пакет может этого не делать — спайк Ф1, при пробеле `BotCommandMenu` остаётся (Р-9).
- **Отзывы:** студент с живой кампанией, но без «🎓 Моя учёба» в меню (запись не возвращается `listOwnStudents`) потеряет вход — спайк Ф1 проверяет по домену.
- **Тесты состава меню:** `core/ui-app.test.ts`, `create-ui-app.test.ts`, `ui/open-school-bot*.test.ts`, мост-контроллеры `*.test.ts` (`menuButtons`), e2e `main-menu`, `transport`, `guest-registration`, `tests/helpers/legacy-school-hub.ts`, `test-bot-transport.test.ts` — перечень и судьба по TST-08 в брифах Ф4/Ф5.

---

## Фаза 1: База и спайк [checkpoint: f12960d]

- [x] Task: Базовая линия — `bun run check`, `CI=true bun test` (число тестов, время), `bun run graph` (узлы, рёбра), версии `dmg-core`/`dmg-ui`; числа — в `summary.md`. **Критерий:** числа записаны, всё зелёное до первой правки `279fba7`
- [x] Task: Бриф-спайк Ф1 (`dmg-tech-lead`) — вопросы: (1) доступность двери по `isSchoolMentor()`/админу в `availability` экрана; (2) отказ чтения одной двери не роняет экран меню; (3) `TelegramMenu` покрывает `BotCommandMenu` (снятие областей, `start`, `study`, `help`, `cancel`, `link`); (4) `/start` без параметра беседе при живой анкете — якорь `hold`; (5) переход `to` из экранов модулей в `home` и обратно — `arch:check`, граф; (6) кнопка «❓ Помощь» как действие экрана, отвечающее общей справкой; (7) студент с живой кампанией без записей `listOwnStudents`. **Критерий:** на каждый вопрос — ответ «как» или пробел пакета с местом правки `1d75e93`
- [x] Task: Спайк (Sonnet `high`) на копии в scratchpad — только вопросы брифа, код выбрасывается; вывод — в бриф Ф2/Ф4. **Критерий:** вывод принят оркестратором; пробел пакета — эскалация по `platform-edit.md` или запись в `debt.md` пакета `fd7da3a`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: База и спайк' (Protocol in workflow.md) `f12960d`

**Приёмка:** базовая линия в `summary.md`; ответы спайка на 7 вопросов записаны; решение о правке пакета принято. Готовит ФР-1…ФР-6.

## Фаза 2: Модуль UI `home` (Р-1, Р-3, Р-4, Р-10) [checkpoint: dcf6a19]

- [x] Task: Бриф Ф2 (`dmg-tech-lead`) — каркас `gen ui-module home` (D-OS-7), экран меню и сторис-корень, порядок дверей, доступность (Р-10), текст приветствия (Р-4), «❓ Помощь» и справка экрана (Р-3), точка `start` → меню, примеры по составам ролей (гость, студент, ментор школы, админ, студент-ментор, отказ одной двери); тесты, закрепляющие `entries.start` → хаб школы (`open-school-bot*.test.ts`, граф); приёмка — Opus. **Критерий:** бриф принят, перечень тестов «что защищал → где покрыто» `06d5d73`
- [x] Task: Red (`dmg-test-designer`) — состав и порядок по ролям (снимки превью), доступность, справка, вход `start`. **Критерий:** red падают по существу `23e1f5f`
- [x] Task: Реализация — каркас и примеры (flash), экран и доступность (Sonnet). **Критерий:** red зелёные, граф без нарушений, вход `start` графа — меню `23e1f5f`
- [x] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет `23e1f5f`
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Модуль UI home' (Protocol in workflow.md) `dcf6a19`

**Приёмка:** снимки меню по ролям, «Отзывов» в меню нет; гейт зелёный. Закрывает ФР-1, критерий 2.

## Фаза 3: Отзывы на хабах и C-DEBT-72 (Р-2, Р-11) [checkpoint: e9bce8c]

- [x] Task: Постановка (оркестратор) — дверь «✍️ Написать отзывы» на хабе «Моя учёба» (`frontend/learning/logic/src/my-study/study-hub.scode.ts`) по живым кампаниям с ролью субъекта и на «Мои потоки» (`frontend/mentoring/logic/src/my-streams/`) с ролью ментора; переход в хаб отзывов `write-reviews`; «➕ Создать поток» — по праву создания. **Критерий:** постановка в `plan.md` под задачей `27632fb`

### Постановка Ф3 (оркестратор, Opus, 2026-12-07; режим «По образцу»)

Вход: spec Р-2, Р-11, ФР-4, ФР-8, критерии 3 и 8; ответ Нурболата `q_ct6mi61mzi` (приёмка [f1-spike.md](./slices/f1-spike.md), В-2); S6 спайка — студента с кампанией без записей по домену нет; образец двери по чтению с изоляцией отказа — `frontend/home/logic/src/open-menu/home-menu.scode.ts` (`hasStudy`), образец экрана — [f2-home.md](./slices/f2-home.md). Сокращения: `L` = `learning`, `M` = `mentoring`, `PR` = `peer-review`. Отчёты ролей — в `slices/f3-reviews.md` (заводит оркестратор).

**Было → станет.**

| Где | Было | Станет |
|---|---|---|
| «🎓 Моя учёба» (`StudyHubScreenDef`) | отзывы — только кнопка «💬 Отзывы» старого меню (мост `PR`) | дверь `writeReviews` «✍️ Написать отзывы» → `ReviewHubScreenDef.at({ page: 0 })`; видна, если `getMyCampaigns` вернул кампанию с `myRole === 'subject'` и `progress.total > 0` |
| «📋 Мои потоки» (`MentorStreamsScreenDef`) | то же | та же дверь при кампании с `myRole === 'mentor'` и `progress.total > 0` |
| «➕ Создать поток» (`create`) | видна всем (C-DEBT-72) | `Availability.policy(StreamPolicy.rules.canCreate, subject, …)`: ментор школы — видна; админ, прочие, без субъекта — скрыта |
| `StreamPolicy` | только `@u7-scl/domain/stream` (index), фронту недоступен | экспорт из `stream/contract.ts` с JSDoc «кто и зачем» (D-104 `dmg-core`, guide `module.md`) |
| сторис `myStudy`, `myStreams` | `leads` без отзывов; `writeReviews` — корень графа | `leads` += `WriteReviewsStoryDef` (UI-24); `writeReviews` перестаёт быть корнем; `PR` — вспомогательный с источниками `L`, `M` (+ `streams` к `readScopeReviews`), UI-37 |

**Решения постановки (тактика, переиграть дёшево).**
- Признак «есть адресаты» — `progress.total > 0` (spec, путь человека п. 5): окно, где писать некому, двери не даёт.
- Чтение — `GetMyCampaignsUcDef` с `{}` (только живые окна — поведение UC), в `reads` обоих экранов; роль сверяется в коде экрана. Данные экрана — обязательное `reviews: boolean` с описанием (UI-14); у всех существующих примеров — `reviews: false`.
- **Отказ чтения кампаний скрывает только дверь** (`reviews: false`), экран не падает — как `hasStudy` меню. На «Моя учёба» кампании читаются после успешного `listOwnStudents`, во всех режимах (записи, список, «не записан»).
- Дверь «Мои потоки» — без проверки `isSchoolMentor()`: ментора отбирает вход «🛠️ Менторинг» (решение школы, C-DEBT-74); роль `mentor` в кампании уже значит «ментор потока». Через старые коды моста `mentor` экран видит и не-ментор — дверь у него скрыта (кампаний с ролью ментора нет).
- `MentoringSubject` расширяется до `Pick<ReadonlyAr<UserAr>, 'uuid' | 'isSchoolMentor' | 'isSchoolOrganizer' | 'isAdmin'>` (форма `StreamSubject` из `stream.policy.ts`); `LearningSubject` не меняется. Копии правила `canCreate` в UI нет (D-UI-98).
- Кнопка «💬 Отзывы» старого меню (`menuButtons` моста `PR`) в Ф3 остаётся — снимается в Ф4 вместе с кнопками остальных мостов; мост продолжает принимать старые коды (Р-6).
- Имя действия — `writeReviews` на обоих экранах (UI-21: с локальными не пересекается); подпись «✍️ Написать отзывы», своя `hint` (D-UI-107) — про открытое окно отзывов. Порядок в Def: «Моя учёба» — после `toStream`, до `toAll`; «Мои потоки» — после `create`. В виде беседы — отдельным рядом, вне групп `ViewRows`.

**Границы.**
- Домен (одна строка экспорта): `platform/domain/src/stream/contract.ts`.
- Описание: `platform/ui/src/learning/my-study/{study-hub.screen.ts,my-study.story.ts}`, `platform/ui/src/mentoring/my-streams/{mentor-streams.screen.ts,my-streams.story.ts}`.
- Код: `frontend/learning/logic/src/my-study/study-hub.scode{,.test}.ts`, `frontend/mentoring/logic/src/my-streams/mentor-streams.scode{,.test}.ts`, `frontend/mentoring/logic/src/mentoring-subject.ts`, тест-киты `L`/`M` (ответ `getMyCampaigns`, субъект ментора с ролями).
- Канал: `frontend/learning/chat/src/my-study/study-hub.view{,.test}.ts`, `frontend/mentoring/chat/src/my-streams/mentor-streams.view{,.test}.ts`.
- Оболочка: `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` и снимок; мировой тест — в `runners/u7-bot/src/ui/` (новый файл или существующий мир `L`/`M` — решает `dmg-test-designer`).
- **Не трогать:** `runners/u7-bot/src/{bridge,core,controllers,infra,legacy-ui}/**`, `platform/ui/src/peer-review/**`, `frontend/peer-review/**`, `backend/**`, `data/**`, `scripts/arch-check.ts`; домен — кроме строки экспорта.

**Тесты (red, `dmg-test-designer` Sonnet).**
1. scode «Моя учёба»: дверь видна при кампании `subject` с адресатами; скрыта — кампаний нет / только `mentor` / `subject` с `total: 0` / отказ чтения кампаний (экран открыт, данные записи на месте); нажатие → `ReviewHubScreenDef.at({ page: 0 })`.
2. scode «Мои потоки»: то же зеркально по роли `mentor`; `create` — видна ментору школы, скрыта админу (не ментору школы), обычному человеку и без субъекта.
3. Вид: дверь — отдельной кнопкой в порядке ряда (по одному тесту на экран; не дублировать scode).
4. Снимки превью: по новому примеру `reviews: true` на каждый экран; кейсы `mentorStreams` снимаются с субъектом — ментором школы (**существующие снимки не меняются**), плюс один снимок «без права создания».
5. Мир (живая беседа, фикстуры core-education): студент с живой кампанией видит дверь на «Моя учёба» и попадает в «💬 Мои отзывы»; ментор 1004 — дверь на «Мои потоки» и «➕ Создать поток»; админ 1005 — «Мои потоки» без «➕ Создать поток». Кампания — настоящими UC, как S6 спайка (`completeStudent` / `dropStudent` → событие → кампания). Без данных `data/`.

Тесты на схему `params`/`data` и состав Def не пишем (TST-09).

**Шаги и роли.**
1. Red — `dmg-test-designer` (Sonnet). Ожидание: падают по существу (двери и `reviews` нет, `create` видна).
2. Экспорт `StreamPolicy` — flash (`pi-role.ts dmg-domain-author`, метка `mm-F3-policy`), по точному указанию: экспорт + JSDoc.
3. Реализация — `dmg-ui-author` (Sonnet): описание, код, виды, примеры, снимки.
4. Гейт оркестратора: `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии; затем `dmg-reviewer` (Opus) по diff фазы; полный `bun run check` перед коммитом.

**Критерии приёмки.**
1. `bun run check` зелёный; `arch:check` 0 нарушений. C-DEBT-72: тест scode «`create` скрыт без права» зелёный; запись закрывается в Ф7 (её признак — шаг `done`, он остаётся и в исправленном коде, поэтому снятие — по тесту, признак при закрытии не проверяется).
2. `grep -n "writeReviews" platform/ui/src/{learning,mentoring}` — по одному действию на экран; `grep -n "WriteReviewsStoryDef" platform/ui/src/{learning,mentoring}` — в `leads` обеих сторис.
3. `grep -rn "isSchoolMentor\|canCreate" frontend/mentoring` — только `StreamPolicy.rules.canCreate` в `mentor-streams.scode.ts` (и тесты); копии правила нет.
4. `git diff --stat -- '*.snap'` — только добавленные снимки; существующие строки снимков не изменены.
5. Граф: без нарушений; `writeReviews` ушёл из `props.roots`; числа узлов и рёбер — в отчёт.
6. Границы: `git diff --name-only` — только файлы из «Границ»; `grep -rnE "legacy-ui|MdText|AsyncLocalStorage|[A-Za-z]!:"` по правленым файлам пуст.
7. Строка расхода — «Пилот ролей» `summary.md`.

**Правила.** UI-02, UI-03, UI-08, UI-11/12 (`getMyCampaigns`: `callers: ['user']`, `visible: true`), UI-14, UI-20, UI-21, UI-24, UI-28…UI-31 (`fe-learning`/`fe-mentoring` не видят `fe-peer-review`: дверь — через `@u7-scl/ui`), UI-36, UI-37; D-UI-29 (показ — не защита: `createStream` режет `canCreate`, отзыв — Policy `PR`), D-UI-98, D-UI-107; D-104 `dmg-core` (Policy в `contract.ts`); ERR-07; TST-05, TST-08, TST-09; NM-01; ARC-14.

**Риски.** Мир с кампанией — тяжёлая подготовка (UC завершения и событие): не уложится в ≤ 30 строк — один мировой тест на студента, ментор и админ — scode и снимки, решение записать в отчёт. Тип `Rule` с контекстом `canCreate` — если `policy` не принимает `{}`, автор берёт контекст по типу правила, без приведения `as`.
- [x] Task: Red (`dmg-test-designer`) — видимость двери (кампании нет / есть с ролью / есть с чужой ролью / отказ чтения), «➕ Создать поток» без права. **Критерий:** red падают по существу `5936dd0`
- [x] Task: Реализация (Sonnet); примеры и снимки. **Критерий:** red зелёные `5936dd0`
- [x] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет `5936dd0`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: Отзывы на хабах' (Protocol in workflow.md) `e9bce8c`

**Приёмка:** критерии 3 и 8 spec; гейт зелёный. Закрывает ФР-4 (двери), ФР-8.

## Фаза 4: Переключение входа (ФР-2, ФР-3, ФР-5, ФР-6) [checkpoint: c24eb23]

- [x] Task: Бриф Ф4 (`dmg-tech-lead`) — `UpdateRoutes` (`/start`, `/help`, `/cancel`; живая анкета), выходы `mainMenu`/`study` из `LEGACY_EXIT_CODES` → переходы, тексты `closed`/`unknownRef`, `app:main-menu`/`app:help` анкеты и старых сообщений → беседа, регистрация только `TelegramGuests` (покрытие против `ensure-registered.ts`), `/log_level` в оболочке раннера (Р-7), меню команд (Р-9 по выводу Ф1), кнопки меню мост-контроллеров сняты (`menuButtons` мостов `school`, `course`, `learning`, `peer-review`, `mentor`); тесты маршрутизации и мостов по TST-08; приёмка — Opus. **Критерий:** бриф принят — [slices/f4-entry.md](./slices/f4-entry.md)
- [x] Task: Red (`dmg-test-designer`) — маршруты команд (с анкетой и без), `/start` новым человеком регистрирует гостя, «🏠 Меню» из модулей и «⬅️ Меню» анкеты → меню беседы, старые `app:*`, `/log_level` админ / не-админ, сессия со старыми путями `app/menu` и якорями мостов не падает. **Критерий:** red падают по существу `ee27405`
- [x] Task: Реализация (Sonnet). **Критерий:** red зелёные; в `LEGACY_EXIT_CODES` только `questionnaire` `ee27405`
- [x] Task: `dmg-data-keeper` — снимки `data/conversations/` и `data/links/` после смены входа `start`, сессии `data/bot` (по схеме и фикстурам, живые данные не читать). **Критерий:** вердикт записан `ee27405`
- [x] Task: `dmg-security-auditor` — маршрутизация апдейтов, доступность дверей, `/log_level`, регистрация гостя. **Критерий:** находок `error` нет или закрыты `ee27405`
- [x] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет `ee27405`
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Переключение входа' (Protocol in workflow.md) `c24eb23`

**Приёмка:** критерии 1, 4, 5 spec; гейт зелёный.

## Фаза 5: Снятие старого меню (ФР-7, T-DEBT-16, T-DEBT-18, C-DEBT-60) [checkpoint: 2be839b]

- [x] Task: Бриф Ф5 (`dmg-tech-lead`) — список удаляемого: `AppController`, меню и команды в `U7BotUiApp` (что остаётся анкете), `core/u7-menu.ts`, `collectMenuButtons`, `ensure-registered.ts`, `BotCommandMenu` (по Р-9), `LegacySchoolHub` и e2e `main-menu`/`transport`/`guest-registration`, мёртвый код заготовки, поля `UiAppBundle`; тесты — «что защищал → где покрыто»; C-DEBT-60 — `#`/`public` в правленых файлах `core/**`, `infra/**`; приёмка — Opus. **Критерий:** бриф принят — [slices/f5-removal.md](./slices/f5-removal.md)
- [x] Task: Red/пересмотр тестов (`dmg-test-designer`) — стенд старого мира со своим `/start` (Р5-1, Р5-2), пять e2e анкеты без `AppController`, `ui-app.test.ts`, `u7-bot-ui-story.test.ts`, перенос P8-31; red — `create-ui-app.test.ts` (порядок без `app`, `UiAppBundle`); переписывать на беседу нечего (бриф, расхождение 2). **Критерий:** список согласован с брифом `e0aec11`
- [x] Task: Удаление (flash). **Критерий:** `grep` критерия 6 spec пуст; гейт зелёный `e0aec11`
- [x] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет `e0aec11`
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Снятие старого меню' (Protocol in workflow.md) `2be839b`

**Приёмка:** критерий 6 spec; строки TST-08 — в `summary.md`.

## Фаза 6: Машинные проверки (ФР-9, C-DEBT-65, TST-09) [checkpoint: 0230c6b]

- [x] Task: Постановка (`dmg-tech-lead`) — правило C-DEBT-65 (признак `isMentor\(\)|hasRole\('MENTOR'\)` в Корне вне `platform/domain/src/user/` и тестов) и TST-09 (тесты схемы `params` и состава приложения в `*.ui-app.test.ts`, DISC-OS-12) в `runProjectChecks` (`scripts/arch-check.ts`, образец — `scripts/ui-code-scanner.ts`); прогон по дереву — нарушения перечислить. **Критерий:** признаки и исключения заданы — [slices/f6-checks.md](./slices/f6-checks.md)
- [x] Task: Red (`dmg-test-designer`) — пример нарушения для каждого правила ловится, чистое дерево проходит. **Критерий:** red падают по существу `917636f`
- [x] Task: Реализация (Sonnet); найденные на дереве нарушения — исправлены или в долг. **Критерий:** `arch:check` зелёный `917636f`
- [x] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет `917636f`
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Машинные проверки' (Protocol in workflow.md) `0230c6b`

**Приёмка:** критерий 7 spec.

## Фаза 7: Документы и итог [checkpoint: 70e46e3]

- [x] Task: Долг — C-DEBT-58 переписан, C-DEBT-41 сужен, C-DEBT-65, C-DEBT-72 закрыты (T-DEBT-16, T-DEBT-18 — закрыты в Ф5), C-DEBT-60 — Место сужено. **Критерий:** `docs --check` зелёный [5009840]
    - C-DEBT-62: Корень расширен на `runners/**` (Место — `legacy-ui`, анкета, `bot-transport`), ссылки сняты в пяти тестах; T-DEBT-17, T-DEBT-19 — триггер и текст
- [x] Task: Документы — `controllers-transition.md`, `questionnaire-redesign.md` (что осталось на мосте), `release-check.md` (кейсы меню, отзывов, `/start`), `docs/ux.md` (если меняется принцип), `tech-stack.md` (если меняется меню команд), решения — `decisions.md`; заготовка `main-menu-dmg-ui.md` и кандидат в `tracks.md` сняты. **Критерий:** `docs --check` и `check` зелёные [a1ff472]
    - Решение D-OS-13; документы старого механизма — Sonnet-агент; `tech-stack.md`, `docs/ux.md` без изменений (меню и принцип в них не описаны)
- [x] Task: Справка меню (решение Нурболата, 2026-12-07) — блок «❓ Помощь» экрана `homeMenu` показывает не «что делает каждая кнопка», а «как со мной работать» по `docs/ux.md` (кнопки, ввод «След.»/«❌ Отмена» и продолжение, `/cancel`, `/link`, `/start`, уведомление со ссылкой, кнопки старых сообщений); 3–5 строк; примеры и снимки. Пакет — `discussion.md` `dmg-ui`: устройство беседы (ввод, команды) добавляет к `/help` канал, вместе с О-2. **Критерий:** снимки `home` с новым блоком; запись в `discussion.md` `dmg-ui` [6630326]
    - Текст блока — в виде канала; `hint` «Помощь» без фразы старой справки (страж `LEGACY_HELP`); `dmg-ui` — DISC-UI-32…35, правки DISC-UI-11, -12 (`5003573`)
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж. **Критерий:** регрессов нет [6cf0508]
    - 6801 pass / 0 fail, 311 снимков (база 6812/300: трек −32, слияние `main` +21); регрессов нет
- [x] Task: `summary.md` — «было → стало», TST-08, расход моделей, чек-лист ручной проверки, решения без ответа. **Критерий:** критерий 10 spec [6cf0508]
    - хвосты — `summary-tails.md`, T-DEBT-26; `dmg-ui` — `5f754ab`, `f934577`
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Документы и итог' (Protocol in workflow.md) [70e46e3]

**Приёмка:** критерии 9, 10 spec; хвосты приёмки разобраны (`summary-tails.md`).

# План: `courses-dmg-ui` — контроллер `courses` на `dmg-ui`

Spec — [spec.md](./spec.md). Черновик фаз — `dmg-tech-lead` (2026-11-26), расхождения spec с кодом внесены в spec (Р-4…Р-10, ФР-5…ФР-9). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), концепция UI/UX — D-OS-8.

## Порядок

1. Основа: спайк уведомлений и прав чтения, каркас модуля, UC «менторы курса».
2. `dmg-ui`: вход по адресу в беседе и `/link` — выпуск пакета.
3. Желания, затем каталог — экраны `dmg-ui` (из бота пока недостижимы).
4. Уведомления и экран приглашения — старые сторис уходят в той же фазе.
5. Мост, входы, ссылки в боте; затем удаление старого, документы, данные и финал.

Старый контроллер живёт до Ф6, новые экраны до Ф6 достижимы только из тестов — кроме уведомлений Ф5 (их ссылки открывают экраны `dmg-ui` напрямую).

## Модели и усилие

Р-3 spec: брифы и строгое ревью — Opus; по образцу и механика — DeepSeek flash (`scripts/pi-role.ts`, [deepseek.md](../../architecture/deepseek.md)); red-тесты и новое без образца — Sonnet; пакет и домен — Opus. Отступление от deepseek.md §2 (UI с сохраняемым поведением — flash, а не Sonnet) — по слову Нурболата; страхует строгое ревью Opus. Черновик брифа — `dmg-tech-lead` (Sonnet), приёмка — Opus.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 | **Спайк** — доставка `UiNotifier` в оболочке и права чтения от имени желающего снимает только запуск | tech-lead Sonnet `high` → Opus | Sonnet (UC домена) | `dmg-domain-author` Opus (UC); `gen` — flash `low` | Opus |
| Ф2 | **Стандарт** — API пакета и граница доверия (внешний вход) | Opus `high` | Sonnet `high` | Opus | Opus `high` + `dmg-security-auditor` |
| Ф3 | **Стандарт** — первое воплощение сторис с исходами UC в треке, эталон для Ф4–Ф6 | Opus | Sonnet `high` | `dmg-ui-author` Sonnet | Opus `high` |
| Ф4 | **По образцу** — экраны уровней по эталону Ф3 и `explore-school`; ветки этапов заданы тестами | Opus | Sonnet | `dmg-ui-author` flash | Opus `high` |
| Ф5 | **Стандарт** — первое уведомление проекта, доставка и получатели | Opus `high` | Sonnet `high` | `dmg-ui-author` Sonnet; удаление старых сторис — flash `low` | Opus `high` |
| Ф6 | **Стандарт** — граница двух механизмов, внешние ссылки, новое хранилище | Opus `high` | Sonnet | мост-контроллер по образцу `school` — flash; вход по адресу, `/link`, хранилище — Sonnet | Opus `high` + `dmg-security-auditor` |
| Ф7 | **По образцу** — удаление и документы по списку | Opus | — | `migrator` flash `low`; документы — скрипт и оркестратор; `dmg-data-keeper` flash | Opus; приёмка документов — `documentarian` + свежий читатель |

---

## Фаза 1: Основа — спайк, каркас, менторы курса [checkpoint: 7750cb0]

Закрывает: ФР-1, Р-9, Р-10; предпосылки критериев 2–4.

- [x] Task: Базовая линия
    - [x] `bun run check`, `CI=true bun test`, `arch:check`, `dmg:check`, `graph` — числа в `summary.md` («Базовая линия»)
- [x] Task: Бриф Ф1 со спайком (`dmg-tech-lead` → приёмка Opus)
    - [x] Бриф — [slices/f1-foundation.md](./slices/f1-foundation.md), решения приёмки П-1…П-7, В-1 решён (Нурболат: принять)
    - [x] Вопрос (а): `UiNotifier` в оболочке — а1–а4 «да», эскалации нет (бриф «Вывод спайка»)
    - [x] Вопрос (б): прав хватает (ответ из кода); блокер — `visible` у UC чтения (П-7, Ф3–Ф5)
    - [x] Место и `dependsOn` UC «менторы курса»: `stream`, `listCourseMentors`, `callers: ['system']` (П-2), новых связей нет
    - [x] Вывод спайка — в бриф, код спайка выбрасывается
- [x] Task: UC «менторы курса» (Стандарт домена) `07a3b5c9e`
    - [x] Red-тесты UC (`dmg-test-designer`, Sonnet)
    - [x] Реализация (`dmg-domain-author`, Opus), тесты состава модуля
- [x] Task: Каркас модуля `courses` (`dmg-core gen`, Sonnet — П-5 брифа) `f3dbe8ff6`
    - [x] Маркер `// gen:exports` в `platform/ui/src/index.ts` (набор и оболочка — руками, П-1 брифа); тесты `school` — свой набор (П-3)
    - [x] `gen ui-module courses` — **перенесён первым шагом Ф3** (П-8 брифа Ф1): пустой модуль в наборе — UI-37, пакеты `frontend/courses` без модуля в наборе — ARC-13
- [x] Task: Ревью Ф1 (`dmg-reviewer`, Opus) `fa401e940`
- [x] Task: Conductor - User Manual Verification 'Фаза 1' (Protocol in workflow.md)

Критерии приёмки Ф1:
- в брифе — ответы на (а) и (б) с выводом запуска;
- UC «менторы курса» покрыт тестами домена, `dmg:check` зелёный;
- маркер `// gen:exports` на месте, тесты `school` на своём наборе; `check`, `arch:check`, `graph` зелёные (модуль `courses` — в Ф3, П-8 брифа Ф1).

## Фаза 2: `dmg-ui` — вход по адресу в беседе и `/link` [checkpoint: aff9b36]

Закрывает: Р-8, ФР-7, критерий 6. Работа — в репо `~/dev/tools/dmg/dmg-ui` по разделу «Правка платформы `dmg-core`» ([architecture/index.md](../../architecture/index.md)).

- [x] Task: Бриф Ф2 (Opus `high`) `b26b1ff03` — [slices/f2-link-entry.md](./slices/f2-link-entry.md), П-1…П-11
    - [x] Вход `enter` с параметром → адрес экрана (паритет с общим путём `web-ui`); разбор — отказ значением (П-1, П-5); вход по адресу для моста — сигнал `open` (П-7)
    - [x] `/link`: сигнал беседы, ответ — ссылка на текущий экран; порт хранилища ссылок (код детерминирован от адреса, без срока); любой экран набора, без живого экрана — заметка (П-2, П-3, П-8)
    - [x] Telegram: `/start <код>` (лимит 64 знака), ссылка `t.me/<бот>?start=<код>`, `/link` в меню (П-4, П-6, П-9)
    - [x] Правила графа или проверки сборки (TG-04 + `link`); номер `D-UI-127` по `numbering.md`
- [x] Task: Red-тесты пакета (`dmg-test-designer`, Sonnet `high`) — в репо `dmg-ui`, коммит вместе с реализацией; отчёт — в брифе
- [x] Task: Реализация в пакете (Opus): ядро беседы, `tg-bot`, пример учебного проекта, документы (`channel-package.md`, `story-screen-notification.md`, `decisions.md`, `llms.txt`) — `dmg-ui` `9532ec8`
- [x] Task: Ревью и аудит (`dmg-reviewer` Opus `high`, `dmg-security-auditor`) — `error` нет, правки в `9532ec8`; хвосты для Ф6 — в брифе
- [x] Task: Выпуск пакета — `v0.9.0` (`086134a`, D-UI-128)
    - [x] `check` и `smoke` пакета зелёные; версия — минорная
    - [x] Push и тег — **с подтверждения Нурболата** (без таймаута; q_g1oghl3dak — «пушь и ставь тег»)
    - [x] Подъём u7-school на новый тег, `bun install`, `dmg:sync`, `agents:sync`; `check` зелёный; SHA пакета — в коммите u7-school
- [x] Task: Conductor - User Manual Verification 'Фаза 2' (Protocol in workflow.md)

Критерии приёмки Ф2:
- тест пакета: беседа открывает экран по коду ссылки; битый или чужой код — отказ без падения; ссылка не несёт прав (экран читается от открывшего);
- `/link` на экране с адресом печатает ссылку, повтор — та же ссылка;
- `D-UI-N` и документы пакета описывают вход и `/link`; u7-school на новом теге, `check` зелёный.

## Фаза 3: Желания [checkpoint: 8272809]

Закрывает: ФР-2 (желания), ФР-4, ФР-10 (желания), критерий 2 (часть).

- [x] Task: Бриф Ф3 (Opus): состав сторис по критериям, «было → стало» (Р-2, Р-6), выход «Продолжить анкету» с `courseId` — [slices/f3-wishes.md](./slices/f3-wishes.md), П-1…П-10
    - [x] Шаг доменной роли: `visible: true` у шести UC (П-5 брифа Ф3) — в коммите среза (UI-11)
    - [x] Первый шаг среза — каркас `courses` по разделу «Каркас» брифа Ф1 (п. 2–5, П-8): `gen ui-module courses runners/u7-bot`, доводка, `check` пакетов с `--pass-with-no-tests`, раздельные `of` / `ofSet` в `OpenSchoolBotCodes`; в набор — вместе с первой сторис
- [x] Task: Red-тесты (`dmg-test-designer`, Sonnet `high`) — 58 red, по ревью 24, коммит вместе с реализацией `4dc2760`
    - [x] `RuntimeKit`: выразить (без анкеты / с анкетой), `pending` → «продолжить анкету», `expressed` / `confirmed` → отмена с подтверждением, уже отменено; желание модуля (новое и `already-exists`)
    - [x] Примеры и снимки, CH-01
- [x] Task: Реализация (`dmg-ui-author`, Sonnet): Def, код экранов, представления `chat`, примеры `4dc2760`
- [x] Task: Ревью Ф3 (`dmg-reviewer`, Opus `high`) — эталон для Ф4–Ф6; `error` нет, major закрыты до коммита `4dc2760`
- [x] Task: Conductor - User Manual Verification 'Фаза 3' (Protocol in workflow.md)

Критерии приёмки Ф3:
- сценарии ФР-4 зелёные на `RuntimeKit`; `ExamplePreview` и CH-01 зелёные;
- в новых пакетах нет `legacy-ui`, `MdText`, `init(resolve)`, `!:`, `AsyncLocalStorage` (`UiCodeScanner`);
- строки «было → стало» — в брифе.

## Фаза 4: Каталог

Закрывает: ФР-2 (каталог), ФР-3, ФР-10 (каталог), критерий 2 (часть).

- [x] Task: Бриф Ф4 (Opus): экраны уровней, крошки, листание, ветки этапов, кнопка желания по статусу; логика навигации из `course-nav-resolver` — как сценарии, не как форма — [slices/f4-catalog.md](./slices/f4-catalog.md), П-1…П-13
    - [x] Шаг 0 — `visible: true` у `listCourses`, `getModuleSnapshot`, `getStepsByLessons` (П-5) — в коммите среза (UI-11) — 79bdd79
    - [x] Шаг 1 — описание: `gen` сторис `browseCourses` и пяти экранов, Def, схемы `shared/`, примеры — в коммите среза — 79bdd79
- [x] Task: Red-тесты (`dmg-test-designer`, Sonnet): курс, этап, модуль, проект, урок (заголовки шагов); этапов 0 / 1 / ≥2; крошки; соседи в родителе; статусы желаний одним `list-user-wishes` — 79bdd79
- [x] Task: Реализация (`dmg-ui-author`, flash, по образцу Ф3 и `explore-school`) — 79bdd79
- [ ] Task: Ревью Ф4 (`dmg-reviewer`, Opus `high`)
- [ ] Task: Conductor - User Manual Verification 'Фаза 4' (Protocol in workflow.md)

Критерии приёмки Ф4:
- сценарии ФР-3 зелёные, все три варианта числа этапов покрыты;
- переход «Хочу пройти курс» — `to` + `leads` в сторис желания (UI-03, UI-24);
- граф без нарушений UI-NN и CH-NN.

## Фаза 5: Уведомления и экран приглашения

Закрывает: Р-4, Р-7, ФР-5, ФР-10 (уведомления), критерий 3.

- [ ] Task: Бриф Ф5 (Opus `high`) по выводу спайка Ф1
- [ ] Task: Red-тесты (`dmg-test-designer`, Sonnet `high`)
    - [ ] `NotificationDef` приглашения и уведомления менторам: данные, ссылки, получатели (автор пропущен; ментор без Telegram — пропуск доставки)
    - [ ] Экран «приглашение на поток»: «Записаться» — выход с `streamId`, «Отменить желание» — переход
    - [ ] Сквозные: событие доходит до чата получателя через `UiNotifier`; повтор события отсеян; ссылка открывает экран приглашения; приглашение одно (старой подписки нет)
- [ ] Task: Реализация (`dmg-ui-author`, Sonnet): два уведомления и код, экран приглашения, `UiNotifier` в `OpenSchoolBot` и `main.ts`
- [ ] Task: Удаление `WishInviteStory` и `WishConfirmedStory` с тестами и регистрацией (flash `low`) — в той же фазе
- [ ] Task: Ревью Ф5 (`dmg-reviewer`, Opus `high`)
- [ ] Task: Conductor - User Manual Verification 'Фаза 5' (Protocol in workflow.md)

Критерии приёмки Ф5:
- тест: два ментора получают уведомление, автор пропущен, без Telegram — пропуск;
- `grep -rE "WishInviteStory|WishConfirmedStory"` по `runners/` пуст; на `WishEvents.invited` и `confirmed` по одному подписчику UI;
- снимки уведомлений и экрана приглашения; CH-01 зелёный.

## Фаза 6: Мост, входы, ссылки в боте

Закрывает: Р-5, ФР-6, ФР-8, критерии 2 (e2e), 4, 5.

- [ ] Task: Бриф Ф6 (Opus `high`): мост-контроллер `course`, вход по адресу из старого механизма, выходы с данными, `/link` в правиле «чей апдейт», хранилище ссылок (`data/<каталог>`, бэкап)
- [ ] Task: Red-тесты (`dmg-test-designer`, Sonnet)
    - [ ] «📖 Курсы» в главном меню (приоритет как сейчас) открывает каталог
    - [ ] `course:course-catalog:wish:<moduleId>` → экран желания модуля, желание фиксируется; прочие старые коды каталога → каталог
    - [ ] Выходы: «Продолжить анкету» → анкета курса; «Записаться» → запись на поток; главное меню
    - [ ] `/link` на экране `dmg-ui` → ссылка; `/start <код>` открывает экран у другого человека с его правами; битый код — отказ; `/link` на экране старого механизма — ответ без ссылки
    - [ ] `hub.test.ts` `learning` зелёный без правок
- [ ] Task: Реализация
    - [ ] Мост-контроллер `course`, кнопка меню, коды прошлых сообщений (flash, по образцу `SchoolBridgeController`)
    - [ ] Вход по адресу из `Handoffs`, выходы с `data` в `LegacyExits`, `/link` в `UpdateRoutes`, хранилище ссылок, `link` в меню команд, бэкап и `docs/backup.md` (Sonnet)
    - [ ] e2e курсов — на мост-контроллере
- [ ] Task: Ревью и аудит (`dmg-reviewer` Opus `high`, `dmg-security-auditor`)
- [ ] Task: Conductor - User Manual Verification 'Фаза 6' (Protocol in workflow.md)

Критерии приёмки Ф6:
- «➡️ Следующий модуль» и «🔁 Пройти модуль снова» фиксируют желание модуля (e2e);
- `/link` и переход по ссылке — e2e с двумя людьми; новый каталог данных — в бэкапе и списке данных `AGENTS.md`;
- `bot-dispatcher` и `update-routes` зелёные; аудит без `error`.

## Фаза 7: Удаление, документы, данные, финал

Закрывает: ФР-9, ФР-11, критерии 1, 7, 8.

- [ ] Task: Удаление старого (`migrator`, flash `low`)
    - [ ] `controllers/courses/**`, `course-nav-resolver`, `ui-spec.md`, `Routes.course.cancelWish*`, опция `courseController` в `create-ui-app.ts`
    - [ ] `content-nav.md` — перенос к `legacy-ui/content-nav/`, потребители `learning` и `streams`
    - [ ] Тесты: `tests/courses/*` и 11 e2e с `CoursesController` — пересмотр по TST-08, таблица «что защищал → где покрыто» в `summary.md`
- [ ] Task: Данные (`dmg-data-keeper`, flash): якоря `course/course-catalog` в сессиях `data/bot/`, снимки `data/conversations/` — только чтение
- [ ] Task: Документы (оркестратор, скрипт замен)
    - [ ] `controller-to-dmg-ui.md` (применение D-OS-8: уведомление со ссылкой, вход по адресу, выход с данными), `tasks-system.md`, C-DEBT-58 и долг проактива в `debt/code.md`, `controllers-transition.md` (переведён, ответы «Генератора фронта»), ссылки на `ui-spec.md` и `content-nav.md` в документах
    - [ ] Роль `dmg-ui-author` — находки пилота (в репо пакета, если правка роли)
- [ ] Task: Приёмка документов — `documentarian` и свежий читатель параллельно
- [ ] Task: Финальный гейт
    - [ ] `bun run check`, `CI=true bun test` — триаж красного, сравнение с базовой линией
    - [ ] `arch:check`, `dmg:check`, `graph`
    - [ ] `grep -rE "controllers/courses|CoursesController"` вне `conductor/archive` пуст
- [ ] Task: `summary.md`: «было → стало», «чего мост не воспроизводит», TST-08, решения без ответа, чек-лист ручной проверки на тестовом мире (`bun run dev:fixtures`, `dev-persona.ts`), расклад для общего релиза (второй аккаунт для `/link` и менторов)
- [ ] Task: Ревью Ф7 (`dmg-reviewer`, Opus)
- [ ] Task: Conductor - User Manual Verification 'Фаза 7' (Protocol in workflow.md)

Критерии приёмки Ф7:
- критерии spec 1, 7, 8 выполнены; удалены только отменённые и дубли — каждая строка в таблице TST-08;
- `dmg-data-keeper`: старые снимки и сессии читаются, миграции нет;
- приёмка документов без открытых расхождений (хвосты — по шагу «Хвосты приёмки» workflow.md).

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1, Р-9, Р-10 | Ф1 |
| ФР-7, Р-8 | Ф2 |
| ФР-2 | Ф3–Ф5 (брифы) |
| ФР-3 | Ф4 |
| ФР-4 | Ф3, Ф6 (вход из `learning`) |
| ФР-5, Р-4, Р-7 | Ф5 |
| ФР-6, ФР-8, Р-5 | Ф6 |
| ФР-9, ФР-11 | Ф7 |
| ФР-10 | Ф3–Ф5 |
| Критерии 1, 7, 8 | Ф7 (7 — и каждая фаза) |
| Критерий 2 | Ф3–Ф6 |
| Критерий 3 | Ф5 |
| Критерии 4, 5 | Ф6 |
| Критерий 6 | Ф2 |

## Риски

- Права на чтение данных приглашения от имени желающего — сняты в Ф1 (хватает). Блокер — `visible: true`: экраны читают только видимые UC (UI-12), сейчас видимы `listStreams`, `getUsersByIds`, `listScopeReviews`; `getStream`, `getCourse`, `getModule`, `listCourses`, `listUserWishes`, `createCourseWish`, `createModuleWish`, `cancelWish` — шаг доменной роли в начале Ф3–Ф5; правка Policy при этом — эскалация.
- Формат ссылок после выпуска дорого менять (коды в обращении) — бриф Ф2 и аудит.
- Двойная доставка приглашения, если старая сторис не удалена в Ф5 — критерий Ф5.
- flash на UI по образцу (Ф4, мост Ф6) — риск регрессий видимого поведения; страхуют red-тесты Sonnet и строгое ревью Opus; дважды упавший шаг — Sonnet.
- Тестовый мир не даёт второго аккаунта (менторы, `/link` у другого человека) — расклад для общего релиза.

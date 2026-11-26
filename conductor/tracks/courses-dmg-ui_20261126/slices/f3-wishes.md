# Бриф Ф3: желания — сторис желания курса и модуля на `dmg-ui`

Трек — [spec.md](../spec.md) (ФР-2, ФР-4, ФР-10), [plan.md](../plan.md) «Фаза 3». Режим — «Стандарт»: первое воплощение сторис с исходами UC в треке, эталон для Ф4–Ф6. Бриф — оркестратор (Opus), 2026-11-27; сверено с кодом: старые ветки желаний (`course-catalog.story.ts:176-202,586-715`), `ui-spec.md` W01–W05-M, Def UC `wish`, `WishAr`, `WishSelectionDqs`, образец `school`.

Экраны Ф3 из бота недостижимы (вход в приложение — Ф4–Ф6): сторис — в наборе `openSchoolUi`, не в `OpenSchoolBotUiAppDef`.

## Решения брифа

| # | Вопрос | Решение | Почему |
|---|---|---|---|
| П-1 | Сколько сторис | Две: `wishCourse` (желание курса) и `wishModule` (желание модуля), по экрану в каждой | Признаки `controller-to-dmg-ui.md` §2: свой исход (свой command UC), больше одного входа (курс — каталог Ф4 и приглашение Ф5; модуль — вход по адресу Ф6 и приглашение Ф5). Мастера нет: подтверждение отмены — `confirm` действия, а не экран |
| П-2 | Экран «желание» и его состояния | Экран один на цель, состояние — из текущего желания: нет активного → «Хочу»; `pending` → «Продолжить анкету»; `expressed` / `confirmed` → «Отменить желание». После действия — перечитать (`stayed`): экран сам показывает новый статус | Экран читает, действие пишет (D-UI-6); W03, W04, W05 шаг 2 старого — состояния одного экрана, а не отдельные экраны |
| П-3 | Чтение статуса | `listUserWishes` + `WishSelectionDqs.current(subject.uuid, target)` над `WishAr.readonly` (D-72, путь «агрегат на клиенте»); «можно ли отменить» — `WishAr.canCancel()`, а не сравнение строк статуса | Логика одна с прикладным слоем; вопрос «можно ли» — агрегату |
| П-4 | Общий код двух экранов | Сразу выносится: класс в `frontend/courses/logic/src/shared/` — по списку желаний, субъекту и цели отдаёт данные желания (статус, версия, `canCancel`) | D-OS-8: вынос при втором потребителе — он есть в этой же фазе |
| П-5 | Видимость UC (П-7 брифа Ф1) | Шаг доменной роли: `visible: true` у `getCourse`, `getModule`, `listUserWishes`, `createCourseWish`, `createModuleWish`, `cancelWish`. Policy, `callers`, ошибки не меняются — эскалации нет | UI-12; `visible` — только признак (D-94 `dmg-core`) |
| П-6 | Отмена | `cancel` — действие с `uc: cancelWish` и `confirm` («Отменить желание пройти курс?» / «…модуль?»), вход — цель и `expectedVersion` из прочитанного желания (D-57). `catches: [WISH_NOT_FOUND]` → перечитать (гонка: экран покажет «желания нет», без ⚠️) | Старый мастер из двух экранов — подтверждение и итог — сжимается в действие с подтверждением (Р-2) |
| П-7 | «Хочу» | `want` — `uc: createCourseWish` / `createModuleWish`; `done` — перечитать; `catches: [WISH_ALREADY_EXISTS]` → перечитать (гонка). `COURSE_NOT_FOUND` / `MODULE_NOT_FOUND` не перехватываются — вид отказа канала | Исход `questionnaire` отдельной ветки не требует: после перечитывания желание `pending`, экран говорит про анкету (Р-6) |
| П-8 | Выходы | `questionnaire` (данные `{ courseId }`, только курс) и `mainMenu` — на обоих экранах, по образцу хаба школы (действие + выход). Строки `LEGACY_EXIT_CODES` и приём `data` — Ф6 | Путь 4 (D-OS-8), Р-6; в Ф3 приёмника нет — выходы проверяет `RuntimeKit` |
| П-9 | Доступность | Альтернативы — `Availability.hidden()`: `want` — только без активного желания; `questionnaire` — только `pending`; `cancel` — только `canCancel`. `mainMenu` — всегда | Это не «отключено с причиной», а разные состояния экрана |
| П-10 | Порядок шагов | Каркас и Def (манифесты, примеры) — до red-тестов: тестам нужен пакет `frontend/courses/logic` и Def экранов. Коммит каркаса отдельно невозможен (UI-37, П-8 брифа Ф1) — каркас, Def, код, представления и тесты — одним коммитом | `workflow.md`, «Рабочий процесс задач», п. 5 |

## Границы

- Домен (шаг 0): шесть Def UC из П-5 в `platform/domain/src/{course,wish}/**/uc/`; тесты состава и графа — только если ломаются от признака.
- Каркас (по брифу Ф1, «Каркас», п. 2–5): `bunx dmg-core gen ui-module courses runners/u7-bot` → `gen story courses wish-course course-wish`, `gen story courses wish-module module-wish`; `platform/ui/src/courses/`, `platform/ui/src/index.ts` (маркер `// gen:exports`), `platform/ui/src/open-school-ui.set.ts`, `frontend/courses/{logic,chat}`, `runners/u7-bot/src/ui/open-school-bot-codes.ts` (раздельные `of` / `ofSet`, `coursesCodes()` — только в `ofSet`), `runners/u7-bot/src/ui/open-school-bot-views.ts` (если реестр представлений собирается по набору), `runners/u7-bot/package.json`, `bun.lock`. `package.json` пакетов — `scripts` по образцу `frontend/school/*`, `check` — `bun test --pass-with-no-tests` (Ф1, `bc6a2b617`), зависимости — по импортам (ARC-14).
- Снимки: `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` подхватывает модуль через `ofSet`; новый `.snap` — первым прогоном без `CI` (ловушка снимка, `story-screen-notification-run.md` §8).
- Не трогать: `OpenSchoolBotUiAppDef` (сторис — не в приложении до Ф4–Ф6), `controllers/**`, `legacy-ui/**`, `bridge/**`, Policy и `callers` UC, `data/`, пакеты `dmg-core` / `dmg-ui`.

## Def

Имена — по `naming.md` пакета; тексты — по `ui-spec.md` W01–W05-M с правками из «Было → станет».

**`CourseWishScreenDef`** (`courseWish`, `platform/ui/src/courses/wish-course/course-wish.screen.ts`):

- `params: v.strictObject({ courseId: F.uuid(...) })`;
- `reads: [GetCourseUcDef, ListUserWishesUcDef]`;
- `data`: `title` (курс), `wish` — `'none' | 'expressed' | 'pending' | 'confirmed'` (текущее активное или `none`), `version` (необязательная, для `expectedVersion`), `canCancel`;
- `actions`: `want` (🎓 Хочу пройти курс, `uc: CreateCourseWishUcDef`), `questionnaire` (▶️ Продолжить анкету, без `uc` → выход), `cancel` (🗑️ Отменить желание, `uc: CancelWishUcDef`, `confirm`), `mainMenu` (↩️ Главное меню → выход);
- `catches`: `WishErrors.ALREADY_EXISTS`, `WishErrors.NOT_FOUND`;
- `exits`: `questionnaire` (`data: { courseId }`), `mainMenu`;
- `hint` у экрана и действий — текст для человека (UI-13);
- `examples`: `none`, `expressed`, `pending`, `confirmed` (CH-01).

**`ModuleWishScreenDef`** (`moduleWish`, `platform/ui/src/courses/wish-module/module-wish.screen.ts`): то же без анкеты — `params { moduleId }`, `reads: [GetModuleUcDef, ListUserWishesUcDef]`, `data` — та же схема статуса (общая с курсом; у модуля анкеты нет — `pending` домен не даёт), `actions` `want` (`CreateModuleWishUcDef`), `cancel`, `mainMenu`; `exits: mainMenu`; `examples`: `none`, `expressed`.

**Сторис** (`StoryDef`, `callers: ['user']` — UI-01 по всем шести UC):

- `WishCourseStoryDef` (`wishCourse`, `goal`: «чтобы пройти курс, когда откроется набор»): `start` и `screens` — `CourseWishScreenDef`; `outcomes`: `questionnaire`, `mainMenu`;
- `WishModuleStoryDef` (`wishModule`, «чтобы пройти модуль, когда откроется набор»): `ModuleWishScreenDef`; `outcomes`: `mainMenu`.
- `leads` нет: в Ф3 обе сторис — корни набора (раздел, UI-37 не срабатывает; в приложении их нет — UI-07 не применяется). Связи появятся с источниками: каталог (Ф4), приглашение (Ф5).

**`CoursesUiModuleDef`**: `label` / `description` без `TODO` (UI-13), `screens` и `stories` — оба; `notifications` пусто.

**Код** (`frontend/courses/logic/src/`): `wish-course/course-wish.scode.ts`, `wish-module/module-wish.scode.ts`, общий класс П-4 в `shared/`, реестр `coursesCodes()` (функция, данных сборки нет — бриф Ф1, «Каркас», п. 5). `load`: чтение курса (модуля) — отказ закрывает экран (вид отказа); `listUserWishes` — отказ тоже закрывает: без статуса экран бессмыслен. Субъект — `context.subject.uuid`.

**Представления** (`frontend/courses/chat/src/`): `wish-course/course-wish.view.ts`, `wish-module/module-wish.view.ts`, реестр `coursesChatViews`. Текст по `wish` (таблица ниже); варианты — из вида, «Назад» не подменять (D-UI-108).

| `wish` | Курс | Модуль |
|---|---|---|
| `none` | 🎓 Курс «{title}». Нажми «Хочу пройти курс» — напишем, когда откроется набор. | 🎓 Модуль «{title}». Нажми «Хочу пройти модуль» — напишем, когда откроется набор. |
| `expressed` | 🎯 Желание пройти курс «{title}» зафиксировано. Напишем, когда откроется набор. | ✅ Записали на модуль «{title}». Сообщим, когда откроется набор. |
| `pending` | 📝 Анкета по курсу «{title}» пришла отдельным сообщением. Заполни её — и желание закрепится. | — |
| `confirmed` | ✅ Желание пройти курс «{title}» подтверждено анкетой. Напишем, когда откроется набор. | (как `expressed`) |

## Было → станет

| Было (старый `CoursesController`) | Станет | Вид |
|---|---|---|
| W03: «🎯 Твоё желание… зафиксировано!» отдельным экраном, только «↩️ Главное меню» | Тот же экран желания перечитан: статус, «🗑️ Отменить желание», «↩️ Главное меню» | упрощение (Р-2) |
| W02: курс с анкетой — экран гаснет без текста | Экран: «анкета пришла отдельным сообщением» + «▶️ Продолжить анкету» | Р-6 |
| W04: повторное «Хочу» при активном желании → экран «уже есть» | «Хочу» при активном желании скрыто; гонка `ALREADY_EXISTS` → перечитать | упрощение |
| `confirmed`: «📚 Ты уже обучаешься на этом курсе» | «✅ Желание подтверждено анкетой. Напишем, когда откроется набор» — `confirmed` значит «анкета пройдена», обучения ещё нет | текст (Р-2, без смены смысла домена) |
| W05: подтверждение — отдельный экран, итог — экран «отменено» + меню; «❌ Отмена» → карточка курса | `confirm` действия; после — перечитанный экран «желания нет» с «Хочу»; отказ от подтверждения — остаться на экране | упрощение |
| W05-M: «❌ Отмена» → главное меню | Остаться на экране модуля | упрощение |
| Гонка отмены: «ℹ️ Активного желания… уже нет» | Перехват `WISH_NOT_FOUND` → экран «желания нет», без ⚠️ | равноценно |
| Модуль: нажатие в `learning` сразу фиксирует желание («✅ Записали!») | Экран желания модуля; фиксация — нажатием «Хочу» (или мостом до входа — решение брифа Ф6, вопрос ниже) | Ф6 |
| «Мы напишем тебе, когда откроется набор» | сохраняется | — |

## Шаги

0. **Домен** (`dmg-domain-author`, Opus — Р-3): `visible: true` у шести UC (П-5). Гейт, `check`, коммит отдельно.
1. **Каркас и Def** (`dmg-ui-author`, Sonnet): `gen` (dry-run → сверка → `--write`), доводка по «Каркасу» брифа Ф1 п. 4, Def экранов, сторис и модуля с примерами; без кода экранов и представлений. Не коммитится.
2. **Red** (`dmg-test-designer`, Sonnet `high`): `RuntimeKit` (образец — `frontend/school/logic/src/explore-school/*.scode.test.ts`, `SchoolTestSet` — свой набор модуля, П-3 брифа Ф1).
   - Курс: `none` → `want` → `createCourseWish` в `ucs.calls`, `stayed`; исход `questionnaire` → перечитанный `pending`, доступен `questionnaire` → `exited` с `{ courseId }`; `expressed` / `confirmed` → `cancel` требует подтверждения (`confirm`), после — `cancelWish` с `expectedVersion`, `stayed`; `WISH_NOT_FOUND` → `stayed` (перехват); `WISH_ALREADY_EXISTS` у `want` → `stayed`; отказ `getCourse` → `refused`; доступность по состояниям (скрыто / доступно); `mainMenu` → выход.
   - Модуль: `none` → `want` (`createModuleWish`) → `stayed`; `already-exists` → `stayed`; `cancel` с подтверждением; отказ `getModule`.
   - Текущее желание — не первое в списке (отменённое той же цели раньше активного): статус по активному (П-3).
   - Общий класс П-4 — через тесты экранов, отдельный тест — только на ветку, которую экраны не различают (TST-09).
   - Отчёт: список сценариев, red — падения по отсутствию кода.
3. **Реализация** (`dmg-ui-author`, Sonnet): код экранов, общий класс, представления `chat`, реестры, снимки (`ExamplePreview`, первый прогон без `CI`), CH-01. Гейт → `check` → один коммит с шагами 1–2.
4. **Ревью** (`dmg-reviewer`, Opus `high`) — эталон для Ф4–Ф6: форма сторис, перехваты, доступность, общий класс, тексты.

## Критерии приёмки Ф3

1. Сценарии шага 2 зелёные на `RuntimeKit`; снимки всех примеров обоих экранов; CH-01 зелёный.
2. `UiCodeScanner`: в `frontend/courses/**` нет `legacy-ui`, `MdText`, `init(resolve)`, `!:`, `AsyncLocalStorage`.
3. `check`, `arch:check` (UI-NN, ARC-13, ARC-14), `dmg:check`, `graph` зелёные; прирост графа объяснён (модуль, 2 сторис, 2 экрана, рёбра `reads` / `invokes`).
4. `coursesCodes()` — только в `ofSet`; `OpenSchoolBotUiAppDef` без изменений; `TODO:` в `platform/ui/src/courses`, `frontend/courses` нет.
5. «Было → станет» — в брифе; в `summary.md` — ссылка (Ф7).

## Правила

`UI-01`, `UI-03`, `UI-06`, `UI-08`, `UI-09`, `UI-12`, `UI-13`, `UI-14`, `UI-19`, `UI-20`, `UI-21`, `UI-23`, `UI-25`, `UI-37`, `CH-01`, `NM-01` (`dmg-ui`); `TST-03`, `TST-08`, `TST-09`, `CODE-04`, `DOM-04` (`dmg-core`); `ARC-13`, `ARC-14`, `ARC-16` (проект). Решения: D-UI-6, D-UI-8, D-UI-20, D-UI-98, D-UI-105, D-UI-108; D-57, D-72 (`dmg-core`); D-OS-8.

## Риски

- UI-37 на модуле из двух корневых сторис без источников: по тексту правила — раздел, нарушения нет; проверка — первый `arch:check` шага 1. Красный — эскалация оркестратору (вариант: сторис в приложение не включать нельзя — тогда UI-07).
- `visible: true` у `getCourse` / `getModule` открывает их будущему web-каналу: Policy та же (`allowAll`, неопубликованный модуль — отказ `ModulePolicy`), новых данных не раскрывает.
- Анкета запускается UC и приходит сообщением старого механизма, пока живой экран — у беседы: что увидит человек, проверяется в Ф6 (мост).

## Вопросы на следующие фазы

- **Ф4 (тактика):** «🎓 Хочу пройти курс» на карточке каталога — переход на экран желания (лишнее нажатие: экран повторит «Хочу») или действие с `uc: createCourseWish` и `to` на экран желания (одно нажатие, запись — в сторис каталога). Решает бриф Ф4.
- **Ф6 (стратегия, Нурболату):** «➡️ Следующий модуль» / «🔁 Пройти модуль снова» из `learning` — открыть экран желания модуля (одно нажатие больше, человек видит, на что записывается) или мост фиксирует желание до входа по адресу (как сейчас, но мост вызывает UC). Критерий 4 spec читается в обе стороны.

## Отчёты

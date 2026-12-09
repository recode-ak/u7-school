# Итог трека `test-audit-u7_20261209` (ведётся по ходу)

## Базовая линия (2026-12-09, ветка `test-audit-u7` от `47d0354`)

`CI=true bun test`: **7118 тестов, 558 файлов, 0 fail, 379 снимков, 14974 `expect()`; 57,2 с.**

Время шагов `bun run check` (последовательно, машина разработчика):

| Шаг | с |
|---|---|
| `dmg:check` | 0,06 |
| `agents:check` | 0,03 |
| `docs:check` | 0,29 |
| `docs:links` | 0,05 |
| `docs:gen --check` | 0,39 |
| `lint` (biome) | 2,3 |
| `tslint` (`tsc --noEmit`) | 4,3 |
| `arch:check` | 0,92 |
| `gen:e2e` | 3,1 |
| `bun test` | 57,2 |
| **итого** | ≈ 68,7 |

Из 57 с тестов 51 с — `runners/u7-bot` (e2e на `BotWorld`).

## Модули: фаза аудита, тестов до → после

Число тестов — `CI=true bun test ./<модуль>` на базовой линии.

| Модуль | Фаза | Файлов | Тестов до | Время, с | Тестов после |
|---|---|---|---|---|---|
| `platform/domain` | 4 | 125 | 2078 | 0,43 | |
| `platform/kernel` | 4 | 2 | 49 | 0,13 | |
| `backend/stream` | 5 | 78 | 754 | 0,50 | |
| `backend/course` | 5 | 21 | 186 | 0,22 | |
| `backend/user` | 5 | 11 | 69 | 0,16 | |
| `backend/peer-review` | 5 | 13 | 92 | 0,19 | |
| `backend/questionnaire` | 5 | 16 | 91 | 0,21 | |
| `backend/wish` | 5 | 11 | 100 | 0,21 | |
| `backend/dossier` | 5 | 1 | 1 | 0,12 | |
| `frontend/streams` | 6 | 75 | 829 | 0,70 | |
| `frontend/learning` | 6 | 24 | 518 | 0,58 | |
| `frontend/app` | 6 | 11 | 123 | 0,16 | |
| `frontend/courses` | 6 | 12 | 84 | 0,35 | |
| `frontend/home` | 6 | 2 | 20 | 0,27 | |
| `frontend/mentoring` | 6 | 7 | 163 | 0,35 | |
| `frontend/peer-review` | 6 | 8 | 116 | 0,33 | |
| `frontend/questionnaire` | 6 | 8 | 129 | 0,34 | |
| `frontend/school` | 6 | 4 | 35 | 0,27 | |
| `runners/assembly` | 7 | 16 | 132 | 1,52 | |
| `scripts/` | 7 | 27 | 318 | 2,94 | |
| `authoring/w3school` | 7 | 6 | 16 | 0,33 | |
| `runners/u7-bot` | 8 | 80 | 1215 | 51,04 | |
| **итого** | | **558** | **7118** | | |

Json-репозитории `backend/*/src/infra/*.json-repo.test.ts` и `sync-stream-content.uc.test.ts` — сначала Ф3 (набор `VersionedRepository`), затем аудит своего модуля.

## Удалённые и слитые тесты

«что защищал → где покрыто (файл и `it`) / почему не нужно» — по фазам.

### Ф2 · `dmg-core` `03bed7f` (набор `RepoContract`)

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `task.json-repo.test.ts`: «записанный агрегат читается с той же версией» | круг записи | `RepoContract` С-1 |
| `task.json-repo.test.ts`: «две копии: вторая запись — VersionConflict» | сверка версии наследником | С-3, С-4 |
| `task.json-repo.test.ts`: «параллельные записи разных агрегатов не теряют друг друга» | замок записи | `src/app/uow/repository.test.ts:109`; соседи — С-4 |
| `task.json-repo.test.ts`: три выборки через `Bun.write` | фильтры `find*` | С-7 в `queries` (теперь и на фейке) |
| шаблон `gen aggregate`: «сохраняет и находит», «нет записи — undefined», «устаревшая версия — VersionConflict» | то же в каждом новом модуле | С-1, С-3 вызовом набора |

### Ф2 · `dmg-ui` `393a5b7` (T-DEBT-24; каждое — по мутации прод-кода)

| Тест | Что защищал | Где покрыто |
|---|---|---|
| `conversation-snapshot-disabled.test.ts`: строка `screen не целый` | атом `Count`, подключение к `disabled.screen` | `conversation-snapshot.test.ts` «мусор — не по схеме»: «дробный номер снимка»; подключение — строка «screen отрицательный» |
| `conversation-press-disabled.test.ts`: «причина длиннее ответа на нажатие — ответ один, обрезан стражем» | усечение ответа ≤ 200 | `telegram-disabled-story.test.ts`: «причина длиннее 200 единиц UTF-16…» (ловит и обход стража); `limited-messenger.test.ts`: «answer: текст обрезан по pressAnswer»; «один ответ» — остальные 11 тестов press-disabled |
| `example-telegram-preview.test.ts`: `taskList empty: … (callback_data, без disabled)` | форма кнопки отключённого | `telegram-disabled-story.test.ts`: «кнопка «🚫 Создать задачу» обычная…» (общий `TelegramKeyboard`); отсутствие `style` в перекрытии — только снимок «taskList empty» (главный владелец цвета) |
| `example-telegram-preview.test.ts`: `taskCard done: … (callback_data, без disabled)` | то же | то же; снимок «taskCard done» |

Оставлены по мутации: `ссылка не по шаблону` (единственный владелец подключения `Ref` к `disabled`), `нет name` и `нет screen` (различимы).

### Ф2 · `dmg-core` `75a6267` (образец пакета, В-6; учебный модуль 253 → 161)

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `task.ar`: round trip `snapshot` | круг снимка | П6; фреймворк (D-46) |
| `task.ar`: `complete` архивной, `archive` из `done`, `assign` архивной | таблица статусов | `complete`, `archive` — `rejects`/`from` в Def (MAN-12, `arch:check`); `assign` — свой страж `!isOpen()`, один отказ на метод остаётся (D-127: «выполненная — TASK_NOT_ASSIGNABLE»); успех `archive` из `done` — Job `archive-done-tasks` |
| `task.ar`: вопросы `isAssignedTo`, `isOwnedBy`, `isOpen`, `isActive`, `ownerId` | вопросы Ar | через потребителей: `task-release.dcs`, `task.policy`, `task.rules`, сценарии выборок `task.json-repo`; `ownerId` — геттер |
| `task.errors`, `task.events`, `task.state` (файлы) | коды, FQN, payload, `F.*`, `picklist` | П2, П7, Б-7, Б-8 — объявление; описания полей — MAN-01/02 (`arch-checker.test`: «учебный пример… без нарушений»), `make` — тесты `ErrorDef` |
| Def-тесты UC/ER в домене, оба `*.module.test.ts` домена | паспорт, `normalize`, `ArchChecker` | П5, Б-7, Б-18 — `arch-checker.test`, `state-docs.test` (`EXPECTED_PATHS`), `domain-provider.test`, `fields.test` |
| Policy «без субъекта» ×3 | правило без субъекта | `use-case-from-def.test`: «без человека (ER, Job) — … ACCESS_DENIED» |
| `user.ar`: `isActive` | вопрос Ar | `get-user.uc`: «активная — true», «удалённая — false» |
| UC `complete-task(s)`: администратор, чужая; «в архиве — TASK_ARCHIVED» | матрица ролей, статусов | `task.policy`: «администратор — allowed…»; П8 — `rejects` в Def, `task-completion.dcs` |
| UC: `UNAUTHORIZED` (6 файлов) | `callers` | `use-case-from-def.test`: «вид вызывающего не в callers → UNAUTHORIZED» |
| `complete-task`: версия «совпала» / «не прислана», `INPUT_VALIDATION` по `expectedVersion` | сверка версии, разбор входа | `use-case-from-def.test`; `fields.test` |
| `complete-tasks`: «пустой набор», «id не uuid» | разбор входа | `v.minLength(1)`, `task.policy`: «пустой набор — denied…»; `F.uuid` |
| `assign-task`: «тот же / другой исполнитель», «правило раньше перехода»; «не владелец» слит с D-58 | решения Ar, порядок | одноимённые в `task.ar`; `use-case-from-def.test`: «правило отказало → … execute не вызван»; «не владелец — ACCESS_DENIED, users не спрошен (D-58)» |
| `get-task`: «system без человека»; `list-*`: «порт спрошен по вызывающему» (слит), «задач нет» | Policy, выборка | тест фреймворка о правиле без субъекта; первый тест (чужая задача не в выходе); Б-12 |
| `get-user`: system ×2, о себе, администратор, без роли об удалённом, `USER_NOT_FOUND` до Policy, делегат ×2, гость, «query не пишет» | Policy, порядок, `callers` | «удалённая… системный вызов о другом — без Policy»; `user.policy`; `use-case-from-def.test` (порядок, заместитель); § 5.1 |
| ER: «своя и назначена себе», «задач нет», «чужая не изменена» | ветки DCS, поведение фейка | `task-release.dcs`; Б-12; Б-10 |
| Фасад: «Policy по исходному вызывающему», «ошибка UC как есть» | проводка фасада | `get-task.uc`: «по просьбе чужого — ACCESS_DENIED», «нет задачи — TASK_NOT_FOUND»; `module-facade.test`: «handle — … как есть» |
| Модуль: «собирает по карте», длинный smoke, `listTasks`/`listAssignedTasks` на реальном | состав, цепочка | `satisfies ModuleMap`; тесты UC; сценарии выборок `task.json-repo` |
| Сборка: «исполнитель не из users — через фасад», «getUser человеком» | цепочка дважды, UC одного модуля | «todo вызывает users через фасад…», `assign-task.uc`: «USER_NOT_FOUND от users как есть»; `user.policy`, `get-user.uc` |
| Шаблоны `gen`: «паспорт нормализуется», «собирает модуль», «создаётся», «привязана к своему Def», «пустой прогон», «нормализуется»; тесты шаблонов ×3 | заготовки-тавтологии | П13; тесты удалённых заготовок не нужны |

### Ф3 · json-репозитории на `RepoContract`

Общие строки (каждый файл, где тест был): «сохраняет и находит», «`findById` — `undefined`» → С-1; «`save` перезаписывает» → С-4; «устаревшая версия / две копии» → С-3, С-4; «занятый uuid» → С-2; «восстановленный без записи» → С-5; «битая запись» → С-6; «параллельные записи» → `dmg-core` `src/app/uow/repository.test.ts:109` (замок базы), соседи — С-4; фолбэк «без `updatedAt`/`version`» → не код репозитория, схема state (Б-9); «невалидный JSON» → поведение `JsonFile` (`dmg-core`); «корень не массив» (был только у `wish`) → тот же `v.parse(Rows)` в `rows()` наследника, что и битая запись: ломается вместе с С-6. Приём необязательных полей state чтением файла (round-trip записи с заполненными полями, «старая запись без поля») → не код репозитория и не своя логика схемы: `test-strategy.md` § 1, строка «state, схемы» (решено) — разбор полей исполняет фреймворк, поле держат объявление схемы и `tsc` у читателей; хранимые данные — тесты совместимости (`runners/u7-bot/tests/snapshot-*-compat.test.ts`); пробел «совместимость данных модуля `stream`» — не новый тест здесь (ревью Ф3, Б-8). Выборки без условий отбора («пустой список ids») — частный случай фильтра, ловят сценарии «отсутствующие пропускаются». Выборки `find*` → С-7 в `queries` (настоящий и фейк). Ниже — по файлам, только то, что не укладывается в общие строки.

| Файл | Тестов до → после | Фейк: выборки на `where` / `on: 'real'` | Особое |
|---|---|---|---|
| `wish/…/wish.json-repo.test.ts` | 16 → 14 | `findAllByUserAndTarget` (`isFor`) переведён с `unanswered`; `findByUser`, `findAllByKind` уже были; `on: 'real'` нет | «module не смешивается с course» → сценарий `findAllByUserAndTarget: module`; проверено мутацией `isSameTarget` и фейка |
| `course/…/course.json-repo.test.ts` | 35 → 34 | `findByIds` на `where`; `findAll` — `on: 'real'` (сортировка, `limit`) | «строгий формат», «инварианты программы (Р2)» ×8 → `platform/domain/src/course/course/course.state.test.ts` «CourseState — прежний формат записи», «CourseProgramInvariant — инварианты программы и меток»; `findAll` разложен на сценарии по случаям; «пустой список» — общий абзац |
| `course/…/lesson.json-repo.test.ts` | 16 → 14 | `findByIds` на `where` (был порядок запроса — расходился с портом, поймал набор) | «пустой список» — общий абзац |
| `course/…/module.json-repo.test.ts` | 22 → 28 | `findAll` — `on: 'real'` | рост: `findAll` — сценарий на случай (был `it` с 3–4 `expect`), в том числе 5 случаев `tags` |
| `course/…/step.json-repo.test.ts` | 18 → 14 | `findByIds` на `where` (как `lesson`) | «виды шага» → `platform/domain/src/course/step/step.state.test.ts` «StepState — виды шага»: «принимает code-шаг без content», «принимает file-шаг»; «пустой список» — общий абзац |

| `stream/…/enrollment-attempt.json-repo.test.ts` | 12 → 8 | `findByPair` — было на `where` | порт без `findById` — подклассы в тесте (`stored` → `v.parse` → `restore`); «в файле только пара…, слова нет» → `record` слова не принимает, лишние ключи отбрасывает схема (фреймворк); пустой снимок — `enrollment-attempt.ar.test.ts` «пустая запись пары…»; «одна пара — одна запись» → С-2 |
| `stream/…/group-participant.json-repo.test.ts` | 13 → 8 | `findOutsiders` — было на `where` | «ничего лишнего» → `group-participant.ar.test.ts` «пустой участник…» (`toStrictEqual`); «round-trip с заявкой и входом» → приём необязательных полей `request`, `outsider` (общий абзац, Б-8) |
| `stream/…/group-review.json-repo.test.ts` | 10 → 6 | — | «ничего лишнего» → `group-review.ar.test.ts` «пустой круг…» |
| `stream/…/group-setup.json-repo.test.ts` | — → 6 | — | новый: теста не было (Р-2) |
| `stream/…/stream.json-repo.test.ts` | 13 → 26 | `findAll` на `where` по ключам (был `unanswered`); `findTopicsDue`, `findTopicsToAnnounce`, `findByIds` — были | «completedAt, topic… читаются» → `stream.state.test.ts` «принимает завершение и тему со сроком удаления», «принимает момент удаления темы…»; рост — выборки на двух репозиториях |
| `stream/…/stream-numerator.json-repo.test.ts` | 11 → 6 | — | «гонка двух первых выдач» → С-2; «ничего лишнего» → `stream-numerator.ar.test.ts` «пустой нумератор…»; «без lastNumber» → там же «записи без lastNumber: следующий номер — основание + 1» |
| `stream/…/student.json-repo.test.ts` | 19 → 20 | `findByStream`, `findByUser` на `where`; `findStudying`, `findGraduates`, `findWithOpenSession` — вопросы Ar (были `unanswered`) | «completionSource шага: round-trip, старая запись без поля» → приём необязательного поля (общий абзац, Б-8); «занятие переживает save» → `student.state.test.ts` «открытое и закрытое занятия читаются и сохраняются при разборе»; «completedAt и решение организатора» → там же «решение %s и completedAt…»; «старая завершённая без новых полей» → `student.ar.test.ts` «graduatedAt: у старой записи без completedAt — updatedAt»; «sentAt и completionDetails читаются» → формат — схема `StudentState`, не код репозитория: `completionDetails` в снимке — `student.ar.test.ts` «StudentAr.complete», `sentAt` — поле без своей логики (Б-8) |

| `peer-review/…/review-campaign.json-repo.test.ts` | 17 → 20 | `findActiveBySubject`, `findActiveByMentor` на `where` + `isExpired(at)` (были `unanswered`) | оставлен `describe` «ключ (скоуп, субъект, вид) на записи» (2) — `write` сверяет ключ, не только uuid; `sample` выводит `subjectId` из uuid (иначе С-4 бьётся о ключ); legacy-формат → Б-9 + `review-campaign.state.test.ts` «ReviewCampaignState — форма» |
| `peer-review/…/review.json-repo.test.ts` | 20 → 24 | `findByScopes`, `findByRecipient` — `on: 'real'` (фильтр — приватная `matches`) | оставлен `describe` «пара (кампания, автор, адресат) на записи» (1); legacy → Б-9; `legacyReview()` в `review.fixture.ts` удалён (осиротел) |
| `questionnaire/…/questionnaire.json-repo.test.ts` | 15 → 26 | `findByRespondent` на `where`; `findIdle` — `where` + `isOpen()`, `idleFor(at)` (были `unanswered`) | «старая запись обоих видов… ключей нет» → `questionnaire.state.test.ts` «QuestionnaireState — старая запись с черновиком и предупреждением»; likert → там же «числовая запись и ветки kind»; рост — выборки на двух репозиториях |
| `user/…/user.json-repo.test.ts` | 26 → 26 | `findByTelegramId`, `findByIds` на `where`; `findAll` — `on: 'real'` (сортировка, `limit`) | `findAll: limit` закрепляет uuid первых записей файла (было — только длина): `RepoQuery` не умеет «любые N» |

Фейки, получившие выборки на `where` вместо `unanswered`, больше не роняют тест UC, забывший задать ответ: осознанная цена «фейк ≡ настоящий» (В-5, D-128). Ревью Ф3 (Sonnet): 0 блокеров; 2 error и 3 warning — строки «где покрыто», исправлены здесь.

У контентных Ar `course` нет `create`: `sample` — подклассом `Aggregate` через `newState` (бриф Ф3, «Агрегат без `create`»).

### Ф4 · массовый проход `platform/domain` (по признакам § 6.3)

Разметка — `inventory/f4/markup.md` (flash); в массовый проход взяты только маркеры § 6.3 после сверки оркестратором, остальное — суждением по модулям. Пути — от `platform/domain/src/`.

| Признак | Тесты | Что защищал → почему не нужно |
|---|---|---|
| Б-7, состав модуля (В-1) | `course/course.module.test.ts`, `peer-review/peer-review.module.test.ts`, `questionnaire/questionnaire.module.test.ts` (2: состав, `visible`), `user/user.module.test.ts`, `wish/wish.module.test.ts`; `stream/stream.module.student.test.ts`: «состав: агрегаты, UC…», 5 `it` «… видны UI (UI-11)» (`visible`, `type`, `callers`) | список UC, `dependsOn`, ER, Job, `visible`, `callers` → снимок `docs/state/open-school/<m>/index.md` (`docs:gen --check`), `tsc`; D-126 |
| Б-7, состав приложения | `open-school.app.test.ts` (2: «состав приложения», «dependsOn — только входящие модули») | MAN-15 (`arch:check`), снимок `docs/state/index.md` |
| Б-11, Def против литерала | `questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts` (имя, расписание), `stream/student/job/session-sweep.job.test.ts` (расписание; `SESSION_REMINDERS_MINUTES_LEFT` ↔ `[20, 10]`) | расписание — Def Job, видно в снимке («Раз в 5 минут», «Раз в 2 минуты»); пороги напоминаний — константа против себя же; поведение порогов — `stream/student/student.ar.test.ts` «таймер 60 минут: тишина на 39-й, напоминания на 40-й и 50-й…» |
| Б-9, фолбэки `BaseEntityFields` | `course/step/step.state.test.ts`: `describe` «StepState — даты и фолбэки (D-36)» (3) | фолбэк `updatedAt`/`version` — фреймворк; «новый формат проходит как есть» — приём полей (Б-8) |
| Б-9, «без субъекта — denied» | 16 `it` в `wish.policy`, `module.policy` (2), `student.policy` (4), `review-campaign.policy`, `review.policy`, `questionnaire.policy` (2), `stream.policy` (4), `group-participant.policy`; строки `undefined` в `it.each` `questionnaire.policy` (`canAccess`, `canListFor`) и в `stream.policy` «чужой ментор…» | `dmg-core` `src/domain/policy/rule.ts:106` отказывает при `subject === undefined` до правила; тест фреймворка — `use-case-from-def.test` «без человека (ER, Job) — … ACCESS_DENIED» (Ф2). Оставлен `questionnaire.policy` `hasRespondent` «системный вызов без человека» — своё правило с текстом |
| Б-11, `label` | `stream/stream/stream.policy.test.ts`: «метка правила — все три вида субъекта» | `label` — объявление правила против того же литерала |

Не взяты в массовый проход: `*.marks.test.ts` (6) — снимок показывает «чувствительное» у полей state и UC, но не `F.service`, не ветки `variant` ответа анкеты и не payload событий и ошибок: суждение по модулю.

### Ф4 · `platform/domain/src/wish` (эталон, Opus xhigh): 154 → 82

Пути — от `platform/domain/src/`. Буква в скобках — мутация прод-кода, подтвердившая «где покрыто» (таблица мутаций — в отчёте шага, `inventory/f4/decisions-wish.md`, до архива трека).

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `wish/wish.ar.test.ts`: «новое желание в статусе %s, без событий», строка `expressed` | Б-6 | `create` копирует статус из входа | код по статусу не ветвится; оставлена строка `pending`: `wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» — ловит статус-константу (S) |
| `wish/wish.ar.test.ts`: «после restore pending-желание курса с пулом снова даёт анкету» | круг `snapshot` (пирамида, «Ar» — чего не повторять) | анкета выводится из state | класс входа — `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }»; анкету у восстановленного желания никто не спрашивает (единственный вызов — `backend/wish/src/wish/uc/create-course-wish.uc.ts:97`, сразу после `createForCourse`) |
| `wish/wish.ar.test.ts`: «pending module-желания — анкеты нет» | не может упасть | ветка `target.kind !== 'course'` в `questionnaire()` | проверка `kind` — сужение типа: без неё у цели-модуля `findCoursePool(target.courseId)` = `findCoursePool(undefined)` → `undefined`, тест зелёный (A: 154 из 154); состояние «модуль в pending» кодом создания недостижимо (`createForModule` — всегда `expressed`, переходов в `pending` нет) |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_CONFIRMABLE», строки `confirmed`, `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `confirm` | `WishArDef.transitions.confirm`: тип `RejectOf`, снимок `docs/state/open-school/wish/wish.md` (transitions), исполняет `transition`; метод в обход перехода — `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_ABANDONABLE», строки `confirmed`, `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `abandon` | то же; `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_ABANDONABLE» |
| `wish/wish.ar.test.ts`: «%s → cancelled», строка `confirmed` | Б-21 (`from`) | успех из второго статуса `from` | колбэк `() => ok()` статусы не различает, `from` — Def и снимок; успех — `wish/wish.ar.test.ts`: «expressed → cancelled» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_CANCELLABLE», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `cancel` | `wish/wish.ar.test.ts`: «из pending — WISH_NOT_CANCELLABLE» — ловит `cancel` в обход `transition` (P) |
| `wish/wish.ar.test.ts`: «%s → fulfilled», строка `confirmed` | Б-21 (`from`) | успех из второго статуса `from` | `wish/wish.ar.test.ts`: «expressed → fulfilled» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_FULFILLABLE», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `fulfill` | `wish/wish.ar.test.ts`: «из pending — WISH_NOT_FULFILLABLE» |
| `wish/wish.ar.test.ts`: «приглашаемое (%s) спрашивает о своей цели: курс или модуль», строки `expressed`, `confirmed` | Б-2 | `invitationTargets()` — своя цель по виду | единственный потребитель `WishInvitationDcs.matchQuestion`: `wish-invitation.dcs.test.ts`: «course-желания — вопрос о стартовых курсах, module — о том же модуле» |
| `wish/wish.ar.test.ts`: «неприглашаемое (%s) ни о чём не спрашивает и не приглашается», строки `cancelled`, `abandoned`, `fulfilled` | Б-1 внутри Ar | статусы стража `canInvite` у `invitationTargets`/`isInvitedBy` | таблица стража — один раз, у мутирующего метода: `wish/wish.ar.test.ts`: «из %s — WISH_NOT_INVITABLE, без событий и изменений» (I); проводка стража — «неприглашаемое (pending) не приглашается, даже если цель совпала» (B); `invitationTargets` — `wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет» (E) |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canConfirm` | Б-21 | статусы `canConfirm` = `from` `confirm` | Def и снимок; логика сверх статуса (вид цели) — `wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canAbandon` | Б-21 | = `from` `abandon` | Def и снимок; общий `can()` — `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canCancel` | Б-21 | = `from` `cancel` | Def; потребитель — `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canFulfill` | Б-21 | = `from` `fulfill` | Def; потребители — `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» (D), «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» (F) |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canInvite` | Б-1 внутри Ar (страж самописный, не Б-21) | таблица самописного стража | полная таблица у `invite`: `wish/wish.ar.test.ts`: «%s на курс: событие invited с целью-курсом, статус не меняется» (`expressed`, `confirmed`; I2), «из %s — WISH_NOT_INVITABLE, без событий и изменений» (`pending`, `cancelled`, `abandoned`, `fulfilled`; I) |
| `wish/wish.ar.test.ts`: «статус не читается снаружи — только вопросы и alreadyExists (D-39)» | Б-9 (§ 6.3 «`'status' in restore`») | статус не отдаётся наружу | `'status' in ar` проверяет устройство базового `Aggregate` (state закрыт фреймворком), а не поведение модуля; геттер статуса в `WishAr` — отступление от D-39, его держит ревью |
| `wish/wish.ar.test.ts`: «реализуемое (%s) спрашивает о своей цели: курс или модуль», строки `expressed`, `confirmed` | Б-2 | `fulfillmentTargets()` | единственный потребитель `WishFulfillmentDcs.question`: `wish-fulfillment.dcs.test.ts`: «курсы реализуемых желаний — одним батчем с модулем потока», «модули реализуемых желаний — одним батчем с модулем потока» (D) |
| `wish/wish.ar.test.ts`: «нереализуемое (%s) ни о чём не спрашивает», строки `pending`, `cancelled`, `abandoned`, `fulfilled` | Б-2, Б-21 | страж `fulfillmentTargets` | `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» (D) |
| `wish/wish.ar.test.ts`: «реализуемое (%s) — реализовано, если его цель среди целей зачисления», строки `expressed`, `confirmed` | Б-2 | `isFulfilledBy` — да | единственный потребитель `WishFulfillmentDcs.fulfill`: `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их» |
| `wish/wish.ar.test.ts`: «цели нет среди целей зачисления — не реализовано» | Б-2 | `isFulfilledBy` — нет при непризнанной цели | `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их» (`otherCourse` остаётся `confirmed`), «без ответа (вопроса не было) — ничего не реализует» |
| `wish/wish.ar.test.ts`: «нереализуемое (%s) — не реализовано даже при совпадении цели (идемпотентность)», строки `pending`, `cancelled`, `abandoned`, `fulfilled` | Б-2, Б-21 | страж `isFulfilledBy` | `wish-fulfillment.dcs.test.ts`: «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» (F) |
| `wish/wish.ar.test.ts`: «позже — да, раньше и одновременно — нет» | Б-2 | `isCreatedAfter` | единственный потребитель `WishSelectionDqs.latest`: `wish-selection.dqs.test.ts`: «активных нет — последнее созданное из всех», «несколько активных — последнее созданное» (C); граница «одновременно» — сомнение 6 |
| `wish/wish.invited.test.ts`: «приглашение на второй поток дописывает к первому» | Б-5, слит | дописывание `invitedStreamIds` | перенесён: `wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» |
| `wish/wish.invited.test.ts`: «повторное приглашение на тот же поток — WISH_ALREADY_INVITED, события нет» | Б-5, слит | второй страж `invite` | перенесён: `wish/wish.ar.test.ts`: тот же `it` (без `kind` — «Переписанные») |
| `wish/wish.invited.test.ts`: «уже приглашённое на этот поток желание — пустой reachQuestion, invite без приглашённых» | Б-5, слит | отсев `wasInvitedTo` в DCS | перенесён: `wish-invitation.dcs.test.ts`: тот же `it` |
| `wish/wish.invited.test.ts`: «приглашённое на другой поток — приглашается на этот» | Б-5, слит | отсев — по своему потоку | перенесён: `wish-invitation.dcs.test.ts`: тот же `it` (без проверки `invitedStreamIds` — «Переписанные») |
| `wish/wish.marks.test.ts`: «событие invited: addressee.telegramId не помечен» (файл удалён) | Б-15 | открытость `telegramId` | «поле не помечено» — некролог: открытость — умолчание (D-124 `dmg-core`); тест утверждал отсутствие метки, а не наличие — «Дыры снимка» нет |
| `wish/wish.state.test.ts`: «принимает валидную %s», строки «цель course», «цель module» | Б-8 | приём `variant` цели | разбор `variant` — фреймворк; форма цели — тип и снимок `wish.md` |
| `wish/wish.state.test.ts`: «отклоняет цель: %s», строки «неизвестный kind», «course без courseId» | Б-8 | отказ `variant` и обязательного `F.uuid` | разбор — фреймворк |
| `wish/wish.state.test.ts`: «принимает %s: даты как есть, version 0», строки «полная запись», «список uuid потоков» | Б-8 | приём полей и необязательного `invitedStreamIds` | разбор — фреймворк; хранимые записи — `runners/u7-bot/tests/snapshot-*-compat` |
| `wish/wish.state.test.ts`: «принимает %s: даты как есть, version 0», строка «запись без updatedAt и version» | Б-9 | фолбэк `BaseEntityFields` | фреймворк |
| `wish/wish.state.test.ts`: «отклоняет желание: %s», строка «не-uuid в invitedStreamIds» | Б-8 | отказ `F.uuid` | фреймворк |
| `wish/wish-questionnaire-owner.test.ts`: «чужой или битый owner (%s) — не наша анкета», строки «пустой объект», «не строка», «чужой формат», «null», «строка», «undefined» | Б-8 | отказ `v.object`, `v.string`, обязательного поля | разбор valibot — фреймворк; своя логика (порог `minLength(1)`, ветка `undefined`) — `wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» (T) |
| `wish/wish.rules.test.ts`: «желаний на цель нет — ok» | Б-12 | — | `find` по пустому списку, раннего выхода нет; ветка `ok` — `wish/wish.rules.test.ts`: «только неактивные — ok» |
| `wish/wish.rules.test.ts`: «есть активное %s — WISH_ALREADY_EXISTS со статусом существующего», строки `expressed`, `confirmed` | Б-6 | статус в payload; активность статуса | правило статус не читает, а переносит: оставлена строка `pending` — `wish/wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» (R); активность `expressed` — `wish-next-choice.dcs.test.ts`: «активное желание на модуль уже есть (выражено самим) — второе не создаётся» (Q2); `confirmed` — `wish-selection.dqs.test.ts`: «активное предпочитается более позднему неактивному» (Q1) |
| `wish/wish.rules.test.ts`: «чужое активное желание не мешает» | Б-1 | отбор по пользователю | ветка `WishSelectionDqs.current`: `wish-selection.dqs.test.ts`: «%s — нет текущего», строка «чужой пользователь и чужая цель» |
| `wish/wish.rules.test.ts`: «активное желание на другой курс не мешает» | Б-1 | отбор по цели | та же строка `wish-selection.dqs.test.ts` |
| `wish/wish.rules.test.ts`: «активное желание на модуль не мешает желанию на курс и наоборот» | Б-1 | вид цели | `wish-selection.dqs.test.ts`: «желание-модуль с тем же uuid, что у курса-цели, не считается»; «наоборот» шло с разными id — класс «другая цель» (строка выше) |
| `wish/wish.rules.test.ts`: «%s — ok» (`cancellable`), строка `confirmed` | Б-21 | `canCancel` = `from` `cancel` | Def; оставлено `wish/wish.rules.test.ts`: «expressed — ok» |
| `wish/wish.rules.test.ts`: «%s — WISH_NOT_FOUND с целью-курсом», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | то же | оставлено `wish/wish.rules.test.ts`: «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish-selection.dqs.test.ts`: «работает на ReadonlyAr — клиент решает тем же вопросом» | Б-17 | DQS принимает `ReadonlyAr` | `WishAr.readonly()` в рантайме — тот же `restore` (`dmg-core` `src/domain/aggregate/aggregate.ts:55`); тип держит `tsc` на рабочем коде (`wish/wish.rules.ts:36`, `frontend/courses/logic/src/shared/target-wish.ts:33`); класс входа — `wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)» |
| `wish/pools/course-pool.test.ts`: «для каждого курса из course.json возвращает валидный пул» | Б-11 | валидность пулов, поиск по ключу | проверял той же схемой, что `v.parse(CoursePoolsSchema, …)` при загрузке `wish/pools/course-pool.ts`: битый пул роняет импорт всех тестов модуля; удаление `v.parse` тест не ловил; поиск — `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }» (L) |
| `wish/pools/course-pool.test.ts`: «курс без пула — undefined» | Б-11 (однострочный геттер) | `pools[courseId]` для чужого id | `wish/wish.ar.test.ts`: «у курса нет пула — expressed, outcome instant, анкеты нет» (M) |

Слиты 4 теста `wish/wish.invited.test.ts` (Б-5, файл удалён): в `wish/wish.ar.test.ts` и `wish-invitation.dcs.test.ts` под теми же именами. Переписаны по Б-16 (мутация не роняла): «прежняя форма записи (courseId вместо target) — отказ» (в запись добавлен `createdAt`), ««не решил» без прежних желаний — ничего» (место `IN_COURSE`).

## Пилот ролей

Шаг → модель, усилие → итог; эскалации и смены усилия.

| Фаза · шаг | Модель, усилие | Итог |
|---|---|---|
| Ф1 · инвентаризация A | Opus, xhigh | 211 строк, 13 противоречий гайдов; 2 ошибки счёта (исправлены сверкой) — 11 мин, 242k |
| Ф1 · инвентаризация B | Sonnet, high | паузы e2e, повторы вид ↔ снимок, ручные кейсы; 3 ошибки (TST-04 «без таймеров», 25 → 21 e2e на `BotWorld`, «копии `open`») — 11 мин, 283k |
| Ф1 · инвентаризация C | Opus, xhigh | снимок закрывает довод D-67, «уровни проверки»; недооценил охват снимка — 11 мин, 254k |
| Ф1 · документ разбора | Fable, high | 17 строк сверки, 7 вопросов из ~30, 31 правка — 15 мин, 296k |
| Ф1 · правки `dmg-ui` | Opus, high | лист «Тесты UI» — 4 мин, 171k |
| Ф1 · правки `dmg-core` | Opus, high | D-126, D-127, «Уровни проверки», 11 гайдов — 8 мин, 215k |
| Ф1 · правки проекта | Sonnet, high | правки 21–30; нашёл, что `arch:check --strict` не проведён — 5 мин, 158k |
| Ф1 · ревью правок | Opus, xhigh | 3 error, 13 warning, 9 nit — 9 мин, 265k; главное — аудитор безопасности не читал снимок (В-1) |
| Ф1 · правки по ревью (пакеты) | Opus, high | все пункты — 4 мин, 111k |
| Ф1 · свежий читатель | Sonnet, по умолчанию | 15 из 15; разрыв маршрута UI — 2 мин, 111k |
| Ф2 · бриф набора (`dmg-tech-lead`) | Sonnet, high | API `RepoContract` (класс, `scenarios()` для мутантов), С-1…С-7, 13 мутантов, T-DEBT-24 по свойствам; 5 расхождений spec ↔ код, главное — `expectedVersion` вне репозитория (О-1 → А, решил оркестратор) — 7 мин, 154k |
| Ф2 · red набора (`dmg-test-designer`) | Sonnet, high | 17 тестов, 12 мутантов, красные по существу, типы чистые — 2 мин, 60k |
| Ф2 · green набора (`dmg-api-author`) | Opus, по умолчанию | все сценарии, мутанты пойманы, D-128, лист, шаблон `gen`; red не менял; одно исключение DOM-17 — 9 мин, 151k |
| Ф2 · T-DEBT-24 (`dmg-test-designer`) | Sonnet, по умолчанию | 4 теста и 1 строка удалены по мутациям, 3 кандидата брифа оставлены как единственные владельцы — 3 мин, 63k |
| Ф2 · образец пакета (`dmg-api-author`) | Opus, high | учебный модуль 253 → 161, `gen` 371 → 368, 13 гайдов; 5 сомнений, 2 — в хвосты — 15 мин, 308k |
| Ф2 · ревью `dmg-core` (`dmg-reviewer`) | Opus, по умолчанию | 0 error, 4 warning (устаревшие описания `gen`, шаблон фейка против D-128), 7 nit, 2 вопроса; перепроверено 14 из 24 строк «где покрыто» — 7 мин, 219k |
| Ф2 · ревью `dmg-ui` (`dmg-reviewer`) | Opus, по умолчанию | 0 error, 1 warning вне границ (→ DEBT-UI-71), 2 nit; 4 из 4 строк подтверждены — 2 мин, 72k |
| Ф3 · образец `wish` (`dmg-api-author`) | Sonnet, по умолчанию | 16 → 14, фейк по `isFor`, отклонений нет; проверка оркестратором (Opus) — 2 мутации пойманы |
| Ф3 · `course` (`dmg-api-author`, pi) | flash | эскалация «нет `create`» (верная; оркестратор — `newState` вместо правки пакета), второй заход — 4 файла, 91 → 90, мутация `limit` — $0.13, 49 ходов |
| Ф3 · `stream` (`dmg-api-author`, pi) | flash | 7 файлов с первого захода, 78 → 74 + 6 `group-setup`, эскалаций нет; одна неточная строка «где покрыто» (`sentAt`) поправлена оркестратором — $0.09, 32 ходов |
| Ф3 · `peer-review`, `questionnaire`, `user` (`dmg-api-author`, pi) | flash | 4 файла с первого захода, 78 → 96, эскалаций нет; своё поведение (ключ записи) оставлено верно — $0.12, 48 ходов |
| Ф3 · ревью (`dmg-reviewer`) | Sonnet | 0 блокеров, 2 error + 3 warning — все о строках «где покрыто» (приём полей state, «корень не массив», «пустой список»), код не менялся; 24 строки перепроверены — 3,5 мин, 114k |
| Ф4 · разметка `platform/` (`dmg-test-designer`, pi) | flash | 127 файлов; признаки путает (положительные переходы как Б-21, вопросы Ar как Б-8, пороги правил как Б-12) — массовый список сверен оркестратором и сужен до § 6.3 — $0.19, 70 ходов |
| Ф4 · массовый проход (`migrator`, pi) | flash | по точному списку, отклонений нет, 2078 → 2036 — $0.03, 25 ходов |
| Ф4 · эталон `wish` (`dmg-test-designer`) | Opus, xhigh | 154 → 82, 21 мутация прод-кода подтверждает «где покрыто», 3 слабых теста переписаны (Б-16), 8 уроков → бриф и чек-лист § 7 — 18 мин, 311k |

## Якоря

Тесты, названные в «где покрыто»: последующие фазы их не удаляют без переноса ссылки (`test-strategy.md` § 6.2 п. 7).

| Тест (файл: `it`) | Кто ссылается (фаза, строка удаления) |
|---|---|
| `platform/domain/src/course/course/course.state.test.ts`: `describe` «CourseState — прежний формат записи», «CourseProgramInvariant — инварианты программы и меток» | Ф3 `course.json-repo` |
| `platform/domain/src/course/step/step.state.test.ts`: «принимает code-шаг без content…», «принимает file-шаг» | Ф3 `step.json-repo` |
| `platform/domain/src/stream/stream/stream.state.test.ts`: «принимает завершение и тему со сроком удаления», «принимает момент удаления темы вместо самой темы» | Ф3 `stream.json-repo` |
| `platform/domain/src/stream/student/student.state.test.ts`: «открытое и закрытое занятия читаются…», «решение %s и completedAt читаются…» | Ф3 `student.json-repo` |
| `platform/domain/src/stream/student/student.ar.test.ts`: «graduatedAt: у старой записи без completedAt — updatedAt», `describe` «StudentAr.complete» | Ф3 `student.json-repo` |
| `platform/domain/src/stream/stream-numerator/stream-numerator.ar.test.ts`: «пустой нумератор…», «записи без lastNumber…» | Ф3 `stream-numerator.json-repo` |
| `platform/domain/src/stream/group-participant/group-participant.ar.test.ts`: «пустой участник…» | Ф3 `group-participant.json-repo` |
| `platform/domain/src/stream/group-review/group-review.ar.test.ts`: «пустой круг…» | Ф3 `group-review.json-repo` |
| `platform/domain/src/stream/enrollment-attempt/enrollment-attempt.ar.test.ts`: «пустая запись пары…» | Ф3 `enrollment-attempt.json-repo` |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.state.test.ts`: `describe` «старая запись с черновиком и предупреждением», «числовая запись и ветки kind» | Ф3 `questionnaire.json-repo` |
| `platform/domain/src/peer-review/review-campaign/review-campaign.state.test.ts`: `describe` «ReviewCampaignState — форма» | Ф3 `review-campaign.json-repo` |
| `dmg-core` `src/app/uow/repository.test.ts:109` (замок базы) | Ф2 `task.json-repo`, Ф3 общие строки |
| `platform/domain/src/stream/student/student.ar.test.ts`: «таймер 60 минут: тишина на 39-й, напоминания на 40-й и 50-й…» | Ф4 массовый, `session-sweep.job.test.ts` |
| `platform/domain/src/wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» | Ф4 `wish`: строка `expressed` того же `it.each` |
| `platform/domain/src/wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }» | Ф4 `wish`: «после restore…»; `course-pool.test.ts` «…валидный пул» |
| `platform/domain/src/wish/wish.ar.test.ts`: «у курса нет пула — expressed, outcome instant, анкеты нет» | Ф4 `wish`: `course-pool.test.ts` «курс без пула — undefined» |
| `platform/domain/src/wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» | Ф4 `wish`: строка `canConfirm` таблицы предикатов |
| `platform/domain/src/wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий», «из expressed — WISH_NOT_ABANDONABLE», «expressed → cancelled», «из pending — WISH_NOT_CANCELLABLE», «expressed → fulfilled», «из pending — WISH_NOT_FULFILLABLE» | Ф4 `wish`: строки Б-21 переходов |
| `platform/domain/src/wish/wish.ar.test.ts`: «%s на курс: событие invited с целью-курсом, статус не меняется», «из %s — WISH_NOT_INVITABLE, без событий и изменений» | Ф4 `wish`: строка `canInvite` предикатов; строки `cancelled`/`abandoned`/`fulfilled` «неприглашаемое…» |
| `platform/domain/src/wish/wish.ar.test.ts`: «неприглашаемое (pending) не приглашается, даже если цель совпала» | Ф4 `wish`: строки «неприглашаемое (%s)…» |
| `platform/domain/src/wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» | Ф4 `wish`: проверка `invitedStreamIds` в DCS-тесте |
| `platform/domain/src/wish/wish.rules.test.ts`: «только неактивные — ok», «есть активное — WISH_ALREADY_EXISTS со статусом существующего», «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» | Ф4 `wish`: Б-12 `unique`; строки `unique` и `cancellable`; `canAbandon`, `canCancel` |
| `platform/domain/src/wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» | Ф4 `wish`: строки Б-8 разбора `ownerInfo` |
| `platform/domain/src/wish/wish-selection.dqs.test.ts`: «%s — нет текущего» (строка «чужой пользователь и чужая цель»), «желание-модуль с тем же uuid, что у курса-цели, не считается», «находит активное, даже если оно не первое (завершённые раньше)» | Ф4 `wish`: Б-1 `unique`; «работает на ReadonlyAr» |
| `platform/domain/src/wish/wish-selection.dqs.test.ts`: «активных нет — последнее созданное из всех», «несколько активных — последнее созданное», «активное предпочитается более позднему неактивному» | Ф4 `wish`: `isCreatedAfter` (Б-2); активность `confirmed` |
| `platform/domain/src/wish/wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет», «курсы реализуемых желаний — одним батчем с модулем потока», «модули реализуемых желаний — одним батчем с модулем потока», «реализует желания, цели которых курс признал, и возвращает их», «без ответа (вопроса не было) — ничего не реализует», «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» | Ф4 `wish`: Б-2 `fulfillmentTargets`, `isFulfilledBy`; `canFulfill` |
| `platform/domain/src/wish/wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет», «course-желания — вопрос о стартовых курсах, module — о том же модуле» | Ф4 `wish`: Б-2 `invitationTargets` |
| `platform/domain/src/wish/wish-next-choice.dcs.test.ts`: «активное желание на модуль уже есть (выражено самим) — второе не создаётся» | Ф4 `wish`: активность `expressed` (`unique`) |

## Хвосты (к шагу «Хвосты приёмки»)

| Пункт | Откуда | Куда |
|---|---|---|
| `process/test-worlds.md` § 1, § 5 частично устарел (каталог `tests/fixtures/templates`, фазы миграции миров как будущие) | свежий читатель Ф1 | мелкая правка или п. 25 очереди |
| перенос в polis по `kinship.md`: каталог Б-n (Б-7 — «один тест состава», снимка нет), «Новая проверка проекта», скил `architecture`, строка `AGENTS.md`, якоря в `.agents-core/common.md` | правки проекта Ф1 | конец трека, чек-лист `kinship.md` polis |
| строка UC `testing.md` `dmg-core`: «порядок отказов — где он требование постановки» без указателя | свежий читатель Ф1 | закрыто: `dmg-core` `03bed7f` |
| `gen module` не кладёт тест состава, а проект без снимка по правилу его должен иметь | автор образца Ф2 | долг `dmg-core`: `docs gen` в каркас `init` или заготовка теста состава |
| `RepoContract.sample` требует незаписанный агрегат, а у контентных Ar (`course`, `lesson`, `module`, `step`) нет `create` — тест строит его подклассом `Aggregate` через защищённый `newState` | flash Ф3 (`course`) | `discussion.md` `dmg-core`: помощник «новый агрегат» в `dmg-core/testing` или `sample` по `restore` |
| помощника субъекта (`testUser(uuid, { admin })`) в `dmg-core/testing` нет — каждый тест собирает субъект сам | автор образца Ф2 | `discussion.md` `dmg-core` |
| `WishAr.create` вызывается только из тестов (`wish.ar.test.ts`, `sample` в `backend/wish/src/infra/wish.json-repo.test.ts:49`) | эталон Ф4 (`wish`) | Ф5 `wish`: `sample` на `createForModule`, затем `create` и его тест — Б-13 |
| дубли вне границ: `backend/wish/src/wish/er/{fulfill-wish,invite-wishers,wish-from-next-choice}.er.test.ts` повторяют ветки DCS (Б-1), `SERVER_INTERNAL` (Б-9); `runners/u7-bot/tests/wish/wish-legacy-records.integration.test.ts` — фолбэк (Б-9) | эталон Ф4 | Ф5 `wish`, Ф8 |
| `canInvite` — рукописная копия `from` (`expressed \| confirmed`); состояние «модуль в pending» недостижимо, но стерегут два места | эталон Ф4 | `discussion.md` проекта: `invite` переходом Def или `refine` в state — правка прод-кода вне трека |
| снимок `docs/state` не показывает `F.service`, ветки `variant` и payload событий и ошибок — тесты их меток единственный страж | оркестратор Ф4 | `discussion.md` `dmg-core`: колонка «Метка» для `F.service`, payload событий |

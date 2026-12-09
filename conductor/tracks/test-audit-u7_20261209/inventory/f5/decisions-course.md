# Решения Ф5 · course (суждение по UC + smoke модуля)

Тестов до → после: 180 → 162 (`CI=true bun test ./backend/course`): UC-тесты 90 → 71 (−19), `infra/*.json-repo.test.ts` 90 → 90 (Ф3, не тронуты), smoke +1.

После ревью Ф5 (`review-opus-high.md`, находки 3, 4): 162 → 164 — возвращены `get-steps-by-lessons` «автор модуля получает draft и archived…, ментор — только published» (выбор правила `canSeeUnpublished` — у UC) и `get-module` «опубликованный модуль: проекты-черновики видит автор, студент — нет»; их строки ниже устарели.
`CI=true bun test ./backend/course ./platform/domain/src/course` — 280 pass, 0 fail. `tsc --noEmit -p backend/course`, `biome check backend/course/src` — чисто.
Якорей `summary.md` § «Якоря» с путями в `backend/course/` нет. Прод-код и домен не менялись.

По признакам (−19): Б-1 — 9 (матрица ролей Policy: админ, ментор, роль AUTHOR; повтор правил DQS и Ar), Б-6 — 5, Б-8/Б-9 (`callers` `system`; «репозитории не читаются») — 2, Б-12 — 1, не может упасть — 1, + слияния (см. ниже). Убрано 12 строк литерала Def `expect(error.kind)` (урок 7); имена «kind not_found» поправлены.

## Мутации
Пути: `B` = `backend/course/src`, `D` = `platform/domain/src/course`. «Падает до» — на наборе до правок, «после» — после.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| A | `B/course/uc/get-courses-starting-with-module.uc.ts`: кандидат без `includesModule` остаётся | UC `кандидаты без модуля отбрасываются` | то же (строка «как есть» мутацию не роняла) |
| B | `B/course/uc/get-same-modules.uc.ts`: `.slice(0, 1)` после `filter` | UC `повторы сохраняются` | UC `возвращает кандидатов, равных модулю; повторы сохраняются` |
| C | `B/course/uc/get-course-by-module.uc.ts`: `firstIncluding` → `firstPublishedIncluding` | UC `курс в любом статусе…` (домен не падает: методы DQS целы) | не прогонял после (тест не менялся) |
| D1 | `B/module/uc/get-module.uc.ts`: `viewFor(true)` всегда | UC `проекты-черновики…`, `гость на черновике — ACCESS_DENIED` | UC `гость на черновике — ACCESS_DENIED` |
| D2 | то же: `viewFor(false)` всегда | UC `автор видит свой черновик`, `проекты-черновики…` | UC `автор видит свой черновик` |
| E | `B/lesson/uc/get-lesson.uc.ts`: модуль ищется по `lesson.uuid` | 7 из 9 UC, в т.ч. `модуль спрашивается по moduleId урока` | 4 UC (гость/автор/студент/гость-отказ) |
| F | `B/step/uc/get-step.uc.ts`: правило по `step.isPublished()` без модуля | UC `ментор и роль AUTHOR — ACCESS_DENIED…` | UC `ментор школы — ACCESS_DENIED, canSeeUnpublished` |
| G | то же: правило по `module.isPublished()` без шага | UC `DRAFT и archived шаг: ментор…`, `гость на черновом модуле` | те же |
| H | `D/module/module.policy.ts`: `canSeeUnpublished` без `isAdmin` | домен `canSeeUnpublished > админ, не автор — allowed` + UC `автор модуля и админ…`, `get-lesson: админ…` | домен `админ, не автор — allowed` |
| I | `canSeeUnpublished` + `hasAuthorRole` | домен `ментор с ролью AUTHOR, но чужой модуль — denied` + UC `ментор и роль AUTHOR…` | домен `ментор с ролью AUTHOR…` |
| J | `canSeeUnpublished` + `isSchoolMentor` | UC: `get-step` ×2, `get-lesson: ментор…`, `get-module-snapshot: system от имени ментора`, `get-steps-by-lessons: …ментор (роль)…`; **домен не падает** | UC `get-step` ×2 |
| K | `D/module-snapshot.dqs.ts`: неопубликованный шаг остаётся в `stepIds` | домен ×4 + UC `draft-шаг…`, `archived-шаг…`, `два шага — две записи` | домен ×4 + UC `draft-шаг…`, `два шага — две записи` |
| L | `D/module-snapshot.dqs.ts`: шаг без записи остаётся | домен `stepId без шага…` + UC `шаг, которого нет в репозитории…` | домен `stepId без шага…` |
| M | `D/lesson-steps.dqs.ts`: `summaryFor(true)` | домен ×2 + UC `автор… ментор (роль)…`, `право считается по модулю…` | домен ×2 + UC `право считается по модулю…` |
| N | `B/step/uc/get-steps-by-lessons.uc.ts`: `canSee = true` | UC `автор… ментор (роль)…`, `право считается по модулю…` | UC `право считается по модулю…` |
| S1 | `B/course.module.ts`: убрать `getCourse` из `useCases` | — (smoke не было) | smoke |
| S2 | `B/course.module.ts`: `courses` подменён `CourseRepoFake` | — | smoke |

Мутации прод-кода — одной командой с откатом копией; мутации `platform/` — под `flock /tmp/claude-1000/tau7-f5-mutation.lock`. `git status --short platform` после — пусто.

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `get-courses-starting-with-module.uc.test.ts`: «модуль первый в опубликованном курсе — кандидаты, включающие его, как есть» | Б-6 | отбор по `includesModule`, порядок | «кандидаты без модуля отбрасываются» (A: падает и до, и после; «как есть» мутацию не роняла), «порядок результата — порядок courseIds» |
| `get-same-modules.uc.test.ts`: «возвращает кандидатов, равных модулю» — слит с «повторы сохраняются» | Б-6 | `filter` по равенству | слитый `it` «…; повторы сохраняются» (B) |
| `get-same-modules.uc.test.ts`: «репозитории не читаются» | Б-9 | отсутствие чтений | ответ — свойство входа: проверяют все остальные `it`; чтение не меняет ответ, его наличие — не поведение |
| `get-module-place.uc.test.ts`: «система … получает то же место, что человек» | Б-8 | `system` в `callers` | `callers: ['user','guest','system']` в Def; `callers` — в снимке `docs/state/` |
| `get-module.uc.test.ts`: «опубликованный модуль: проекты-черновики видит автор, студент — нет» | Б-1 | `viewFor(allowed)` для проектов | домен `module.ar.test.ts`: `ModuleAr.viewFor — без/с правом…` (проекты); проводку `allowed` держат «автор видит свой черновик» и «гость… ACCESS_DENIED» (D1, D2) |
| `get-lesson.uc.test.ts`: «админ, не автор, видит DRAFT урок» | Б-1 | роль админа | `module.policy.test.ts`: `canSeeUnpublished > админ, не автор — allowed` (H) |
| `get-lesson.uc.test.ts`: «ментор (роль), не автор, DRAFT урок не видит» | Б-1 | ментор не видит черновик | `get-step.uc.test.ts`: «ментор школы — ACCESS_DENIED, canSeeUnpublished» + «DRAFT и archived шаг: ментор школы…» (J; домен J не роняет — «Дыра домена» 1); роль AUTHOR — домен (I) |
| `get-lesson.uc.test.ts`: «модуль спрашивается по moduleId урока» | Б-6 | `findById(lesson.moduleId)` | «опубликованный урок виден гостю», «автор… видит DRAFT», «модуля-владельца нет — MODULE_NOT_FOUND» (E) |
| `get-step.uc.test.ts`: «автор модуля видит DRAFT и archived шаг» | Б-6 | автор видит неопубликованное | выбор правила по статусу шага — G (ментор draft/archived); автор — домен `автор без роли AUTHOR — allowed`, UC «автор модуля — видит тело» (в неопубликованном модуле) |
| `get-step.uc.test.ts`: «ментор и роль AUTHOR» → один ментор; «автор и админ — видят тело» → один автор | Б-1 (строки `roleAuthor`, `admin`) | роли в `canSeeUnpublished` | домен: `AUTHOR… чужой — denied` (I), `админ, не автор — allowed` (H); оставлены `otherMentor` (J) и `author` |
| `get-module-snapshot.uc.test.ts`: «гость получает снимок опубликованного модуля» | Б-6 | гость + published | «снимок: проекты → уроки → stepIds (как есть)» (`anonymous`, ожидание точное) |
| `get-module-snapshot.uc.test.ts`: «system от имени ментора (роль), не автора, … ACCESS_DENIED» | Б-1 | ментор не видит черновик | `get-step` (J), домен `ментор (роль)… denied`; `SystemCaller` — рамка dmg-core |
| `get-module-snapshot.uc.test.ts`: «archived-шаг пропускается так же, как draft» | Б-1 | пропуск archived-шага | домен `module-snapshot.dqs.test.ts`: «draft и archived шаги не попадают…», «skipped: draft-шаг и archived-шаг…» (K); warn не зависит от вида пропуска (`warnSkipped` один путь) |
| `get-module-snapshot.uc.test.ts`: «снимок для ментора (роль), не автора, тот же … — права не влияют на состав» | не может упасть | независимость от прав | `ModuleSnapshotDqs(module, lessons, steps)` не принимает субъекта: ошибка выразима только сменой сигнатуры (тип) |
| `get-module-snapshot.uc.test.ts`: «шаг, которого нет в репозитории, в снимок не попадает» | Б-1 | `stepId` без шага | домен `module-snapshot.dqs.test.ts`: «stepId без шага среди переданных пропускается…» (L) |
| `list-modules.uc.test.ts`: «возвращает список опубликованных модулей» | Б-6 | `length 2` | «порядок ответа репозитория сохраняется» (3 опубликованных, точный список) |
| `get-steps-by-lessons.uc.test.ts`: «шаги урока: uuid, description и status — и только они» | Б-1 | форма элемента | домен `lesson-steps.dqs.test.ts`: «отдаёт только uuid, description и status шага» |
| `get-steps-by-lessons.uc.test.ts`: «автор модуля получает draft и archived шаги…, ментор — только published» | Б-1 | роль и статусы | `право считается по модулю каждого шага…` (N, M — проводка `allowed`), домен `lesson-steps.dqs.test.ts` (M), `module.policy.test.ts` (H, I), `get-step` (J) |
| `get-steps-by-lessons.uc.test.ts`: «заголовки опубликованных шагов — гостю» | Б-6 | гость читает опубликованное | `canSee.get(...)`-проводка — «модуль шага не найден — шаг пропускается» (`student`), «право считается по модулю…» |
| `get-steps-by-lessons.uc.test.ts`: «уроков нет — ни один модуль не запрашивается» | Б-12 | пустой вход | «модуль спрашивается один раз на различный moduleId» (точный список запросов) |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `get-lesson.uc.test.ts`: студент | убрано «, опубликованный виден (Ф4а)» из имени | Б-16: имя шире проверки (проверялся один отказ) |
| `get-step.uc.test.ts`: «DRAFT и archived шаг: ментор (роль)…», «ментор школы», «шага нет» | «ментор (роль)» → «ментор школы»; убрано «kind not_found» | `otherMentor` — ментор школы по списку, не роль (Б-16) |
| `get-same-modules.uc.test.ts` | см. слитый выше | — |
| `get-course/get-lesson/get-module/get-step/get-module-snapshot` | убраны `expect(error.kind)` (12 строк) | урок 7: литерал Def; код ошибки и `payload` остались |

## Новые
| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `backend/course/src/course.module.test.ts`: `dispatch: getCourse гостем читает курс с диска` | Модуль (smoke на настоящих `CourseJsonRepo`/`ModuleJsonRepo`/`LessonJsonRepo`/`StepJsonRepo` во временном каталоге) | S1 (UC не зарегистрирован), S2 (репозиторий курсов — фейк). ER и Job у модуля нет → `subscribe` и `runJob` не проверяются |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `backend/course/src/step/uc/get-step.uc.test.ts`: «ментор школы — ACCESS_DENIED, canSeeUnpublished» и «DRAFT и archived шаг: ментор школы — ACCESS_DENIED…» | удалённые «ментор» в `get-lesson`, `get-module-snapshot`, `get-steps-by-lessons` (J) |
| `platform/domain/src/course/module/module.policy.test.ts`: «админ, не автор — allowed», «ментор с ролью AUTHOR, но чужой модуль — denied» | удалённые строки `admin`/`roleAuthor` (H, I) |
| `platform/domain/src/course/module-snapshot.dqs.test.ts`: «draft и archived шаги не попадают…», «stepId без шага…» | удалённые «archived-шаг…», «шаг, которого нет…» (K, L) |
| `platform/domain/src/course/lesson-steps.dqs.test.ts`: «отдаёт только uuid, description и status шага» | удалённая форма элемента |

## Оставлено без правок (по решению, а не по разметке)
- «UC выбора курса» (`get-course-by-module`, `get-module-place`, `get-module-enrollment`, `get-courses-including-module`): **не дубль** `module-courses.dqs`: каждый `it` держит выбор метода DQS (`firstIncluding` против `firstPublishedIncluding`) или порядок `courseIds`; C — домен не падает. Оставлены оба `it` `get-course-by-module` (проводка `moduleId` и выбор метода — разные мутации).
- `get-course-enrollment:49`, `get-module-prerequisite:73` — схема выхода с `refine`: в домене теста этих `refine` нет (grep по `platform` пуст) → оставлены.
- Матрица Policy: оставлен один denied «гость» на UC (`get-module`, `get-lesson`, `get-step`, `get-module-snapshot`) + «студент» (`get-lesson`, `get-step` canReadStepBody, `get-module-snapshot` system-студент): строк «гость/студент denied» в `module.policy.test.ts` нет.
- `list-modules`: «автор видит свои черновики, чужие — нет» — решение по каждому модулю (контекст `{module}`), «limit применяется до отбора видимых» — своя логика UC.
- `get-module-snapshot`: «system от имени автора модуля получает снимок черновика» — единственный позитив для `SystemCaller` с `person` (потребитель `stream.createStream`).

## Дыры, дубли вне границ, сомнения
- **Дыра домена 1:** `ModulePolicy.canSeeUnpublished` — мутация «добавить `isSchoolMentor`» домен не роняет (`module.policy.test.ts` проверяет ментора ролью `MENTOR`, а не выжимкой школы; для `canSeeUnpublished` строки `inSchool` нет). Сейчас страж — `get-step.uc.test.ts` (два `it`); при следующем пересмотре `module.policy.test.ts` — добавить строку «ментор школы по списку, не автор — denied» и тогда UC-строки не нужны.
- **Дыра домена 2:** в `module.policy.test.ts` нет denied-строк для гостя/студента (`canSeeUnpublished`, `canReadStepBody`) — мутация «добавить роль» держится только UC-строками.
- **Дыра домена 3:** `refine` в `GetCourseEnrollmentUcDef.output` (`enrollable: true` без `startModuleId`) и `GetModulePrerequisiteUcDef.output` (`previous-not-passed` без `title`) в домене не тестируются; держат UC-тесты `схема выхода…`.
- Дубль вне границ: нет. Сомнений нет; `course` не имеет ER/Job — smoke одним `it`.

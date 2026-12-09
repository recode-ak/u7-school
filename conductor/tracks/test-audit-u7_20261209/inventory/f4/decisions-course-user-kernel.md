# Решения Ф4 · course, user, dossier, index.test.ts, kernel

> Ревью Ф4 отменило или поправило часть решений этого шага (возвращённые стражи, метки, Б-8, Б-13, ссылки «где покрыто») — итог в `decisions-review-fixes.md` и `summary.md` «Ф4 · правки по ревью»; при расхождении верен `summary.md`.

Тестов до → после (`CI=true bun test <путь>`):

| Модуль | Файлов | `it` до → после |
|---|---|---|
| `platform/domain/src/course` | 13 → 13 | 219 → 121 |
| `platform/domain/src/user` | 7 → 6 (удалён `user.marks.test.ts`) | 70 → 30 |
| `platform/domain/src/dossier` | 2 → 2 | 6 → 4 |
| `platform/domain/src/index.test.ts` | 1 → 0 | 1 → 0 |
| `platform/kernel` | 2 → 2 | 49 → 22 |
| **Итого** | 25 → 23 | **345 → 177** |

`CI=true bun test platform/domain platform/kernel` — 1902 pass, 0 fail (на момент прогона).

Пути — от `platform/domain/src/`, для kernel — от `platform/kernel/src/`. Буква в скобках — мутация прод-кода из раздела «Проверки». Прод-код не менялся (Б-13 не применён: см. сомнение 4).

## course

### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `course/course/course.ar.test.ts`: «курс без этапов и пустая программа черновика восстанавливаются», «несколько этапов с разными заголовками восстанавливаются» | не может упасть | `restore` не бросает | `not.toThrow` на валидных данных: удаление `v.parse(CourseProgramInvariant…)` в конструкторе их не роняет (G1: 0 fail); `restore` вызывают все остальные тесты файла. Сама проверка конструктора — «Дыра» 1 |
| `course/course/course.ar.test.ts`: «includesModule: модуль программы — true, чужой — false» | Б-2 | `includesModule` | потребитель — `ModuleCoursesDqs.firstIncluding` и `firstPublishedIncluding`: `module-courses.dqs.test.ts`: «единственный курс с модулем», «несколько курсов с модулем…», «draft и archived пропускаются» (C: инверсия — 11 fail) |
| `course/course/course.ar.test.ts`: «%s — записи нет», строка `draft` | Б-6 | `enrollmentStart` у неопубликованного | страж один (`isPublished()`); оставлена строка `archived`: «архивный курс — записи нет» (V1) |
| `course/course/course.ar.test.ts`: «опубликованный курс без программы — записи нет» | Б-12 | пустая программа | в `enrollmentStart` нет ветки по пустой программе: `moduleIds[0]` у `[]` даёт `undefined` |
| `course/course/course.ar.test.ts`: «курс без этапов — []» | Б-12 | `phases.map` на пустом | `map` без своей ветки; курс без этапов — `placeOf` в `course/course/course.ar.test.ts`: «первый модуль…», «средний модуль…» (`noStages`) |
| `course/course/course.ar.test.ts`: «этапы по одному модулю (как у фикстурного курса fafa…)» | Б-6 | срез `stages` | класс входа — «несколько этапов: срез программы от метки до следующей» |
| `course/course/course.ar.test.ts`: «stages() отдаёт копии: правка результата не меняет курс (DOM-17)» | не может упасть | копия `moduleIds` в `stages()` | `slice` всегда создаёт новый массив — удалить копирование нельзя, не переписав метод; копии на выходе `view()` — «view() отдаёт копии moduleIds и stages (DOM-17)» (V3) |
| `course/course/course.ar.test.ts`: «единственный модуль: и первый, и последний, соседей нет» | Б-6 | `placeOf` | `isFirst`/`isLast`/отсутствие соседей — «первый модуль…», «последний модуль…» (V2) |
| `course/course/course.ar.test.ts`: `it.each` «stage: …», строка «модуль первого этапа — index 0 и track этапа» | Б-6 | `stageOfModule`, этап с track | «один этап: stage { index 0, title, track }» |
| `course/course/course.ar.test.ts`: «предыдущий модуль берётся через границу этапов (линейный порядок, flatMap)» | Б-6 | `prevModuleId` через границу этапов | `prevModuleId` — `moduleIds[index - 1]`, этапы не читает; «средний модуль: prev и next», «несколько этапов: модуль второго этапа — index 1» |
| `course/course/course.ar.test.ts`: «одно и то же для любого статуса (вариант А С1: без Policy)» | Б-6 | `view()` не зависит от статуса | перенос значения: статус в «state-форма: поля курса…» теперь `archived` (не значение по умолчанию) — ловит константу (V4) |
| `course/course/course.ar.test.ts`: «CourseView: version обязателен, как у урока и шага» | Б-6, Б-8 | обязательность `version` | одна общая `VersionOut`; оставлено у модуля: `module/module.ar.test.ts`: «JSON Schema выхода требует version…» — см. сомнение 5 |
| `course/course/course.state.test.ts`: «принимает валидный курс» | Б-8 | приём записи | разбор — фреймворк |
| `course/course/course.state.test.ts`: «отклоняет: %s», строка «пустой заголовок» | Б-6 | `nonEmpty` | оставлены «заголовок из пробелов» (обрезка + `nonEmpty`) и «пустое описание» (поле описания) |
| `course/course/course.state.test.ts`: `PhaseVo`: «принимает метку %s» (`без track`, `с track`) | Б-8 | приём необязательного `track` | разбор — фреймворк |
| `course/course/course.state.test.ts`: `PhaseVo`: «отклоняет: %s» (`пустой заголовок`, `заголовок из пробелов`) | Б-6 | `trimmed` в `PhaseVo` | тот же `trimmed` в том же файле — «заголовок из пробелов» у `CourseState`; обрезка в `PhaseVo` — «заголовок обрезается по краям» |
| `course/course/course.state.test.ts`: «программа без этапов — валидный курс» | Б-6 | положительный путь инварианта | `first === undefined` — «пустая программа без этапов — валидный черновик» |
| `course/course/course.state.test.ts`: «один этап с первого модуля» | Б-6 | положительный путь | «несколько этапов: метки в 1-м и 3-м модулях» |
| `course/course/course.state.test.ts`: «пустая программа с этапами — отказ» | Б-6 | `phases.every(includes)` | «fromModuleId вне программы — отказ» (тот же `check`) |
| `course/course/course.state.test.ts`: «первая метка не на первом модуле — отказ», второе утверждение (`[M2, M3]`) | Б-6 | тот же `check` | первое утверждение в том же `it` (S1) |
| `course/course/course.state.test.ts`: «повтор модуля в программе — отказ», второе утверждение (`[M1, M1]` с меткой) | Б-6 | тот же `check` | первое утверждение (S3) |
| `course/lesson/lesson.ar.test.ts`: «archived — undefined» | Б-2 | статус `archived` у `viewFor(false)` | страж — `isPublished`: «%s — не опубликован» (`archived`); `W1` |
| `course/lesson/lesson.ar.test.ts`: «%s виден», строки `published`, `archived` | Б-6 | `viewFor(true)` | код по статусу не ветвится; оставлена `draft`: «черновик виден» (W1) |
| `course/lesson/lesson.ar.test.ts`: «представление — состояние урока: даты числами, version, шаги» | Б-9 | `view()` базового `Aggregate` | `view()` не переопределён — фреймворк; поля — тип `LessonView` |
| `course/lesson/lesson.ar.test.ts`: «порядок урока сохраняется; пустой урок — []» | Б-2, Б-12 | `stepIds()` | единственный потребитель — `LessonStepsDqs`: `lesson-steps.dqs.test.ts`: «порядок — по stepIds урока, не по порядку steps» (F: 8 fail); копию держит «наружу — копия…» |
| `course/lesson/lesson.ar.test.ts`: «lessonId, lessonTitle, stepIds — и только они», проверка `Object.keys` | Б-6 | набор ключей | `toEqual` строг к лишним ключам |
| `course/lesson/lesson.state.test.ts`: «принимает валидный урок и сохраняет поля» | Б-8 | приём | разбор — фреймворк |
| `course/lesson/lesson.state.test.ts`: «отклоняет заголовок %s», строка «пустой» | Б-6 | `nonEmpty` | строка «из пробелов» |
| `course/module/module.ar.test.ts`: «автор по authorId», «чужой uuid — не автор» | Б-2 | `isAuthoredBy` | единственный потребитель — `ModulePolicy.isModuleAuthor`: `module/module.policy.test.ts`: «автор без роли AUTHOR (MENTOR) — allowed», «ментор (роль), не автор — denied», «ментор с ролью AUTHOR, но чужой модуль — denied» (A: 6 fail) |
| `course/module/module.ar.test.ts`: «archived — undefined» | Б-2 | статус `archived` | `isPublished`: «%s — не опубликован» |
| `course/module/module.ar.test.ts`: «published — виден» | Б-6 | `viewFor(false)` для опубликованного | «published: только опубликованные проекты, черновые скрыты» (виден — иначе `view?.projects` пусто) |
| `course/module/module.ar.test.ts`: «archived виден» | Б-6 | `viewFor(true)` | `draft виден целиком` (W3) |
| `course/module/module.ar.test.ts`: «представление — состояние модуля: даты числами, version» | Б-9 | `view()` | фреймворк (как у урока) |
| `course/module/module.ar.test.ts`: «без тегов — tags не задан» | Б-12 | `summary()` — деструктуризация | ветки нет |
| `course/module/module.ar.test.ts`: «карточка: … и только они», проверка `Object.keys` | Б-6 | набор ключей | `toEqual` |
| `course/module/module.ar.test.ts`: `publishedOutline`: «проект published: projectId, projectTitle, lessonIds» | Б-2 | отображение полей | единственный потребитель — `ModuleSnapshotDqs`: «формат: projectId, projectTitle, lessons[…]» |
| `course/module/module.ar.test.ts`: `publishedOutline`: «порядок проектов модуля сохраняется» | Б-2 | порядок | `module-snapshot.dqs.test.ts`: «проекты — в порядке модуля» (E) |
| `course/module/module.ar.test.ts`: `publishedOutline`: «порядок lessonIds проекта сохраняется» | Б-2 | порядок | `module-snapshot.dqs.test.ts`: «уроки — в порядке lessonIds проекта…» (E2) |
| `course/module/module.ar.test.ts`: `publishedOutline`: «без опубликованных проектов — []» | Б-12 | `filter` на пустом результате | ветки нет |
| `course/module/module.state.test.ts`: «принимает поля Common + projects», «принимает пустой массив projects», «принимает модуль с опциональными полями», «принимает валидный проект», «принимает проект с пустым lessonIds», «принимает опциональные goal, result, additional» | Б-8 | приём записи и необязательных полей | разбор — фреймворк |
| `course/module/module.state.test.ts`: «отклоняет заголовок %s», строка «пустой» | Б-6 | `nonEmpty` | строка «из пробелов» |
| `course/module/module.state.test.ts`: «не имеет собственных дат (вложенная сущность)» | Б-7, Б-15 | «поля нет в результате» | состав полей — объявление `ProjectEntity` и снимок |
| `course/module/module.policy.test.ts`: `canSeeUnpublished`: «подписчик, не автор — denied», «студент (пользователь с ролью GUEST) — denied» | Б-6 | роли, которых правило не различает | правило — `isAdmin`/`isModuleAuthor`; отказ — «ментор (роль), не автор — denied» и «ментор с ролью AUTHOR, но чужой модуль — denied» (роль `AUTHOR` не даёт доступ) |
| `course/module/module.policy.test.ts`: `canReadStepBody`: «подписчик — denied», «студент (GUEST) — denied» | Б-6 | роли, которых правило не различает | «роль MENTOR вне списка школы», «организатор школы без менторства» (запись с ролью GUEST) |
| `course/step/step.ar.test.ts`: «archived — undefined» | Б-2 | статус | `isPublished` |
| `course/step/step.ar.test.ts`: «%s виден», строки `published`, `archived` | Б-6 | `viewFor(true)` | `draft` (W2) |
| `course/step/step.ar.test.ts`: «text: представление — состояние шага…», «code: код и язык», «file: метаданные файла» | Б-9 | `view()` по виду шага | фреймворк; форма вида — `StepView`/`step.state.test.ts` |
| `course/step/step.ar.test.ts`: «published: uuid, description и status — и только они», проверка `Object.keys` | Б-6 | набор ключей | `toEqual` |
| `course/step/step.ar.test.ts`: «%s с правом — summary со статусом», строка `draft` | Б-6 | перенос `status` | строка `archived` (не `published`) ловит константу (H) |
| `course/step/step.ar.test.ts`: «%s без права — undefined», строки `draft`, `archived` | Б-2 | ранний выход `summaryFor` | `lesson-steps.dqs.test.ts`: «шаги разных модулей в одном уроке — решение по модулю каждого шага» (W2): без выхода — `view.uuid` бросает |
| `course/step/step.state.test.ts`: «принимает text-шаг без опциональных content, updatedAt», «…с content», «принимает code-шаг», «принимает code-шаг без language» | Б-8 | приём | фреймворк |
| `course/step/step.state.test.ts`: «принимает file-шаг без description файла» | Б-8 | необязательное поле | фреймворк |
| `course/step/step.state.test.ts`: «отклоняет code-шаг без code», «отклоняет file-шаг без file» | Б-8 | обязательное поле варианта | фреймворк |
| `course/step/step.state.test.ts`: «отклоняет невалидный kind», «отклоняет запись без kind» | Б-8 | отказ `variant` | фреймворк |
| `course/step/step.state.test.ts`: «отклоняет описание %s», строка «пустое» | Б-6 | `nonEmpty` | «из пробелов» |
| `course/lesson-steps.dqs.test.ts`: «status — фактический статус шага (draft и archived при canSee=true)» | Б-2 | перенос `status` | `step.ar.test.ts`: «архивный шаг с правом — summary со статусом» (H) |
| `course/lesson-steps.dqs.test.ts`: «несколько уроков — ключ lessonId каждого» | Б-6 | цикл по урокам | «урок без видимых шагов не попадает в ответ» (обрыв цикла на первом уроке уронит его) |
| `course/lesson-steps.dqs.test.ts`: «canSee=false: черновой и archived шаги пропускаются…», «canSee=true: отдаются шаги всех статусов» | Б-6 | проводка `canSee` | «шаги разных модулей в одном уроке…» — оба значения флага (H2, H3) |
| `course/module-courses.dqs.test.ts`: «архивный курс находится» | Б-6 | `firstIncluding` без фильтра статуса | «несколько курсов с модулем: первый в порядке файла, статус не важен» (архивный первым) |
| `course/module-courses.dqs.test.ts`: «модуль вне курсов — undefined» (×2: `firstIncluding`, `firstPublishedIncluding`) | Б-12 | `find` без совпадения | ранней ветки нет |
| `course/module-courses.dqs.test.ts`: «фикстурный случай С2: общий модуль a1a1… — первым берётся fafa…», «порядок массива — часть правила: переставленные курсы дают cccc…» | Б-6 | порядок файла | «несколько курсов с модулем…» (`findLast` или сортировка роняют его) |
| `course/module-courses.dqs.test.ts`: «только неопубликованные — undefined (архивный не участвует)» | Б-6 | фильтр `isPublished` | «draft и archived пропускаются» |
| `course/module-courses.dqs.test.ts`: «фикстурный случай С2: a1a1… — опубликованный fafa… идёт раньше cccc…», «…fafa… в архиве — правила расходятся» | Б-6 | выбор курса; следствия через `placeOf`/`startModuleId` | «несколько опубликованных…»; следствие для старта — «фикстурный порядок fafa…/cccc…: a1a1… не стартовый в fafa…»; расхождение правил — «draft и archived пропускаются» + «несколько курсов с модулем…» |
| `course/module-courses.dqs.test.ts`: «обратный порядок cccc…/fafa…» | Б-6 | порядок | «фикстурный порядок…» (`findLast` роняет его) |
| `course/module-prerequisite.dqs.test.ts`: «курса с этим модулем нет — допущен», утверждение с `[]` | Б-6 | ветка `course === undefined` | утверждение «курс без модуля» в том же `it` |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий пройден, прочие пройденные модули не мешают» | Б-6 | `includes` | «предыдущий модуль пройден — допущен» (I) |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий ищется через границу этапов», «курс без этапов обрабатывается по линейному порядку» | Б-6, Б-2 | `placeOf().prevModuleId` | `prevModuleId` — вопрос Ar, этапы не читает; «предыдущий модуль пройден — допущен» |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий не пройден — название модуля по его uuid» (строка `it.each`) | Б-6 | название предыдущего | строка «название берётся у записи именно предыдущего модуля» |
| `course/module-prerequisite.dqs.test.ts`: «пройден другой модуль, но не предыдущий — отказ» | Б-6 | `passed.includes(prev)` | «пройден сам модуль, а не предыдущий — отказ» и «предыдущий не пройден…» (I) |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий через границу этапов не пройден — отказ» | Б-6 | то же | то же |
| `course/module-prerequisite.dqs.test.ts`: «курсы без модуля пропускаются» | Б-2 | `firstIncluding` пропускает чужие | `module-courses.dqs.test.ts`: «единственный курс с модулем» (курс с чужим модулем первым) |
| `course/module-snapshot.dqs.test.ts`: «исключает archived-проект», «урок черновика-проекта не попадает, даже если опубликован» | Б-2 | фильтр проектов | вызов фильтра — `module-snapshot.dqs.test.ts`: «проект draft не попадает в снимок»; сам фильтр (draft и archived) — `module/module.ar.test.ts`: «только опубликованные проекты: draft и archived исключены» (D) |
| `course/module-snapshot.dqs.test.ts`: «исключает archived-урок опубликованного проекта» | Б-2 | статус `archived` у урока | «draft-урок опубликованного проекта пропускается…» (W4); статус — `isPublished` |
| `course/module-snapshot.dqs.test.ts`: «результат проходит ContentSnapshotVo» | Б-8 | схема снимка | форма — «формат: projectId, projectTitle, lessons[…]» (`toEqual`) и тип `ContentSnapshot` |
| `course/module-snapshot.dqs.test.ts`: «опубликованный проект без уроков остаётся с пустым lessons» | Б-12 | пустой `lessons` | «проект, где все уроки не опубликованы, остаётся с пустым lessons» |
| `course/module-snapshot.dqs.test.ts`: «stepIds урока — в порядке урока, без перестановки» | Б-6 | порядок шагов | «draft и archived шаги не попадают в stepIds урока, порядок оставшихся сохраняется» |
| `course/module-snapshot.dqs.test.ts`: «урок в двух проектах входит в оба» | Б-6 | кэш `outlines` | «урок в двух проектах: шаги отфильтрованы в обоих, пропуск перечислен один раз» |

### Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `course/course/course.ar.test.ts`: «архивный курс — записи нет» | `it.each(['draft','archived'])` → один `it` (`archived`) | Б-6 |
| `course/course/course.ar.test.ts`: «несколько этапов: модуль второго этапа — index 1, track нет» | `it.each` из двух строк → один `it` | вторая строка дублировала «один этап…» |
| `course/course/course.ar.test.ts`: «модуля нет в программе — undefined» | убрано второе утверждение (пустая программа) | Б-12, та же ветка |
| `course/course/course.ar.test.ts`: «state-форма: поля курса, даты числами, version» | `restore('published')` → `restore('archived')` | перенос значения (V4): со значением по умолчанию мутация «статус-константа» проходила |
| `course/lesson/lesson.ar.test.ts`: «черновик виден» | `it.each` по трём статусам → `draft` | Б-6 |
| `course/step/step.ar.test.ts`: «черновик виден» | то же | Б-6 |
| `course/step/step.ar.test.ts`: «архивный шаг с правом — summary со статусом» | `it.each(['draft','archived'])` → `archived` | перенос значения (H) |
| `course/lesson/lesson.state.test.ts`, `module.state.test.ts`, `step.state.test.ts`: «отклоняет заголовок/описание из пробелов» | `it.each` ['', '   '] → одна строка `'   '` | Б-6 |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий не пройден — название берётся у записи именно предыдущего модуля» | `it.each` из двух строк → один `it` | Б-6 |
| `course/course/course.state.test.ts`: «первая метка не на первом модуле», «повтор модуля в программе» | по два утверждения → по одному | Б-6 (якорь `describe` «CourseProgramInvariant…» цел) |

### Новые якоря

Новых нет: ссылки «где покрыто» ведут на существующие тесты: `module-courses.dqs.test.ts` («единственный курс с модулем», «несколько курсов с модулем…», «draft и архив пропускаются», «фикстурный порядок fafa…/cccc…»), `module/module.policy.test.ts` («автор без роли AUTHOR (MENTOR) — allowed», «ментор (роль), не автор — denied», «ментор с ролью AUTHOR, но чужой модуль — denied»), `module-snapshot.dqs.test.ts` («формат…», «проекты — в порядке модуля», «уроки — в порядке lessonIds проекта…», «проект draft не попадает в снимок», «draft-урок опубликованного проекта пропускается…»), `lesson-steps.dqs.test.ts` («порядок — по stepIds урока…», «шаги разных модулей…»), `step/step.ar.test.ts` («архивный шаг с правом…»), `module/module.ar.test.ts` («только опубликованные проекты: draft и archived исключены»).

## user

### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `user/user/user.ar.test.ts`: «непустой nick сохраняется» | Б-6 | `create` пишет `nick` | «name и nick обрезаются: снимок равен разбору состояния» (`nick: 'anna'` в снимке) |
| `user/user/user.ar.test.ts`: «hasRole: роль есть — true», «hasRole: нет роли — false» | Б-2 | `hasRole` | потребители: `isAdmin` (policy), `isAuthor` (`module.policy`), `addRole`/`removeRole` — «роль уже есть — ok без изменений», «роли нет — ok без изменений»; инверсия — `user.policy.test.ts` и `module/module.policy.test.ts` (B, B2) |
| `user/user/user.ar.test.ts`: «isAdmin: ADMIN среди нескольких ролей — true; без ADMIN — false» | Б-2 | `isAdmin` | `user/user.policy.test.ts`: «админ — allowed», «админ среди других ролей — allowed», «не админ — denied правилом canManageRoles»; `module.policy.test.ts` (B: 4 fail + 4 fail) |
| `user/user/user.marks.test.ts` (файл удалён): «state: name», «state: telegramId», «state: nick», «state: timeZone», «registerGuest: вход telegramId/name/nick», «listUsers: вход name/telegramId», «getTelegramAddresses: выход addresses[].telegramId», «ошибка TELEGRAM_ID_TAKEN: payload telegramId», «ошибка NOT_FOUND: payload без меток» | Б-15 | «поле не помечено `F.sensitive`» | некролог: открытость — умолчание (D-124 `dmg-core`), утверждения об отсутствии метки; положительных (с меткой) в файле нет — «Дыры снимка» нет |
| `user/user/user.community.ar.test.ts`: «ключ school допустим», «ключ %j вне списка — отсечён схемой» (`''`, `'other'`, `'SUBSCRIBER'`, `'School'`) | Б-8 | `picklist` | разбор — фреймворк |
| `user/user/user.community.ar.test.ts`: «повтор — ok без изменений», «прочие роли сохраняются, SUBSCRIBER добавляется последним» | Б-6 | идемпотентность и порядок `addRole` | `user.ar.test.ts`: «роль уже есть — ok без изменений», «добавляет роль…»; `joinCommunity` — делегирование с `COMMUNITY_ROLES` («school: гость получает SUBSCRIBER…») |
| `user/user/user.community.ar.test.ts`: «единственная роль SUBSCRIBER снята — остаётся GUEST», «SUBSCRIBER нет — ok без изменений», «вход, выход, вход — роль одна, version растёт на каждую смену» | Б-6 | `removeRole` | `user.ar.test.ts`: «последняя роль снята — остаётся GUEST» (U2), «роли нет — ok без изменений» |
| `user/user/user.policy.test.ts`: «админ среди других ролей — allowed» у `canRegisterGuest` | Б-6 | `isAdmin` | та же функция, один `it` — у `canManageRoles` |
| `user/user/user.policy.test.ts`: «роль %s — denied с прежним текстом», строки `GUEST`, `SUBSCRIBER`, `AUTHOR` (у обоих правил) | Б-6 | роли, которые правило не различает | оставлена `MENTOR`; код правила — единственная ветка «не админ» |
| `user/user/user.school-roles.test.ts`: «обе роли — оба вопроса true» | Б-6 | `includes` по двум ролям | «restore с ролью MENTOR…», «restore с ролью ORGANIZER…» |
| `user/user/user.school-roles.test.ts`: «мутация роли записи не трогает выжимку школы» | не может упасть | `addRole` не сбрасывает `rolesInSchool` | `change` меняет state, `readonly rolesInSchool` не читает; удалить копирование нельзя, не переписав класс |
| `user/user/user.state.test.ts`: «принимает все роли платформы: список ролей — часть контракта» | Б-8 | значения `picklist` ролей | список — объявление (`UserRoleName`), виден в снимке `docs/state` |
| `user/user/user.state.test.ts`: «отклоняет: неизвестная роль» (`OWNER`) | Б-8 | отказ `picklist` | фреймворк; прежняя форма (`STUDENT`) оставлена |
| `user/user/user.state.test.ts`: «запись со STUDENT отклоняется», второе утверждение (`['GUEST','STUDENT']`) | Б-6 | тот же `picklist` | первое утверждение |
| `user/user/user.state.test.ts`: «без timeZone запись принимается, поле не задано», «старая запись без timeZone через UserArDef.state — ключа timeZone нет» | Б-8, Б-15 | необязательное поле; «поля нет в результате» (T-DEBT-15: оба разбирали один `parse(record)`) | разбор — фреймворк |
| `user/user/user.state.test.ts`: «с timeZone Europe/Berlin принимается» | Б-8 | приём поля | поле `timeZone` видно в `docs/state/open-school/user/getUser.md`; логика зоны — `kernel/src/time-zone.test.ts` |
| `index.test.ts`: «вход пакета отдаёт AppDef школы» | Б-7 | `index.ts` реэкспортирует `OpenSchoolAppDef` | импорт `@u7-scl/domain` потребителями держит `tsc`; сам Def — `open-school.app.test.ts`, снимок |

### Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `user/user/user.policy.test.ts`: «не админ — denied правилом canManageRoles», «не админ — denied правилом canRegisterGuest» | `it.each` из 4 ролей, `toEqual(denied(rule, '<текст>'))` → один `it`, `toMatchObject({ allowed: false, rule })` | Б-6; `denyMessage` — объявление, правило его не формирует |
| `user/user/user.rules.test.ts`: «telegramId занят — USER_TELEGRAM_ID_TAKEN с telegramId держателя» | убрана `expect(error.kind).toBe('conflict')` | `kind` — объявление `UserErrors` |

### Новые якоря

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `user/user/user.policy.test.ts`: «админ — allowed», «админ среди других ролей — allowed», «не админ — denied правилом canManageRoles» | `user.ar.test.ts`: `hasRole`, `isAdmin` |
| `user/user/user.ar.test.ts`: «роль уже есть — ok без изменений», «последняя роль снята — остаётся GUEST», «роли нет — ok без изменений» | `user.community.ar.test.ts`: повтор, выход, `GUEST`, вход-выход-вход |

## dossier

Удалённые: `dossier/categories.test.ts`: «валидная связь категория↔подкатегория проходит» (Б-8, приём; фреймворк); `dossier/scores.test.ts`: «валидный балл проходит» (Б-8). Оставлены: «подкатегория другой категории — ошибка» (оба файла — инвариант схемы: связь категория↔подкатегория) и пороги `score` 1 и 5 (`minValue`, `maxValue`). Все четыре теста защищают схемы без потребителей — T-DEBT-13 (`roadmap/debt/tests.md`), не удалены (сомнение 4).

## kernel

### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `time-zone.test.ts`: «принимает «%s»», строки `Asia/Oral`, `Europe/Berlin`, `UTC`, `Etc/GMT-5` | Б-8 | приём имён | разбор — `Intl`; сквозной успех — «TimeZoneVo приводит регистр к базе IANA» (при `check` «всегда false» падает: T2); отказы — «отклоняет «Mars/Base»» (T2), «отклоняет «+05:00»» (T1) |
| `time-zone.test.ts`: «отклоняет «»» (пустая строка) | Б-6 | `regex(/^[A-Za-z]/)` | та же ветка, что «+05:00» (T1) |
| `local-zone.test.ts`: «10:00Z показывается как 15:00» | Б-6 | `formatTime` | «05:00Z ↔ 10:00 местного (вывод)» |
| `local-zone.test.ts`: «22:30Z — следующие сутки, 03:30» | Б-6 | переход суток | «граница суток: 18:59Z — 23:59, 19:00Z — уже следующий день» (J) |
| `local-zone.test.ts`: «граница суток: 23:59 местного → 18:59Z» | Б-6 | `parseLocal` | «10:00 местного ↔ 05:00Z (ввод)» |
| `local-zone.test.ts`: «граница года: 2026-12-31T20:00Z → 01.01.2027, 01:00» | Б-6 | `formatDate`/`formatTime` | своего кода на границе года нет — `Intl`; «formatDate/formatTime дополняют нулями» |
| `local-zone.test.ts`: «високосный день 2028-02-29 принимается» | Б-6 | `parseLocal` | «дата без времени — полночь местного» (класс «валидная дата»); отказ переполнения — «невалидный ввод «2026-02-31»» (K6) |
| `local-zone.test.ts`: «невалидный ввод …» — 11 из 15 строк: `2027-02-29`, `2026-13-01`, `2026-00-10`, `2026-09-00`, `2026-09-01T14:60`, `2026-09-01T14:00:30`, `2026-09-01T14:00:00.000Z`, `2026-09-01 14:00`, `2026-9-1`, `завтра`, `` | Б-6 | отказ regex и обратного форматирования | оставлены `2026-02-31` и `2026-09-01T25:00` (обратное форматирование, K6), `2026-09-01T14:00Z` (якорь `$`, K5), ` 2026-09-01` (якорь `^`, K4); `2026-9-1` не ловит мутацию `\d{1,2}` — обратное форматирование отсекает его само |
| `local-zone.test.ts`: «parseLocal ∘ formatInput — тождество» | Б-6 | обратимость | пара «10:00 местного ↔ 05:00Z (ввод)» / «(вывод)» |
| `local-zone.test.ts`: «America/Sao_Paulo (UTC-3…): 10:00 местного ↔ 13:00Z» | Б-6 | отрицательное смещение в `parseLocal`/`formatInput` | знак смещения в арифметике общий с Asia/Oral; подпись — «отрицательное смещение — ASCII-минус» |
| `local-zone.test.ts`: «Etc/GMT-5 форматирует так же, как Asia/Oral» | ICU | поведение `Intl` для зоны с обратным знаком | своей логики нет; подпись знака — «Asia/Kolkata → UTC+5:30», «отрицательное смещение — ASCII-минус» |
| `local-zone.test.ts`: `America/New_York`: «неоднозначное 01:30 — ранний момент (EDT, UTC-4)» | Б-6 (T-DEBT-15) | `Math.min` на неоднозначном | `local-zone.test.ts`: «неоднозначное местное время (перевод назад) — ранний момент, ещё UTC+2» (K2) |
| `local-zone.test.ts`: «UTC → UTC» | Б-6 (T-DEBT-15) | ветка `offset === 0` | «UTC: местное равно UTC» (`formatTime` → «(UTC)») (K) |
| `local-zone.test.ts`: «name — имя IANA» | Б-6 | `name` | «name — выход схемы: регистр как в базе IANA» |

### Переписанные

Нет. Решение по регистру имени зоны: «name — выход схемы: регистр как в базе IANA» (`local-zone.test.ts`) оставлен, не дубль `time-zone.test.ts`: тот проверяет `TimeZoneVo`, этот — что `LocalZone.of` берёт имя из выхода схемы, а не из аргумента (L: падает только он).

### Новые якоря

Нет.

## Дыры, дубли вне границ, сомнения

**Дыры:**
1. `CourseAr.restore` с нарушенным инвариантом программы должен бросать (`v.parse(CourseProgramInvariant…)` в конструкторе, `course/course/course.ar.ts`): удаление вызова — 0 fail (G1). Старые тесты «восстанавливаются» (`not.toThrow`) его не ловили — удалены; инвариант проверяет `CourseProgramInvariant` на схеме, конструктор — нет.
2. `LocalZone.parseLocal`: кандидат со смещением «сутки после» (`offsetMinutes(localAsUtc + DAY_MS)`) никем не защищён: подмена на `- DAY_MS` — 0 fail (K3, так же и до правки). Нужен вход сразу после перевода часов, например Berlin `2026-10-25T03:30` → `02:30Z`.
3. `ModulePolicy.canSeeUnpublished`: школьный ментор по списку в правило не входит, отказа для него нет (есть только для записи с ролью `MENTOR`); мутация «добавить `isSchoolMentor`» не падает.

**Дубль вне границ:** `backend/course` — тесты UC `get-course-enrollment`, `get-module-place`, `get-courses-including-module` (если проверяют выбор курса и `includesModule`): Б-1 против `module-courses.dqs.test.ts`; я их не открывал.

**Сомнения:**
1. `UserAr.isMentor()` — нет вызовов в рабочем коде (grep по репо: только тесты и сканер D-OS-12 `scripts/mentor-role-scanner.ts`, запрещающий его вызов). Мёртвый метод, не экспорт: Б-13 не применялся. Тесты оставлены (`user.ar.test.ts`: «isMentor…», `user.school-roles.test.ts`: «роль записи MENTOR не делает ментором школы», «ментор школы без роли MENTOR в записи — isMentor() false») — страж разделения роли записи и менторства школы. Предложение Ф5: удалить метод вместе с этими тремя; выгода — меньше API у субъекта, цена — сканер потеряет цель.
2. `local-zone.test.ts` держит поведение ICU: зима/лето Berlin, «скачок вперёд», «неоднозначное» — оставлены; рядом с ними отдельной логики нет, кроме выбора кандидатов `Math.min` и фильтра обратным форматированием (K2, K6). Альтернатива — убрать «зимой» или «летом» (оба — класс «смещение на момент»): выгода — минус один тест, цена — потеряется чувствительность к зоне с переводом часов. Оставлено по указанию («сомнение, не удаление»).
3. `user.state.test.ts`: «с timeZone Europe/Berlin принимается» удалён — если схема потеряет поле `timeZone`, `v.object` молча обрежет его (потеря данных при записи). Страж — снимок `docs/state` (колонка поля) и тип `UserState`. Альтернатива — оставить как «единственный страж проводки поля»: цена — тест Б-8; не оставлен, потому что без поля сломаются потребители `timeZone` (tsc).
4. `dossier`: `SkillMappingSchema` и `SkillScoreSchema` используются только своими тестами (Б-13). Не удалены: запись T-DEBT-13 в `roadmap/debt/tests.md` уже фиксирует это решение (модуль-заготовка; удаление схем каскадом снимает всё содержимое модуля и делает неверным его `description`). Удаление — по команде оркестратора.
5. `VersionOut` — одна схема на `CourseView`, `LessonView`, `ModuleView`, `StepView`; тест «version обязателен» оставлен только у `ModuleView` (JSON Schema, MAN-03). Мутация «подставить `BaseEntityFields.version` в `CourseView`/`LessonView`/`StepView`» тестами не ловится (тип выхода — `tsc`). Альтернатива — общий тест в `version-out.test.ts`: выгода — одна проверка у владельца схемы, цена — новый файл.
6. `CourseState`/`LessonState`/`ModuleState`/`StepState`/`UserState` — у каждого файла своя копия `trimmed` (5 копий). Тесты оставлены по одной проверке на копию («заголовок из пробелов»); общий `trimmed` в ядро убрал бы 5 тестов — прод-правка вне границ.

## Уроки

1. **Б-2 через мутацию потребителя оказался рабочим для Ar без переходов.** `isAuthoredBy`, `includesModule`, `hasRole`, `isAdmin`, `stepIds`, `publishedOutline`: у каждого один-два потребителя с собственными тестами; мутация вопроса (A, B, C, E, E2, F) роняет тест потребителя — свой `it` вопроса удалён. Для `isPublished` потребителей много, а таблицы статусов у Def нет (`transitions: {}`) — перечисление статусов принадлежит вопросу, оставлено (3 `it` на агрегат: `published`, `draft`, `archived`).
2. **«Положительный» тест не ловит удаление проверки.** `CourseAr.restore` — «восстанавливается» (`not.toThrow`) проходил при удалении `v.parse` из конструктора (G1) — оба теста удалены с причиной «не может упасть», дыра записана. Правило: у проверки без отказа в тесте (бросок, `Result.err`) не должно быть «успешной» пары как единственного теста.
3. **Счёт `it.each` в «до → после» ведёт построчно.** `local-zone.test.ts`: 41 → 19 (в основном 11 строк цикла «невалидный ввод» и дубли), `time-zone.test.ts`: 8 → 3.

## Проверки

- `CI=true bun test platform/domain/src/course` — 121 pass, 0 fail (до: 219).
- `CI=true bun test platform/domain/src/user` — 30 pass, 0 fail (до: 70).
- `CI=true bun test platform/domain/src/dossier` — 4 pass, 0 fail (до: 6).
- `CI=true bun test platform/kernel` — 22 pass, 0 fail (до: 49).
- `CI=true bun test platform/domain platform/kernel` — 1902 pass, 0 fail.
- `bunx biome check --write` → `bunx biome check` по 23 изменённым файлам — без ошибок; `bunx tsc --noEmit -p platform/domain` и `bunx tsc --noEmit -p platform/kernel` — без ошибок.
- Мутации прод-кода (один прогон на мутацию, откат копией; `git status` после — прод-файлы без изменений). «После» — на новых тестах:

| | Мутация | Какие `it` падают (после) |
|---|---|---|
| A | `ModuleAr.isAuthoredBy`: `===` → `!==` | `ModulePolicy.canSeeUnpublished` ×3, `canReadStepBody` ×3 |
| B, B2 | `UserAr.isAdmin` → `hasRole('MENTOR')` | `UserPolicy` ×4; `ModulePolicy` ×4 |
| C | `CourseAr.includesModule` инвертирован | `ModuleCoursesDqs` ×6, `ModulePrerequisiteDqs` ×5 |
| D | `publishedOutline`: фильтр `!== 'draft'` | `ModuleAr.publishedOutline`: «только опубликованные проекты…» |
| E, E2 | `publishedOutline`: `.reverse()` проектов / `lessonIds` | `ModuleSnapshotDqs`: «проекты — в порядке модуля»; «уроки — в порядке lessonIds…» + 2 |
| F | `LessonAr.stepIds()` с `.reverse()` | `LessonStepsDqs` ×3, `ModuleSnapshotDqs` ×3, `LessonAr` ×2 |
| H | `StepAr.summaryFor`: `status: 'published'` | «архивный шаг с правом — summary со статусом» |
| H2, H3 | `LessonStepsDqs`: `summaryFor(true)` / `summaryFor(false)` | «шаги разных модулей…» (+ «урок без видимых шагов…» у H2) |
| I | `ModulePrerequisiteDqs`: `passed.includes(moduleId)` | «предыдущий модуль пройден», «пройден сам модуль…», «closed: предыдущий пройден» |
| J | `LocalZone`: `hourCycle: 'h24'` | «граница суток…», «дата без времени…» |
| K | убран `if (offset === 0) return 'UTC'` | «UTC: местное равно UTC» |
| K2 | `Math.min` → `Math.max` | «неоднозначное местное время (перевод назад)…» |
| K3 | кандидат `+ DAY_MS` → `- DAY_MS` | 0 fail — дыра 2 |
| K4, K5 | убран якорь `^` / `$` regex | « 2026-09-01» / «2026-09-01T14:00Z» |
| K6 | убран фильтр обратного форматирования | «2026-02-31», «2026-09-01T25:00», Berlin «скачок вперёд» |
| K7 | `month: 'numeric'` | 9 тестов формата |
| L | `LocalZone.of`: `new LocalZone(name)` | «name — выход схемы…» |
| S1–S3 | `CourseProgramInvariant`: убрана проверка первой метки / `<` → `<=` / убрана уникальность модулей | «первая метка…», «два этапа на одном модуле», «повтор модуля…» |
| P1, P2 | `FileVo.size minValue(0→1)` / убран `nonEmpty` у `code` | «файл нулевого размера», «пустой code» |
| T1, T2 | убран `regex` / `check(isKnownZone)` | «отклоняет «+05:00»» / «отклоняет «Mars/Base»» |
| U1–U5 | `create`: `nick !== ''` убран / `removeRole` без `GUEST` / убран `minLength(1)` ролей / `isSchoolMentor` через `hasRole` / `isMentor` через список школы | «nick "" / "   " — не записывается»; «последняя роль снята…»; «пустой roles»; 4 теста школьных ролей; «ментор школы без роли MENTOR…» |
| V1–V4 | `enrollmentStart` без `isPublished`; `isLast` на единицу раньше; `view()` без копии `moduleIds`; `view().status` константой | «архивный курс — записи нет»; `placeOf` ×4; «view() отдаёт копии…»; «state-форма: поля курса…» |
| W1–W4 | `viewFor` без `canSeeUnpublished` (Lesson, Step, Module); `ModuleSnapshotDqs` без проверки урока | «черновик виден» (Lesson); «черновик виден», «архивный шаг…», DQS (Step); «draft виден целиком» ×2 (Module); «draft-урок… пропускается» + 2 (DQS) |
| G1 | `CourseAr`: убран `v.parse(CourseProgramInvariant…)` | 0 fail — дыра 1 |

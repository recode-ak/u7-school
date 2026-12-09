# Инвентаризация A: пирамида домена и приложения, подмены, юнит и интеграция

Трек `test-audit-u7`, Ф1, вход для `test-strategy.md`. Только чтение, база — ветка `test-audit-u7` (`5463aff9c`), `dmg-core@0.18.0` в `node_modules`.

## 0. Главное

1. **Прогон тут почти ничего не стоит.** Тесты `platform/domain` (2078 тестов) идут 0,43 с, `backend/*` — около 0,2 с на модуль, `runners/assembly` — 1,5 с (`conductor/tracks/test-audit-u7_20261209/summary.md`). Поэтому для этой пирамиды под издержками надо понимать **написание и сопровождение**: правку N копий при изменении правила и токены агента на чтение. Время прогона здесь роли не играет. Лишний тест вредит в двух случаях: правило повторено на 2–3 уровнях (Б-1) или тест переписывает таблицу Def (её уже держат Def, `docs/state` и `docs:gen --check`).
2. **Источники правил противоречат друг другу** (§0.2). Агент идёт по маршруту, и последний шаг — гайд вида, §6 «Как тестировать». Он ближе к работе, чем `testing.md`, поэтому побеждает гайд. При этом в шести гайдах раздел §6 предписывает тесты, которые `testing.md` §5.1, D-67 и каталог §3.1 называют лишними. Учебный модуль пакета (`src/testing/example`), образец «любого артефакта», делает то же самое. Корень (3) каталога §3.1 («образец размножается копированием») на уровне пакета всё ещё работает.
3. **Эталон `wish` сам расходится с пирамидой.** Smoke модуля идёт на фейке, а не на настоящем репозитории, и через 1 UC из 4 UC и 5 ER. ER повторяют ветки DCS и вопросов Ar. В тестах state есть разбор полей фреймворка и фолбэки. В соседних модулях smoke прикладного модуля нет вовсе (`backend/stream`, `backend/course`).
4. **Самые большие объёмы повторов:** UC повторяет матрицу ролей Policy и матрицу статусов Ar или правил (Б-1). Тесты Ar перечисляют `from` и `rejects` Def по каждому статусу. Тесты json-repo копируют друг друга (T-DEBT-12, плюс «битая запись», которой нет в ФР-3). Механизм фреймворка проверяется в каждом UC, Policy и ER: `UNAUTHORIZED`, «без субъекта — denied», `SERVER_INTERNAL`, фолбэки `updatedAt`.
5. **Уровня интеграции как понятия в документах нет.** Фактическая интеграция — это `runners/assembly/tests` (настоящие репозитории, шина, фасады, межмодульные цепочки) и e2e бота. В правилах нет ни строки о том, что обязан покрыть тест сборки. Тестов UC, ER и Job на json-repo нет совсем: 0 из 123.

### 0.1. Числа (запуск `bun test` с junit-отчётом, 2026-12-09)

| Модуль · слой | state | Ar | Policy | Rules | DCS | DQS | состав модуля | прочее | UC | ER | Job | json-repo | smoke модуля | Всего |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `wish` · домен | 9 | 68 (+4 `wish.invited`) | 3 | 20 | 29 | 9 | 1 | 12 (`wish-questionnaire-owner` 8, `course-pool` 4) + 1 marks | — | — | — | — | — | 156 |
| `wish` · backend | — | — | — | — | — | — | — | — | 30 (4 файла) | 53 (5) | — | 16 | 1 (фейк) | 100 |
| `course` · домен | 62 | 80 | 16 | — | — | 71 | 1 | — | — | — | — | — | — | 230 |
| `course` · backend | — | — | — | — | — | — | — | — | 95 (17) | — | — | 91 (4) | нет | 186 |
| `stream` · домен | 46 (+25 `input`) | 617 | 102 | 61 | 92 | 240 | 7 | 60 (+13 marks, 10 errors) | — | — | 2 (Def) | — | — | 1275 |
| `stream` · backend | — | — | — | — | — | — | — | 36 (id, slot, collector) | 588 (56) | 15 (2) | 37 (6) | 78 (6) | нет | 754 |

В среднем на один UC в `backend/stream` приходится ≈ 10,5 теста, в `course` ≈ 5,6. В `course` тесты json-repo составляют почти половину прикладного слоя: 91 из 186.

### 0.2. Противоречия между источниками правил

| # | Тема | Источник 1 | Источник 2 (и далее) | Что видно в коде |
|---|---|---|---|---|
| П1 | `UNAUTHORIZED` | `testing.md` §3, строка UC/ER/Job: «нет актора → `UNAUTHORIZED`»; `guides/use-case.md` §8: «недопустимый вызывающий — `UNAUTHORIZED`» | `testing.md` §5.1: «Не тестируются: … `UNAUTHORIZED` без субъекта»; D-67. Граница Б-9 в `roadmap/debt/README.md` §3.1: «как единственная фиксация `callers` — контракт» | 37 файлов `backend/*` (по одному на UC). `callers` уже есть в сгенерированной `docs/state/open-school/wish/cancelWish.md` («`callers`: user»), её держит `docs:gen --check`. Проверку делает фреймворк: `node_modules/dmg-core/src/app/use-case/use-case-from-def.ts`, `checkCaller` |
| П2 | Свой `picklist` и `variant` | `testing.md` §3 «Схемы»: приём и отказ `picklist`, `variant` не тестируются | Граница Б-8 в §3.1: «Не Б-8 — состав значений своего `picklist`/`variant`». `guides/state.md` §6: «для каждого VO и статуса … принимается … отклоняется» | `platform/domain/src/wish/wish/wish.state.test.ts` (`WishTargetVo`), `platform/domain/src/course/step/step.state.test.ts` (16 тестов «принимает/отклоняет» по видам шага), учебный модуль: `src/testing/example/platform/domain/todo/task/task.state.test.ts` |
| П3 | Фолбэки `updatedAt`/`version` | Граница Б-9 в §3.1: это фреймворк (`AggregateDef`) | `guides/state.md` §6: «Фолбэк `updatedAt` проверяй разбором через `<A>ArDef.state`». T-DEBT-12 записывает их как копии. По ФР-3 в набор они не входят, и судьба копий не сказана | `wish.state.test.ts` («запись без updatedAt и version»), `step.state.test.ts` §«даты и фолбэки», `backend/wish/src/infra/wish.json-repo.test.ts` (2 теста), `backend/course/src/infra/course.json-repo.test.ts` (3) |
| П4 | Где своя логика схемы входа UC | `testing.md` §5: «один раз — на уровне „Схемы“ (§3)» (домен) | Б-18 в §3.1: «Своя логика схемы — в тест UC модуля» | `platform/domain/src/stream/stream/stream.input.test.ts` (25 тестов разбора входа `createStream`/`editStream` в домене) |
| П5 | Тест модуля в домене | D-67, `testing.md` §3 «Контрактные»: один тест состава (UC и `dependsOn`). Маркер Б-7 — `normalize(`, `ArchChecker` в тестах модуля | `guides/module.md` §6: «`normalize(<M>ModuleDef)` и `ArchChecker.defsOf([…]).report()` без нарушений». Учебный `todo.module.test.ts` (домен): 4 теста — паспорт, «агрегат: статусы, переходы, события, ошибки», «все Def нормализуются», `ArchChecker` | `platform/domain/src/stream/stream.module.student.test.ts`: тест состава и ещё 5 тестов `visible`/`callers`/`type` и «контракт не экспортирует» |
| П6 | Снимок Ar по кругу | `testing.md` §3: круг через JSON (D-46), в том числе снимок Ar, держат тесты фреймворка, в проекте не повторяются | `guides/aggregate.md` §6: «для `restore` — round trip `snapshot`» | — (в `wish` отдельного теста нет) |
| П7 | События и ошибки как Def | TST-09, Б-8, Б-11; ERR-04 (код с префиксом) — `arch:check` | `guides/events.md` §6: «имя-FQN, разбор допустимого и отказ недопустимого payload». `guides/errors.md` §6: «префикс и `kind` каждого кода, разбор payload». Учебные `task.events.test.ts`, `task.errors.test.ts` | `platform/domain/src/stream/stream/stream.errors.test.ts` (код, `kind`, `label` дословно), `student/student.errors.test.ts` (регулярка по `label`) |
| П8 | UC и статусы агрегата | TST-08 (`testing.md` §5): у вызывающего — его ответственность и **один** сквозной сценарий; Б-1 | `guides/use-case.md` §8: «у command над агрегатом — отказ Policy и **каждый недопустимый статус**». Учебный `complete-task.uc.test.ts` («уже выполнена», «в архиве», «администратор выполняет чужую») | `backend/wish/src/wish/uc/cancel-wish.uc.test.ts`, `create-*-wish.uc.test.ts` (`it.each` по статусам), `backend/stream/src/stream/uc/edit-stream.uc.test.ts` (`it.each` ролей) |
| П9 | Smoke модуля | `testing.md` §3 «Модуль»: «один успешный вызов **каждого** UC на реальных репозиториях (временный каталог)»; §4; `guides/module.md` §6; TST-04; роль `dmg-api-author` | — | Настоящий репозиторий: `backend/questionnaire/src/questionnaire.module.test.ts`, `backend/user/src/user.module.test.ts`. Фейк, 1 UC: `backend/wish/src/wish.module.test.ts` (комментарий: «диск проверяет контрактный тест infra»). Фейки: `backend/peer-review/src/peer-review.module.test.ts`. Нет теста: `backend/stream`, `backend/course` |
| П10 | ER: объём | TST-08 (своя ответственность и один сквозной) | `guides/event-reaction.md` §7: «Каждый случай реакции» и доставка через `subscribe` в каждом ER; `guides/module.md` §6: доставка через `subscribe` в модуле | В `backend/wish/src/wish/er/*.test.ts` повторяются ветки DCS (п. 5) |
| П11 | Job через модуль | `guides/job.md` §6: «запуск через модуль — `runJob`» | — | `runJob` нет ни в одном тесте `backend/` (0 файлов) |
| П12 | Списки состава | D-67: только UC и `dependsOn` | `.claude/agents/dmg-test-designer.md`, стр. 31: исключение для «тестов, перечисляющих состав модуля (`Object.values` ошибок и событий, точные списки UC)» — роль их узаконивает | `platform/domain/src/questionnaire/questionnaire/questionnaire.events.test.ts:30` |
| П13 | Данные теста | `testing.md` §4 (D-84): `testUuid`, `testTrace` | — | `crypto.randomUUID` — в 38 тестовых файлах `platform`/`backend`, `testUuid` — в 6 |

---

## 1. Пирамида по видам

### 1а. Как сейчас

| Вид | Чем проверяется, что утверждается | Где закреплено | Как в коде (`wish` первым) |
|---|---|---|---|
| **state и схемы** | `v.safeParse` по VO и state: принимает/отклоняет; прежний формат записи — отказ; своя логика (`trim`, инварианты программы) | `testing.md` §3 «Схемы»; `guides/state.md` §6; D-67; Б-8, Б-9 | `platform/domain/src/wish/wish/wish.state.test.ts` (9): из них своя логика — только «legacy-поле courseId — отказ»; остальное — `variant`, `F.uuid`, фолбэк. `course/course/course.state.test.ts` (62 в `course`): `CourseProgramInvariant` — своя логика, ценна. `course/step/step.state.test.ts`: в основном Б-8 и Б-9 |
| **Ar** | каждый переход: успех (статус, `updatedAt`, `version`, событие) и отказ по каждому статусу (`it.each`); вопросы Ar; предикаты `can*` | `testing.md` §3 «Ar»; TST-01; `guides/aggregate.md` §6; `guides/events.md` §6 | `wish/wish/wish.ar.test.ts` (68): `cancel`, `fulfill`, `invite` — `it.each` по 4 «запрещённым» статусам; «предикаты переходов — совпадают с from в Def» (`canAbandon` = `can('abandon')`, тавтология относительно Def); «`'status' in restore` — нет» (гарантия D-39 фреймворка). `stream/student/student.ar.test.ts` — 3063 строки, 38 проверок `pullEvents()).toEqual([])` |
| **Policy** | каждое правило: allowed и denied по ролям, свой/чужой; плюс «без субъекта — denied» | `testing.md` §3; TST-02; `guides/policy.md` §7 | `wish/wish/wish.policy.test.ts` (3): владелец, чужой, без субъекта. `stream/stream/stream.policy.test.ts` (102 в `stream`): ещё и «метка правила» (`canEdit.label` дословно). «Без субъекта» — в 8 файлах; это отказ фреймворка: `node_modules/dmg-core/src/domain/policy/rule.ts:106` |
| **Доменное правило (`*.rules.ts`)** | граница порога, `code` и payload отказа, по статусам | только `guides/policy.md` §7 (одна фраза); **в пирамиде `testing.md` §3 строки нет** | `wish/wish/wish.rules.test.ts` (20): `unique` — `it.each(['expressed','pending','confirmed'])`; `cancellable` — `it.each` по статусам |
| **DCS / DQS** | каждая ветка решения и повтор на готовых агрегатах | `testing.md` §3 «все методы»; `guides/repo.md` §6 (только DCS; про DQS — ничего, «в учебном модуле DQS нет») | `wish-next-choice.dcs.test.ts` (12), `wish-fulfillment.dcs.test.ts` (7), `wish-invitation.dcs.test.ts` (7), `wish-selection.dqs.test.ts` (9). `stream`: DQS 240, DCS 92 |
| **UC** | успех (запись, выход), отказы с `code` и «ничего не записано», порядок правил, фасад (аргументы `received`, сбой), `UNAUTHORIZED`, `ACCESS_DENIED`, статусы, версия | `testing.md` §3, §4; TST-03; `guides/use-case.md` §8 | `backend/wish/src/wish/uc/cancel-wish.uc.test.ts` (6): `it.each` по `expressed`/`confirmed` (статус UC не читает), «pending → WISH_NOT_FOUND» (= `WishRules.cancellable`), guest → `UNAUTHORIZED`. `create-course-wish.uc.test.ts`: «конфликт» `it.each` из 3 статусов (= `WishRules.unique`). `list-user-wishes.uc.test.ts`: «query ничего не пишет: файл не изменился» проверяет `saved` фейка — имя шире проверки (Б-16). `backend/course/src/course/uc/get-course.uc.test.ts`: «сбой репозитория — SERVER_INTERNAL» (механизм фреймворка) |
| **ER** | каждый случай; «из шины» (`MemoryBus`); идемпотентность (`expectIdempotentReaction`, во всех 9 файлах ER); отказ и исключение чужого UC | `testing.md` §3 (общая строка с UC); `guides/event-reaction.md` §7 | `backend/wish/src/wish/er/fulfill-wish.er.test.ts` (12), `invite-wishers.er.test.ts` (14), `wish-from-next-choice.er.test.ts` (8): «вид цели», «смешанные», «повторить/дальше/не решил» — те же ветки, что у DCS и вопросов Ar. «Исключение → SERVER_INTERNAL» — фреймворк (`node_modules/dmg-core/src/app/reaction/reaction-from-def.ts:107`) |
| **Job** | подходящие записи и пропуск, повторный прогон, сбой одной записи → `failed` и лог | `guides/job.md` §6; строки в `testing.md` §3 нет (общая с UC) | `wish` — Job нет. `backend/stream/src/student/job/inactivity-sweep.job.test.ts`, `group-review/job/request-group-review.job.test.ts` — поведение, по образцу. Def Job в домене: `stream/student/job/session-sweep.job.test.ts`, `questionnaire/.../sweep-abandoned-questionnaires.job.test.ts` — расписание и константа сравниваются с литералом (Б-11) |
| **Репозиторий (json-repo)** | каждая выборка `find*`; `save` по кругу; версия; занятый uuid; битая запись; фолбэки | `testing.md` §3, §4; `guides/repo.md` §6; T-DEBT-12 | `backend/wish/src/infra/wish.json-repo.test.ts` (16): версии — 4, фолбэки — 2, битая запись — 3, выборки — 4. `backend/course/src/infra/course.json-repo.test.ts` (29): повторяет случаи `CourseProgramInvariant` чтением файла (`it.each`, «нарушения инвариантов программы (Р2)») |
| **Модуль: состав (домен)** | `normalize(<M>ModuleDef)`: UC, ER, Job, `dependsOn` | D-67; `testing.md` §3 «Контрактные»; противоречие с `module.md` §6 (П5) | `platform/domain/src/wish/wish.module.test.ts` — один тест, как в правиле. `course/course.module.test.ts` — один. `stream/stream.module.student.test.ts` — 1 по правилу и 5 лишних |
| **Модуль: smoke (backend)** | `create<M>Module` и `dispatch`, иногда `subscribe` | `testing.md` §3, §4; `module.md` §6 (П9) | `backend/wish/src/wish.module.test.ts`: 1 тест на `WishRepoFake`, только `createCourseWish`. `backend/user/src/user.module.test.ts`: smoke на `UserJsonRepo`, а ещё внутри — тесты UC `getTelegramAddresses` (это сценарий UC не в своём файле) |
| **AppDef** | состав модулей; `dependsOn` ⊂ модулям; вход пакета | — (правила нет) | `platform/domain/src/open-school.app.test.ts`: тест 2 повторяет `arch:check` (`node_modules/dmg-core/src/arch/app-def-checker.ts:84`). `platform/domain/src/index.test.ts` — «вход отдаёт AppDef» (тавтология, вход держат `exports`, ARC-15) |
| **Сборка (`runners/assembly`)** | `TempDir`, настоящие json-repo, шина, фасады: модуль собран, межмодульные цепочки событий, oplog и маскирование, часы, планировщик, отсев повторов | `guides/app.md` §6 (для учебного приложения); строки в пирамиде нет, проектного документа нет | `runners/assembly/tests/u7-app.test.ts` (17), `u7-app.student.test.ts` (12), `u7-app.oplog.test.ts` (12), `u7-app.school.test.ts` (8). Цепочки «enrollStudent → fulfillWish» и «completeStudent → createStudentCampaign» — и в `u7-app.test.ts:481/619`, и в `u7-app.student.test.ts:165/184/316/345` |

### 1б. Оценка и вердикт

| Вид | Чего нет | Что лишнее и повторяется | Предварительный вердикт: польза и издержки |
|---|---|---|---|
| **state и схемы** | — | `variant`, `F.uuid`, обязательность полей, фолбэки (Б-8, Б-9); строки `step.state` в духе «принимает code-шаг без language» (Б-6) | **Изменить.** Оставить свою логику (`trim`, инварианты, отказ прежнего формата), остальное убрать. Обоснование: ошибку в разборе полей ловит фреймворк, а каждая копия правится при любом изменении схемы. Нужно привести к одной формулировке `state.md` §6, `testing.md` §3 и границы Б-8 и Б-9 (П2, П3) |
| **Ar** | — | Отказ по каждому статусу дословно повторяет `transitions.from` и `rejects` Def. Эту таблицу уже держат Def и сгенерированная `docs/state/open-school/wish/wish.md` (стр. 57, JSON переходов с `rejects`). Предикаты `can*` = `can(op)`. Вопрос Ar с одним потребителем (`isFulfilledBy` → `WishFulfillmentDcs`, `canCancel` → `WishRules.cancellable`) — Б-2 | **Изменить.** Ценны: успех перехода (свой колбэк — поля, payload события), свои стражи (`confirm`: только курс, `invite`: уже приглашено) и **один** отказ на переход (что колбэк прикручен к переходу). Перечисление статусов — это копия Def и тавтология: при правке `from` ломается тест, а не поведение. Меняется трактовка TST-01 и `aggregate.md` §6 — это вопрос Нурболату |
| **Policy** | — | «Без субъекта — denied» (фреймворк, 8 файлов); `label` правила дословно (`stream.policy.test.ts:126`) | **Оставить** матрицу (владелец правила). **Убрать** «без субъекта» и метки. Матрица ролей должна жить только здесь (см. UC) |
| **Доменное правило** | строки в пирамиде; сказано только в `policy.md` §7 | — | **Добавить строку** в `testing.md` §3: правило — владелец матрицы статусов и порогов для своей ошибки. Тогда UC и Ar на ту же ошибку не перечисляют её снова |
| **DCS / DQS** | что тестировать у DQS (`repo.md` §6 молчит, образца нет) | — у владельца; повторы выше (ER, UC) | **Оставить**, это владелец решения. **Добавить** для DQS в `repo.md` §6 одну фразу «каждая ветка вычисления» |
| **UC** | — | Матрица ролей Policy (`ACCESS_DENIED` — 66 раз в 44 файлах; `edit-stream.uc.test.ts:45–63` против `stream.policy.test.ts` `canEdit`); матрица статусов правила или Ar (`cancel-wish`, `create-*-wish`); `UNAUTHORIZED` в каждом UC (37 файлов, П1); `SERVER_INTERNAL` при сбое порта (6 файлов); `INPUT_VALIDATION` по `expectedVersion` и «версия не прислана» (учебный `complete-task.uc.test.ts`); `it.each` по статусам, которые UC не читает (Б-6) | **Изменить.** Своя ответственность UC — это то, что пишет его код: `load` (нет сущности), `fetch` (вопрос фасаду и его сбой), `execute` (запись и события), выход. Проводка Def — по одному тесту: Policy спрошен с верным контекстом (один denied), одна ошибка на правило (контекст правила собран из `load`/`fetch`), `expectVersion` вызван (один «расходится»), порядок правил — только где он продуктовое решение. Матрицы удаляются. Издержки сейчас: каждое изменение роли или статуса правится в 2–3 местах. Затрагивает `testing.md` §3, TST-03 и `use-case.md` §8 — вопрос Нурболату |
| **ER** | — | Ветки DCS и вопросов Ar повторены в ER («вид цели важен», «смешанные», идемпотентность на трёх уровнях: `wish.ar.test.ts` → `wish-fulfillment.dcs.test.ts` → `fulfill-wish.er.test.ts`); «исключение → SERVER_INTERNAL» (фреймворк); «из шины» в каждом ER и ещё раз в smoke модуля (П10) | **Изменить.** У ER: какие кандидаты загружены, какие вопросы ушли фасадам, что записано и опубликовано, `Err` чужого UC → ошибка и лог; один сквозной через DCS; `expectIdempotentReaction` — оставить один. «Из шины» — один раз на модуль или в сборке, а не в каждом ER |
| **Job** | `runJob` через модуль (П11) | Def Job в домене: литерал расписания и константа против литерала | **Оставить** тесты поведения. Def Job — **убрать** или заменить инвариантом: шаг расписания меньше зазора порогов (`session-sweep.job.test.ts`). `runJob` — решить: либо писать, либо убрать из гайда |
| **Репозиторий** | проверки, что фейк и настоящий отвечают одинаково (выборка `where` фейка и `find*` json-repo); образца `useTempDir` на тест (в `wish.json-repo.test.ts` один `TempDir` на файл) | Копии версий (T-DEBT-12); фолбэки (Б-9); «битая запись», «невалидный JSON», «корень не массив» — поведение `JsonFile` и `VersionedRepository` пакета, копия в каждом из 15 json-repo, в ФР-3 не входит; повтор инвариантов state чтением файла (`course.json-repo.test.ts`, Б-20) | **Изменить.** Контрактный набор ФР-3 расширить «битой записью». Выборки — свои тесты. Инварианты state — только в тесте state. **Добавить (вопрос):** прогон одних и тех же сценариев `find*` на фейке и на json-repo. Это единственная дыра стратегии «фейк в UC», и дешевле её не закрыть |
| **Модуль: состав** | — | Тесты `visible`/`callers`/`type` Def и «контракт не экспортирует» (`stream.module.student.test.ts`; Б-7; `visible` держит граф UI) | **Оставить** один тест. Остальное **убрать**. Привести к одной формулировке `module.md` §6 и учебный модуль (П5) |
| **Модуль: smoke** | в `stream` и `course` нет; в `wish` — фейк | В `user.module.test.ts` — тесты UC внутри теста модуля (Б-5) | **Изменить правило под пользу.** «Каждый UC на настоящем репозитории» дублирует контракт репозитория, тесты UC и сборку, где каждый модуль собирается на настоящих json-repo (`u7-app.test.ts` «UC … — в модуле DMG»). Предложение: один smoke на модуль — `create<M>Module` на настоящем репозитории, один `dispatch`, при наличии — по одному `subscribe` и `runJob`. Это вопрос Нурболату (строка пирамиды) |
| **AppDef** | — | `dependsOn ⊂ modules` повторяет `arch:check`; «вход отдаёт AppDef» | **Оставить** состав модулей (`arch:check` не видит выпавший модуль — по аналогии с D-67). Остальное **убрать** |
| **Сборка** | правила: что обязан покрыть тест сборки (межмодульная цепочка событие → ER, фасад по `dependsOn`, oplog и маскирование, часы, планировщик); граница со smoke модуля и e2e | Одни и те же цепочки в двух файлах (`u7-app.test.ts` и `u7-app.student.test.ts`); «UC X — в модуле DMG» по каждому модулю (дымовые вызовы); `it.each` в `u7-app.oplog.test.ts` при одном сценарии маскирования (`testing.md` §4: «сценарий один для обеих меток») | **Добавить строку пирамиды** «Сборка приложения»: по одному тесту на межмодульное ребро (событие → ER чужого модуля, фасад), один сквозной прогон oplog, свои порты сборки. Повторы **убрать** (T-DEBT-15) |

---

## 2. Подмены

| Что подменяется | Чем | Где записано | Что обязано быть настоящим | Соблюдается? |
|---|---|---|---|---|
| Репозиторий в UC, ER, Job | `<A>RepoFake` (`MemoryRepo`): `seed`, `saved`, `restored`, `failOn`; выборки `where` или `unanswered` | `testing.md` §4; `guides/use-case.md` §8; `repo.md` §6 | Корректность выборки — контрактный тест json-repo | **Да.** Ни один из 123 тестов UC, ER и Job не на json-repo. Пример — `backend/wish/src/wish/wish.repo.fake.ts`: `findAllByUserAndTarget` через `unanswered`, `findByUser` через `where`. Курсовые UC идут через `course-uc.fixture.ts` (`makeCourseEnv`) |
| Репозиторий в smoke модуля | — | `testing.md` §3, §4: smoke — **настоящий** репозиторий | Настоящий json-repo во временном каталоге | **Нет** в эталоне (`backend/wish/src/wish.module.test.ts` — фейк) и в `peer-review`. Да — в `questionnaire`, `user`. В `stream`, `course` теста нет |
| Файловое хранилище | `TempDir.create` / `useTempDir` | `testing.md` §4 (D-84) | Не рабочие данные (`data/`) | **Да** в json-repo и `runners/assembly`. Ручного `mkdtemp` в просмотренных файлах нет |
| Фасады чужих модулей | `StubFacade` по Def (`answer`, `received`) | `testing.md` §4; `guides/facade.md` §6 | У владельца — свой UC. Межмодульная проводка — в сборке | **Да** (11 файлов `backend`). Проводку фасадов по `dependsOn` проверяет сборка: `u7-app.test.ts:216` |
| Шина | `testAppContext` (`RecordingBus`); `MemoryBus` для `subscribe`; `AwaitingBus` в сборке | `testing.md` §4; `guides/app.md` §6 | Межмодульная доставка — в сборке | **Да.** `MemoryBus` — в 6 из 9 файлов ER |
| Часы | `testAppContext({ at })`, `ctx.setNow` | `testing.md` §4 (D-34); lint DOM-14 (`dom-14-no-clock.grit`) — только домен | — | **Да.** `Date.now()` / `new Date()` в рабочем коде `backend/*/src`, `platform/domain/src` не найдено; `setNow` — в 23 тестах. В прикладном слое запрет держится ревью: DOM-14 подключён только к `platform/domain/src` |
| Логгер, oplog | `MemoryLogger`, `MemoryOperationLog` | `testing.md` §4 | Маскирование `F.sensitive` — одним сквозным прогоном (D-86) | **Да.** Сквозной прогон — `runners/assembly/tests/u7-app.oplog.test.ts`, но там 12 тестов, а не один сценарий |
| Фикстуры чужого модуля | `<domain>/<m>/testing.ts` владельца | `testing.md` §4 (D-70), TST-07 (lint + `arch:check`) | — | **Да** (проверяется машиной) |
| Данные теста | `testUuid`, `testTrace`, `TEST_TRACE` | `testing.md` §4 (D-84) | — | **Частично:** `crypto.randomUUID` в 38 файлах против `testUuid` в 6 (П13). Цена: недетерминированные id в сообщениях упавших тестов. Польза правки мала, механическая |
| Домен | не мокается | `testing.md` §4 | Настоящие Ar, Policy, DCS | **Да** |
| Мир (`BotWorld`) | — | `process/test-worlds.md` §4: «юнит-тестам домена миры не нужны» | — | Это инвентаризация B; для домена и backend граница соблюдена |

**Дыра.** Фейк и настоящий репозиторий никто не сверяет. Если предикат `where` фейка или ответ, заданный тестом через `unanswered`, расходится со смыслом `find*` json-repo (например, фильтр по статусу), тест UC будет зелёным, а прод — нет. Ловит это только сборка или e2e, и то лишь на своих путях. Закрыть дешевле всего общим набором сценариев выборки, прогоняемым на обоих: это расширение T-DEBT-12 и API пакета, поэтому вопрос.

---

## 3. Юнит и интеграция

| Уровень | Что проверяет | Хранилище, шина, фасады | Где записано | В коде | Явность |
|---|---|---|---|---|---|
| Юнит домена | state, Ar, Policy, правило, DCS/DQS | — | `testing.md` §3, §4 | `platform/domain/src/**` | явно |
| Юнит прикладного слоя | UC, ER, Job: своя ответственность | фейк, `RecordingBus`/`MemoryBus`, `StubFacade` | `testing.md` §3, §4; гайды | `backend/*/src/**/{uc,er,job}` | явно, но с противоречиями П1, П8, П10 |
| Контракт репозитория | выборки, версия, формат файла | настоящий json-repo, `TempDir` | `testing.md` §3, §4; `repo.md` §6 | `backend/*/src/infra/*.json-repo.test.ts` | явно |
| Smoke модуля | проводка модуля | настоящий репозиторий (по правилу) | `testing.md` §3; `module.md` §6 | непоследовательно (П9) | явно, но не соблюдается |
| Сборка (интеграция) | межмодульные цепочки, фасады по `dependsOn`, oplog, порты сборки, часы, планировщик, отсев повторов | настоящие json-repo, шина, фасады | только `guides/app.md` §6 (учебное приложение); **в пирамиде и в проекте нет** | `runners/assembly/tests/*.test.ts` | **неявно** |
| e2e бота | путь человека | мир, настоящие репозитории | `process/test-worlds.md`, `docs/architecture/ui-module.md` §3 | `runners/u7-bot/tests/e2e` | инвентаризация B |

**Граница юнит/интеграция** сформулирована только как «пирамида хранилища» (`testing.md` §4): фейк в UC, ER, Job; настоящий репозиторий в контракте и smoke; настоящий — в e2e. Слова «интеграция» и правила для сборки нет ни в пакете, ни в проекте. Термин встречается только в `process/test-worlds.md` §4 про раннер бота.

**Интеграционных тестов UC на json-repo нет** (0 из 123). T-DEBT-25 предлагает завести один в `backend/stream`. Что бы он дал сверх юнита и контракта репозитория:

| Риск | Ловит юнит или контракт? | Ловит сборка или e2e? | Что дал бы тест UC на json-repo |
|---|---|---|---|
| Выборка фейка ≠ выборка json-repo | нет | на своих путях | да, но на одном пути. Набор «фейк ≡ настоящий» закрывает это для всех путей |
| Формат файла, версия, атомарность | контракт json-repo | — | ничего нового |
| Порядок записи нескольких агрегатов в UoW | юнит (фейк регистрирует порядок — `enroll-student.uc.test.ts` «зарегистрирована раньше студента») | — | ничего нового |
| Межмодульные фасады и события | нет | сборка | ничего (нужна сборка) |

**Вердикт:** UC на json-repo как отдельный уровень **не вводить**. T-DEBT-25 закрыть удалением, если чтение `listStreams` ментором покрыто юнитом и сборкой. Явно **записать** уровень «сборка» и границу «модуль ↔ сборка».

---

## 4. Маршрут агента

Вход агента — `AGENTS.md` («загрузи скил `architecture`») или `llms.txt` проекта → `node_modules/dmg-core/llms.txt`.

| Вид | Маршрут | Переходов от скила `architecture` | Где рвётся |
|---|---|---|---|
| state | `architecture` → `dmg-architecture` §3 → `guides/index.md` → `state.md` §6 | 3 | §6 противоречит `testing.md` §3, D-67 и Б-9 (П2, П3) |
| Ar | → `aggregate.md` §6 | 3 | «каждый отказ из `rejects`», «round trip snapshot» (П6) |
| Policy | → `policy.md` §7 | 3 | норма; «без субъекта» гайд не требует, но и не запрещает |
| Доменное правило | → `policy.md` §7 (абзац) | 3 | в гайдах нет своего вида; в `testing.md` §3 нет строки |
| DCS/DQS | → `guides/index.md` «Repo, DCS, DQS» → `repo.md` §6 | 3 | про DQS ничего; образца нет |
| UC | → `use-case.md` §8 | 3 | П1, П8, «совпала/расходится/не прислана» по версии |
| ER | → `event-reaction.md` §7 | 3 | П10 |
| Job | → `job.md` §6 | 3 | П11 |
| Модуль | → `module.md` §6 | 3 | П5, П9 |
| Сборка приложения | → `guides/index.md` «Сборка и раннер» → `app.md` §6 | 3 | только учебное приложение; для `runners/assembly` проекта правила нет; `process/rules.md` и `docs/architecture/layout.md` о тестах сборки молчат |
| Общие правила | `dmg-architecture` §4 → `reference/testing.md` | 2 | — |
| Каталог Б-n | роли: `.agents-core/common.md` → `roadmap/debt/README.md` §3.1 | 1 (из роли) | из скилов `architecture`, `dmg-architecture` и из `process/rules.md` ссылки нет: агент без роли (оркестратор, pi) каталог не найдёт. Сам каталог лежит в реестре долга, а не в правилах |

**Где маршрут рвётся по сути, а не по числу шагов:**

1. Последний шаг (гайд §6) противоречит общему правилу (`testing.md` §5.1, D-67). Агент берёт ближайший документ.
2. Образец из гайдов (учебный модуль) делает то, что каталог считает лишним. Это `todo.module.test.ts` (домен, 4 теста), `task.state.test.ts` («у каждого поля есть описание» — MAN-02 уже держит `arch:check`), `task.events.test.ts` (FQN, payload), `task.errors.test.ts`, доменный `uc/assign-task.uc.test.ts` (Def как данные, Б-18), `complete-task.uc.test.ts` (матрица статусов и ролей, `INPUT_VALIDATION` по `expectedVersion`).
3. Генератор (`node_modules/dmg-core/src/gen/kinds/*.ts`) создаёт заготовки-тавтологии. Это `operation.ts:79` «нормализуется», `operation.ts:524` «привязана к своему Def» (ER), `operation.ts:594` «пустой прогон» (Job), `service.ts:27` «создаётся», `module.ts:59` «паспорт нормализуется», `app-aggregate.ts:196` «VersionConflict» в json-repo. В u7-school их не осталось (grep — 0), то есть уборку делают, но это лишний шаг на каждый артефакт.
4. В роли `dmg-test-designer` (стр. 31) есть исключение для списков ошибок и событий (П12). В ролях `dmg-domain-author` и `dmg-api-author` среди «Применимых ID» нет TST-08…10 (они упомянуты только в тексте).

---

## 5. Наблюдения для аудита (Ф4–Ф8)

### 5.1. Повторяющиеся признаки

| Признак | Б-n | Примеры (путь) | Масштаб |
|---|---|---|---|
| UC повторяет матрицу ролей Policy | Б-1 | `backend/stream/src/stream/uc/edit-stream.uc.test.ts:45–63` ↔ `platform/domain/src/stream/stream/stream.policy.test.ts` (`canEdit`) | `ACCESS_DENIED` — 66 вхождений в 44 файлах UC |
| UC повторяет матрицу статусов правила или Ar | Б-1, Б-6 | `backend/wish/src/wish/uc/create-course-wish.uc.test.ts:180` (`it.each` 3 статусов) ↔ `wish.rules.test.ts:42`; `cancel-wish.uc.test.ts:76,97` ↔ `wish.rules.test.ts:169,173` | во всех модулях из T-DEBT-15 |
| ER повторяет ветки DCS и вопросов Ar (три уровня) | Б-1, Б-2 | `fulfill-wish.er.test.ts` («вид цели», «смешанные») ↔ `wish-fulfillment.dcs.test.ts` ↔ `wish.ar.test.ts` (`isFulfilledBy`); `wish-from-next-choice.er.test.ts:111–173` ↔ `wish-next-choice.dcs.test.ts:73–193` | `wish`: 53 теста ER при 29 DCS |
| Ar повторяет `rejects` по каждому статусу; то же в правиле | Б-2 (+ таблица Def) | `wish.ar.test.ts:213,228,280` ↔ `wish.rules.test.ts:173`; `docs/state/open-school/wish/wish.md:57` | каждый Ar с переходами |
| Механизм фреймворка в каждом файле | Б-9 | `UNAUTHORIZED` (37 файлов `backend`); «без субъекта — denied» (8 файлов Policy, `rule.ts:106`); `SERVER_INTERNAL` при сбое порта или исключении (6 файлов UC, 4 файла ER и Job); фолбэки (`wish.state.test.ts`, `step.state.test.ts`, json-repo); `'status' in restore` (`wish.ar.test.ts:352`) | широко |
| Разбор полей фреймворка | Б-8 | `step.state.test.ts:74–145`, `wish.state.test.ts` (`F.uuid`, `variant`), `stream/stream/stream.input.test.ts` | `course`: state 62 |
| Def как данные (`visible`, `callers`, `type`, `schedule`, `label`) | Б-7, Б-11 | `stream.module.student.test.ts` (5 тестов), `stream/student/job/session-sweep.job.test.ts`, `stream.errors.test.ts`, `student.errors.test.ts`, `stream.policy.test.ts:126`, `open-school.app.test.ts` (тест 2) | десятки |
| Файл-двойник | Б-5 | `wish/wish/wish.invited.test.ts` (`invite` Ar + DCS рядом с `wish.ar.test.ts` и `wish-invitation.dcs.test.ts`); `runners/assembly/src/u7-caller-resolver.school.test.ts`; сценарии UC в `backend/user/src/user.module.test.ts` | — |
| Инвариант state повторён чтением json-repo | Б-20 | `backend/course/src/infra/course.json-repo.test.ts` «нарушения инвариантов программы (Р2)» ↔ `course/course/course.state.test.ts` `CourseProgramInvariant` | — |
| Цепочка сборки дважды | Б-4, Б-6 | `runners/assembly/tests/u7-app.test.ts:481,619` ↔ `u7-app.student.test.ts:165,184,316,345` | — |
| Имя шире проверки | Б-16 | `backend/wish/src/wish/uc/list-user-wishes.uc.test.ts:70` («файл не изменился» — проверяется `saved` фейка) | — |
| Ожидание посчитано рабочим кодом | Б-11 (на грани) | `backend/course/src/course/uc/get-course.uc.test.ts` (`CourseAr…view()` как ожидание) | — |
| «Отсутствие метки» как тест | Б-15 (на грани) | `wish/wish/wish.marks.test.ts` («telegramId не помечен») | — |

### 5.2. Предложения к каталогу §3.1

| Что | Предложение |
|---|---|
| Б-1 | Маркер говорит только про UC. Добавить ER ↔ DCS ↔ вопрос Ar («у ER — `it` на ветку DCS») и «матрицу ролей в UC» (`it.each` по ролям рядом с `ACCESS_DENIED`) |
| Новый признак (или расширение Б-7) — «таблица Def в тесте» | Тест переписывает объявленные данные Def: `from`/`rejects` переходов по каждому статусу, `callers`, `visible`, `type`, `schedule`, `label` правила или ошибки. Их держат Def и `docs/state` (`docs:gen --check`), граф (`arch:check`, UI-10/11). Маркеры: `it.each` по статусам с кодом отказа, `toMatchObject({ callers`, `.schedule).toEqual(`, `.label).toBe(`. Остаётся: один отказ на переход и инвариант вместо литерала |
| Б-9 | Добавить маркеры: `evaluate(undefined`, «сбой репозитория → SERVER_INTERNAL», «исключение → SERVER_INTERNAL» в ER, `INPUT_VALIDATION` по `expectedVersion`, «версия не прислана — сверки нет». Убрать противоречие по `UNAUTHORIZED` с `testing.md` (П1) — после ответа Нурболата |
| Б-8 | Совместить границу «свой `picklist`/`variant`» с `testing.md` §3 (П2) |
| Б-18 | Совместить место своей логики схемы входа с `testing.md` §5 (П4) |
| Б-20 | Пример: инвариант схемы state, повторённый через чтение json-repo |
| Б-5 | Маркеры: сценарии UC в `*.module.test.ts`; `*.<тема>.test.ts` рядом с `*.ar.test.ts` по одному методу |
| Б-11 | Маркер: Def или константа против того же литерала (`SESSION_REMINDERS_MINUTES_LEFT).toEqual([20, 10])`); правка — инвариант вместо литерала |
| Б-15 | Граница: тест «поле не помечено» — некролог, если отсутствие метки не требование безопасности |
| Корни | Добавить корень (6): «гайд вида §6 и учебный модуль пакета предписывают лишние тесты» и корень (7): «заготовки `gen` — тесты-тавтологии» |
| Место каталога | Каталог — в реестре долга, а агент без роли его не найдёт. Ссылка из `process/rules.md` (строки TST-08, TST-09) или перенос признаков в `testing.md` §5 пакета |

---

## Вопросы, меняющие правила пакета (решает Нурболат)

1. **TST-01 и `aggregate.md` §6.** У Ar оставлять один отказ на переход (проводка) вместо отказа по каждому статусу из `rejects`? Таблицу держат Def и `docs/state`. Затронутые тесты: самый большой объём в домене (`student.ar`, `stream.ar`, `wish.ar`).
2. **Строка UC/ER/Job в `testing.md` §3, TST-03, `use-case.md` §8.** Своя ответственность UC — это `load`, `fetch`, `execute`, выход, плюс по одному тесту проводки Def (Policy, правило, версия). Убираются «каждый недопустимый статус» и матрица ролей. Отдельно — `UNAUTHORIZED`: (а) не тестировать, `callers` держат Def и `docs/state`; (б) один тест на модуль, как `personal` в `delegation.md` §7; (в) один на UC, как сейчас.
3. **Строка «Модуль» в `testing.md` §3, TST-04, `module.md` §6.** Заменить «один успешный вызов каждого UC на реальных репозиториях» на «один smoke модуля на настоящем репозитории: `dispatch`, по одному `subscribe` и `runJob`»? Или узаконить фейк, как в эталоне `wish`? Сейчас правило в проекте не соблюдается.
4. **Новая строка пирамиды «Сборка приложения».** По одному тесту на межмодульное ребро (событие → ER, фасад), один прогон oplog, свои порты. Тест `AppDef` — только состав. Плюс граница «модуль ↔ сборка ↔ e2e».
5. **Новая строка «Доменное правило»** в `testing.md` §3: владелец матрицы статусов и порогов своей ошибки.
6. **Схемы: свой `picklist`/`variant` и фолбэки `BaseEntityFields`** (`testing.md` §3 ↔ `state.md` §6 ↔ граница Б-8 и Б-9). Тестировать ли состав значений; фолбэки — фреймворк, убрать ли из `state.md` §6.
7. **Своя логика схемы входа UC:** в «Схемах» домена (`testing.md` §5) или в тесте UC модуля (Б-18)?
8. **ER:** заменить «каждый случай реакции» и «`subscribe` в каждом ER» (`event-reaction.md` §7) на «своя ответственность, один сквозной через DCS, один `expectIdempotentReaction`; доставка — в smoke модуля»?
9. **Набор «фейк ≡ настоящий» в testing-kit:** одни сценарии `find*` прогоняются на `<A>RepoFake` и на json-repo. Это новый API, расширение T-DEBT-12. Добавить ли в набор ФР-3 «битую запись» и «невалидный JSON» (поведение `JsonFile` и `VersionedRepository`)?
10. **Учебный модуль и гайды пакета** (`state.md`, `aggregate.md`, `events.md`, `errors.md`, `use-case.md`, `module.md` §6) противоречат D-67 и TST-09. Гайды правятся в Ф1. Тесты учебного модуля — это тесты `dmg-core`, по спецификации трека они вне его границ. Разрешить ли их правку в этом треке (образец размножается) или завести долг пакета?
11. **Заготовки `gen`** («нормализуется», «привязана к своему Def», «пустой прогон», «создаётся»): менять шаблоны (код пакета) на заготовку с одним настоящим red-сценарием или оставить как красные заглушки?
12. **Исключение роли `dmg-test-designer`** для списков ошибок и событий (П12) противоречит D-67. Снять его?

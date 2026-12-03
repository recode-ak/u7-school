# Бриф среза: streams-group-wizard / Ф7а «Номер потока» (Р-21)

Черновик: `dmg-tech-lead` (Sonnet `high`, 2026-12-03). Приёмка оркестратора (Opus) дописывается в конце и главнее текста выше. Режим — Стандарт. Новых `dependsOn` нет (у `stream` остаются `user` и `course`). Правки `dmg-core` и `dmg-ui` не нужны. `data/` не трогаем. Под-срезов нет: один коммит, один `check`. Роли: red — `dmg-test-designer` Sonnet; домен, прикладной слой и сборка — `dmg-api-author` flash; экран и код мастера — `dmg-ui-author` Sonnet. `dmg-ux` не нужен (В8).

## Расхождения spec/плана с кодом и между собой

| # | Spec / план | Код | Следствие |
|---|---|---|---|
| 1 | Р-21, ФР-13, план Ф8: «начальное значение 9 — данные (Ф8)» | Свойства школы (`topicLifetimeDays: 7`, `alumniReviewMonths: 6`) уже лежат в `U7_SCHOOL_STATIC` (`runners/assembly/src/school/school.ts:20-23`) и идут в `StreamDeps` (`u7-app.ts:162-165`) | Начальное значение — свойство школы `streamNumberBase: 9` в сборке, а не запись в `data/` (В5). Решение — в приёмке |
| 2 | Ф7а: «умолчание в мастере» | `StreamCreateScreenCode.defaults` уже возвращает `{ title: data.moduleTitle }` (`stream-create.scode.ts:81-83`); механизм начальных значений есть | Меняется одна строка кода и данные экрана (В4) |
| 3 | — | e2e `streams-create.e2e.test.ts:158-168`: администратор вне списка школы **проходит мастер** и получает отказ `createStream` на отправке | Query следующего номера — `allowAll`, иначе отказ переедет на открытие формы и сломает поведение Ф2 (В4) |
| 4 | — | `reviews` в `repos` сборки занят peer-review (`u7-app.ts:145`, `:242`); `groupReviews` в Ф7.2 выбран из-за этого | Ключ нумератора — `streamNumerators`, основание в `StreamDeps` — `streamNumberBase`. Grep по `numerator` в коде пуст: коллизий нет (В1) |

## Границы

**Правим:**
- `platform/domain/src/stream/`:
  - новая папка `stream-numerator/` — state, Ar, types, `uc/get-next-stream-number.uc.ts`;
  - `stream/uc/create-stream.uc.ts` — только описание (`description`), контракт не меняется;
  - `stream.module.ts`, `contract.ts`, `index.ts`.
- `backend/stream/src/`:
  - новая папка `stream-numerator/` — id, repo (порт, фейк), класс загрузки, `uc/get-next-stream-number.uc.ts`;
  - `infra/stream-numerator.json-repo.ts` (+ `infra/index.ts`);
  - `stream/uc/create-stream.uc.ts`, `stream.module.ts`;
  - фикстуры `stream/uc/stream-uc.fixture.ts` (`deps`, `:136-146`) и `student/uc/student-uc.fixture.ts` (`:142-151`);
  - `group-review/job/request-group-review.job.test.ts:75-78` (`deps` собираются вручную; по `git grep topicLifetimeDays` проверить остальные).
- `runners/assembly/src/`: `data-layout.ts` (+ `'stream-numerator'`), `u7-app.ts`, `school/school.ts`.
- `platform/ui/src/streams/new-stream/stream-create.screen.ts`.
- `frontend/streams/logic/src/new-stream/stream-create.scode.ts`.
- Тесты затронутых модулей и e2e `runners/u7-bot/tests/e2e/streams-create.e2e.test.ts` (В10).

**Не трогаем:**
- `data/` (в том числе `data/fixtures`), `scripts/`, `dmg-core`, `dmg-ui`.
- `StreamState`, `StreamAr`, `stream.fixture.ts`, `stream.sensitive.test.ts` (В3).
- `STREAM_TITLE_SCHEMA` (общая с правкой потока, `shared/stream-form.ts:12`), `StreamCreateView`, форму правки потока.
- Всё из Ф7.

## Решения брифа

### В1. Нумератор — агрегат `stream-numerator` в модуле `stream`

- По образцу `enrollment-attempt` (`platform/domain/src/stream/enrollment-attempt/`): `events: {}`, `errors: {}`. Агрегат без событий допустим — так устроены попытки кодового слова, которые пишутся в той же UoW, что студент (`enroll-student.uc.ts`).
- Id — детерминированный от школы: `StreamNumeratorId.of(schoolId)` на `DeterministicId`, seed `stream-numerator:${schoolId}`, по образцу `group-review-id.ts` (ARC-02: хеш в прикладном слое, домен получает `uuid` во входе `create`). Гонка двух первых выдач — конфликт версии, а не дубль в файле.
- Ключ сборки: `DATA_FILES['stream-numerator'] = 'streams/stream-numerators.json'`. Каталог `streams/` входит в бэкап без правки скрипта. Файла нет до первого создания потока; `DataDirAudit` отсутствие файла ошибкой не считает (`missing: true`).
- Ключ `StreamDeps`: `streamNumerators: StreamNumeratorRepo`.
- Имена (NM-01, автор проверяет): `StreamNumeratorArDef` / `StreamNumeratorAr`, label «Нумератор потоков школы». Генератор: `bun run gen aggregate stream.stream-numerator` (dry-run); заготовка кладёт repo-ключ по своему шаблону — привести к `DATA_FILES`, как у `group-review`.
- Нумерация сквозная по школе, не по модулю.

**State** (`BaseEntityFields` + одно поле; запись без поля читается, D-36):

```ts
lastNumber?: number   // F.int: последний номер, выданный системой; нет — система ещё не выдавала
```

**Ar** (сигнатуры для red; тела — автор; DOM-02, DOM-14, DOM-19):

```ts
static create({ uuid }: CreateStreamNumerator, at: Timestamp): Result<StreamNumeratorAr, never>
static restore(snapshot: StreamNumeratorState): StreamNumeratorAr
nextNumber(base: number): number             // вопрос: (lastNumber ?? base) + 1
issue(base: number, at: Timestamp): number   // lastNumber = nextNumber(base); возвращает выданный номер; version и updatedAt растут
```

**Репозиторий и загрузка:**
- `StreamNumeratorRepo = Repository<StreamNumeratorAr> & { findById }` (API-03), `StreamNumeratorRepoFake extends MemoryRepo`, `StreamNumeratorJsonRepo extends VersionedRepository` — по образцу `GroupReviewJsonRepo`.
- «Найти запись школы или завести в памяти, не сохраняя» нужно двум UC (создание потока и query) — маленький класс в `backend/stream/src/stream-numerator/` (имя — автору, NM-01), метод `load(at): Promise<StreamNumeratorAr>`. Образец — `GroupFactsCollector`.

### В2. Выдача номера — в той же UoW, что и поток, нумератор первым

В `CreateStreamUc` (`backend/stream/src/stream/uc/create-stream.uc.ts`):
- `fetch` (после права, `:54-68`) кроме снимка модуля загружает нумератор: `Fetched = { contentSnapshot, numerator }`. Отказанному по праву чтение не нужно.
- `execute` (`:70-97`): сначала `StreamAr.create`, при `!ok` — `return` (нумератор не тронут). Затем `numerator.issue(this.resolve.streamNumberBase, this.now())`, затем `uow.register(numerator, this.resolve.streamNumerators)` **раньше** `uow.register(stream, this.resolve.streams)`. Порядок регистрации = порядок записи.
- Выданный номер UC никуда не кладёт (В3). Выход и `emits` не меняются: `[StreamEvents.created]`.

Почему так (отката у UoW нет — D-15):

| Ситуация | «Нумератор первым» | «Поток первым» |
|---|---|---|
| Два ментора одновременно | Второй получает `VERSION_CONFLICT` на нумераторе **до** записи потока: потока нет, номер не потрачен | Поток записан, конфликт на счётчике: номер выдан дважды |
| Сбой записи потока после нумератора | Номер потрачен, потока нет — дыра. Допустимо: «номер расходуется при создании» | Номер не потрачен, поток есть — дубль |

Повтора при конфликте нет: окно — миллисекунды, ментор нажмёт «Создать» ещё раз. Образец порядка — попытка раньше студента (`enroll-student.uc.ts`).

Событие нумератору не вводим: `published` у `createStream` по-прежнему одно (`create-stream.uc.test.ts`).

### В3. Поток свой номер не хранит

Номер нужен только в названии, а название ментор правит сам; потребителей номера в spec нет. Вариант `StreamState.number?` (трассировка, восстановление счётчика по `max`) — цена: поле в состоянии, `view()`, `create`, фикстура, `stream.sensitive.test.ts`. Не храним; добавить позже одной строкой UC, когда появится потребитель.

### В4. Умолчание названия в мастере

**Query** `getNextStreamNumber` (Def — `platform/domain/src/stream/stream-numerator/uc/get-next-stream-number.uc.ts`, реализация — `backend/stream/src/stream-numerator/uc/`, MAN-10):
- `type: 'query'`, `aggregate: StreamNumeratorArDef`, `callers: ['user']`, `visible: true` (UI-11: экран читает), `input: v.object({})`, `output: v.object({ number: F.int('номера следующего потока школы') })`, `errors: []`.
- Политика — `allowAll` (расхождение 3): номер не секрет; право создавать исполняет `createStream` на отправке. Образец — `getEnrollmentAttempts`.
- Реализация: класс загрузки из В1 + `nextNumber(this.resolve.streamNumberBase)`; `uow` не трогает.
- Экспорт `GetNextStreamNumberUcDef` — в `contract.ts` (CODE-01), `StreamNumeratorAr`/state-тип — в `index.ts`. Def агрегата и State **не** в `contract.ts` (D-45).

**Экран** `StreamCreateScreenDef` (`platform/ui/src/streams/new-stream/stream-create.screen.ts`):
- `reads: [GetModuleUcDef, GetNextStreamNumberUcDef]` (`:36`); в `data` — поле `nextNumber` с описанием «Номер, который школа выдаст следующему потоку»; `nextNumber` в `examples.full.data` и `examples.bare.data`. Описание действия `create` и комментарий над Def обновить.
- Вид `StreamCreateView` не меняется; снимки `streamCreate full/bare` должны остаться — проверить прогоном.

**Код** `StreamCreateScreenCode` (`stream-create.scode.ts`):
- `load` (`:56-77`) читает ещё `read(GetNextStreamNumberUcDef, {})`; `!ok` — вернуть как есть (по образцу чтения модуля); кладёт `nextNumber`.
- `defaults` (`:81-83`): `{ title: \`${data.moduleTitle} ${data.nextNumber}\` }`; формат — private-метод класса. Комментарий `:80` обновить.
- `command` для `create` не меняется.

**Гонка двух менторов, видевших один номер.** Допустимо: UC выдаёт следующий номер независимо от названия, ментор правит название сам. Два потока с одинаковым номером в названии возможны; счётчик всегда растёт. Вход `expectedNumber` в UC отвергнут как усложнение ради редкого случая.

### В5. Начальное значение 9 — свойство школы, не данные

- **A. Запись в `data/streams/stream-numerators.json` (`lastNumber: 9`) в Ф8.** Скрипт вычисляет детерминированный id и `BaseEntityFields`; действие над живыми данными с подтверждением; нельзя забыть при выкатке.
- **B (черновик рекомендует). `School.streamNumberBase: 9` (`U7_SCHOOL_STATIC`, тип `School`) → `StreamDeps.streamNumberBase`.** Ar считает `(lastNumber ?? base) + 1`: нет записи — первый новый поток 10; после первой выдачи главнее запись. Не требует правки `data/`; тесты и e2e на `TEST_SCHOOL` получают 10 — проверка критерия 12.
- Заметка для Ф8: `streamNumberBase` — «последний номер до системы»; после первой выдачи инертен (сдвиг счёта — правкой записи).

Сборка (`u7-app.ts`): `streamNumerators: new StreamNumeratorJsonRepo(\`${dbDir}/${DATA_FILES['stream-numerator']}\`)` (рядом с `groupReviews`, `:154-156`), `streamNumberBase: school.streamNumberBase` (рядом с `:162-165`), типы `repos` (`:242-251`) и вызов `createStreamModule` (`:287-293`).

### В6. `StreamDeps`

`StreamDeps.streamNumerators: StreamNumeratorRepo`, `StreamDeps.streamNumberBase: number` (`stream.module.ts:80-95`, JSDoc). Карта: `useCases.getNextStreamNumber`. `StreamModuleDef`: `aggregates` + `StreamNumeratorArDef`, `useCases` + `GetNextStreamNumberUcDef`; обновить числа в JSDoc модуля.

### В7. Тесты — см. «Судьба тестов» и «Что красим».

### В8. `dmg-ux` не нужен

Путь человека не новый: тот же мастер из трёх шагов (`title`, `startDate`, `enrollmentKey`), новых экранов, полей, сообщений и кнопок нет. Меняется только предзаполнение поля «Название»; формат задан Нурболатом.

### В9. Нумерация не зависит от названия

Номер выдаётся при каждом успешном `createStream`, не глядя на `input.title`.

### В10. e2e

Один сценарий в `runners/u7-bot/tests/e2e/streams-create.e2e.test.ts` (мир `BridgeWorld`, `TEST_SCHOOL` → основание 9):
1. Мастер предлагает «JavaScript Основы 10»; ментор принимает умолчание → поток в карточке называется так.
2. Следующий мастер предлагает «… 11»; ментор вводит своё название → поток создан.
3. Третий мастер предлагает «… 12» — номер 11 израсходован, хотя в названии его нет.

Как принять умолчание в чате — по `fill()` в файле (`:62-70`), красит `dmg-test-designer`. Остальные тесты файла не меняются.

## Шаги

| Роль | Что делает |
|---|---|
| `dmg-test-designer` Sonnet | Красит по «Что красим»; полный `grep` по `*.test.ts` на составы; отчёт |
| `dmg-api-author` flash | State, Ar, Def агрегата и query; id, репозиторий (порт, фейк, json), класс загрузки, UC создания, UC query; `StreamDeps`, карта, `U7App`, `DATA_FILES`, `School`; фикстуры |
| `dmg-ui-author` Sonnet | Данные и пример экрана, `load` и `defaults` кода мастера, комментарии, e2e |

Порядок: red → реализация → `bun run check`, `arch:check`, `dmg:check`, `graph` (база после Ф7 — 429/681) → коммит по явным путям.

## Было → станет

| Было | Станет |
|---|---|
| Агрегаты `stream`: stream, student, enrollment-attempt, group-participant, group-review | + `stream-numerator` (файл `streams/stream-numerators.json`) |
| UC модуля: 49 | 50 (+ `getNextStreamNumber`) |
| События, реакции, Job | без изменений |
| `createStream` пишет поток | пишет нумератор, затем поток (одна UoW); контракт, выход и `emits` не меняются |
| `StreamDeps`: без нумератора | + `streamNumerators`, `streamNumberBase` |
| `School`: `topicLifetimeDays`, `alumniReviewMonths` | + `streamNumberBase: 9` |
| Экран `streamCreate`: `reads: [getModule]` | + `getNextStreamNumber`, данные + `nextNumber`; умолчание названия «{модуль} {номер}» |
| `DATA_FILES`: 14 ключей | + `'stream-numerator'` |

## Сохраняемое поведение

- Права: создаёт поток ментор школы (`canCreate`); отказ — на отправке; номер при отказе (право, `START_IN_PAST`, модуль не найден) не тратится.
- Ветки и тексты `createStream` не меняются.
- Администратор вне списка школы открывает форму и получает отказ на отправке (e2e `:158-168`).
- Событие `stream.stream.created` — одно за создание.
- Старые записи: файла нумератора нет — создаётся при первой выдаче; потоки не меняются.

**Тесты, закрепляющие состав:**

| Файл | Что закреплено | Что меняется |
|---|---|---|
| `platform/domain/src/stream/stream.module.student.test.ts:7-96` | списки UC, агрегаты (`:72-79`), реакции, Job | + агрегат `stream-numerator`; + UC `getNextStreamNumber` |
| `runners/assembly/src/data-layout.test.ts:8-15,22-34` | ключ у каждого агрегата в `DATA_FILES` | + путь `stream-numerator` |
| `runners/assembly/src/school/school.test.ts:60-65` | срок темы 7, срок пересмотра 6 | + `streamNumberBase` = 9 |
| `stream-uc.fixture.ts:136-146`, `student-uc.fixture.ts:142-151`, `request-group-review.job.test.ts:75-78` | сборка `deps` | + `streamNumerators`, `streamNumberBase` |
| `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts:137-148` | `initial: MODULE_TITLE`; `kitWith` отвечает на `getModule`, `createStream` | `initial: «<MODULE_TITLE> 10»`; ответ на `getNextStreamNumber` |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` (+ `.snap`) | примеры экранов | снимок вида не меняется — проверить прогоном |
| `scripts/open-school.graph.test.ts`, `runners/assembly/tests/u7-app.test.ts` (`JOBS`), `data-capsule.test.ts` | граф, Job | проверить прогоном, не править на глаз |

## Судьба тестов (TST-08)

| Файл / тест | Решение | Почему |
|---|---|---|
| `create-stream.uc.test.ts` | + кейсы: нумератор записан раньше потока, номер 10; два создания подряд → 10 и 11; название без номера — номер потрачен; отказы не пишут нумератор; конфликт версии нумератора — поток не записан (если фейк даёт конфликт; иначе — в json-repo) | В2, В9 |
| `stream-create.scode.test.ts` | переписать «название по умолчанию — название модуля» (`:128`) на «модуль + номер»; `kitWith` + ответ query | умолчание поменялось |
| `stream-numerator.ar.test.ts` (новый) | `create` с нулевой версией; `nextNumber` без записи = `base+1`; `issue` подряд 10, 11, 12; после первой выдачи `base` игнорируется; `restore` без `lastNumber` | ветки Ar; в UC не повторять |
| `stream-numerator-id.test.ts` (новый) | та же школа — тот же id, другая — другой; uuid создаёт Ar | образец `group-review-id.test.ts` |
| `stream-numerator.json-repo.test.ts` (новый) | round-trip `create` + `save`, запись без `version`, устаревшая версия → `VersionConflict`, битая запись — исключение | образец `group-review.json-repo.test.ts` |
| `get-next-stream-number.uc.test.ts` (новый) | нет записи → `base+1` и ничего не пишется; запись есть → `lastNumber+1`; без права — отвечает (`allowAll`) | UC query |
| `stream.module.student.test.ts`, `data-layout.test.ts`, `school.test.ts` | по таблице выше | составы |
| `u7-app.test.ts` | + один тест: два `createStream` через собранное приложение — `lastNumber` = 11 в `streams/stream-numerators.json` | проводка основания и пути файла |
| `streams-create.e2e.test.ts` | + сценарий В10 | путь человека |

Удалять нечего.

## Что красим (ориентир для red)

- `stream-numerator.ar.test.ts`, `stream-numerator-id.test.ts`, `stream-numerator.json-repo.test.ts`, `get-next-stream-number.uc.test.ts`.
- `create-stream.uc.test.ts` — порядок записи (`oplog.records.at(-1).writes` → `['stream-numerator', 'stream']`, образец `enroll-student.uc.test.ts:87`), подряд 10/11, отказы не тратят номер.
- `stream-create.scode.test.ts` — умолчание «МОДУЛЬ 10», `getNextStreamNumber` вызван с `{}`, ошибка query закрывает экран отказом.
- Составы: `stream.module.student.test.ts`, `data-layout.test.ts`, `school.test.ts`.
- `u7-app.test.ts` (один тест) и e2e В10.

## Внешние зависимости

`dmg-core` v0.11.1: `AggregateDef`, `VersionedRepository`, `MemoryRepo`, `UnitOfWork`, `allowAll`; `dmg-ui`: `ScreenCode.defaults` и `read`. Новых связей нет.

## Правила (ID rules.md)

ARC-02, ARC-03, ARC-09, DOM-01, DOM-02, DOM-11, DOM-14, DOM-17, DOM-19, API-01, API-02, API-03, API-05, MAN-01, MAN-02, MAN-06, MAN-10, MAN-13, MAN-16, CODE-01, CODE-04, NM-01, UI-11, TST-05, TST-08; решения D-15, D-36, D-45, D-47.

## Документы

- `CHANGELOG.md` (`[Unreleased]`, Added) — при закрытии фазы: номер школы у каждого нового потока, умолчание «{модуль} {номер}», новый файл `data/streams/stream-numerators.json` (в бэкапе).
- `platform/domain/docs/school.md`, `platform/ui/docs/school.md`, `docs/ux.md`, инструкция перехода — Ф8 (нумератор, основание и его инертность после первой выдачи, файл в бэкапе).

## Критерии приёмки

1. `check`, `arch:check`, `dmg:check`, `graph` зелёные; числа графа — в отчёт (база 429/681).
2. spec 12: первый поток на `TEST_SCHOOL` — номер 10, мастер предлагает «{модуль} 10», второй — 11; ментор меняет название — номер расходуется (e2e В10).
3. Отказ `createStream` номер не тратит; нумератор пишется раньше потока (`writes`).
4. Администратор вне списка школы проходит мастер и получает отказ на отправке.
5. Diff не меняет `data/`, `dmg-core`, `dmg-ui`; `git grep -n 'StreamNumeratorArDef\|StreamNumeratorState' -- platform/domain/src/stream/contract.ts` пуст (D-45).
6. Запись без `lastNumber` читается; `DataDirAudit` не падает на отсутствии файла.
7. Число тестов растёт только за новое поведение.

## Сомнения черновика

- Агрегат ради одного числа — тот же приём, что `enrollment-attempt` и `group-review` (версия закрывает гонку). `max(номер у потоков) + 1` гонку не закрывает и требует `StreamState.number` — отвергнуто.
- «Начальное значение — свойство школы» отходит от слов spec/плана («данные Ф8») — вынесено Нурболату (приёмка).

## Приёмка оркестратора (Opus, 2026-12-03) — главнее текста выше

Проверено в коде:
- Порядок записи UoW = порядок `register`, исключение `save` первого агрегата прерывает остальные (`node_modules/dmg-core/src/app/uow/unit-of-work.ts:134-150`) — В2 «нумератор первым» держится.
- Умолчание мастера — `defaults` в `stream-create.scode.ts:81-83`, механизм есть (расхождение 2).
- Свойства школы — `U7_SCHOOL_STATIC` (`school.ts:20-23`); ключей `numerator` в коде нет.

Правки приёмки:
1. ~~`issue(base, at): number` вместо `Result<number, never>`~~ — снято ревью: DOM-02 требует `Result` у мутирующего метода Ar всегда; вернули `Result<number, never>`, как у соседей.
2. Ошибка query `getNextStreamNumber` в мастере — отказ экрана, как у `getModule`; запасного «умолчание без номера» не вводим (номер всё равно выдаст UC, но молча расходящиеся названия хуже явной ошибки).
3. В5 — вопрос Нурболату `q_lhwjl3vep8`: принят по таймауту вариант «свойство школы в коде» (B черновика) — `School.streamNumberBase: 9`. Spec Р-21, ФР-13 и план Ф8 поправлены: в Ф8 нумератор — только в документах и расклад перехода, записи в `data/` нет.

### Решения без ответа (Автопилот п. 8)

| Вопрос | Варианты | Выбрано | Переиграть |
|---|---|---|---|
| Где хранить нумератор | агрегат на школу / `max` по потокам | агрегат `stream-numerator`, id от школы (В1) | дёшево |
| Порядок записи, дыры | нумератор первым / поток первым | нумератор первым: нет дубля, дыра только при сбое хранилища (В2) | дёшево |
| Хранит ли поток номер | нет / `StreamState.number?` | нет (В3) | дёшево, позже |
| Политика query номера | `allowAll` / политика создания | `allowAll` — сохраняет отказ на отправке (В4) | дёшево |
| Гонка двух менторов | допустить / вход `expectedNumber` | допустить, счётчик всегда растёт (В4) | средне |
| Начальное значение 9 (`q_lhwjl3vep8`, по таймауту) | свойство школы в коде / запись в `data/` в Ф8 | свойство школы `streamNumberBase` — без действия с живыми данными на выкатке (В5) | дёшево до выкатки: файл счётчика с `lastNumber: 9` и убрать свойство |

## Ревью (Opus, 2026-12-03)

`dmg-reviewer` Opus по `b195863a0`: блокеров нет. Правки Sonnet в один круг:
- DOM-02 — `issue` возвращает `Result<number, never>` (п. 1 приёмки снят);
- TST-08 — удалены дубли: в `create-stream.uc.test.ts` четыре теста (имя без номера, подряд 10/11, «после отказов 10», гонка `Promise.all` с нестрогой проверкой), в Ar — три, в query — один и лишняя проверка, тест `u7-app` с помощником (проводку держит e2e В10 через `TestU7App`, путь — `data-layout.test.ts`), в коде мастера тест данных влит в тест умолчания;
- имя `StreamNumeratorCollector` → `StreamNumeratorSource` (`*Collector` в проекте — сборщик фактов из нескольких портов), `load` возвращает `Result` без `throw`;
- тексты описаний `createStream` и Ar, `v.integer()` у `nextNumber`, перенос длинных строк JSDoc.

Кандидат в машинную проверку от ревьюера: «UC-тест повторяет правило Ar» (TST-08 повторяется от среза к срезу) — в итог трека.

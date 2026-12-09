# Бриф среза: контрактный набор репозитория (ФР-3) и T-DEBT-24 (ФР-4)

**Трек:** `test-audit-u7_20261209`, Фаза 2 · черновик — `dmg-tech-lead` (Sonnet, high), 2026-12-09; решения оркестратора — § «Решения оркестратора».
Пути в `dmg-core` — от `~/dev/tools/dmg/dmg-core` (ветка `test-audit-u7`, 285bd46), в `dmg-ui` — от `~/dev/tools/dmg/dmg-ui` (ветка `test-audit-u7`, 32b935c).

## Решения оркестратора

- **О-1 → А** (сам, очевидное: `expectedVersion` — поле входа UC, его сверяет `UseCaseFromDef.expectVersion` по D-57, репозиторий его не видит). Набор без `expectedVersion`; `sync-stream-content.uc.test.ts` в Ф3 не переводится, разбирается в аудите Ф5 как UC (один тест «версия расходится» — проводка). Spec ФР-3 и приёмка Ф3 поправлены. Переиграть — дёшево (UC-набор отдельной задачей).
- **О-2…О-5** — приняты как в черновике.
- Номер решения пакета — **D-128** (в `dmg-core/docs/decisions.md` последний — D-127). В документах u7-school до релиза — словами («решение пакета о контрактном наборе репозитория»).

## Расхождения spec и плана с кодом

| # | В spec или плане | В коде | Решение |
|---|---|---|---|
| Р-1 | Набор проверяет «`VERSION_CONFLICT` по `expectedVersion`», `sync-stream-content.uc.test.ts` «вызывает набор» | `expectedVersion` — вход UC, сверка — `src/app/use-case/use-case-from-def.ts:256` (D-57), закреплена в `use-case-from-def.test.ts:318`; вызов в проекте — `backend/stream/src/stream/uc/sync-stream-content.uc.ts:73` | О-1 → А: вне набора |
| Р-2 | «15 json-репозиториев» | репозиториев 16 (`backend/*/src/infra/*.json-repo.ts`), тестов 15; у `group-setup.json-repo.ts` теста нет — набор даёт ему первый | рост числа тестов Ф3 объяснён этим; записано в приёмку Ф3 |
| Р-3 | Red: «проходит на `MemoryRepo`» | сверка версий у фейка наследуется от базы, закреплена в `memory-repo.test.ts`, `repository.test.ts` | версионные сценарии — только на json-repo (эталон — `TaskJsonRepo`); выборки — на фейке и json-repo |
| Р-4 | T-DEBT-24: пути файлов | `packages/tg-bot/testing/telegram-disabled-story.test.ts`; `packages/chat-ui/src/conversation/conversation-press-disabled.test.ts`; `packages/example/src/runners/tg-bot/example-telegram-preview.test.ts`; мусорные записи `disabled` — уже один `test.each` из 8 строк (`conversation-snapshot-disabled.test.ts:95`) | задача — «убрать строки, дублирующие атомы» (§ T-DEBT-24); пути в записи долга — при её снятии |
| Р-5 | «параллельные записи» не упомянуты | копия есть в `wish`, учебном `task.json-repo.test.ts` и др.; владелец — `src/app/uow/repository.test.ts:109`, `lock.test.ts` | в набор не входит; в Ф3 удалять строкой «защищал → `repository.test.ts:109`» |

## Границы

**`dmg-core`** (автор — Opus):
- новые: `src/testing/repo-contract.ts`, `repo-contract.types.ts` (типы — как `memory-logger.types.ts`), `src/testing/repo-contract.test.ts` (проверка набора мутантами), `docs/reference/repo-contract.md` (лист);
- `src/testing/index.ts` — экспорт;
- `src/gen/kinds/app-aggregate.ts` (шаблон json-repo-теста, П13) и `app-aggregate.test.ts` (проверки содержимого шаблона);
- `src/testing/example/backend/todo/infra/task.json-repo.test.ts` — перевод на набор (он же приёмка набора на эталоне);
- `src/testing/example/backend/todo/task/task.repo.fake.ts` — фейк реализует выборки; вынужденная правка `src/testing/memory-repo.test.ts:109` (закрепляет `findActiveByOwner` как `unanswered`);
- документы: `decisions.md`, `reference/testing.md` § 3–4, `guides/repo.md`, `reference/index.md`, `reference/gen.md`, `reference/example.md` (если перечисляет раскладку).

**`dmg-ui`** (T-DEBT-24, Sonnet): `packages/chat-ui/src/conversation/conversation-snapshot-disabled.test.ts`, `conversation-press-disabled.test.ts`, `packages/tg-bot/testing/telegram-disabled-story.test.ts`, `packages/example/src/runners/tg-bot/example-telegram-preview.test.ts` и его `.snap`.

**Не трогать:** остальные тесты и шаблоны `gen` (задача «Образец пакета, В-6»); рабочий код `VersionedRepository`, `JsonFile`, `MemoryRepo`; код u7-school (Ф3); записи T-DEBT-12, T-DEBT-24 в `roadmap/debt/tests.md` (снимает оркестратор в Ф9); версия и релиз — отдельная задача.

## Решения брифа (тактика)

1. **Форма API — класс.** Набор даёт список сценариев (`name`, `run(dir)`), бросающих при нарушении; `describe()` лишь регистрирует их в `bun:test`. Иначе red «мутант ломает набор» не проверить: зарегистрированный тест нельзя запустить из теста и поймать падение. Класс `RepoContract` — «сценарии контракта репозитория на `JsonFile`». Вызов: `new RepoContract({…}).describe();`.
2. **Раскладка файла — массив снимков** (`JsonFile`, D-118): все 16 репозиториев проекта, шаблон `gen` и `TaskJsonRepo` пишут `v.array(<A>ArDef.state)`. Набор сам кладёт в файл сырые записи и читает файл как текст; наследник раскладку не повторяет. Это условие применимости — в D-128 и в листе.
3. **Только публичный API:** `save`, `findById`, файл по пути. Защищённые `stored`/`write` набор не вызывает — их ловят сценарии через `save` и файл.
4. **Версии в сырых записях — 2 и 3**, не 0 и 1: фолбэк «нет `version` → 0» не маскирует ошибку.
5. **Выборки `find*` задаёт наследник сценариями;** набор их только исполняет на фейке и json-repo (В-5 б).
6. **Фейк учебного модуля:** `TaskRepoFake` реализует `findActiveByOwner`, `findActiveByAssignee`, `findDone` через `this.where(...)` по ключам снимка плюс вопрос Ar (`isActive`/`isDone`) — форма как у настоящего (уточнение D-84). `findActiveByParticipant` остаётся `unanswered` — образец сценария `on: 'real'`. `memory-repo.test.ts:109` переводится на `findActiveByParticipant`.
7. **Битая запись — общий `rejects.toThrow()`**, без привязки к `ValiError`: набор не зависит от библиотеки схем наследника.
8. **Лист — `docs/reference/repo-contract.md`** (≤ 150 строк, `covers: src/testing/repo-contract*.ts`). В `testing.md` § 3–4 и `guides/repo.md` § 6 фраза «имя и вызов — в его гайде» → ссылка на лист; строка в `reference/index.md`.

## API

```
RepoContractKit<A, S, R>            // A extends MemoryAr<S>; R = Repository<A> & { findById(uuid): Promise<A | undefined> }
  name:    string                                   // имя describe, обычно 'WishJsonRepo'
  real:    (filePath: string) => R                  // новый репозиторий на файле во временном каталоге
  fake?:   () => R & { seed(...rows: S[]): unknown }  // фейк (наследник MemoryRepo); нет — выборки только на real
  sample:  (uuid: string) => A                      // новый агрегат (storedVersion undefined), валидный по схеме
  restore: (snapshot: S) => A                       // как restore Ar и как у MemoryRepo
  queries?: readonly RepoQuery<S, R>[]

RepoQuery<S, R>
  name:   string
  rows:   readonly S[]                              // данные: снимки, валидные по схеме
  ask:    (repo: R) => Promise<readonly { uuid: string }[]>
  expect: readonly string[]                         // uuid ожидаемых записей
  order?: 'listed' | 'any'                          // по умолчанию 'listed'
  on?:    'both' | 'real'                           // по умолчанию 'both'; 'real' — на фейке ответ задаёт тест (`unanswered`)

RepoContract
  constructor(kit)
  describe(): void                                  // регистрирует тесты; каталог — useTempDir
  scenarios(): readonly { name: string; run(dir: TempDir): Promise<void> }[]   // для мутантов
```

- Типы простые: без `keyof` по порту и generic по методам.
- Сырую запись набор строит сам: `{ ...sample(uuid).snapshot(), version: 2 }`.
- Пример для `WishJsonRepo`: `real: p => new WishJsonRepo(p)`, `fake: () => new WishRepoFake()`, `sample: uuid => expectOk(WishAr.create({…}, T0))`, `restore: WishAr.restore`, `queries: [findByUser…, findAllByKind…, findAllByUserAndTarget (on: 'real')]`.
- Требование к наследнику: у репозитория есть `findById` (у всех 16 есть).

## Состав набора

Все сценарии, кроме выборок, — на json-repo во временном каталоге. «Файл не изменён» — сравнение текста до и после.

| # | Сценарий | Ловит мутацию наследника |
|---|---|---|
| С-1 | Записи нет: `findById` — `undefined`. Новый агрегат: `save` проходит, `findById` отдаёт тот же снимок (`toEqual`), в файле одна запись | `write` не пишет; `write` теряет поле снимка; `findById` не находит по uuid |
| С-2 | Занятый uuid: файл `[row(v2)]`, `save(sample(тот же uuid))` — `VersionConflict`, файл не изменён | `stored` не читает файл; `save` нового агрегата перезаписывает (М-11); нет сверки (М-6) |
| С-3 | Устаревшая версия с обеих сторон: файл `[row(v2)]`, `save(restore(v1))` и `save(restore(v3))` — `VersionConflict`, файл не изменён | `>`/`<` вместо `!==`; запись до сверки (М-8); нет сверки (М-6) |
| С-4 | Версия совпала: файл `[other, row(v2)]`, `save(restore(v2))` — успех; запись заменена, `other` на месте, ровно две записи | `stored` берёт не ту запись; теряет `version` (М-2); `write` дописывает дубль (М-4); затирает соседей (М-5) |
| С-5 | Восстановленный агрегат, файла нет: `save(restore(v1))` — `VersionConflict`, файл не создан | `stored` даёт заглушку при отсутствии файла; «записи нет — можно писать» |
| С-6 | Битая запись (В-5 а): файл `[row, { uuid: 'not-a-uuid', status: 'nonsense' }]`; `findById(row.uuid)` и `save(sample(новый))` бросают; текст файла не изменён | `rows()` фильтрует невалидное `safeParse` (потеря данных при следующей записи); `findById` глотает ошибку; `save` пишет поверх битого файла |
| С-7 | Выборки: каждый `RepoQuery` — данные в файл (real) или `seed` (fake), `ask`, сравнение uuid | фильтр неверен на real / на fake (по `it` на каждый); фейк расходится с настоящим на тех же данных (В-5 б) |

Не входят: фолбэки `updatedAt`/`version` при чтении (Б-9, схема state); «невалидный JSON» и «корень не массив» (поведение `JsonFile`); параллельные записи (Р-5); `expectedVersion` (Р-1); инварианты state чтением файла (Б-20).

## Фейк ≡ настоящий

- Сценарий выборки пишется один раз в `queries` теста json-repo; `describe()` создаёт блоки «настоящий» и «фейк»; `on: 'real'` в блок фейка не попадает.
- Условие для фейка: метод порта через `this.where(...)` по ключам снимка плюс вопрос Ar. Метод `this.unanswered(...)` получает сценарий `on: 'real'`, ответ задаёт тест UC присваиванием (D-84 без изменений).
- Ф3 для каждого репозитория решает, какие `find*` реализуемы через `where`, переводит фейк и переносит сценарии в `queries`; нереализуемое на фейке — `on: 'real'`.
- Сравнение — по uuid и порядку: фейк отдаёт `where` в порядке вставки (`Map`), настоящий — в порядке файла; данные кладутся в одном порядке.
- Не входит: фильтр, зависящий от времени или другого репозитория.

## Мутанты для red

`dmg-test-designer` пишет `src/testing/repo-contract.test.ts` до реализации; заготовка `repo-contract.ts` — типы и `scenarios()`, возвращающий `[]`, чтобы красный был «мутант не пойман», а не «нет модуля». Мутанты — локальные подклассы `TaskJsonRepo`/`TaskRepoFake` в самом тесте (`*.fixture.ts` — только если тест перерастёт ≈ 150 строк).

- **Эталон проходит:** `TaskJsonRepo` и `TaskRepoFake` — все сценарии зелёные.
- **Мутанты** (`run` хотя бы одного сценария бросает):

| № | Мутант | Роняет |
|---|---|---|
| М-1 | `stored` всегда `undefined` | С-2, С-4 |
| М-2 | `stored` отдаёт запись без `version` | С-4 |
| М-3 | `stored` отдаёт первую запись файла, а не по uuid | С-4 |
| М-4 | `write` дописывает без удаления прежней | С-4 |
| М-5 | `write` пишет в файл только текущий агрегат | С-4 |
| М-6 | `save` без сверки версии — **«не проверяет версию»** (план) | С-2, С-3, С-5 |
| М-7 | `rows()` через `safeParse` отбрасывает невалидные | С-6 |
| М-8 | `save` сначала пишет, потом сверяет | С-3 |
| М-9 | `write` теряет поле снимка | С-1 |
| М-10 | `findById` игнорирует uuid | С-1 |
| М-11 | `save` нового агрегата пишет без сверки — **«перезаписывает занятый uuid»** (план) | С-2 |
| М-12 | `findActiveByOwner` не отфильтровывает архивные (подкласс `TaskJsonRepo`) | С-7 real |
| М-13 | `where` фейка с неверным предикатом (подкласс `TaskRepoFake`) | С-7 fake |

М-6 и М-11 обязательны; остальные — по выбору дизайнера (минимум, TST-08), но каждый сценарий С-1…С-7 падает хотя бы на одном мутанте.

## Было → станет (`dmg-core`)

| Узел | Было | Станет |
|---|---|---|
| `src/testing/index.ts` | `MemoryRepo`, `useTempDir` и др. | + `RepoContract`, типы `RepoContractKit`, `RepoQuery` |
| `task.json-repo.test.ts` | 3 теста версий (запись / две копии / параллельные) и 3 теста выборок через `Bun.write` | `new RepoContract(...).describe()`, выборки — в `queries`. «Две копии» → С-3, С-4; «параллельные» удаляются (защищал → `repository.test.ts:109`); «записанный читается с той же версией» → С-1 |
| `task.repo.fake.ts` | все `find*` — `unanswered` | три выборки через `where` + Ar; `findActiveByParticipant` — `unanswered` |
| `memory-repo.test.ts:109` | `findActiveByOwner` как `unanswered` | тот же тест на `findActiveByParticipant` |
| Шаблон `gen` json-repo-теста (П13) | «сохраняет и находит», «устаревшая версия — VersionConflict», «нет записи — undefined» | один вызов `RepoContract` (`real`, `fake: () => new <A>RepoFake()`, `sample`, `restore: <A>Ar.restore`, без `queries`); импорт из `dmg-core/testing` вместо `VersionConflict` и `mkdtemp`; константа `createInput` остаётся для `sample` |
| `app-aggregate.test.ts:117–131` | проверяет `describe('StudentJsonRepo'`, константу и импорт | под новое содержимое, без перечисления тестов шаблона |
| Документы | «имя и вызов — в его гайде» в `testing.md` § 3 и `repo.md` § 6 без адресата | ссылка на `reference/repo-contract.md` |

## Сохраняемое поведение

- Тесты с `TaskRepoFake` (`assign-task`, `create-task`, `complete-task(s)`, `get-task`, `list-assigned-tasks`, ER, Job) задают выборки присваиванием — не затронуты (проверить: присваивание поверх реализованного метода работает).
- Тестов, перечисляющих экспорты `dmg-core/testing`, нет (grep); автор Green перед отчётом гонит весь `bun test`.
- Снимок состояния пакета (`docs gen --check`) не затронут: учебный модуль новых узлов не получает.

## Шаги

| Роль | Шаг |
|---|---|
| `dmg-test-designer` (Sonnet, high) | заготовка `repo-contract.ts` (типы, `scenarios(): []`) и `repo-contract.test.ts`: эталон проходит, мутанты М-6 и М-11 обязательны, остальные — по сценариям; запустить — мутанты не пойманы (красный) |
| автор пакета (Opus) | сценарии С-1…С-7 и `describe()`; фейк учебного модуля; `task.json-repo.test.ts` на набор; шаблон `gen` и его тест; D-128; лист; правки `testing.md`, `repo.md`, `index.md`, `gen.md`; `bun run check`, `bun run e2e` (потребитель собирает сгенерированный модуль) |
| Sonnet | T-DEBT-24 в `dmg-ui`; `bun run check`, `bun run smoke` |

## Решение пакета D-128

Заголовок: «Контрактный набор репозитория: `RepoContract` в `dmg-core/testing` (TST-08, TST-09, API-03)».
- Класс с `describe()` и `scenarios()`; сценарии С-1…С-7; условие — раскладка «массив снимков в `JsonFile`» (D-118); `expectedVersion` — вне набора (D-57, UC); фейк реализует выборки, на которые поставлен сценарий (уточняет D-84).
- *Почему:* версии, занятый uuid, битая запись и выборки — код репозитория-наследника, `stored`/`write` которого тест пакета не видит; копия в каждом json-repo — 15 одинаковых блоков; `scenarios()` даёт проверку набора мутантами.
- *Отвергнуто:* абстрактный тестовый базовый класс (связывает наследование и тест, мутантов не проверить); функция `describeX(kit)` без списка сценариев; generic по порту или `keyof` для выборок; `expectedVersion` в наборе; версионные сценарии на фейке (дубль `repository.test.ts`).
- *Цена:* фейк и json-repo реализуют одну выборку (расхождение ловит набор); ещё один экспорт; правка шаблона `gen`.

## Документы (`docs:impact`)

Черновой прогон: `docs/concepts/reading-a-module.md`, `docs/reference/gen.md`, `docs/reference/naming.md`, `docs/reference/testing.md`; по `covers:` `repo.md` — `docs/guides/repo.md`. Автор повторяет на финальных путях.

| Документ | Что сделать |
|---|---|
| `docs/decisions.md` | D-128 |
| `docs/reference/repo-contract.md` (новый) | API, сценарии, условие раскладки, пример вызова, мутанты как проверка набора, граница с `expectedVersion` и «параллельными» |
| `docs/reference/testing.md` § 3 «Репозиторий», § 4 | ссылка на лист; фейк — «реализует выборки со сценарием, остальное `unanswered`» |
| `docs/guides/repo.md` § 3 (строка образца), § 6 | образец — вызов набора и сценарии выборок; ссылка на лист |
| `docs/reference/index.md` | строка листа |
| `docs/reference/gen.md` | «контрактный тест репозитория» — теперь вызов набора |
| `naming.md`, `concepts/reading-a-module.md`, `reference/example.md` | проверить, править при упоминании раскладки тестов репозитория |
| `skills/dmg-architecture` | проверить маршрут (вероятно, не нужен: путь через `testing.md`) |

## T-DEBT-24 в `dmg-ui`

Решение — через мутацию: сломать код (поле схемы, страж, текст), убедиться, что владелец краснеет, затем удалять дубль. Строки «что защищал → где покрыто» — в `summary.md` трека.

| Свойство | Владелец (остаётся) | Удаляется или меняется |
|---|---|---|
| Атомы схемы: целое неотрицательное, ссылка по шаблону, имя ≤ предела | `conversation-snapshot.test.ts` (`test.each` «мусор — не по схеме») | в `conversation-snapshot-disabled.test.ts:95` строки `screen не целый` (1.5) и `ссылка не по шаблону` (`ABC-1`) — те же атомы `Count` и `Ref` |
| Подключение полей варианта `disabled` к атомам | `conversation-snapshot-disabled.test.ts`, один `test.each` | оставить `name длиннее`, `label длиннее`, `screen отрицательный`, `нет name`, `нет screen`, `name не строка` (проверить мутацией); неразличимые мутацией `нет name`/`нет screen` — слить |
| Круг JSON без потерь, причина не хранится, предел имени и подписи, `RefTable.rebase` | `conversation-snapshot-disabled.test.ts` | оставить — свойства варианта |
| Ответ на нажатие по отключённому ≤ 200 единиц UTF-16, один ответ, начало не обрезано | `telegram-disabled-story.test.ts:346`; страж — `limited-messenger.test.ts:376` | удалить `conversation-press-disabled.test.ts:645`, если мутация «причина не через страж» красит сторис; иначе оставить его и удалить `telegram-disabled-story:346` |
| Кнопка отключённого в Telegram: обычная, `callback_data` есть, `disabled` и `style` нет | `telegram-disabled-story.test.ts:312` и снимки `example-telegram-preview.test.ts.snap` | удалить в `example-telegram-preview.test.ts` тесты `taskList empty: … (callback_data, без disabled)` (:155) и `taskCard done: …` (:202) |
| Нажатие по отключённому: причина, ядро не вызвано, ревизия, «Экран обновился», ERR-07 | `conversation-press-disabled.test.ts` (остальные) | не трогать |

Дубль, оказавшийся единственным владельцем по мутации, остаётся строкой «оставлен, потому что…». Решения пакета для T-DEBT-24 не нужно; `docs:impact` по путям тестов — пусто.

## Критерии приёмки

**`dmg-core`:**
1. `repo-contract.test.ts`: эталон зелёный; М-6, М-11 и выбранные мутанты роняют хотя бы один сценарий; red зафиксирован до реализации.
2. Каждый сценарий С-1…С-7 падает хотя бы на одном мутанте.
3. `task.json-repo.test.ts` вызывает набор; нет `VersionConflict` и ручного `mkdtemp`; выборки идут на `TaskJsonRepo` и `TaskRepoFake`; число тестов — против базы с объяснением.
4. В шаблоне `src/gen/kinds/app-aggregate.ts` `VersionConflict` нет — только вызов набора; сгенерированный тест проходит в `bun run e2e`.
5. `bun run check` и `bun run e2e` зелёные; `docs:check` и `docs:covers` — с новым листом.
6. D-128 в `decisions.md`; в `testing.md` и `repo.md` нет «в его гайде» без ссылки.
7. Вне границ тесты пакета не тронуты (`git diff --stat` против базы ветки), кроме `memory-repo.test.ts:109`.

**`dmg-ui`:**
8. По каждому свойству T-DEBT-24 один тест владельца; в `test.each` `disabled` нет строк-дублей атомов; строки удалений в `summary.md`; `bun run check`, `bun run smoke` зелёные; `git diff --stat` — только перечисленные тесты (и `.snap`).

## Правила

- `dmg-core` (`reference/rules.md`): TST-08, TST-09 (тест — код модуля: `stored`/`write` наследника), TST-04, TST-07 (рабочий код набор не импортирует), API-03 (сверка версии, выборка по ключам; D-87 — признак вопросом Ar, у фейка то же), CODE-01, CODE-02, CODE-04, `naming.md`, DOC-01 (бюджет листа), DOC-11.
- `dmg-ui`: TST-08, TST-09.
- Проект (`process/rules.md`): TST-08, TST-09; Б-9 каталога выполняется в Ф3.

## Внешние зависимости

Новых npm-зависимостей нет; `RepoContract` использует `bun:test`, `valibot` не импортирует. Ф3 использует набор в 15 `*.json-repo.test.ts` и первом тесте `group-setup`.

## Открытые вопросы

Нет (О-1 решён оркестратором, см. выше; О-2…О-5 — тактика, приняты).

## Отчёт `dmg-test-designer` (Red, Sonnet, high)

Файлы (`dmg-core/src/testing/`): `repo-contract.types.ts` (`ContractRepo<A>`, `RepoQuery`, `RepoContractKit`, `RepoScenario`), `repo-contract.ts` (заготовка, `scenarios()` → `[]`), `repo-contract.test.ts` (17 тестов). Запуск: 0 pass, 17 fail — «сценариев нет / мутант не пойман»; `tsc --noEmit`, `biome` — чисто (проверено оркестратором).

- Эталон: `TaskJsonRepo` + `TaskRepoFake`, `queries` — `findActiveByOwner`, `findDone`, `findActiveByParticipant` (`on: 'real'`); проверки: набор не пуст и имена уникальны; по сценарию выборки на real и fake (на `on: 'real'` — один); без фейка — только real.
- Мутанты: М-2, М-4, М-5, М-6, М-7 (`findById` отбрасывает невалидное), М-7б (`save` затирает битый файл), М-8, М-9, М-10, М-11, М-12, М-13; тест «каждый версионный сценарий пойман хотя бы одним мутантом». М-1, М-3 не взяты — их сценарии уже ловят М-6, М-11 и М-2, М-4, М-5.
- Замечания автору: имена сценариев (выборка содержит `query.name`, С-1…С-6 — нет); `R` — порт, а не класс json-repo (private-поля); С-6 включает `save` поверх битого файла; тест ≈ 324 строки — вынос мутантов в `*.fixture.ts` на усмотрение автора.
- Дубль вне границ: нет.

## Отчёт автора `dmg-core` (Green, `dmg-api-author`, Opus) — `dmg-core` `03bed7f`

- `RepoContract`: С-1…С-6 и С-7 на выборку (`— настоящий` / `— фейк`; `on: 'real'` или без `fake` — только настоящий); сырые записи версий 2 и 3. Уточнения: С-1 — `findById` по чужому uuid → `undefined` (иначе М-10 не ловился); С-4 — снимок отличается `updatedAt`, чтобы замена была видна; С-6 — `save` нового при битой записи бросает, файл не изменён (М-7б).
- Мутант → сценарий (временным прогоном): М-2, М-4, М-5 → С-4; М-6, М-8 → С-2, С-3, С-5; М-7, М-7б → С-6; М-9 → С-1, С-4; М-10 → С-1; М-11 → С-2; М-12, М-13 → свои С-7. Red-тест не менялся, мутанты в одном файле.
- `TaskRepoFake`: `findActiveByOwner`, `findActiveByAssignee`, `findDone` через `where` + Ar; `findActiveByParticipant` — `unanswered`; присваивание в тестах UC/ER/Job работает. `memory-repo.test.ts` — на `findActiveByParticipant`.
- `task.json-repo.test.ts`: 6 → 13 тестов (6 базовых сценариев, по 2 на три выборки, 1 `on: 'real'`); рост — прогоны на фейке и новый сценарий `findDone`.
- Шаблон `gen aggregate`: тест json-repo — один вызов набора без `queries`, комментарий «куда добавлять выборки»; `app-aggregate.test.ts` — под новое содержимое.
- Документы: D-128, лист `reference/repo-contract.md` (91 строка), `testing.md` § 3–4, `guides/repo.md` § 2, 3, 6, `reference/index.md`, `gen.md`; `docs:impact` пройден (`reading-a-module.md`, `naming.md` — не затронуты). Хвост ревью Ф1: в строке UC `testing.md` — где задаётся порядок отказов (`errors-result.md` § 3, порядок `rules` в Def UC, порядок вызовов в `execute`).
- Удаления (что защищал → где покрыто): `task.json-repo` «читается с той же версией» → С-1; «две копии — VersionConflict» → С-3, С-4; «параллельные записи» → `src/app/uow/repository.test.ts:109`, соседи — С-4; три выборки через `Bun.write` → С-7 в `queries`; шаблон `gen`: «сохраняет и находит», «нет записи» → С-1, «устаревшая версия» → С-3.
- Отклонения: исключение DOM-17 (`.snapshot()` вне репозитория) для `src/testing/repo-contract.ts` в `biome.json`, причина — в `dom-17-snapshot-repo-only.grit` и «Цене» D-128 (принято оркестратором: исключение точечное, второго набора нет); лист `reference/` ссылается на код путями, не ссылками (D-59).
- Проверки (оркестратор): `bun run check` — 3343 pass, `docs --check` чисто; `bun run e2e` — ok.
- Сомнение: исключение DOM-17 по имени файла против шаблона `*-contract.ts` — не берём: набор один, шаблон на вырост. Навигация: порядок отказов UC по пути «вход → оглавление → лист» не нашёлся — закрыто указателем в `testing.md`.

## Отчёт T-DEBT-24 (`dmg-test-designer`, Sonnet) — `dmg-ui` `393a5b7`

Метод — мутация прод-кода, запуск, откат (прод-код не изменён). Удалены: строка `screen не целый` (мутация подключения красит и «screen отрицательный»), press-disabled «причина длиннее ответа» (все мутации стража красят и сторис; обход стража видит только сторис), два теста `callback_data` превью (красятся вместе со сторис и снимками); попутно — мёртвая опция `limited` в `sceneOf`. Оставлены: `ссылка не по шаблону` (единственный владелец подключения `Ref`), `нет name` / `нет screen` (различимы мутациями). Числа: snapshot-disabled 8 строк → 7, press-disabled 12 → 11, preview 19 → 17. `check` — 7862 pass; `smoke` — ok (нужен спецификатор источника: `bun run smoke git+file://…#test-audit-u7`). Строки удалений — `summary.md`.

## Отчёт ревьюера `dmg-ui` (Opus) — `393a5b7`

| ID | файл:строка | суть | severity |
|---|---|---|---|
| CODE-04 | `packages/example/src/runners/tg-bot/example-telegram-preview.test.ts:21-23` | шапка упоминала точечные проверки отключённой кнопки — исправлено (`6335f4c`) | nit |
| TST-08 | `summary.md` Ф2 `393a5b7` | отсутствие `style` в перекрытии держит только снимок — строка уточнена | nit |
| TST-08 | `example-telegram-preview.test.ts:124,143,155,167` | точечные проверки перекрытия повторяют снимки — дубль вне границ → DEBT-UI-71 (`6335f4c`, `a6e391c`) | warning |

Строки «где покрыто» — 4 из 4 подтверждены; прод-код не изменён.

## Отчёт ревьюера `dmg-core` (Opus) — `03bed7f`, `75a6267`, `d0213e4`

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| — | `docs/guides/module.md:26` | `gen module` «кладёт тесты» — уже нет | warning | автору |
| — | `docs/guides/repo.md:24` | `gen dcs|dqs` «с тестом» — уже нет | warning | автору |
| — | `src/gen/kinds/app-aggregate.ts:56-60`, `operation.ts:584` | шаблон фейка: «find* — через unanswered» против D-128 | warning | автору |
| — | `docs/guides/use-case.md:28` | `gen uc` «с тестами» — один тест | warning | автору |
| TST-08 | `repo-contract.test.ts:285-291` | мутант не сверяется с ожидаемым сценарием | nit | автору |
| TST-08 | `repo-contract.test.ts:307` | М-13 ловится и падением «— настоящий» | nit | автору |
| TST-08 | `repo-contract.test.ts:255-264` | «набор не пуст» дважды | nit | автору |
| TST-08 | `todo.module.test.ts:43-46` | мёртвый `StubFacade` | nit | автору |
| TST-08 | `summary.md`, строка `task.ar` | основание для `assign` — свой страж, не Def | nit | строка уточнена |
| вопрос | `complete-tasks.uc.test.ts` | `v.minLength(1)` не держит никто | — | вернуть тест (как предел) |
| вопрос | `decisions.md` D-128 | подпись «Нурболат» | — | оставить: ФР-3 и В-5 — решения Нурболата |
| TST-08 | `screen.test.ts`, `example-delegation.test.ts`, `runners/cli/*.test.ts` | ручной `mkdtempSync` в образце | nit | автору, если тривиально |

Перепроверено 14 из 24 строк «где покрыто» — верны; потерянного поведения нет; границы соблюдены.

Правки по ревью `dmg-core` — `52d5e9f` (автор образца, Opus): все 10 пунктов; добавлен мутант М-9б (`findById` подменяет поле — нужен `toEqual` в С-1), мутанты сверяются с точным списком сценариев; «пустой набор — INPUT_VALIDATION» возвращён (учебный модуль — 162 теста); `mkdtemp` в образце не осталось. `check` 3250 pass, `e2e` ok (оркестратор). Повторное ревью не нужно: `error` не было.

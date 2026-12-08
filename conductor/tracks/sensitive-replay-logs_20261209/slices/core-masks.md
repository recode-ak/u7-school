# Бриф среза `core-masks` — Ф1, `dmg-core`

**Назначение:** постановка Ф1 трека `sensitive-replay-logs_20261209` для `dmg-test-designer` и автора пакета: повторы с `F.secret`, лог повтора, нейтральные тексты валидации, поэлементная маска массива в `FieldDiff`. Черновик — `dmg-tech-lead` (Sonnet, high), решения — оркестратор.

## Решения оркестратора (2026-12-09)

Открытые тактические вопросы черновика решены по рекомендациям:

1. Формат нейтрального текста — `Значение не подходит (<type>[, ожидается <expected>])`; `expected` — только безопасный (голое слово типа или сравнение с числом), `received` — никогда.
2. Поэлементная маска — общее правило для всех массивов в `FieldDiff`, не спецслучай `variant`.
3. Массив, где каждый элемент помечен целиком, — `redacted: true` (не раскрывать счёт).
4. Ключ маркера «исполнено» — `'~dmg-replay'`, форма — в JSDoc.
5. DEBT-3 и DEBT-8 удаляются в Ф2 (`documentarian`, вместе с решением `D-NN` и пересмотром критерия), не в Ф1.
6. UC с неразбираемым (`lazy`) выходом считается секретным: повтор — `executed`; описать в JSDoc.
7. Сомнение о пустом пути в `dmg-ui` — единый `IssueText` из `dmg-core`, `dmg-ui` переходит на него в Ф3 (ФР-3: формат один).

---


Репо `~/dev/tools/dmg/dmg-core`, ветка `sensitive-replay-logs` (`43a23c5`). Пути ниже — от корня пакета. Код не писал, файлы не правил.

## Границы

Меняются:
- `src/app/replay/command-replay.ts`: маркер «исполнено», признак секрета в выходе, `meta` в логах.
- `src/kernel/errors/core-errors.ts`: причина `executed`, описания.
- `src/app/replay/replay-store.ts`: только JSDoc порта и `ReplayClaim`. Типы не меняются.
- `src/app/use-case/use-case-from-def.ts`: `issues()` (строки 336-345) принимает схему и зовёт `IssueText`.
- Новый `src/kernel/errors/issue-text.ts` с тестом `issue-text.test.ts`, класс `IssueText`.
- `src/app/oplog/field-diff.ts`: `leaf()` (строки 91-101) для массивов.
- `src/index.ts`: `export { IssueText } from './kernel/errors/issue-text';` рядом со строкой 148 (`ErrorText`). Корень, а не `/app`: `dmg-ui` берёт `SensitiveMask` и `ErrorText` оттуда же, а класс использует только kernel (ARC-11).
- Тесты: см. «Судьба тестов».

Не трогать:
- порт `ReplayStore` (сигнатуры), `ErrorText` (`error-text.ts:20-37`), `RecordMask`, `SensitiveMask`, `SchemaMark` (новых методов не нужно, см. FieldDiff).
- `Issues`-схему payload (поля `path`, `message` те же), `dmg-ui`, u7-school.
- Документы и `debt.md`: по плану в Ф2, см. «Документы».

## Решения брифа (по образцу, без вариантов)

1. Причина называется `executed`: `reason: v.picklist(['input', 'in_progress', 'executed'])` в `core-errors.ts:96-99`. `ReplayClaim.conflict.reason` (`replay-store.ts:13`) остаётся `'input' | 'in_progress'`: `executed` выдаёт только `CommandReplay`, хранилище его не знает.
2. Новый класс называется `IssueText`, файл `src/kernel/errors/issue-text.ts`, рядом с `ErrorText` (внутренние классы пакета — kebab-case без суффикса вида, CODE-01 / `naming.md`). Приватные поля — `private` (CODE-02), без `#`. Кэш на процесс — модульная константа `const MASK = new SensitiveMask()`, как `sensitive-mask.ts:15` и `fields.ts:8`. Кэш живёт в `WeakMap` внутри `SchemaMark`.
3. Метка для нейтрального текста — `sensitive`. `F.secret` несёт `sensitive: true` (`fields.ts:97`), поэтому отдельный ключ не нужен.
4. Признак «в выходе есть `F.secret`»: `const SECRET = new SchemaMark('secret')` — модульная константа в `command-replay.ts`, вызов `SECRET.contains(def.output)`. Неразбираемый вид (`lazy`) считается помеченным: при сомнении выход не хранится. Побочный эффект: UC с `lazy`-выходом получит `executed` вместо сохранённого ответа. Описать в JSDoc класса.
5. Лог повтора (ФР-4): `message` без `requestId`, идентификатор — в `meta`. `ConsoleLogger` пишет `meta` через `JSON.stringify` (`console-logger.ts:~74`), поэтому `\n` экранируется и строка остаётся одной. `MemoryLogger` хранит `meta` как есть (`memory-logger.ts`).
6. Сбой записи итога остаётся `error` (ERR-07). Меняется только форма записи. `settle()` (`command-replay.ts:95-109`) сейчас пишет `Не удалось записать итог запроса ${requestId}` и `serializeError(error)` отдельным `meta`. Станет: `message` без id, `meta = { requestId, ...serializeError(error) }`. `claim` (строки 50-54) — так же.

## Было → станет

### 1. Причина `executed` (`core-errors.ts`)

| Было | Станет |
|---|---|
| `:96-99` `picklist(['input','in_progress'])`, описание «Другой вход или первый запрос ещё исполняется» | + `'executed'`; описание поля: «…или запрос уже исполнен, ответ не хранится» |
| `:92-93` description описывает две причины | добавить: `executed` — запрос уже исполнен, ответ с секретом не сохраняется: повторять не нужно, клиент берёт актуальное состояние |
| `label: 'Запрос уже принят'` (`:91`) | без изменений |

Как схему причин разбирают потребители:
- `dmg-ui` `RefusalText.reasonOf` (`packages/core/src/runtime/refusal-text.ts:53-62`) делает `v.safeParse(CoreErrors.REQUEST_CONFLICT.payload, …)` по схеме из установленного `dmg-core`. На 0.17 значение `executed` не разберётся, `reason` станет `undefined`. На 0.18 разберётся.
- `Refusal.reason?: string` (`outcome.types.ts:25`) — строка, типы не ломаются. Меняется только комментарий. Обработка `executed` как `input` — Ф3.
- u7-school: `grep REQUEST_CONFLICT|in_progress` в коде — потребителей причины нет.
- Состав кодов `CoreErrors` не меняется.

### 2. Маркер «исполнено» (`command-replay.ts`)

| Было | Станет |
|---|---|
| `:86-90` `complete(key, token, res.value)` при `res.ok` | если `SECRET.contains(def.output)` — `complete(key, token, EXECUTED)`, иначе `res.value`. `Err` и исключение — `release` как раньше |
| `:57-65` `answered` → `ok(claim.answer as O)` | если `SECRET.contains(def.output)` **или** `answer` — маркер, то повтор как `conflict` с `reason:'executed'`, тот же путь, что `:66-75` (`info` + `REQUEST_CONFLICT.err`) |

Маркер — плоский JSON-объект с префиксом, например `{ '~dmg-replay': 'executed' }`. Константа и проверка формы — `private static` в `CommandReplay`. Название ключа — на усмотрение автора.

Почему маркер не совпадёт с настоящим ответом: на чтении решает схема, а не форма. Два условия работают вместе.
- Выход с `F.secret`: любой `answered` (в том числе настоящий ответ, записанный до появления метки) отдаётся как `executed`. Секрет, лежащий с прошлого релиза, не выйдет.
- Метку сняли, а маркер ещё лежит (TTL 24 ч): его форма распознаётся и тоже даёт `executed`. Маркер не уйдёт как `O`.

Остаточная коллизия: UC без секрета вернул объект ровно такой формы (ключ с `~`). Для схем `F.*` нереальна; фиксируется JSDoc.

Читаются `InProcReplayStore` и `FileReplayStore`:
- `replay-store.ts:80-90`: `answer` — `unknown`, пишется через `structuredClone`, объект проходит.
- u7-school `file-replay-store.ts:23` `answer: v.unknown()`, запись `:107-111` — `structuredClone(answer)` в JSON-файл, чтение `:98` — клон. Объект переживает JSON.
- В `#load` (`:137`) отбрасываются только `!answered` и просроченные, маркер остаётся.
- Порт не меняется, u7-school до Ф4 не правится.

В JSDoc `ReplayStore` / `ReplayClaim` (`replay-store.ts:4-26`) добавить: `answer` у `complete` может быть маркером «исполнено» (JSON-объект), хранилище значения не разбирает.

### 3. Лог повтора (`command-replay.ts`)

| Было (строка) | Станет |
|---|---|
| `:50-53` `error`, «Не удалось занять запрос ${requestId}», `serializeError(error)` | message «Не удалось занять запрос», `meta {requestId, ...serializeError(error)}` |
| `:58-61` `info` «Повтор запроса ${requestId}: сохранённый ответ» | «Повтор запроса: сохранённый ответ», `meta {requestId}` |
| `:67-70` `info` «Повтор запроса ${requestId} отклонён: ${claim.reason}» | «Повтор запроса отклонён», `meta {requestId, reason}` (`reason` — и для `executed`) |
| `:103-107` `error` «Не удалось записать итог запроса ${requestId}» | «Не удалось записать итог запроса», `meta {requestId, ...serializeError(error)}` |

В `command-replay.ts` после правки `requestId` не вставляется в строки сообщений (приёмка Ф1).

### 4. Нейтральный текст валидации (`IssueText`, `use-case-from-def.ts`)

Что сейчас: `issues()` (`use-case-from-def.ts:338-345`) отдаёт `{ path: v.getDotPath(issue) ?? '', message: issue.message }`. Вызовы — `:225` (вход, `this.def.input`) и `:289` (выход, `this.def.output`). Сообщения valibot по умолчанию содержат полученное значение. Проверил пробой на valibot 1.5.0:
- `Invalid email: Received "secret@"`;
- `Invalid type: Expected "hunter2" but received "zzz"`.

Дальше текст идёт в:
- payload `INPUT_VALIDATION` / `OUTPUT_VALIDATION`;
- лог операций: `RecordMask.error` (`record-mask.ts:217-223`) маскирует payload по схеме `Issues`, там меток нет, значит текст попадает как есть;
- `ErrorText.fields` (`error-text.ts:23-25`).

`ErrorText` копирует payload, поэтому правка на источнике закрывает все три места без правок в них.

API (имена и сигнатуры):
- `IssueText.of(schema: v.GenericSchema, issue: v.BaseIssue<unknown>): string` — главный вход, для core и `dmg-ui`.
- `IssueText.neutral(issue): string` — только формат, для вызывающего, который сам решил, что поле закрыто.

Алгоритм `of`:
1. `path = v.getDotPath(issue) ?? ''`.
2. Закрыто ли поле: `path === ''` → `MASK.containsSensitive(schema)`. Иначе `MASK.isSensitive(schema, path)` (`sensitive-mask.ts:203`, `SchemaMark.at` `schema-mark.ts:45-60`).
3. Закрыто → `neutral(issue)`, иначе `issue.message` как есть.

Как найти схему и метку по пути (вход и выход одинаково, `at` работает по схеме):
- Объект: идёт по `field()`; помечено само, лежит под помеченным или содержит помеченное в поддереве — закрыто.
- Вложенный объект: путь `a.b` помечен точно. Непомеченный сосед в объекте, где метка есть в другом поле, остаётся с текстом valibot. Это точнее текущего `dmg-ui`, который берёт только первый ключ.
- Массив: ключ-индекс (`items.0.a`) на не-объекте → `contains(узел)`. Метка где-то в элементе — закрыто (консервативно).
- `variant`/`union`: метка хотя бы в одной ветке → закрыто. Следствие для ФР-7: ошибка открытой ветки `answers.N.…` тоже получит нейтральный текст. Допустимо, отметить в JSDoc.
- Пустой путь: `getDotPath` вернёт `null` для ключей не-строк (`Map`/`Set`) и для ошибки схемы целиком. Метка где-то в схеме → нейтральный. Это отличие от `dmg-ui`: там схема-объект целиком не считается закрытой (`schema-check.ts:57-63`). Ф3 синхронизирует.
- Ключ с точкой в `record`: `at` срабатывает консервативно, метка ниже → закрыто.

Формат нейтрального текста (рекомендация, один формат на пакет):
- `Значение не подходит (<type>)`.
- Если `expected` безопасен — `Значение не подходит (<type>, ожидается <expected>)`.
- Безопасный `expected` — голое слово типа (`^[A-Za-z_]+$`: `string`, `Object`) или сравнение с числом (`^(<=|>=|<|>)-?\d+(\.\d+)?$`).
- Остальное (литерал `"hunter2"`, `value(5)`, `length` с цифрой, regex) в текст не идёт: `expected` литерала раскрывает схему и может раскрыть секрет. Проверено: `literal` даёт `"hunter2"`.
- `received` не используется никогда.
- Префикс «Значение не подходит» совпадает с `SECRET_ISSUE_TEXT` (`schema-check.ts:11`), `dmg-ui` может оставить пользователю прежнюю первую часть.

`issues()` меняется на `issues(schema, failure)`, остаётся приватной функцией файла (`message: issue.message` исчезает, приёмка Ф1).

Свой текст автора схемы не поддерживается (по spec: не отличить от текста valibot).

### 5. `FieldDiff` — массив поэлементно (`field-diff.ts`)

Что сейчас: `walk()` (`:60-82`) — массив не объект (`isObject` ложно), уходит в `leaf()` (`:91-101`). Там `schemas.some(containsSensitive)` → `{ path, redacted: true }`. Дискриминатор `variant` в массиве не помогает.

Станет, только в `leaf()`, без новых методов в `SensitiveMask`:
- Если кандидатов-схем один и `from`/`to` — массивы или `undefined`: `from' = mask.apply(schema, from)`, `to' = mask.apply(schema, to)`. Вернуть `{ path, from: from', to: to' }`. Ветку элемента `SensitiveMask` выбирает по значению: `maskVariant` → `MARK.option` (`sensitive-mask.ts:284-287`). Помеченное — `'[redacted]'`.
- `apply` вернул `REDACTED` целиком (`union`, неразбираемый вид, помечен весь массив) → прежний `{ path, redacted: true }`.
- Массив, где каждый элемент помечен целиком (все элементы `[redacted]`) — оставить `redacted: true`, иначе виден счёт. Это решение автора (см. открытые вопросы).
- Остальные листы (примитив, `record`, `tuple`, смена формы) — как сейчас.
- `from`/`to` крупнее порога `ValueDigest` — как прежде (`JsonlOperationLog`).
- Хеш помеченного не нужен: в значении только `'[redacted]'`.

Изменение затрагивает любой массив с меткой, не только `variant` (VO-массив с `F.sensitive` в элементе тоже станет поэлементным). Рекомендация: общее правило для массивов, иначе нужен спецслучай «item = variant». Альтернатива: только для `variant` в `item` — прежнее поведение VO-массивов. Но спецслучай усложняет правило D-86.

## Сохраняемое поведение

- Повтор без секрета в выходе: сохранённый `Ok` отдаётся как раньше; `Err` и исключение → `release`, повтор исполняется (`uc-path.md:42`).
- `input` и `in_progress` без изменений, `claim`/`complete`/`release` — те же вызовы порта.
- Ответ UC с `F.sensitive` без `secret` хранится и повторяется (по ФР-2).
- `callerKey` и каноничный вход не трогаются.
- Тесты, закрепляющие состав и тексты:
  - `module-from-def.test.ts:545` и `:557` — точные тексты лога повтора и `ctx.logs` через `toEqual`: падают, переписать.
  - `core-errors.test.ts:51-58` — `@ts-expect-error причина — только input или in_progress`: комментарий устареет, `other` по-прежнему ошибка типа.
  - `core-errors.test.ts:6-21` — список кодов: не меняется.
  - `field-diff.test.ts:~114-130` (`items` в созданном и `массив VO…redacted`): падают, переписать.
  - `error-text.test.ts` `BY_KIND` (`:36-83`) — синтетические issues, не меняются.
  - Вне границ: тесты и тексты `dmg-ui` (`schema-check.test.ts:29,40,73,102`, `screen-instance.form.test.ts:86`, `input-form.test.ts:1135` — точный текст `'Значение не подходит'`) в Ф3 упадут при смене формата; в Ф1 `dmg-ui` не правится.

## Шаги по ролям

`dmg-test-designer` (red):
1. Тесты по списку ниже; запустить, убедиться, что падают именно по причине (не по компиляции).
2. `bun run check` и `bun run e2e` красные только из-за новых тестов.

Автор пакета (green, Opus):
1. `core-errors.ts`.
2. `command-replay.ts`: `SECRET`, маркер, логи.
3. `replay-store.ts`: JSDoc порта.
4. `issue-text.ts`, `use-case-from-def.ts`, экспорт в `src/index.ts`.
5. `field-diff.ts`.
6. Переписать и удалить тесты по таблице судьбы.
7. `bun run check`, `bun run e2e`.

Ревью: `dmg-reviewer`; `dmg-security-auditor` — что лежит в хранилище, что уходит в лог и ошибки.

## Сценарии для red-тестов

`src/app/module/module-from-def.test.ts` (describe «отсев повторов», `:305`; локальные Def с `F.secret`/`F.sensitive` в выходе):
1. Выход с `F.secret`: первый вызов — настоящий ответ; повтор → `REQUEST_CONFLICT`, `payload { requestId, reason: 'executed' }`; `runs` не вырос.
2. Хранилище-шпион на `complete`: значение секрета не передано, `answer` — JSON-объект маркера; `JSON.stringify` шпиона не содержит секрет.
3. Секрет во вложенном объекте / в массиве / в ветке `variant` выхода — тоже `executed`.
4. Выход с `F.sensitive` — повтор отдаёт сохранённый ответ как раньше.
5. `Err` UC с секретным выходом — `release`, повтор исполняется заново.
6. Хранилище, которое сериализует `answer` в JSON и обратно (имитация `FileReplayStore`): маркер проходит, повтор → `executed`.
7. Метка снята, маркер лежит (маркер с прежнего `complete`): повтор → `executed`, а не `Ok(маркер)`. Настоящий ответ, записанный до появления метки секрета, при новой схеме → `executed`.
8. Лог: `executed` → `info`, message «Повтор запроса отклонён», `meta {requestId, reason:'executed'}`.
9. Лог без `requestId` в тексте для всех четырёх записей (`claim`-сбой, сохранённый ответ, конфликт, сбой итога); `meta.requestId` равен исходному значению.
10. `requestId` с `\n` и `\r`: `message` без перевода строки, `meta.requestId` исходный; через `new ConsoleLogger({ console: spy })` — ровно одна строка на запись.
11. Сбой `complete` маркера у секретного UC — `Ok` отдан, `error` в логгер (ERR-07); сбой `release` — как прежние тесты.

`src/kernel/errors/issue-text.test.ts` (новый):
12. `F.secret` и `F.sensitive`: `min_length`, `email` (`expected: null`), `string` → нейтральный текст без значения; `literal('hunter2')` — `expected` не в тексте; `received` не в тексте.
13. Поле без метки — `issue.message` без изменений.
14. Вложенный объект: метка в `profile.phone`, соседний `profile.nick` без метки — нейтральный только для `phone`; `profile` помечен целиком — нейтрален весь путь под ним.
15. Массив: путь `items.0.a`, метка в элементе — нейтральный; массив без меток — как есть.
16. `variant`: метка в одной ветке — нейтральный для всей ветки.
17. Пустой путь (вход не объект), в схеме есть метка → нейтральный; меток нет → как есть. Путь с ключом `Map` (`getDotPath` → `null`) — как пустой.
18. `neutral(issue)` без схемы даёт тот же формат.

`src/app/use-case/use-case-from-def.test.ts` (рядом с `:1042`, `:943`, `:266`):
19. Вход с `F.secret` и `F.sensitive`, неверные значения: в `payload.issues`, `ctx.oplog.records` (`JSON.stringify`) и `ErrorText.of(error).toString()` значения нет.
20. То же для вложенного объекта и массива (шаги 14-15 через UC).
21. Пустой путь на UC-входе с меткой.
22. Поле без метки — текст прежний (равен `v.safeParse(...).issues[0].message`).
23. `OUTPUT_VALIDATION` с помеченным полем выхода неверного типа — нейтральный текст в payload и логе.

`src/app/oplog/field-diff.test.ts`:
24. Массив `variant('sensitive')` (ветка `true` с `F.sensitive`-значением, ветка `false` открытая): меняется один элемент — в `changes` значение помеченного `'[redacted]'`, открытого видно, `JSON.stringify` не содержит секрет.
25. Создание агрегата (`baseline === undefined`) с таким массивом — то же.
26. Дискриминатор отсутствует (`optional(literal(false))`) — элемент читается как открытая ветка (лежащие ответы без флага, ФР-7).
27. Массив VO с `F.sensitive`-полем: поэлементная маска (замена прежнего «массив VO — redacted»).
28. Массив целиком из помеченных элементов (`array(F.sensitive(string))`) — `redacted: true`.
29. `union` в элементе → `redacted: true`.

`src/kernel/errors/core-errors.test.ts`:
30. `REQUEST_CONFLICT.make({ requestId, reason: 'executed' })` собирается; `'other'` — по-прежнему `@ts-expect-error`.

## Судьба существующих тестов

| Файл / тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `module-from-def.test.ts` «повтор с сохранённым ответом — info в логгер» (`:539-548`), «REQUEST_CONFLICT — info в логгер с причиной» (`:550-561`) | переписать: message без id, `meta` с `requestId` / `reason` | Тексты лога повтора → шаги 8-9 |
| Тесты на сбой `claim`/`complete`/`release` (`:~574-640`) | оставить; добавить проверку `meta.requestId` в одном | Уровни `error` (ERR-07) → те же + шаг 11 |
| Остальные тесты describe «отсев повторов» (`:305-540`) | оставить | Поведение для не-секретных выходов |
| `core-errors.test.ts` | править комментарий и тип в строке с `@ts-expect-error`; добавить шаг 30 | — |
| `replay-store.test.ts` | оставить без изменений: порт не меняется, маркер для него — обычный `answer`; его форму защищают шаги 2 и 6 | Копия, TTL, токены |
| `error-text.test.ts` | оставить: `ErrorText` копирует payload, нейтральность на источнике; интеграция — шаг 19 | — |
| `record-mask.test.ts` | оставить: маска записи не меняется; «ошибка ядра — по схеме CoreErrors, без пометок как есть» (`:152`) продолжает верно | — |
| `field-diff.test.ts` «созданный — items redacted» (`:~112`), «массив VO с помеченным полем — redacted без значений» (`:~125`) | переписать под поэлементную маску (шаги 24-29); остальные оставить | «значения помеченного не видны» → шаг 24/27; «массив из помеченных скрыт целиком» → шаг 28 |
| `use-case-from-def.test.ts` «INPUT_VALIDATION — вход в записи как пришёл» (`:943`) | оставить | Вход маскируется по схеме, не меняется |
| Тесты `sensitive-mask`, `schema-mark` | оставить | Новых методов нет |

Удалений нет. Дублей не нашёл.

## Внешние зависимости

- Чужих Def и `dependsOn` нет; внутри пакета kernel не импортирует app.
- Потребитель `FileReplayStore` (u7-school, `runners/assembly/src/infra/file-replay-store.ts`; используется также в `u7-bot/src/main.ts`, `tests/e2e/streams-enroll.e2e.test.ts`): маркер совместим, порт и код не правятся.
- `dmg-ui` в Ф3 поднимет `dmg-core` до 0.18.0 и будет:
  - обрабатывать `reason === 'executed'` как `input` в `chat-ui` (`conversation-outcomes.ts`) и `web-ui` (`page-form-model.ts`);
  - использовать `IssueText.of(schema, issue)` вместо `SECRET_ISSUE_TEXT` (`schema-check.ts:11,41`);
  - перейти с «первого ключа пути» на полный путь (вывод точнее).
  Все тексты `Значение не подходит` в тестах `dmg-ui` придётся обновить под формат.
- u7-school (Ф4): `enrollStudent` с `enrollmentKey` (оставляется `F.sensitive`) — тексты проблем его входа станут нейтральными. Проверить в `docs/state` и тестах `enroll-student` в Ф4; в Ф1 не проверяется.

## Открытые вопросы

Стратегические: нет. Контракт `REQUEST_CONFLICT` расширяется значением (уже решено spec: Нурболат, 2026-12-09), данные не мигрируют, `ReplayStore` не меняется.

Тактические, с рекомендацией:
1. Формат нейтрального текста: рекомендую «Значение не подходит (<type>[, ожидается <expected>])» по фильтру `expected` (раздел 4). Альтернатива — только `type`; проще, теряется «>=8».
2. Поэлементная маска массива: общее правило для всех массивов (рекомендую) или только `variant` в `item`. Общее проще и совпадает с принципом открытых данных; цена — в `changes` становятся видны открытые поля VO-массивов.
3. Массив целиком из помеченных элементов: оставить `redacted: true` (рекомендую) или показывать массив `['[redacted]',…]`. Первое не раскрывает счёт.
4. Ключ маркера: рекомендую `'~dmg-replay'`; имя можно менять без последствий, пока формат указан в JSDoc.
5. Момент удаления DEBT-3 и DEBT-8: правила плана — Ф2. Признак DEBT-3 `message: issue\.message` (`debt.md:32-35`) после Ф1 исчезает из `use-case-from-def.ts`. `DebtChecker` (ARC-12) в `check` пакета не запускается (проверил: он только в своих тестах), поэтому красного не будет. Рекомендую всё равно удалить обе записи в Ф1 одним коммитом с green: закрытый долг не держат (пользователь, «Знание, а не история»). Тогда в приёмке Ф2 `grep` пуст сразу.
6. Побочный эффект признака секрета: UC с `lazy`-выходом (не разбирается) теряет сохранённый ответ повтора. Принять и описать в JSDoc.

## Правила (ID `rules.md`)

- ERR-07: сбой записи итога повтора — `error` в логгер, не молчание.
- ERR-01 / ERR-05: `REQUEST_CONFLICT` — не `throw`, без транспорта и текстов канала.
- ARC-11: `IssueText` в kernel, не импортирует app.
- CODE-01 / CODE-02 / CODE-04: имена и раскладка по `naming.md`; `private`; JSDoc до 6 строк, `D-56`, `D-86`, `D-99` в первом предложении блока; пример: «причина выбора» — почему маркер определяется схемой.
- CODE-03: типы простые, без type-level трюков (`reason` — литеральный union).
- TST-08: пересмотр тестов модуля целиком, удаление дублей сразу; TST-09: не тестировать valibot; TST-10: `@ts-expect-error` на публичную гарантию (`reason`).
- MAN-01 / MAN-02: `description` у новой причины и поля `reason`.
- DOC-04 / DOC-07: ссылки и ID в документах (в Ф2).
- DOM-20: нейтральный текст без слов канала.

## Документы

Фаза 1 текст документов не правит: по плану их пишет `documentarian` в Ф2, единым решением `D-NN`. До Ф2 `bun run docs:covers` выдаст предупреждения «stale» (в `check` это предупреждение, `--strict` — в гейте релиза, Ф2).

`bun run docs:impact` по файлам среза:

| Документ (covers) | Что обновить в Ф2 |
|---|---|
| `docs/concepts/uc-path.md` (`command-replay.ts`, `use-case-from-def.ts`) | `:42` — повтор секретного выхода → `executed`; тексты проблем валидации нейтральные у помеченных полей |
| `docs/concepts/transport.md` | отсев повторов: маркер «исполнено» |
| `docs/reference/transport.md:47-54` | таблица исходов: строка `executed`; `info` с `meta`; `ReplayStore` и маркер |
| `docs/reference/errors-result.md:55` | payload `reason: 'input' \| 'in_progress' \| 'executed'` |
| `docs/concepts/errors.md`, `docs/guides/errors.md` (`src/kernel/errors/**`, включая новый `issue-text.ts`) | `IssueText`, нейтральный текст; `ErrorText` без изменений |
| `docs/guides/use-case.md` | валидация входа/выхода: текст у помеченных полей |
| `docs/guides/graph-extension.md` (`error-text.ts`) | не затронуто: `ErrorText` не меняется |
| `docs/concepts/caller.md` (`field-diff.ts`) | не затронуто: уточнить при ревью, ссылается ли на `changes` |
| `docs/reference/oplog.md:61, :83` (`field-diff.ts`, `schema/**`) | `:61` строка про повторы вместо DEBT-8; `:83` `changes` у массива — поэлементно |
| `docs/guides/state.md` (`schema/**`) | Ф2: критерий `F.service`, два уровня |
| `docs/decisions.md` D-56 (`:506-514`), D-86 (`:615-627`), D-99 | `*Уточнено D-NN:*` в Ф2 |
| `debt.md` | DEBT-3 и DEBT-8 удалить (вопрос 5) |
| `llms.txt` | Ф2 |

«Что куда писать» (`docs/writing-docs.md`): решение — `decisions.md`, правило поведения — reference, объяснение — concept, как писать — guide; новых листов Ф1 не создаёт.

## Критерии приёмки (по уровню, где живёт решение)

- Агрегатный/порт ядра: `CommandReplay` — шаги 1-11; `IssueText` — шаги 12-18; `FieldDiff` — шаги 24-29; `core-errors` — шаг 30.
- Вызывающий (`UseCaseFromDef`) — только проводка: шаги 19-23, без повтора сценариев `IssueText`.
- Грепы:
  - `grep -n "message: issue.message" src/app/use-case/use-case-from-def.ts` пуст;
  - `grep -n "\${requestId}" src/app/replay/command-replay.ts` — нет вставок в строки сообщений (допустимо только в ключе).
- Красные тесты (шаги 1-30, кроме неизменённых) до реализации, зелёные после.
- `bun run check`, `bun run e2e` зелёные; числа тестов сравнить с базовой линией, рост объяснить новыми шагами.

Сомнение: `dmg-ui` `schema-check.ts:57-63` → схема-объект с меткой на пустом пути не маскируется, а spec ФР-3 велит маскировать → оставить `dmg-ui` с собственной логикой (расходится с core) → выбрать единый `IssueText` (выгода: один формат и одна логика, цена: поведение `dmg-ui` меняется в Ф3 и его тесты тоже).

Навигация: нет.

---

## Red (dmg-test-designer, Sonnet high) — 2026-12-09

Файлы: `issue-text.test.ts` (новый, 28), `module-from-def.test.ts` (4 переписаны, 16 новых), `use-case-from-def.test.ts` (5 новых), `field-diff.test.ts` (2 переписаны, 7 новых), `core-errors.test.ts` (1 новый). Удалений нет. Прогон оркестратора: красные по существу — повтор отдаёт `Ok` вместо `REQUEST_CONFLICT`, в хранилище настоящий ответ, `requestId` в тексте лога, текст valibot вместо нейтрального, `redacted: true` вместо поэлементной маски; `issue-text.test.ts` — нет модуля; намеренно зелёные — сохраняемое поведение (`F.sensitive`, `Err` → `release`, поле без метки, `union`, массив из помеченных).

Решения оркестратора по сомнениям red:
- **Шаг 30:** после правки `core-errors.ts` автор добавляет в `core-errors.test.ts` строку `make({ requestId, reason: 'executed' })` (проверка типа).
- **`FieldDiff`, меняется только скрытая часть элемента** (после маски `from` и `to` совпали, сырые значения разные): запись остаётся, вид — `{ path, redacted: true }` (изменение было, но в скрытой части). Автор закрепляет тестом в `field-diff.test.ts`.
- **Шаг 21:** вход не-объект в записи лога операций — существующее поведение `RecordMask`, вне среза.

## Green (автор пакета, general-purpose Opus) — 2026-12-09

Код по брифу; red-тесты зелёные. Эскалация: `DebtChecker` проверяет настоящий `debt.md` в `bun test` (`src/arch/debt-checker.test.ts` «в пакете нарушений нет») — признак DEBT-3 исчез, `check` красный. Решение оркестратора: DEBT-3 удалён в Ф1 (знание о нейтральных текстах — в решение `D-NN` Ф2). Отклонения автора: red-тест `field-diff` «меняется помеченный элемент» переписан под решение «только скрытая часть → `redacted: true`»; `private constructor()` у `IssueText`; `field-diff.ts` импортирует `unwrapped`/`Node` из `schema-nodes`. Гейт оркестратора: `check` 3289 pass, `e2e` ok.

## Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Sonnet)

`error` — нет. Решения оркестратора:
- TST-08 (4 warn, 3 info): дубли тестов `IssueText` в `use-case-from-def` и цикле меток, `field-diff` (массив без меток, созданный с `variant`), `module-from-def` (`\n`, две строки `ConsoleLogger`), цикл `v.is` в `core-errors` — удалить; «дискриминатор отсутствует» — в `sensitive-mask.test.ts`; правило «одна строка» — в `console-logger.test.ts`.
- CODE-04: JSDoc `conflict()`, `issues()` — сократить.
- Аудит warn: хвостовая схема `pipe` не видна `SchemaMark.contains` (`schema-nodes.ts` смотрит `pipe[0]`) → повтор сохранит секрет — исправить fail-closed для `contains`, тест.
- Принято без правок: счёт элементов массива VO с помеченными полями виден в `changes` (`F.sensitive` во внутреннем логе допустим, ФР-1); ключи `record`/`strict_object` в `path` (вход клиента); импорт `schema-nodes` в `field-diff.ts`; коллизия маркера; вход с `F.secret` в хранилище повторов — D-DEBT-11 u7-school (за рамками).
- Навигация ревьюера: самопроверка `debt.md` (`debt-checker.test.ts`) не видна в оглавлении пакета — хвост в Ф2 (`documentarian`).

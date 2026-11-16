# Инвентаризация тестов (T-DEBT-8)

**Назначение:** таблица находок трека по срезам — основание для чистки. Правила вердикта и формат — [slices/catalog.md](./slices/catalog.md).

**Базовая линия (2026-11-16):** `CI=true bun test` — 3551 pass / 0 fail / 337 файлов; `arch:check` — 0 нарушений.

---

## Ф1: `scripts/`, `authoring/`, `platform/` (50 файлов)

Аудитор: Ф1, 2026-11-16. Все 50 файлов прочитаны целиком; тестов — по `bun test <файл>` (запуск, без правок). Тесты проектных проверок (`agent-gate`, `domain-check`, `lint-rules`, `arch-check`) оценены только по группе «В» — находок нет.

### Индекс файлов

| файл | тестов | маркеры | результат |
|---|---|---|---|
| authoring/w3school/src/cli/args.test.ts | 5 | — | чисто |
| authoring/w3school/src/core/ai-service.test.ts | 2 | — | чисто |
| authoring/w3school/src/core/course-service.test.ts | 3 | — | чисто |
| authoring/w3school/src/core/enrichment-service.test.ts | 1 | — | чисто |
| authoring/w3school/src/core/markdown-converter.test.ts | 3 | `not.toContain(` ×2 | чисто (маркер — не некролог: проверяется вырезание тегов) |
| authoring/w3school/src/core/sidebar-parser.test.ts | 2 | — | чисто |
| authoring/w3school/src/index.test.ts | 1 | — | 1 случай (№1) |
| platform/app/src/data-layout.test.ts | 2 | — | чисто |
| platform/app/src/infra/data-dir-audit.test.ts | 6 | — | чисто |
| platform/app/src/infra/file-replay-store.test.ts | 14 | — | чисто |
| platform/app/src/infra/job-run-json-repo.test.ts | 8 | — | чисто |
| platform/app/src/school/school.test.ts | 12 | `v.parse(` ×8, `safeParse` ×1 | 2 случая (№2–3) |
| platform/app/src/u7-caller-resolver.test.ts | 11 | `UNAUTHORIZED` ×4 | 3 случая (№9–11); маркер — заглушка ответа в тесте резолвера, не Б-9 |
| platform/app/src/zone/local-zone.test.ts | 40 | — | 1 случай (№4) |
| platform/app/tests/u7-app.oplog.test.ts | 11 | `not.toContain(` ×3 | 1 случай (№5); маркер — защита ПД в логе (D-86), не некролог |
| platform/app/tests/u7-app.student.test.ts | 3 | — | чисто |
| platform/app/tests/u7-app.test.ts | 16 | — | 3 случая (№6–8) |
| platform/core/src/shared/console-logger.test.ts | 2 | — | чисто |
| platform/core/src/shared/markdown-validator.test.ts | 37 | `not.toContain(` ×1 (в комментарии) | чисто |
| platform/core/src/shared/markdown.test.ts | 32 | `not.toContain(` ×2 | 2 случая (№20–21); маркер — перенос строки, не некролог |
| platform/core/src/shared/now.test.ts | 1 | — | 1 случай (№12) |
| platform/core/src/shared/string-utility.test.ts | 22 | — | 7 случаев (№13–19) |
| platform/core/src/ui/bot/bot-controller.test.ts | 24 | `not.toContain(` ×2 | 2 случая (№22–23); маркер — текст ошибки не утекает на экран, не некролог |
| platform/core/src/ui/bot/bot-request-context.test.ts | 6 | — | чисто |
| platform/core/src/ui/bot/bot-ui-story.test.ts | 23 | `not.toContain(` ×3, `UNAUTHORIZED` ×2 | 4 случая (№24–27); `UNAUTHORIZED` — своя трансляция `CoreErrors` в реплику, не Б-9 |
| platform/core/src/ui/bot/dialog-cache.test.ts | 11 | — | чисто |
| platform/core/src/ui/bot/page-nav.test.ts | 12 | — | 2 случая (№28–29) |
| platform/core/src/ui/bot/response-assert.test.ts | 5 | — | чисто |
| platform/core/src/ui/bot/response-builders.test.ts | 15 | — | 1 случай (№30) |
| platform/core/src/ui/bot/types.test.ts | 4 | — | 1 случай (№31, весь файл) |
| platform/core/src/ui/bot/ui-app.test.ts | 33 | — | 1 случай (№32) |
| platform/core/src/ui/content-nav/nav-level.test.ts | 5 | — | 1 случай (№33) |
| platform/core/src/ui/content-nav/presenter.test.ts | 14 | `presentNavLevel` ×3 | 1 случай (№34); это сам держатель Б-19, `keyboard.rows[` проверяется владельцем презентера |
| platform/core/src/ui/pagination/paginator.test.ts | 11 | — | чисто |
| platform/core/src/ui/ui-app.test.ts | 11 | — | 1 случай (№35) |
| platform/core/src/ui/ui-controller.test.ts | 3 | — | 2 случая (№36–37) |
| scripts/agent-gate.test.ts | 42 | `not.toContain(` ×1 | чисто (только «В») |
| scripts/agents-sync.test.ts | 13 | `const expected = new` ×1 | чисто; маркер — `new Map` фикстуры, не прод-класс |
| scripts/arch-check.test.ts | 5 | — | чисто (только «В») |
| scripts/course-client.test.ts | 2 | — | чисто |
| scripts/decisions-numbers.test.ts | 1 | — | 1 случай (№38) |
| scripts/domain-arch.test.ts | 4 | `ArchChecker` ×2 | 3 случая (№39–41) |
| scripts/domain-check.test.ts | 40 | — | чисто (только «В») |
| scripts/lint-rules.test.ts | 40 | — | чисто (только «В»; число — по фикстурам `lint-fixtures/`) |
| scripts/open-school.graph.test.ts | 3 | — | 1 случай (№43) |
| scripts/oplog.test.ts | 5 | `not.toContain(` ×2 | 1 случай (№42); маркер — фильтр ленты, не некролог |
| scripts/pi-role.test.ts | 4 | — | чисто |
| scripts/subagent-config.test.ts | 3 | — | чисто |
| scripts/subagent-gate.test.ts | 7 | — | чисто |
| scripts/update-stream-snapshot.test.ts | 6 | — | чисто |

### Случаи

| № | файл:строка | имя теста | признак | вердикт | держатель / почему не упадёт | тестов | флаг |
|---|---|---|---|---|---|---|---|
| 1 | authoring/w3school/src/index.test.ts:4 | getCourses should return a list of available courses | Б-11 (В), Б-13 | удалить | `getCourses` ловит ошибку чтения и возвращает `[]`, иначе массив имён — `Array.isArray` истинно всегда; `grep getCourses` — потребителей вне теста нет (пакет `private`, `module: src/index.ts` — единственный экспорт файла) | 1 | Б-13: экспорт getCourses |
| 2 | platform/app/src/school/school.test.ts:33,39,51,56,61,66,71,76 | схема школы: валидный объект с/без site; нет id / communityGroup / studentGroup / timeZone; не-UUID id; неизвестная зона `Foo/Bar` | Б-13, Б-8 | спорный | `SchoolSchema` нигде не импортируется, кроме `school.ts`, реэкспортов и теста (из неё выводится только тип `School`); `createSchool` в проде схему не вызывает. Тест «Foo/Bar» — Б-8, держатель есть: `domain/src/shared/time-zone.test.ts::отклоняет «%s»`, но замена `TimeZoneVo` на `v.string()` в `SchoolSchema` роняет только его — решение за Нурболатом | 0 | Б-13: экспорт SchoolSchema |
| 3 | platform/app/src/school/school.test.ts:89 | U7_SCHOOL_STATIC содержит ожидаемые статические константы | Б-11 | удалить | константа сравнивается с литералом тех же значений; упасть может только при намеренной правке констант | 1 | — |
| 4 | platform/app/src/zone/local-zone.test.ts:187 | name — имя IANA | Б-11 | спорный | `name` — параметр конструктора; любая ошибка с ним роняет и соседний «name — выход схемы: регистр как в базе IANA» (:191) | 0 | А? |
| 5 | platform/app/tests/u7-app.oplog.test.ts:265 | отказ registerGuest (TELEGRAM_ID_TAKEN) в логе есть, без telegramId | Б-16 | переписать | в имени «без telegramId», в теле только наличие записи; отсутствие telegramId проверяет `test.each` ниже («в строках JSONL нет: telegramId») — убрать вторую часть из имени | 0 | — |
| 6 | platform/app/tests/u7-app.test.ts:125 | UC рецензий — в модуле DMG | Б-12 | спорный | второй дымовой вызов модуля `peer-review` через `apiApp` (после :112, который проверяет то же — модуль подключён); пустой вход → пустой ответ | 0 | А? |
| 7 | platform/app/tests/u7-app.test.ts:158 | отдаёт поля бандла для UI раннера и резолвер callers | Б-11 | спорный | `toBeDefined()` на `apiApp` и `callers`, остальное — тождество полей одного объекта; упасть может только при переименовании полей (его ловит `tsc`) | 0 | — |
| 8 | platform/app/tests/u7-app.test.ts:165 | eventBus — шина DMG: конверт доходит до подписки по Def | Б-9 | спорный | поведение шины — `node_modules/dmg-core/src/app/events/in-proc-event-bus.test.ts`; своё здесь — только что `U7App.eventBus` рабочая шина (подключена к `WishEvents`), что можно считать проверкой сборки | 0 | — |
| 9 | platform/app/src/u7-caller-resolver.test.ts:67 | неизвестный uuid — GuestCaller | дубль | спорный | то же правило покрыто заглушкой `USER_NOT_FOUND — GuestCaller` (:126) на другом уровне | 0 | А? |
| 10 | platform/app/src/u7-caller-resolver.test.ts:73 | без uuid — GuestCaller | дубль | спорный | покрыто заглушкой `без uuid api не вызывается` (:142: гость + нет вызова) | 0 | А? |
| 11 | platform/app/src/u7-caller-resolver.test.ts:79 | невалидный uuid от транспорта — исключение наружу (ERR-01), не гость | Б-8 | спорный | отказ на `не-uuid` даёт схема платформы (`F.uuid`), тест с ним — Б-8; выброс резолвера на любой отказ кроме NOT_FOUND держит `прочий отказ getUser — исключение с кодом (ERR-01)` (:134). Держателя схемы в `dmg-core` не искал поимённо | 0 | — |
| 12 | platform/core/src/shared/now.test.ts:4 | spyOn(Shared, now) замораживает время | Б-10 | спорный | проверяет, что `spyOn` подменяет `now` в namespace (механизм тестов, на который опирается `u7-app.test.ts:742`); кода модуля, кроме `now() = new Date()`, тест не касается | 0 | — |
| 13 | platform/core/src/shared/string-utility.test.ts:7-35 | `random`: формат, hex без разделителя, разделитель, буквы+цифры, недопустимый символ | Б-13 | удалить | `grep -w random` по репо: единственный вне класса — `Math.random` в `runners/u7-bot/tests/worlds/materializer.ts`, `stringUtility.random` не вызывает никто | 5 | Б-13: экспорт stringUtility (метод random) |
| 14 | platform/core/src/shared/string-utility.test.ts:37-49 | `trim`: пробелы, несколько символов, середина | Б-13 | удалить | `stringUtility.trim` вне теста не вызывается (`grep -w stringUtility` — только `string-utility.ts`, `shared/index.ts`) | 3 | Б-13: экспорт stringUtility (trim) |
| 15 | platform/core/src/shared/string-utility.test.ts:51-63 | `makeFirstLetterUppercase`: 3 теста | Б-13 | удалить | `grep -w makeFirstLetterUppercase` — только определение | 3 | Б-13: экспорт stringUtility (makeFirstLetterUppercase) |
| 16 | platform/core/src/shared/string-utility.test.ts:65-73 | `camelCaseToKebab`, `kebabToCamelCase` | Б-13 | удалить | потребителей нет | 2 | Б-13: экспорт stringUtility (camel↔kebab) |
| 17 | platform/core/src/shared/string-utility.test.ts:75-83 | `camelCaseToSnake`, `snakeToCamelCase` | Б-13 | удалить | потребителей нет | 2 | Б-13: экспорт stringUtility (camel↔snake) |
| 18 | platform/core/src/shared/string-utility.test.ts:85-112 | `replaceTemplate`: 3 теста | Б-13 | удалить | `grep -w replaceTemplate` — только определение | 3 | Б-13: экспорт stringUtility (replaceTemplate) |
| 19 | platform/core/src/shared/string-utility.test.ts:134 | доступен через stringUtility.truncateByWords | Б-13 | удалить | делегат `stringUtility.truncateByWords` вне теста не вызывается; живой код — функция `truncateByWords` (`presenter.ts`), её 3 теста остаются | 1 | Б-13: экспорт stringUtility (делегат truncateByWords) |
| 20 | platform/core/src/shared/markdown.test.ts:261 | результат — строка (бренд-тип стирается в рантайме) | Б-11 | спорный | `md` возвращает строку — проверяется свойство реализации (бренд), а не поведение; упадёт только если `md` станет классом | 0 | — |
| 21 | platform/core/src/shared/markdown.test.ts:305 | интерполяция MdText в md экранирует повторно — потому нужна композиция | Б-11 | переписать | ожидание `wrong` посчитано прод-функцией `escapeMarkdown(String(part))`; заменить на литерал; ветка `right` уже литеральна | 0 | — |
| 22 | platform/core/src/ui/bot/bot-controller.test.ts:586 | cb: префикс контроллера + action | Б-11 | удалить | сравнивает поле тестового класса `name = 'learn'` с `'learn'`; к `cb` не обращается (про это сказано в комментарии теста); `cb` ловит `bot-ui-story.test.ts::cb: story:action:ids без префикса контроллера` и префиксация в этом же файле | 1 | — |
| 23 | platform/core/src/ui/bot/bot-controller.test.ts:622 | getStories возвращает зарегистрированные стори | Б-11 | удалить | `getStories()` = `return this.stories`; поломка геттера роняет `learning/controller.test.ts`, `courses/controller.test.ts`, `peer-review/controller.test.ts` (вызывают `getStories()` на настоящих контроллерах) | 1 | — |
| 24 | platform/core/src/ui/bot/bot-ui-story.test.ts:489 | handleCallback переопределён, handleMessage — дефолт ядра | Б-10 | удалить | первая половина — тест стаба `TestStory.handleCallback` (`{}`), вторая дублирует `bot-ui-story.test.ts::handleMessage по умолчанию: warn + реплика-отказ + release (самоликвидация зависшего ввода)` (:240, там же точный текст реплики) | 1 | — |
| 25 | platform/core/src/ui/bot/bot-ui-story.test.ts:506 | screen/ask/notify/warn/note/go возвращают результат билдеров | Б-11 | спорный | ожидания считаются теми же билдерами (`toEqual(screen(text))`); упадёт только при подмене делегата (`notify` ↔ `warn`) — реальная, но мелкая ошибка | 0 | — |
| 26 | platform/core/src/ui/bot/bot-ui-story.test.ts:518 | kb/btn/btnUrl возвращают результат билдеров | Б-11 | спорный | то же, что №25 | 0 | — |
| 27 | platform/core/src/ui/bot/bot-ui-story.test.ts:539 | актор — PersonCaller: произвольный объект не подходит (проверка типов) | Б-11 | спорный | в рантайме `bun test` без утверждений — упасть не может; работает только под `tsc` (`@ts-expect-error`), держателя нет | 0 | — |
| 28 | platform/core/src/ui/bot/page-nav.test.ts:111 | номер страницы — числовой сегмент: UUID-сжатие его не трогает | Б-11 | удалить | сжатие UUID пересчитано прямо в теле теста своим регэкспом; код модуля (`BotPaginator`) не вызывается — не может упасть от ошибки модуля (сжатие транспорта — в `runners/u7-bot`) | 1 | — |
| 29 | platform/core/src/ui/bot/page-nav.test.ts:128 | сжатый код с номером страницы + штамп — в лимите 64 байта | Б-11 | удалить | `Buffer.byteLength` литерала `'view-stream:program:~3f2b8c1a-3:12:~1z'` ≤ 64 — константа, прод-код не участвует | 1 | — |
| 30 | platform/core/src/ui/bot/response-builders.test.ts:114 | детерминированность: равные аргументы — равный результат | Б-11 | удалить | `kb(x)` сравнивается с `kb(x)` — ожидание посчитано тем же прод-кодом; в `kb` нет времени/случайности; структуру результата проверяют соседние тесты | 1 | — |
| 31 | platform/core/src/ui/bot/types.test.ts:10-88 | supports MessengerAction / ChatMemberUser и MessengerEvent / MessengerEventReaction / ProactiveSender | Б-11 | удалить | прод-файл `types.ts` — только типы, вызывать нечего; тесты собирают литералы и сравнивают их с самими собой (`toHaveLength(4)`), последний гоняет собственный стаб `ProactiveSender`; ловит это `tsc`. Файл опустеет целиком | 4 | — |
| 32 | platform/core/src/ui/bot/ui-app.test.ts:723 | init передаёт resolve и transport, getController сужен до BotController | Б-16 | переписать | в теле только `getController('a')?.name === 'a'`; про `resolve`/`transport` ничего не проверено — имя к проверке («getController находит контроллер по имени») | 0 | — |
| 33 | platform/core/src/ui/content-nav/nav-level.test.ts:5 | структура NavLevel содержит breadcrumbs, title, subtitle, children, prev, next, back | Б-11 | удалить | собирает литерал типа `NavLevel` и читает из него собственные поля; прод-код не вызывается, опечатку в поле ловит `tsc` | 1 | — |
| 34 | platform/core/src/ui/content-nav/presenter.test.ts:344 | возвращает объект { text, keyboard } | Б-11 | спорный | `toBeDefined()` на двух полях + `rows.length === 1` (один ряд «назад»); формат уровня и клавиатуры покрыт соседними тестами `formatNavLevelText`/`buildNavLevelKeyboard`, держатель Б-19 | 0 | — |
| 35 | platform/core/src/ui/ui-app.test.ts:85 | подписка хранит Def события, а не имя | Б-11 | спорный | `subscription.def === testDef` — проброс поля через `eventSubscription`; реальный путь `subscribeEvents` покрывает соседний тест по имени Def | 0 | — |
| 36 | platform/core/src/ui/ui-controller.test.ts:48 | без стори — пустой список | Б-12 | удалить | контроллер без стори отдаёт `flatMap` по пустому массиву — `[]` без ветки; ошибка агрегации ловится тестом на агрегацию 3 подписок выше | 1 | — |
| 37 | platform/core/src/ui/ui-controller.test.ts:55 | getEventSubscriptions по умолчанию возвращает [] | Б-11 | спорный | дефолт `UiStory.getEventSubscriptions` — `return []`; на него опираются стори без подписок, но отдельной ошибки не видно | 0 | — |
| 38 | scripts/decisions-numbers.test.ts:14 | номер решения занят только в одном реестре | документы | спорный | охраняет документы (`decisions.md` проекта и пакета), не код | 0 | — |
| 39 | scripts/domain-arch.test.ts:20 | корень сборки — platform/app/src | Б-11 | удалить | `DomainArch.root = join(ROOT, 'platform/app/src')` сверяется с тем же выражением — константа ↔ константа | 1 | — |
| 40 | scripts/domain-arch.test.ts:24 | раннеры — src каждого runners/* | Б-11 | спорный | список собирается чтением `runners/`, тест фиксирует состав (`['runners/u7-bot/src']`) — сигнал о новом раннере, не об ошибке кода | 0 | — |
| 41 | scripts/domain-arch.test.ts:45 | ARC-08 | Б-9 | спорный | поведение ARC-08 держит `node_modules/dmg-core/src/arch/assembly-checker.test.ts::ARC-08 — раннер`; здесь проверяется, что `DomainArch` (root/runners/layout) корректно подаётся в `ArchChecker` | 0 | — |
| 42 | scripts/oplog.test.ts:95 | скрипт oplog зарегистрирован | Б-11 | спорный | `package.json.scripts.oplog` ↔ литерал той же строки; CLI-тесты выше запускают `scripts/oplog.ts` напрямую и регистрацию не видят | 0 | — |
| 43 | scripts/open-school.graph.test.ts:10,21 | корень графа — приложение open-school масштаба school; у приложения один поставщик dmg-core и нет внешних Def | Б-7 | спорный | ручной паспорт графа (корень, `scale`, поставщик, `externals`); «нет внешних Def» повторяет `arch-check.test.ts::граф dependsOn домена` (`filter(external) = []`), правила `arch:check` состав не фиксируют | 0 | А? |

### Итог раздела

- просмотрено 50 из 50;
- удалить: 34 теста, 2 файла (`authoring/w3school/src/index.test.ts` и `platform/core/src/ui/bot/types.test.ts` — опустеют целиком; `string-utility.test.ts` сохраняет 3 теста `truncateByWords`);
- спорных: 21 строка (№2, 4, 6–12, 20, 25–27, 34–35, 37–38, 40–43);
- переписать: 3 строки (№5, 21, 32), тестов 0;
- заметка: `StringUtility` (класс) помимо протестированных методов содержит нетестируемые `trimStart`, `trimEnd`, `camelCaseToSuper*`, `snakeToSuperCamelCase` и др. — те же потребители отсутствуют; при чистке Б-13 экспорт `stringUtility` уходит целиком (остаётся функция `truncateByWords`).

### Приёмка (оркестратор, 2026-11-16)

- Индекс = `git ls-files scripts authoring platform | grep '\.test\.ts$'` (50 из 50); сумма «тестов» строк `удалить` — 34, файлов — 2.
- Выборка `удалить` (№1, 13–19, 22–24, 28–29): мёртвые экспорты подтверждены `grep`, держатели №22–24 существуют, №28–29 прод-код не вызывают. Принято.
- Уточнение к №1: после удаления `getCourses` файл `authoring/w3school/src/index.ts` пуст — удалить его и поле `module` в `authoring/w3school/package.json` (пакет — CLI через `bin`).
- Уточнение к №13–19: класс `StringUtility` и экспорт `stringUtility` удаляются целиком (из `shared/index.ts` тоже), функция `truncateByWords` остаётся.
- Спорные (21 строка) не чистятся: копятся до контрольной точки Ф3 — решение Нурболата или запись `T-DEBT-<n>`.

### Гейт Ф1 (оркестратор, 2026-11-16)

- `bun run check` зелёный, `arch:check` — 0; `CI=true bun test` — 3517 pass / 0 fail / 335 файлов (база − 34 теста, − 2 файла).
- lcov до/после: покрытие упало у двух файлов — `authoring/w3school/src/index.ts` (12 → 0, удалён, №1) и `platform/core/src/shared/string-utility.ts` (133 → 11, класс удалён, №13–19). Остальные файлы — без падения.
- Хвосты удалённого: алиас `@u7-scl/w3school` в `tsconfig.json` снят; `stringUtility` в `conductor/roadmap/dmg-ui-entry.md` заменён на `truncateByWords`.

---

## Ф2: `domain/` (89 файлов)

### Срез 2а: course, dossier, stream, user, корень domain/src (49 файлов)

Аудитор: срез 2а, 2026-11-16. Все 49 файлов прочитаны целиком; число тестов — по `bun test <файл>` (только запуск, без правок). Тесты Ar, Policy, DCS/DQS со своей логикой оценены по вопросу «какая ошибка уронит только этот тест» — чистые. Б-18: в срезе нет ни одного `domain/src/<m>/**/uc/*.uc.test.ts` (единственный в домене — `peer-review/review/uc/create-review.uc.test.ts`, вне среза), признак неприменим. Б-9 и Б-19 в срезе не встретились.

Общие держатели Б-8/Б-9 для state-тестов (проверены чтением):
- `node_modules/dmg-core/src/kernel/fields/fields.test.ts` — `F.timestamp` (отвергает ISO без зоны, ISO с зоной, произвольную строку), `BaseEntityFields` (`version` без значения — 0, :111), `withEntityDefaults` (запись без `updatedAt` читается как `updatedAt = createdAt` :131; `updatedAt` из записи не меняется :137), `F.uuid` (принимает UUID, отклоняет прочее);
- `node_modules/dmg-core/src/domain/aggregate/aggregate.test.ts:193` — `state Def читает запись без updatedAt как updatedAt = createdAt` (подключение фолбэка в `AggregateDef`: `aggregate-def.ts:44`).

#### Индекс файлов

| файл | тестов | маркеры | результат |
|---|---|---|---|
| domain/src/course/course.module.test.ts | 1 | `normalize(` ×1 | 1 случай (2а-1) |
| domain/src/course/course/course.ar.test.ts | 29 | `safeParse` ×1, `not.toHaveProperty` ×1 | чисто; `safeParse` — собственная схема `CourseView` (`version` обязателен; `MAN-03` проверяет только перевод в JSON Schema, не обязательность поля), `not.toHaveProperty('phases')` — живое поле state, не некролог |
| domain/src/course/course/course.state.test.ts | 27 | `safeParse` ×5 | 2 случая (2а-2, 2а-3); `прежний формат записи` (этап без `fromModuleId`) — инвариант чтения данных, не кандидат |
| domain/src/course/lesson-steps.dqs.test.ts | 11 | — | чисто |
| domain/src/course/lesson/lesson.ar.test.ts | 15 | — | 2 случая (2а-4, 2а-5) |
| domain/src/course/lesson/lesson.state.test.ts | 9 | `safeParse` ×1 | 1 случай (2а-6) |
| domain/src/course/module-courses.dqs.test.ts | 18 | — | чисто |
| domain/src/course/module-prerequisite.dqs.test.ts | 17 | — | чисто |
| domain/src/course/module-snapshot.dqs.test.ts | 22 | `safeParse` ×1 (`ContentSnapshotVo`) | чисто; маркер — собственный VO снимка, формат проверяет отдельный `toEqual` рядом, но `ContentSnapshotVo` ловит расхождение схемы и DQS |
| domain/src/course/module/module.ar.test.ts | 21 | — | чисто; `ModuleView — version обязателен` (:`required` содержит `version`) — собственная схема выхода |
| domain/src/course/module/module.policy.test.ts | 14 | — | чисто |
| domain/src/course/module/module.state.test.ts | 14 | `safeParse` ×6 | 1 случай (2а-7) |
| domain/src/course/step/step.ar.test.ts | 19 | — | 2 случая (2а-8, 2а-9) |
| domain/src/course/step/step.state.test.ts | 25 | `safeParse` ×1, `not.toHaveProperty` ×1 | 4 случая (2а-10…2а-13); `not.toHaveProperty('content')` — необязательное поле без значения, не некролог |
| domain/src/dossier/categories.test.ts | 2 | `v.parse(` ×2 | 1 случай (2а-14, вместе со scores) |
| domain/src/dossier/scores.test.ts | 4 | `v.parse(` ×4 | 1 случай (2а-14, вместе с categories) |
| domain/src/index.test.ts | 2 | — | 1 случай (2а-15); второй тест (`OpenSchoolAppDef` отдаётся входом пакета) — реэкспорт, оставить |
| domain/src/open-school.app.test.ts | 1 | `normalize(` ×1 | 1 случай (2а-16) |
| domain/src/shared/time-zone.test.ts | 8 | `safeParse` ×1 | чисто; `TimeZoneVo` — своя логика (проверка IANA, приведение регистра), он же держатель для Б-8 в `user.state` и в `platform/app` (№2 Ф1) |
| domain/src/stream/passed-modules.dqs.test.ts | 9 | — | чисто |
| domain/src/stream/snapshot-diff.dqs.test.ts | 31 | — | 1 случай (2а-17) |
| domain/src/stream/status.test.ts | 1 | — | 1 случай (2а-18, весь файл) |
| domain/src/stream/step-completion.dcs.test.ts | 11 | — | чисто |
| domain/src/stream/stream-content-sync.dcs.test.ts | 41 | — | чисто (таблица исходов 1–20, зачёт, подтверждение, чистота) |
| domain/src/stream/stream-launch.dcs.test.ts | 8 | — | чисто |
| domain/src/stream/stream-lesson-steps.dqs.test.ts | 3 | — | чисто |
| domain/src/stream/stream-members.dqs.test.ts | 8 | — | чисто |
| domain/src/stream/stream.module.student.test.ts | 2 | `normalize(` ×1 | 1 случай (2а-19); второй тест (`контракт не экспортирует классы и DQS`) — Б-7 по маркеру, но держателя нет (`checkContractImports` проверяет импорты чужих модулей, не состав экспортов `contract.ts`) — оставить |
| domain/src/stream/stream/stream.ar.can.test.ts | 16 | — | чисто (матрица `can*` по статусам — своя логика поверх `transitions.from`) |
| domain/src/stream/stream/stream.ar.student.test.ts | 11 | — | чисто |
| domain/src/stream/stream/stream.ar.test.ts | 30 | — | чисто; «событий нет» стоит внутри теста с положительными утверждениями (`complete`), не отдельным `it` |
| domain/src/stream/stream/stream.policy.test.ts | 28 | — | чисто |
| domain/src/stream/stream/stream.rules.test.ts | 5 | — | чисто |
| domain/src/stream/stream/stream.sensitive.test.ts | 3 | — | чисто (пометки `F.sensitive` — своя разметка состояния и входа UC) |
| domain/src/stream/stream/stream.state.test.ts | 25 | `safeParse` ×1 | 4 случая (2а-20…2а-22) |
| domain/src/stream/student-progress.dqs.test.ts | 32 | — | 1 случай (2а-23) |
| domain/src/stream/student/job/inactivity-sweep.job.test.ts | 2 | — | 1 случай (2а-24, весь файл) |
| domain/src/stream/student/student.ar.test.ts | 72 | — | чисто |
| domain/src/stream/student/student.errors.test.ts | 1 | — | чисто (тексты ошибок без сырого статуса) |
| domain/src/stream/student/student.policy.test.ts | 24 | — | чисто |
| domain/src/stream/student/student.rules.test.ts | 23 | — | чисто |
| domain/src/stream/student/student.state.test.ts | 17 | `safeParse` ×1 | 3 случая (2а-25…2а-27) |
| domain/src/user/testing.test.ts | 1 | — | 1 случай (2а-28, весь файл) |
| domain/src/user/user.module.test.ts | 1 | `normalize(` ×1 | 1 случай (2а-29) |
| domain/src/user/user/user.ar.test.ts | 15 | `safeParse` ×1 | чисто; `safeParse` — сверка снимка с разбором собственной схемы (trim) |
| domain/src/user/user/user.policy.test.ts | 12 | — | чисто |
| domain/src/user/user/user.rules.test.ts | 2 | — | чисто |
| domain/src/user/user/user.sensitive.test.ts | 10 | — | чисто |
| domain/src/user/user/user.state.test.ts | 13 | `safeParse` ×1 | 5 случаев (2а-30…2а-34) |

#### Случаи

| № | файл:строка | имя теста | признак | вердикт | держатель / почему не упадёт | тестов | флаг |
|---|---|---|---|---|---|---|---|
| 2а-1 | domain/src/course/course.module.test.ts:8 | паспорт: не внешний, зависит от user, 4 агрегата, 17 Def UC | Б-7 | спорный | ручной паспорт модуля. Часть держит `arch:check`: ARC-04 (`def-checker.ts` `checkDependsOn`: ссылки на модули ⊆ `dependsOn`, ловит недостающую зависимость) и MAN-06 (Def, не входящий в модуль). Состав из 17 UC, 4 агрегата, `reactions`/`jobs` = [] и лишний/пропавший UC ни одна проверка не фиксирует, поимённого держателя нет — как №43 Ф1 | 0 | — |
| 2а-2 | domain/src/course/course/course.state.test.ts:58,84 | отклоняет: некорректный createdAt (строка `not-a-date`); ISO-строка в дате отвергается | Б-8 | удалить | `createdAt`/`updatedAt` приходят из `BaseEntityFields`, `F.timestamp`; отказ на строку держит `node_modules/dmg-core/src/kernel/fields/fields.test.ts::F.timestamp отвергает ISO без зоны / ISO с зоной / произвольную строку`; подмена поля на строковый тип ломает `tsc` (числа в `createdAt`/`updatedAt` используются в Ar) | 2 | — |
| 2а-3 | domain/src/course/course/course.state.test.ts:74,93 | нет updatedAt и version → updatedAt = createdAt, version = 0; запись нового формата (числа, version) проходит как есть | Б-9 | удалить | фолбэки — поведение платформы: `fields.test.ts::withEntityDefaults — запись без updatedAt читается как updatedAt = createdAt` (:131), `updatedAt из записи не меняется` (:137), `BaseEntityFields — version без значения — 0` (:111), подключение к Def — `domain/aggregate/aggregate.test.ts:193`. Убрать `...BaseEntityFields` из `CourseState` — ошибка `tsc` (`version`, `updatedAt` читаются в Ar) | 2 | — |
| 2а-4 | domain/src/course/lesson/lesson.ar.test.ts:22 | moduleId — модуль-владелец (связь, DOM-04) | Б-11 | удалить | однострочный геттер `get moduleId() { return this.state.moduleId }` (`lesson.ar.ts:60`); поведения у геттера нет, упасть может только при переименовании поля state (его ловит `tsc`) | 1 | — |
| 2а-5 | domain/src/course/lesson/lesson.ar.test.ts:99 | LESSON_NOT_FOUND — not_found с payload | Б-11 | удалить | `kind` сравнивается с литералом из объявления `LessonErrors` (константа ↔ константа), `make({ lessonId }).payload` — эхо входа, поведение `ErrorDef.define` держит `node_modules/dmg-core/src/kernel/errors/error-def.define.test.ts`; `lesson.errors.ts` — одно объявление без логики | 1 | — |
| 2а-6 | domain/src/course/lesson/lesson.state.test.ts:26,36,42,49 | нет version → version = 0, даты как есть; ISO-строка в дате отвергается; нет updatedAt → updatedAt = createdAt; запись нового формата проходит как есть | Б-8, Б-9 | удалить | весь блок «даты и фолбэки (D-36)» — `BaseEntityFields`/`withEntityDefaults`; держатели те же, что в 2а-2 (ISO — `F.timestamp`) и 2а-3 (фолбэки). Своя логика урока остаётся в блоке «поля» (trim заголовка, `estimatedMinutes ≥ 1`) | 4 | — |
| 2а-7 | domain/src/course/module/module.state.test.ts:31,41,47 | нет updatedAt и version → updatedAt = createdAt, version = 0; ISO-строка в дате отвергается; запись нового формата проходит как есть | Б-8, Б-9 | удалить | то же, что 2а-6: блок «даты и фолбэки (D-36)» — платформа (`fields.test.ts`, `aggregate.test.ts:193`) | 3 | — |
| 2а-8 | domain/src/course/step/step.ar.test.ts:30 | moduleId — модуль-владелец (связь, DOM-04) | Б-11 | удалить | однострочный геттер `moduleId` шага, как 2а-4 (упасть может только при переименовании поля state — ловит `tsc`) | 1 | — |
| 2а-9 | domain/src/course/step/step.ar.test.ts:126 | STEP_NOT_FOUND — not_found с payload | Б-11 | удалить | то же, что 2а-5 (`StepErrors.NOT_FOUND`: `kind` ↔ литерал объявления, `make().payload` — эхо; `ErrorDef` держит `error-def.define.test.ts`) | 1 | — |
| 2а-10 | domain/src/course/step/step.state.test.ts:40 | ISO-строка в дате отвергается | Б-8 | удалить | `createdAt`/`updatedAt` — `BaseEntityFields`/`F.timestamp`, держатель `fields.test.ts::F.timestamp отвергает ISO без зоны / с зоной` (как 2а-2); вариант по `kind` на отказ по дате не влияет — поле в `common` одно для всех видов | 1 | — |
| 2а-11 | domain/src/course/step/step.state.test.ts:30,50 | нет updatedAt и version → updatedAt = createdAt, version = 0 (kind text); запись нового формата (kind code) проходит как есть | Б-9 | спорный | фолбэк платформы (`aggregate.test.ts:193`, `fields.test.ts:131,137`), но состояние шага — `v.variant('kind')`: держатель проверяет объект, не вариант. Тест :30 повторяет случай `kind=text` из `it.each` (:67), :50 — единственная проверка пропуска `version` на варианте `code`. Вердикт за Нурболатом: либо удалить :30 как дубль, либо оставить оба | 0 | дубль в файле; новый признак |
| 2а-12 | domain/src/course/step/step.state.test.ts:151 | отклоняет file-шаг с некорректным uuid файла | Б-8 | спорный | отказ даёт `F.uuid` (держатель `fields.test.ts::F.uuid — принимает UUID, отклоняет прочее`), но замена `F.uuid` в `FileVo` на `v.string()` роняет только этот тест (как №2 Ф1) | 0 | — |
| 2а-13 | domain/src/course/step/step.state.test.ts:156,160 | отклоняет невалидный kind; отклоняет запись без kind | Б-8 | спорный | отказ вариантной схемы `v.variant('kind')` — механизм valibot; поимённого держателя (тест UC `getStep`/`dmg-core`) не нашёл. Набор значений `kind` (`text`/`code`/`file`) — состав своего контракта | 0 | — |
| 2а-14 | domain/src/dossier/categories.test.ts:6,15; domain/src/dossier/scores.test.ts:6,15,24,33 | SkillMapping: валидная связь проходит / подкатегория другой категории — ошибка; SkillScore: валидный балл / больше 5 / меньше 1 / подкатегория другой категории | Б-13 | спорный | `grep -w SkillMappingSchema`, `SkillScoreSchema`, `SkillMapping`, `SkillScore` по репо (кроме node_modules, data/ и тестов): потребителей вне `domain/src/dossier/` нет (в `modules/dossier/README.md` только упоминание; `likert-question.ts` намеренно строки, не эти схемы); так же без потребителей `SkillWeightSchema`, `SkillCategorySchema`, `SkillSubcategorySchema`, `skillCategories`, `*_SUBCATEGORIES`. Схемы с собственной логикой (связь категория ↔ подкатегория через `variant`, диапазон 1–5), но это заготовка модуля `dossier` (`contract.ts`: «модуль-заготовка», roadmap `metrics-conception.md`): удаление — решение о судьбе заготовки, за Нурболатом | 0 | Б-13: экспорт SkillMappingSchema, SkillScoreSchema (6 тестов, 2 файла) |
| 2а-15 | domain/src/index.test.ts:4 | пакет @u7-scl/domain загружается | Б-11 | удалить | `expect(api).toBeDefined()` на неймспейс динамического `import`: при успешном импорте неймспейс определён всегда, при ошибке импорта падает и второй тест файла (`api.OpenSchoolAppDef`), и все импортёры `@u7-scl/domain` (`scripts/arch-check.ts`, `platform/app`) | 1 | — |
| 2а-16 | domain/src/open-school.app.test.ts:5 | манифест приложения: имя, тексты, масштаб и состав модулей | Б-7 | спорный | ручной паспорт `OpenSchoolAppDef` (`normalize` → `toEqual`: имя, `label`, `description`, `scale`, список из 7 модулей). `arch:check` (`app-def-checker.ts`: MAN-01 — непустые `label`/`description`, MAN-15 — имя как сегмент id) тексты, масштаб и состав не фиксирует; неполный держатель, как №43 Ф1 | 0 | — |
| 2а-17 | domain/src/stream/snapshot-diff.dqs.test.ts:28 | оба снимка пусты: changed=false | Б-12 | спорный | вход пуст — отчёт пуст; отдельной ветки на пустоту нет (проекты/уроки/шаги и LCS на нулевых массивах), ошибку «падает на `[]`» ловят и `из пустого в непустой` (:32), и `из непустого в пустой` (:50) | 0 | — |
| 2а-18 | domain/src/stream/status.test.ts:5 | определены все необходимые статусы | Б-11 | удалить | `StreamStatus.X as string` сравнивается с литералом тех же значений (константа ↔ константа); значения живут в персистентном state (`F.picklist` в `StreamState`), смену значения ловит `StreamStatus.ACTIVE` в `runners/u7-bot/tests/worlds/materializer.test.ts:35` (пишет state потока) и `tsc`; файл опустеет целиком | 1 | — |
| 2а-19 | domain/src/stream/stream.module.student.test.ts:35 | 21 UC, агрегаты, Job, реакции и зависимости | Б-7 | спорный | ручной паспорт модуля `stream` (21 UC, `dependsOn: ['user','course']`, агрегаты, `inactivitySweep`); держатель неполный: ARC-04 (недостающая зависимость), MAN-06 (Def вне модуля), MAN-13 (`scans` — агрегат своего модуля); состав/лишнее/пропавшее не фиксируют. Как 2а-1 | 0 | — |
| 2а-20 | domain/src/stream/stream/stream.state.test.ts:24,76,129 | ISO-строка в дате отвергается; принимает запись нового формата (числа, version); отклоняет некорректную дату начала | Б-8, Б-9 | удалить | `updatedAt` — `BaseEntityFields`, `startDate` — `F.timestamp`: держатели `fields.test.ts::F.timestamp` (ISO, произвольная строка `вчера`) и `BaseEntityFields`/`withEntityDefaults` (`updatedAt`, `version` как есть, :111,:137) | 3 | — |
| 2а-21 | domain/src/stream/stream/stream.state.test.ts:101,125 | принимает статус enrollment/active/completed/archived; отклоняет неизвестный статус | Б-8 | спорный | статус — `F.picklist` (набор значений — свой контракт); держателя на состав значений в `dmg-core` нет (`fields.test.ts` проверяет только описание), в модулях `stream` значения гоняют лишь через `restore` без разбора схемой. Замена picklist роняет только эти тесты | 0 | — |
| 2а-22 | domain/src/stream/stream/stream.state.test.ts:111,112,116,120 | отклоняет uuid / schoolId / mentorId / moduleId не uuid | Б-8 | спорный | `F.uuid` — держатель `fields.test.ts::F.uuid`, но замена `F.uuid` на `v.string()` в одном поле роняет только свой тест (как №2/№11 Ф1) | 0 | — |
| 2а-23 | domain/src/stream/student-progress.dqs.test.ts:306 | 2 из 4 шагов — 50%, медиана и доминирующая категория; без шагов — 0%, времени нет | Б-13 | удалить | `StudentProgressDqs.computeStudentRowSummary` (`student-progress.dqs.ts:283`) вызывается только из этого теста: `grep -w computeStudentRowSummary` по репо — определение и тест; тип `StudentRowSummary` (`student.types.ts:172`) — только он. Подметоды `computeAvgTime`/`computeStepTimeStats` живы через `computeStudentCard` (:274,:299,:312) и остаются под собственными тестами | 1 | Б-13: экспорт StudentProgressDqs.computeStudentRowSummary (и тип StudentRowSummary) |
| 2а-24 | domain/src/stream/student/job/inactivity-sweep.job.test.ts:8,17 | имя и расписание: ежедневно 19:00 UTC; сканирует агрегат student | Б-11 | удалить | поля `name`, `schedule`, `scans` сравниваются с теми же литералами, что в объявлении `JobDef.define` (константа ↔ константа; правка расписания — намеренная, не ошибка). Имя джобы держит `platform/app/tests/u7-app.test.ts:617` (`JOBS` с `inactivitySweep` по Def), что сканируется именно `student` — `modules/stream/src/student/job/inactivity-sweep.job.test.ts:39` (прогон джобы по записям студентов); MAN-13 (`arch:check`) проверяет, что `scans` — агрегат своего модуля. Файл опустеет целиком | 2 | — |
| 2а-25 | domain/src/stream/student/student.state.test.ts:29,73 | ISO-строка в дате отвергается; дата зачисления — не дата — отказ | Б-8 | удалить | `updatedAt` — `BaseEntityFields`, `enrolledAt` — `F.timestamp`: `fields.test.ts::F.timestamp отвергает ISO без зоны / с зоной / произвольную строку` | 2 | — |
| 2а-26 | domain/src/stream/student/student.state.test.ts:40-46,51-71 | статус enrolled/active/abandoned/advanced/not_advanced допустим; неизвестный статус; abandonDetails.who / cause вне списка; nextPreference вне списка; статус шага вне списка; kind уведомления вне списка | Б-8 | спорный | 11 проверок приёма/отказа `F.picklist` без собственной логики (набор значений — свой контракт, вариантов поведения нет); держателя на состав значений нет (см. 2а-21). После 2а-25 и 2а-27 в файле не остаётся ничего, кроме них | 0 | — |
| 2а-27 | domain/src/stream/student/student.state.test.ts:47,48,49,50 | uuid / streamId / userId / currentStepId не UUID — отказ | Б-8 | спорный | `F.uuid` — держатель `fields.test.ts::F.uuid`; замена на `v.string()` роняет только свой тест (как 2а-22) | 0 | — |
| 2а-28 | domain/src/user/testing.test.ts:6 | субъект с ролями отвечает isMentor() / isAdmin() | Б-10 | удалить | тест тестового помощника `userSubject` (`testing.ts`, обёртка над `UserAr.restore`); `isMentor`/`isAdmin` держит `user.ar.test.ts::isAdmin / isMentor`, а поломку помощника (роли не применяются) ловят десятки тестов Policy (`module.policy.test.ts`, `stream.policy.test.ts`, `student.policy.test.ts` строят субъекта через `userSubject`). Файл опустеет целиком; сам `testing.ts` остаётся | 1 | — |
| 2а-29 | domain/src/user/user.module.test.ts:6 | паспорт: без зависимостей, агрегат user и Def UC | Б-7 | спорный | ручной паспорт модуля `user` (8 UC, `dependsOn: []`, `reactions`/`jobs` = []); держатели неполные: ARC-04, MAN-06 — как 2а-1 | 0 | — |
| 2а-30 | domain/src/user/user/user.state.test.ts:21,31 | нет updatedAt и version → updatedAt = createdAt, version = 0; ISO-строка в дате отвергается | Б-9, Б-8 | удалить | `BaseEntityFields`/`withEntityDefaults`: `fields.test.ts:111,131`, `aggregate.test.ts:193` и `F.timestamp` (отвергает ISO) | 2 | — |
| 2а-31 | domain/src/user/user/user.state.test.ts:44 | запись со STUDENT отклоняется: роль снята (скрипт миграции чистит данные) | Б-15 | спорный | называет снятую роль `STUDENT`; `grep` по коду (ts/tsx/json вне node_modules и data/) — в прод-коде роли нет (только имя группы ошибок `ErrorDef.define('STUDENT'` — другое). Но тест — инвариант чтения данных (старые записи отклоняются до миграции) → «не кандидат» по брифу; `data/` не открывал | 0 | — |
| 2а-32 | domain/src/user/user/user.state.test.ts:59 | отклоняет: неизвестная роль (OWNER) | Б-8 | спорный | `F.picklist` ролей; соседний `принимает все роли платформы` (:51) фиксирует состав как контракт и остаётся; отказ на постороннее значение — механизм picklist, держателя в `dmg-core` нет | 0 | — |
| 2а-33 | domain/src/user/user/user.state.test.ts:67,73 | без timeZone запись принимается, поле не задано; старая запись без timeZone через UserArDef.state — ключа timeZone нет | дубль в файле | спорный | оба разбирают один и тот же `record`; второй (`'timeZone' in output === false`) строже первого (`toBeUndefined`) и не пройдёт ни при одной ошибке, при которой пройдёт первый | 0 | дубль в файле; новый признак |
| 2а-34 | domain/src/user/user/user.state.test.ts:83 | с неизвестной зоной Mars/Base отклоняется | Б-8 | спорный | отказ даёт `TimeZoneVo`, держатель — `domain/src/shared/time-zone.test.ts::отклоняет «%s»` (там же `Mars/Base`), но замена `TimeZoneVo` на `v.string()` в `UserState` роняет только этот тест (как №2 Ф1) | 0 | — |

#### Итог среза

- просмотрено 49 из 49 (тестов в срезе — 716 по `bun test`, все pass);
- удалить: 29 тестов, 3 файла (`domain/src/stream/status.test.ts`, `domain/src/stream/student/job/inactivity-sweep.job.test.ts`, `domain/src/user/testing.test.ts` — опустеют целиком); строки 2а-2…2а-10, 2а-15, 2а-18, 2а-20, 2а-23, 2а-24, 2а-25, 2а-28, 2а-30 (17 строк); из них Б-13: 1 тест (2а-23: экспорт — метод `StudentProgressDqs.computeStudentRowSummary` и тип `StudentRowSummary` уходят вместе с тестом);
- переписать: 0;
- спорных: 17 строк (2а-1, 2а-11…2а-14, 2а-16, 2а-17, 2а-19, 2а-21, 2а-22, 2а-26, 2а-27, 2а-29, 2а-31…2а-34), тестов под ними — 45 (из них Б-7: 4 строки, Б-8 по полям схем: 2а-12, 2а-13, 2а-21, 2а-22, 2а-26, 2а-27, 2а-32, 2а-34; Б-13 — 2а-14, 6 тестов);
- заметки:
  - Б-8 для полей схем платформы разделён: даты (`F.timestamp`, `BaseEntityFields`) и фолбэки (`withEntityDefaults`) — `удалить` (держатели `fields.test.ts`, `aggregate.test.ts:193`, подключение — `BaseEntityFields` в state, без него `tsc` падает); `F.uuid` и `F.picklist` в конкретных полях — `спорный` (как №2/№11 Ф1: подмена типа в одном поле роняет только свой тест);
  - новый признак (в каталоге нет) «дубль в файле» — 2а-11, 2а-33: тест, который не может упасть без падения соседнего теста того же файла; предлагаю завести Б-20 или относить к А;
  - пар Б-18 нет (в срезе нет `*.uc.test.ts`);
  - Б-7 для паспортов модулей (`normalize(` + список UC): `arch:check` фиксирует ссылки ⊆ `dependsOn` (ARC-04), Def вне модуля (MAN-06), агрегат своего модуля (MAN-13), но не состав модуля — поэтому `спорный`, как №43 Ф1; если Нурболат решит, что паспорт-в-тесте ценен как «сигнал о новой операции» — оставить, иначе удалять вместе с заменой правилом ARC на состав.

### Срез 2б: peer-review, questionnaire, wish (40 файлов)

Аудитор: срез 2б, 2026-11-16. Все 40 файлов прочитаны целиком; число тестов — по `bun test <файл>` (запуск, без правок; `it.each` считается по случаям). Тесты Ar, Policy, DCS/DQS со своей логикой оценены по вопросу «какая ошибка уронит только этот тест» — в основном чистые.

#### Индекс файлов

| файл | тестов | маркеры | результат |
|---|---|---|---|
| domain/src/peer-review/peer-review.module.test.ts | 1 | `normalize(` ×1 | 1 случай (№1) |
| domain/src/peer-review/review-campaign/campaign-facts.dqs.test.ts | 5 | — | чисто |
| domain/src/peer-review/review-campaign/review-campaign.ar.test.ts | 16 | — | 1 случай (№4) |
| domain/src/peer-review/review-campaign/review-campaign.policy.test.ts | 5 | — | чисто |
| domain/src/peer-review/review-campaign/review-campaign.rules.test.ts | 3 | — | чисто |
| domain/src/peer-review/review-campaign/review-campaign.state.test.ts | 1 | `safeParse` ×1 | 1 случай (№5) |
| domain/src/peer-review/review-campaign/student-fate.dqs.test.ts | 5 | — | чисто |
| domain/src/peer-review/review/review-draft.dqs.test.ts | 3 | — | чисто |
| domain/src/peer-review/review/review.ar.test.ts | 5 | — | чисто |
| domain/src/peer-review/review/review.policy.test.ts | 5 | — | чисто |
| domain/src/peer-review/review/review.rules.test.ts | 14 | — | чисто |
| domain/src/peer-review/review/review.sensitive.test.ts | 5 | — | чисто (проверяется собственная пометка `F.sensitive`, маска — платформа) |
| domain/src/peer-review/review/review.state.test.ts | 6 | `safeParse` ×2 | 3 случая (№6–8) |
| domain/src/peer-review/review/scope-reviews.dqs.test.ts | 3 | — | чисто |
| domain/src/peer-review/review/uc/create-review.uc.test.ts | 1 | — | 1 случай (№9, Б-18 — не дубль, `оставить`) |
| domain/src/questionnaire/questionnaire.module.test.ts | 1 | `normalize(` ×1 | 1 случай (№2) |
| domain/src/questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts | 1 | — | 1 случай (№10) |
| domain/src/questionnaire/questionnaire/question.test.ts | 5 | `safeParse` ×1 | чисто (маркер — своя логика схемы: `nonEmpty`, `minLength`, не Б-8) |
| domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts | 17 | `v.parse(` ×6 | чисто (маркер — схема, которую строит сам `buildValidationSchema`, своя логика, не Б-8) |
| domain/src/questionnaire/questionnaire/questionnaire-screen.test.ts | 1 | — | 1 случай (№11) |
| domain/src/questionnaire/questionnaire/questionnaire.ar.answers.test.ts | 24 | `not.toHaveProperty` ×2 | 1 случай (№12, маркер — не находка) |
| domain/src/questionnaire/questionnaire/questionnaire.ar.idle.test.ts | 21 | — | чисто |
| domain/src/questionnaire/questionnaire/questionnaire.ar.likert.test.ts | 3 | `not.toHaveProperty` ×1 | 1 случай (№13, маркер — не находка) |
| domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts | 28 | — | 1 случай (№14) |
| domain/src/questionnaire/questionnaire/questionnaire.events.test.ts | 2 | `not.toContain(` ×3, `safeParse` ×1 | 1 случай (№15, маркер — не находка); второй тест — своя граница `score` 1..5, чисто |
| domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts | 17 | — | чисто |
| domain/src/questionnaire/questionnaire/questionnaire.sensitive.test.ts | 10 | — | чисто |
| domain/src/questionnaire/questionnaire/questionnaire.state.test.ts | 7 | `safeParse` ×1 | 1 случай (№16) |
| domain/src/wish/wish-fulfillment.dcs.test.ts | 7 | — | чисто |
| domain/src/wish/wish-invitation.dcs.test.ts | 7 | — | чисто |
| domain/src/wish/wish-selection.dqs.test.ts | 9 | — | 2 случая (№17–18) |
| domain/src/wish/wish.module.test.ts | 1 | `normalize(` ×1 | 1 случай (№3) |
| domain/src/wish/wish/pools/course-pool.test.ts | 2 | `safeParse` ×1 | чисто (маркер — инвариант данных `course.json` при чтении; «курс без пула — undefined» держит ветку `wish.ar` «у курса нет пула»; образец проверки данных пула) |
| domain/src/wish/wish/wish-questionnaire-owner.test.ts | 8 | — | чисто |
| domain/src/wish/wish/wish.ar.test.ts | 68 | — | 1 случай (№19); образец: переходы по статусам через `it.each` + `expectMoved`, предикаты `can*` сверяются с `WishArDef.statuses` |
| domain/src/wish/wish/wish.invited.test.ts | 4 | — | чисто |
| domain/src/wish/wish/wish.policy.test.ts | 3 | — | чисто |
| domain/src/wish/wish/wish.rules.test.ts | 20 | — | чисто |
| domain/src/wish/wish/wish.sensitive.test.ts | 1 | — | чисто |
| domain/src/wish/wish/wish.state.test.ts | 12 | `safeParse` ×6 | 2 случая (№20–21) |

#### Случаи

| № | файл:строка | имя теста | признак | вердикт | держатель / почему не упадёт | тестов | флаг |
|---|---|---|---|---|---|---|---|
| 1 | domain/src/peer-review/peer-review.module.test.ts:6 | паспорт: 2 агрегата, 7 UC, ER кампаний, dependsOn прежние | Б-7 | спорный | ручной паспорт Def (`normalize`). Держатели есть по частям: `dependsOn` — `scripts/arch-check.test.ts::граф dependsOn домена` (весь граф) и ARC-04 (`def-checker.ts:393`, «модуля нет в dependsOn»); агрегаты — `def-checker.ts:185` «агрегат … не входит ни в один модуль»; `useCases`/`reactions`/`jobs` — `satisfies ModuleMap<typeof PeerReviewModuleDef>` в `modules/peer-review/src/peer-review.module.ts` (`tsc`, не `arch:check` и не тест) плюс dispatch всех 7 UC и ER в `modules/peer-review/src/peer-review.module.test.ts`. Формального держателя из каталога (правило `arch:check`) на состав UC/ER/Job нет — вердикт за Нурболатом; если `satisfies ModuleMap` принимается держателем — `удалить`, 1 тест | 0 | — |
| 2 | domain/src/questionnaire/questionnaire.module.test.ts:21 | паспорт: зависит от user, агрегат questionnaire, 9 UC, один Job, ER нет | Б-7 | спорный | то же, что №1: `dependsOn` — `scripts/arch-check.test.ts::граф dependsOn домена`, ARC-04; состав UC/Job — `satisfies ModuleMap<typeof QuestionnaireModuleDef>` в `modules/questionnaire/src/questionnaire.module.ts` (`tsc`) и smoke всех UC в `modules/questionnaire/src/questionnaire.module.test.ts`. Правила `arch:check` состав не фиксируют | 0 | — |
| 3 | domain/src/wish/wish.module.test.ts:6 | паспорт: зависимости и состав | Б-7 | спорный | то же, что №1: `dependsOn` — `scripts/arch-check.test.ts::граф dependsOn домена` (порядок `user, course, questionnaire, stream` включён в граф), ARC-04; UC/ER — `satisfies ModuleMap<typeof WishModuleDef>` в `modules/wish/src/wish.module.ts` (`tsc`). Правила `arch:check` состав не фиксируют | 0 | — |
| 4 | domain/src/peer-review/review-campaign/review-campaign.ar.test.ts:158 | isSubject / isMentor | Б-11 | удалить | `isSubject`/`isMentor` — однострочные сравнения `state.subjectId === userId` / `payload.mentorId === userId`; ошибку в любом из них роняет `review-campaign.ar.test.ts::authorRoleOf: субъект, ментор; соученик и посторонний — не авторы` (проверяет обе ветки и два «чужих»); `isMentor` дополнительно покрыт тестами Policy/UC | 1 | — |
| 5 | domain/src/peer-review/review-campaign/review-campaign.state.test.ts:32 | схема state: валидно/невалидно | Б-8 | спорный | все 8 случаев — приём/отказ схем платформы (`F.uuid`, `F.timestamp`, `F.picklist`): ISO в `createdAt`/`expiresAt` держит `node_modules/dmg-core/src/kernel/fields/fields.test.ts::F.timestamp::отвергает ISO без зоны`; но тест фиксирует форму хранимой записи `campaigns.json` (старые контексты `stream_ended`/`exit` и списочный `participants` отвергаются) — близко к «инварианту данных при чтении», не кандидат; держателя на значения перечня `context` нет | 0 | — |
| 6 | domain/src/peer-review/review/review.state.test.ts:39 | три направления «кто о ком» валидны, mentor_mentor — невалидно | Б-8 | спорный | `F.picklist` платформы; но тест охраняет состав значений своего перечня (пара «ментор о менторе» исключена типом, ФР-4) — ошибку «добавили `mentor_mentor`» ловит только он; держатель на значения перечня не найден | 0 | — |
| 7 | domain/src/peer-review/review/review.state.test.ts:59 | ISO-строка в дате отвергается | Б-8 | удалить | `createdAt` — `F.timestamp` из `BaseEntityFields`; приём/отказ строки держит `node_modules/dmg-core/src/kernel/fields/fields.test.ts::F.timestamp::отвергает ISO без зоны` (и `…::отвергает ISO с зоной`); своей логики даты у схемы нет | 1 | — |
| 8 | domain/src/peer-review/review/review.state.test.ts:67 | authorOutcome — только 4-значные проекции | Б-8 | спорный | `F.picklist` (`StudentOutcomeSchema`), тот же случай, что №6: тест охраняет состав значений собственного перечня (отвергает значения исхода из `stream`: `advanced`, `in_progress`, `completed`), держателя на значения нет | 0 | — |
| 9 | domain/src/peer-review/review/uc/create-review.uc.test.ts:6 | правила по порядку: окно → адресат → текст | Б-18 | оставить | парный `modules/peer-review/src/review/uc/create-review.uc.test.ts` проверяет только пару «окно закрыто и адресат недопустим → WINDOW_CLOSED»; порядок «адресат → текст» и состав `rules` Def (3 правила) в модуле не проверен; тест Def не дубль | 0 | — |
| 10 | domain/src/questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts:9 | имя и расписание — интервал раз в 3 часа | Б-11 | спорный | `Def.name` и `schedule` сверяются с литералами; имя держит ключ `jobs.sweepAbandonedQuestionnaires` в `satisfies ModuleMap` (`tsc`); интервал 3 ч — бизнес-параметр («та же ступень, что приглашение продолжить»), в `modules/questionnaire/…/sweep-abandoned-questionnaires.job.test.ts` его нет, и сверяется он с литералом, а не с константой ступени `QuestionnaireAr` | 0 | — |
| 11 | domain/src/questionnaire/questionnaire/questionnaire-screen.test.ts:8 | next:<код вопроса> — как в legacy | Б-11 | спорный | однострочный геттер `next:${code}`; но `Ar.handleAction` и тесты Ar берут значение той же функцией, а бот собирает `next:` литералом (`runners/u7-bot/src/controllers/questionnaire/stories/fill.story.ts:239`, `render.ts:144`) — формат кнопки (в том числе уже отправленных) фиксирует только этот тест | 0 | — |
| 12 | domain/src/questionnaire/questionnaire/questionnaire.ar.answers.test.ts:124 | единственное событие completed { kind: standard, ownerInfo } без answers | Б-15 (маркер) | оставить | `not.toHaveProperty('answers' / 'telegramId')` — защита ПД в payload события, не некролог: `answers` — живое поле state, `telegramId` живёт в `domain/src/wish/wish/wish.events.ts`, `user.state.ts` | 0 | — |
| 13 | domain/src/questionnaire/questionnaire/questionnaire.ar.likert.test.ts:50 | вычисляет likertScores и кладёт ownerInfo и kind в completed; answers в событии нет | Б-15 (маркер) | оставить | `not.toHaveProperty('answers')` — защита ПД в событии, не некролог (поле `answers` живое) | 0 | — |
| 14 | domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts:70 | анкета invited, kind likert, без вопроса; assessment не хранится | Б-15 | переписать | ассерт `'assessment' in state === false` — некролог: `grep -w assessment` по коду приложения (`domain/`, `modules/`, `platform/`, `runners/`, `scripts/`) пуст. Тест целиком не удалять: остальные проверки (`toMatchObject`) живые — убрать строку и хвост «; assessment не хранится» из имени | 0 | — |
| 15 | domain/src/questionnaire/questionnaire/questionnaire.events.test.ts:29 | в payload нет telegramId и response; слово owner не используется | Б-15 (маркер) | оставить | `not.toContain` по ключам payload — защита ПД и контракта `ownerInfo`; удалённым именем не является: `telegramId` живой (`wish.events.ts`), `owner` живой (`WishQuestionnaireOwner`, `wish.ar.ts:139`), `response` — общее слово; `toContain('ownerInfo')` рядом проверяет живое поле | 0 | — |
| 16 | domain/src/questionnaire/questionnaire/questionnaire.state.test.ts:79 | ISO-строка в дате отвергается | Б-8 | удалить | `createdAt`/`updatedAt` — `F.timestamp` из `BaseEntityFields`; держатель — `node_modules/dmg-core/src/kernel/fields/fields.test.ts::F.timestamp::отвергает ISO без зоны`; своей логики даты нет | 1 | — |
| 17 | domain/src/wish/wish-selection.dqs.test.ts:24 | нет желаний — нет текущего (`current([])`) | Б-12 | удалить | `current` — `find` по пустому массиву, `undefined` получается без своей ветки; ошибку фильтра по пользователю/цели/активности ловят соседние тесты («находит активное, даже если оно не первое», «только завершённые», «чужой пользователь и чужая цель») | 1 | — |
| 18 | domain/src/wish/wish-selection.dqs.test.ts:79 | нет желаний — нет текущего (`latest([])`) | Б-12 | спорный | `reduce` с начальным `undefined` отдаёт `undefined` без отдельной ветки, но «пусто — `undefined`» — заявленный в JSDoc контракт, и `reduce` без начального значения при рефакторинге на пустом входе бросит — такую ошибку уронит только этот тест | 0 | — |
| 19 | domain/src/wish/wish/wish.ar.test.ts:352 | статус не читается снаружи — только вопросы и alreadyExists (D-39) | Б-7 (охрана решения) | спорный | `'status' in ar === false` охраняет решение D-39 (инкапсуляция статуса); правила `arch:check` на публичные поля Ar не найдены (`grep` по `node_modules/dmg-core/src/arch/` — нет); отрицание живого имени `status` не Б-15 | 0 | — |
| 20 | domain/src/wish/wish/wish.state.test.ts:18 | WishTargetVo: принимает валидную %s / отклоняет цель: %s | Б-8 | спорный | `v.variant('kind', …)` + `F.uuid` платформы; своей логики нет, но держателя на именно эту схему тоже нет: тесты UC `modules/wish/**` отказ схемы цели не проверяют, `wish.json-repo.test.ts` читает записи, а не `WishTargetVo`; тест — образец проверки variant цели | 0 | — |
| 21 | domain/src/wish/wish/wish.state.test.ts:85 | ISO-строка в дате отвергается | Б-8 | удалить | `createdAt`/`updatedAt` — `F.timestamp` из `BaseEntityFields`; держатель — `node_modules/dmg-core/src/kernel/fields/fields.test.ts::F.timestamp::отвергает ISO без зоны`; остальные тесты файла (variant цели, legacy-поле `courseId`, `invitedStreamIds`) остаются | 1 | — |

#### Итог среза

- просмотрено 40 из 40 (357 тестов по фактическому запуску: peer-review 78, questionnaire 137, wish 142);
- удалить: 5 тестов, 0 файлов (№4 — 1, №7 — 1, №16 — 1, №17 — 1, №21 — 1; ни один файл не опустеет);
- переписать: 1 строка (№14: убрать ассерт `assessment` и хвост имени), тестов 0;
- спорных: 11 строк (№1–3, 5, 6, 8, 10, 11, 18, 19, 20);
- `оставить` (маркер или Б-18 — не находка): №9, 12, 13, 15;
- заметки:
  - Б-7 для паспортов модулей (№1–3): правило `arch:check` на состав `useCases`/`reactions`/`jobs` не найдено; реально состав держит `satisfies ModuleMap<typeof …ModuleDef>` в `modules/<m>/src/<m>.module.ts` (`tsc`, `bun run check`), `dependsOn` — `scripts/arch-check.test.ts::граф dependsOn домена` и ARC-04, агрегаты — `def-checker.ts:185`. Если Нурболат принимает `tsc`-держателя, три теста (по 1) уходят как Б-7;
  - Б-13: второй проход — `grep` имён по репо (`ReviewDraftDqs`, `StudentFateDqs`, `CampaignFactsDqs`, `ScopeReviewsDqs`, `WishSelectionDqs`, `WishFulfillmentDcs`, `WishInvitationDcs`, `WishQuestionnaireOwner`, `findCoursePool`, `splitAnswerCodes`, `getNextButtonText`, методы `Ar` `can*`/`is*`/`daysLeft`/`needsSweep`/`idleFor`/`isCreatedAfter` и др.) — у всех есть прод-потребители вне теста; мёртвых экспортов нет. `isSubject` вызывается только из `authorRoleOf` (внутри `Ar`), но не мёртвый;
  - Б-18: в срезе один `domain/**/uc/*.uc.test.ts` (№9) — не дубль;
  - Б-9, Б-10, Б-19: находок нет (`UNAUTHORIZED`, `published).toEqual([])`, тестов фейков и рендера платформы в срезе нет);
  - `А?` не выявлено: тесты Policy `ReviewCampaignPolicy.isWindowAuthor` и `ReviewPolicy.isCampaignAuthor` имеют одинаковые наборы случаев, но проверяют разные объекты; схема длины текста (`review.state.test.ts`) и правило `validText` (`review.rules.test.ts`) — два разных места кода с одной границей 10/3500, оба теста остаются;
  - образцы паттерна (`wish`): `wish.ar.test.ts` (переходы по статусам, `expectMoved`, сверка предикатов `can*` с `WishArDef.statuses`), `wish-selection.dqs.test.ts` (DQS на `ReadonlyAr`), `wish-fulfillment.dcs.test.ts`/`wish-invitation.dcs.test.ts` (двухраундовый DCS), `course-pool.test.ts` (инвариант данных пула).

### Приёмка Ф2 (оркестратор, 2026-11-16)

- Индекс = `git ls-files domain | grep '\.test\.ts$'` (89 из 89: 2а — 49, 2б — 40).
- Удалить: 34 теста (2а — 29, 2б — 5), 3 файла (`domain/src/stream/status.test.ts`, `domain/src/stream/student/job/inactivity-sweep.job.test.ts`, `domain/src/user/testing.test.ts`); переписать — 1 (2б-14). Исправлено: 2а-5 — 1 тест, не 2.
- Выборка: фолбэки дат (2а-3, 6, 7, 20, 30) — `withEntityDefaults` применяет `AggregateDef` для всех агрегатов, держатель `node_modules/dmg-core/src/domain/aggregate/aggregate.test.ts::state Def читает запись без updatedAt как updatedAt = createdAt` существует; 2а-23 — `computeStudentRowSummary` и `StudentRowSummary` вне теста не используются (метод DQS удаляется вместе с тестом); 2а-24 — держатели в `platform/app/tests/u7-app.test.ts` (`JOBS`) и `modules/stream/**/inactivity-sweep.job.test.ts` существуют; 2а-28 — `userSubject` строят 6 файлов тестов Policy. Принято.
- Номера строк 2а аудитор не перепроверил командой — исполнитель чистки находит тест по имени.
- Спорные Ф2 (28 строк) не чистятся — к решению на контрольной точке Ф3. Предложение «дубль в файле» (2а-11, 2а-33) как признак — туда же.

### Гейт Ф2 (оркестратор, 2026-11-16)

- `bun run check` зелёный, `arch:check` — 0; `CI=true bun test` — 3483 pass / 0 fail / 332 файла (после Ф1 − 34 теста, − 3 файла).
- lcov до/после: падение только у `domain/src/stream/student-progress.dqs.ts` (215 → 208, удалён мёртвый `computeStudentRowSummary`, 2а-23).

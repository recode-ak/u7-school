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

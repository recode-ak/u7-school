# Бриф: dmg-core-axes / Фаза 9 — релиз и приёмка документации

Пакет `~/dev/tools/dmg/dmg-core`, база `791343a`. Брифа до работы нет: источник — spec (критерий 7, ФР-12), отчёты сверки и приёмки ниже. Правки — по таблице «Правки», автор пакета (Opus).

## Приёмка — свежий читатель (Fable, только `README.md`, `llms.txt`, `docs/**`)

**Итог: критерий 7 выполнен.** Вопрос 1 («почему сборка — в раннерах?») — ответ сходится с Р-3; опора D-106 («Сборка — в раннерах», «Отвергнуто», «Почему»), D-50, D-52, D-53, `concepts/layers.md` «Как это работает» п. 4 и «Почему так», `reference/layers.md` §1, §2, §6. Вопрос 2 («вынос в сервис / на Go, что проверено?») — сходится с Р-10: машиной — только структура (`arch:check`), вживую — ничего, оба `GR` «предусмотрен», шва нет (`DEBT-5`); опора `guides/extract-module.md`, `concepts/layers.md#сценарии-роста`, D-108, D-109, D-28. Навигация: `docs/index.md` «Начни отсюда» → гайд выноса — с первого шага.

Замечания читателя:

1. Внешний модуль (`external: true`, D-37, D-42, D-50, `guides/module.md` §1, `guides/facade.md` §1 «сетевой клиент с тем же `dispatch`») выглядит швом, а `extract-module.md` §3.6, §4 говорят «фасада нет» и `external` не упоминают — закрывает ли он `DEBT-5`?
2. D-49 («подключается как удалённый, вызывающий код не меняется»), D-42 («сетевой клиент при выходе в отдельный сервис») — без пометки «шва нет, `DEBT-5`».
3. D-46 «круг через JSON» (`Caller`, `Trace`, конверт события, снапшот Ar) «гарантирует, что вынос не сломается»; идемпотентность реакций, `restoreResult` — в §2 гайда и «Сценариях роста» не названы; в `reference/testing.md` «круга через JSON» нет.
4. `extract-module.md` §5 — `OPTIONS /api/<module>`, а HTTP-транспорта нет; `reference/transport.md` §1 в настоящем времени «транспорт генерируется из Def», `reference/layers.md` §6 «http / mcp / cli — генерируются из манифестов». Есть ли JSON Schema входа/выхода в `graph.json`?
5. D-28 «то же приложение с одним модулем в `dependsOn`» путано; `extract-module.md` §3.4 — фабрика каждого модуля из `dependsOn` в том же процессе: сервис несёт реализации зависимостей (или `external`) — прямо не сказано.
6. Вопрос 1: полного объяснения в одном месте нет — `concepts/layers.md` «Почему так» одной строкой; почему сборка не на оси реализаций — собирал из ARC-06 и D-53.
7. Старые формулировки в уточнённых решениях: заголовок D-50 «Корень сборки — пакет приложения», D-52 «Приложение (ARC-07)», D-53 — `<domain>/shared`, `AssemblyChecker`; `guides/index.md` — «`shared/` — manifests.md §3».
8. Мелочи: `docs/index.md`, `README.md` — единица выноса «пакет реализации модуля», D-108 — любой пакет `workspaces`; `llms.txt` — `concepts/` в `Optional`, а реестр `GR` — в `concepts/layers.md`; `reference/transport.md` §4 «In-proc» содержит `ModuleApi` вне процесса.

## Сверка документов с кодом (`documentarian`, Fable)

error нет; 3 major, 9 minor, 7 пробелов «Что сломано». `docs:covers --strict` чист, `bun test scripts/` 93/0. Входы без слома: состав экспортов `src/index.ts`, `src/testing/index.ts`, `src/testing/example/index.ts` прежний; `exports`, `bin` не менялись; добавлены `FrameworkDirs` (`dmg-core/arch`), `SourceLayer`, `LayerAccess`, `LayerAxis`, `LayerEntry`, `GraphProvider.layers?()` (`dmg-core/graph`).

## Правки (автор пакета, Opus)

Расхождения (Д — documentarian, Ч — читатель):

| # | Где | Правка |
|---|---|---|
| Д1 major | `docs/guides/module.md:30` | число UC `todo.module.ts` — по коду (8) или без числа |
| Д2 major | `docs/reference/caller.md:3` | тип субъекта — в `kernel` приложения, замыкает сборка (D-106) |
| Д3 major | `src/gen/layout.ts:181` `GenLayout.module()` | вызывающих вне тестов нет, JSDoc ложен (`ArchApp.layout` — `FrameworkDirs`) → **удалить метод** (тесты — строкой TST-08), пункт в «Что сломано» D-106; `ModuleLayout` — оставить, если используется |
| Д4 | `reference/manifests.md:44`, `rules.md:73` DOM-11 | одна формулировка: `F.*`, `shared/` модуля, `kernel` приложения |
| Д5 | `reference/manifests.md:56` | `ArchChecker`: файлы модулей, слои (ARC-02/04/06/07/08, TST-07), единицы (ARC-14…16), правила и слои поставщиков |
| Д6 | `rules.md:54` ARC-13; D-107 | ключ `ArchApp.layers.<имя>` без объявленного слоя — тоже ARC-13 |
| Д7–Д9 | `skills/dmg-architecture/SKILL.md:17,21,25`, `llms.txt:36` | корни задаёт `gen` (`ArchApp.layout` — из `dirs()`); `extract-module` в перечне гайдов; «слой исходников» в расширениях |
| Д10 | `src/arch/source-scan.ts:14` JSDoc | «файлов модулей, слоёв и единиц выноса» |
| Д11 | тела D-52, D-53 | «проверяющий слоёв (D-107)» вместо `AssemblyChecker`; путь `kernel` — не рядом с `<domain>/shared/` |
| Д12 | `src/domain/contracts/app-def{,.types}.ts` JSDoc «D-82» | D-82 — решение u7-school: ссылка на решение пакета (D-93, если о метке масштаба) или «D-82 u7-school» |
| Д13 | `biome.json:75,112,158,200` (ARC-10), `debt.md:26` | «платформа» → «фреймворк» |
| Ч1, Ч2 | D-37, D-42, D-49, D-50; `guides/module.md` §1, `guides/facade.md` §1; `extract-module.md` §3.6, §4 | **сверить с кодом `src/app`**, можно ли подключить внешний модуль сетевым клиентом своей фабрикой. Нет — у обещаний «сетевой клиент», «подключается как удалённый» пометка «предусмотрено, шва нет — `DEBT-5`», в гайде выноса — абзац, почему `external` шов не закрывает. **Да** (шов есть, `DEBT-5` неверен) — не править, эскалация оркестратору |
| Ч3 | `extract-module.md` §2, `concepts/layers.md` «Сценарии роста», `reference/testing.md` | что ещё держит машина для GR-01: тест «круг через JSON» (D-46), идемпотентность реакций, `restoreResult` — только то, что есть в коде (найти тест); D-46 «гарантирует, что вынос не сломается» → точнее (сериализуемость, не вынос) |
| Ч4 | `extract-module.md` §5; `reference/transport.md` §1; `reference/layers.md` §6 | HTTP-транспорта нет: настоящее время → «предусмотрено»; источник контрактов для другого языка — что реально есть (`graph.json` — есть ли JSON Schema входа/выхода; MAN-03) |
| Ч5 | D-28 «одним модулем в `dependsOn`»; `extract-module.md` §3.4 | прямо: сервис несёт фабрики модулей из `dependsOn` (или объявляет их `external`); их хранилища — у владельцев |
| Ч6 | `concepts/layers.md` «Почему так» | строка «сборка — в раннерах» полнее: выбирает технологии и состав процесса; почему не ось реализаций (ARC-06: модуль не зависит от собирающего его приложения) |
| Ч7 | `guides/index.md` «`shared/` — manifests.md §3» | сверить с Д4 |
| Ч8 | `docs/index.md`, `README.md`; `llms.txt`; `reference/transport.md` §4 | единица выноса — пакет workspaces (D-108), пакет реализации — её основной случай; `concepts/layers.md` — из `Optional` в основной раздел `llms.txt`; заголовок §4 — по содержимому |

Заголовки решений (D-28, D-50) не переименовываются — имя решения (Ф8, развилка 7); суть уточняют пометки.

Пробелы «Что сломано»:

- D-106: (а) статические поля `GenLayout`: `defaultCompositionRoot` → `defaultAssembly`, новое `defaultKernel`; (б) тип `GenLayoutSettings` (`dmg-core/gen`): `app` → `backend`, `compositionRoot` → `assembly`, новое `kernel`; (в) модуль `app` в `AppDef` — исключение `arch:check` (`layer-map.ts:146-150`); (г) пути учебного приложения: `example.app` → `platform/domain/example.app`, `users/*` → `platform/domain/users/*`; (д) удалён `GenLayout.module()` (Д3).
- D-107: (е) исключения `LayerMap`: каталог слоя вне `ArchApp.project`, два слоя с одним каталогом, `layout.domain`/`layout.backend` без `{m}`; (ж) `kernel` → домен — новое нарушение ARC-02.
- D-108: (з) пакет `workspaces` без `name` — исключение `arch:check`.

## Отчёт автора (Opus) — `dmg-core@ee04f80`, `4b7733c`

Все пункты, кроме Ч1/Ч2, закрыты (`4b7733c`; Д3 — `ee04f80`). `check` 2193/0 (−1, TST-08 ниже), `e2e` ok, `docs:covers --strict` чист — гейт оркестратора. Сверх брифа: Ч5 — «или объявляет их `external`» не взято: `ApiApp.ordered()` требует фабрику и у внешнего модуля (`api-app.ts:184-188`), флаг `external` в `src/app` не читается; `transport.md` §2 — «HTTP-транспорта в пакете нет: раздел — контракт»; `reference/layers.md` §6 — CLI не генерируется (D-54), отделён от http и mcp.

**Эскалация Ч1/Ч2 — шов есть, `DEBT-5` неверен.** Фабрика внешнего модуля (`api-app.types.ts:10,14` — «внешний модуль — такая же фабрика») может вернуть прокси: реализация UC в `ModuleMap` — структурный тип `{ def, handle }` (`module-from-def.ts:26,32`), `handle` зовёт `ModuleApi.dispatch` (`module-api.ts:46`); `ApiApp` оборачивает его в `ModuleFacade` (`api-app.ts:124,127`) — зависимые модули не меняются. Проверено временным тестом вне репо: два `ApiApp`, транспорт `JSON.parse(JSON.stringify())`, `CreateTask`/`AssignTask` через фасад к удалённому users, отказ `USER_NOT_FOUND` восстановлен по Def. Чего нет: готового адаптера, теста, гайда, HTTP, событий между процессами; вызовы через фасад идут от `SystemCaller` — локальный `CommandReplay` повторы не отсеивает. Расходятся с кодом: `debt.md:45`, `extract-module.md` §3.4/§3.6/§4/§7, `facade.md:25`, `reference/transport.md` §4, `concepts/transport.md:58`, `README.md:27`, `llms.txt:3`. Совпадают: D-42:162, D-49:193, D-50:200, `facade.md:21`. Вопрос Нурболату — `q_99t0hwfjk8`.

**Удалённые тесты (TST-08):**

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `src/gen/layout.test.ts` «module — домен и реализация модуля для ArchApp.layout» | удалённый `GenLayout.module()` | метода нет; каталоги модуля — тесты `domainDir`/`backendDir` («каталоги модуля — шаблоны с {m}…», «абсолютный шаблон…», «корень «.»…»). «read — раскладка из секции gen…» переписан на `domainDir`/`backendDir` |

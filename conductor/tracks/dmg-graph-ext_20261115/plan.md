# План: `dmg-graph-ext` — ядро графа и точки расширения `dmg-core`

> Spec — [spec.md](./spec.md). Исполнители: **F** — Fable, **O** — Opus, **S** — Sonnet (роли `conductor/architecture/agents.md` §4; модель задаётся параметром `model` вызова `Agent`).
>
> **Выбор модели.** F — там, где решается формат графа и ошибку дорого переделывать: брифы, автор и ревью Ф1 и Ф3, сессия-оркестратор Ф1–Ф3. O — остальная работа в платформе без готового образца и сессия-оркестратор Ф4–Ф6. S — тесты по брифу, работа по образцу, проверки по чеклисту. Шаг дважды красный по одной причине — перезапуск ступенью выше (S → O → F). F в проекте не замерялась: после Ф1 расход фазы и замечания ревью — в `summary.md`, по ним решается, остаётся ли F на Ф3 (нет — Ф3 идёт на O).
>
> Репо: Ф1–Ф5 — пакет `~/dev/tools/dmg/dmg-core` (v0.4.0 → тег `v0.5.0`), Ф6 — u7-school (после тега). Порядок: Ф1 → Ф2 → Ф3 → Ф4 → Ф5 → Ф6, фаза = сессия, один писатель.
>
> Каждое решение о формате графа сверяется с [system-landscape.md](../../architecture/system-landscape.md) §8; расхождение — вопрос Нурболату. Бриф фазы — `slices/f<N>-<имя>.md` (`dmg-tech-lead`, в начале фазы).
>
> Рабочие имена: `Graph`, `GraphBuilder`, `GraphProvider`, `KindRegistry`, `GraphDocument` (`src/graph/`), `DomainProvider`, `AppDef` (`src/domain/app/`), `ErrorText`; правило о пересечении ID поставщиков — `ARC-13` (номер уточняет бриф).
>
> Пилот ролей: `documentarian`, `dmg-security-auditor` — учёт в `summary.md`, раздел «Пилот ролей».

---

## Фаза 1: ядро графа (ФР-1–3) [checkpoint: 53a5f76]

- [x] Task: O — базовая линия обоих репо: пакет — `bun run check`, `bun run e2e`; u7-school — `bun run check`, `CI=true bun test`, `bun run arch:check`; числа — в `summary.md` `3503495`
- [x] Task: F (`dmg-tech-lead`) — бриф `slices/f1-graph-core.md`; итог сверки ФР-9–11 с кодом `0.4.0` (ФР-1) — в нём же `ab89f63`
- [x] Task: S (`dmg-test-designer`) — red-тесты ядра на игрушечном поставщике `f7b4344` (пакет)
    - [x] узел (`kind`, `id`, `label`, `description`, родитель, свойства) и ребро (`kind`, `from`, `to`); вид регистрирует поставщик со схемой свойств; повторная регистрация вида и свойства не по схеме — ошибка
    - [x] родитель один, родитель вне графа — ошибка; несколько корней допустимы; у узла и ребра известен поставщик
    - [x] подъём рёбер к предкам: с исходными рёбрами, без петель и дублей, порядок детерминирован
    - [x] ребро к `id` вне графа — не ошибка, `id` виден в перечне внешних; ребро от неизвестного узла — ошибка
    - [x] монтирование: внутренние `id` получают префикс, внешние нет, рёбра разрешаются, цепочка родителей доходит до узла монтирования
    - [x] документ графа: шапка, узлы, рёбра; два прогона — одинаковый JSON
    - [x] Запуск — падают по делу
- [x] Task: F (автор) — классы ядра в `src/graph/`, экспорт из `dmg-core/graph`; `buildGraph` не трогать `f7b4344` (пакет; `verified:` — `ae92973`)
- [x] Task: F (`dmg-reviewer`) — ревью; формат сверен с `system-landscape.md` §8 по пунктам; замечания error/warn исправлены `f7b4344` (пакет; отчёт — в брифе)
- [x] Task: O — учёт пилота F в `summary.md`: расход фазы, замечания ревью; решение о модели Ф3 — Нурболату `0fb6ae0` (решение: Ф3 остаётся на F)
- [x] Task: Conductor - User Manual Verification 'Фаза 1' (Protocol in workflow.md) — ручная проверка принята пройденной по указанию Нурболата

**Критерии:** `bun test src/graph`, `bun run lint`, `bun run tslint` зелёные; в тестах есть «внешняя ссылка не роняет сборку» и «смонтированный граф сохраняет связность»; `git diff package.json bun.lock` — без новых зависимостей; отчёт ревьюера содержит сверку с §8.

## Фаза 2: `AppDef`, признаки, публичные примитивы (ФР-6, 7, 9) [checkpoint: ad04f03]

> Разделена на 2a и 2b по брифу (`slices/f2-app-def.md`, «Объём и деление»): граница — `ArchApp`; после 2a `check` зелёный, каркас не затронут. Ревью — одно, по diff обеих частей.

- [x] Task: O (`dmg-tech-lead`) — бриф `slices/f2-app-def.md`: список тестов, закрепляющих состав (`normalize.test.ts`, `*-def.test.ts`, `arch-report.test.ts`, `project-scaffold*.test.ts`, `kind-switch.test.ts`) `53a5f76`

**2a — Def и `UnitOfWork`**

- [x] Task: S (`dmg-test-designer`) — red-тесты 2a `be97dc0` (пакет)
    - [x] `AppDef`: нормализованная форма — ровно имя, `label`, `description`, `visible`, модули, необязательный масштаб; размещения и раскладки нет
    - [x] публичность (`exposed`) у UC и события, видимость (`visible`) у любого Def; оба в нормализованной форме, по умолчанию выключены; тесты состава пересчитаны
    - [x] `Def` и его типы экспортируются; `normalize` принимает Def чужого вида
    - [x] класс `DeclaredSet` — поведение прежних сверок `UnitOfWork` (нарушение → обработчик или исключение)
    - [x] Запуск — падают по делу
- [x] Task: O (автор) — `AppDef`, признаки, экспорт `Def`, перегрузка `normalize`, `DeclaredSet` (`UnitOfWork` переходит на него); D-93 (форма), D-94 `be97dc0` (пакет)

**2b — состав приложения**

- [x] Task: S (`dmg-test-designer`) — red-тесты 2b `754fda7` (пакет)
    - [x] конфиг проверок берёт модули из `AppDef`; `AppDefChecker` — MAN-01 и MAN-15
    - [x] каркас `init` обоих профилей создаёт файл `AppDef`, `gen module` дописывает в него; `gen.appDef`
    - [x] Запуск — падают по делу
- [x] Task: O (автор) — `ArchApp.def`, `AppDefChecker` (MAN-01, MAN-15), учебное приложение (`example.app.ts`, `example.arch.ts`), дополнение D-93 `754fda7` (пакет)
- [x] Task: S (автор по образцу) — шаблоны каркаса, `gen module`, `gen.appDef`, e2e каркаса, документы каркаса `754fda7` (пакет)
- [x] Task: O (`dmg-reviewer`) — ревью 2a и 2b; замечания error/warn исправлены `754fda7` (пакет; отчёт — в брифе)
- [x] Task: Conductor - User Manual Verification 'Фаза 2' (Protocol in workflow.md) — ручная проверка принята пройденной по указанию Нурболата

**Критерии:** `bun run check` и `bun run e2e` пакета зелёные (оба профиля, `gen module` подключает модуль через `AppDef`); `rg -n "modules: \[" src/cli/scaffold src/testing/example -g '!*.test.ts'` — только шаблон `AppDef` и `example.app.ts`, `rg -n "ArchApp\['modules'\]|gen:modules" src/cli/scaffold/project-files.ts` пуст; тестов не меньше базовой линии, тесты состава пересчитаны, а не удалены; остальные — критерии приёмки брифа.

## Фаза 3: домен — поставщик, `dmg-core graph` (ФР-4, 5)

- [~] Task: F (`dmg-tech-lead`) — бриф `slices/f3-domain-provider.md`: таблица «прежний сценарий `domain-graph.test.ts` → новый тест» (15 сценариев и `?.` из `def-index.test.ts`); дерево узлов и виды рёбер; место базовых ошибок ядра сверить с §8 (монтирование не должно их дублировать)
- [ ] Task: S (`dmg-test-designer`) — red-тесты
    - [ ] перенос сценариев по таблице брифа, каждый в одном месте (TST-08)
    - [ ] корень — приложение с меткой масштаба; у каждого узла и ребра поставщик; признаки видны в документе
    - [ ] связи модулей — подъёмом: вызов между модулями, событие между модулями, событие внутри модуля связи не даёт
    - [ ] команда `dmg-core graph <файл>` пишет файл; два прогона равны (учебное приложение)
    - [ ] Запуск — падают по делу
- [ ] Task: F (автор) — `DomainProvider`; удалить `buildGraph`, `DomainGraph`, `ModuleLink`; команда `graph` в CLI
- [ ] Task: F (`dmg-reviewer`) — ревью; список сценариев сверен; формат сверен с §8
- [ ] Task: Conductor - User Manual Verification 'Фаза 3' (Protocol in workflow.md)

**Критерии:** `bun run check` зелёный; `rg "buildGraph|DomainGraph|ModuleLink" src docs skills llms.txt` пуст; `dmg-core graph` на учебном приложении дважды — `sha256sum` совпадает, корень — приложение, узлов и рёбер без поставщика нет; все сценарии таблицы перенесены. Не укладывается — команду `graph` вынести в 3b.

## Фаза 4: правила поставщиков, подписка со следом, текст отказа (ФР-8, 10, 11)

- [ ] Task: O (`dmg-tech-lead`) — бриф `slices/f4-extension-points.md`
- [ ] Task: S (`dmg-test-designer`) — red-тесты
    - [ ] `ArchChecker` вызывает правила поставщиков с графом; нарушение — в общем отчёте с ID поставщика; совпадение ID — отказ сборки проверок
    - [ ] подписка: обработчик получает конверт и след; вызов UC из обработчика пишет в лог операций запись с тем же `correlationId` и причиной-событием; отписка; сбой обработчика — в лог ошибок
    - [ ] текст отказа: тест на каждый вид из `ERROR_KINDS` перебором; валидация — по полям, доступ — причина, прочее — `label`; payload внутренних ошибок в текст не попадает
    - [ ] Запуск — падают по делу
- [ ] Task: O (автор) — поставщики в конфиге проверок, ID нарушения строкой, реестр ID; класс подписки в `dmg-core/app`; `ErrorText`
- [ ] Task: S (`dmg-security-auditor`) — подписка: от чьего имени вызывается UC и допускают ли это `callers`; текст отказа не раскрывает payload
- [ ] Task: O (`dmg-reviewer`) — ревью; замечания error/warn исправлены
- [ ] Task: Conductor - User Manual Verification 'Фаза 4' (Protocol in workflow.md)

**Критерии:** `bun run check` зелёный; `rg "AsyncLocalStorage" src` пуст; тест текста отказа перебирает `ERROR_KINDS`; `grep -n "ARC-13" docs/reference/rules.md` находит правило; отчёт `dmg-security-auditor` без блокеров.

## Фаза 5: расширение-образец, документы, выпуск пакета (ФР-12, 13)

- [ ] Task: O (`dmg-tech-lead`) — бриф `slices/f5-sample-docs.md`
- [ ] Task: S (`dmg-test-designer`) — red приёмочный тест расширения-образца (`src/testing/example/screen/`): вид узла «экран» и ребро к UC от своего поставщика; правило «экран без UC» даёт нарушение в отчёте; подписка на событие вызывает UC; документ графа с экраном детерминирован
- [ ] Task: S (автор по образцу) — расширение-образец; ядро графа и `ArchChecker` не правятся
- [ ] Task: S (`documentarian`) — сверка документов с предупреждением `docs:covers` о свежести (после Ф2 — 17 документов `concepts/`, `guides/`, `reference/testing.md`) и простановка `verified:`; справочник графа, гайд «Расширение графа и проверок», `rules.md`, решения пакета (формат графа, `AppDef`, признаки), `manifests.md`, `llms.txt`, скил `dmg-architecture`, `README.md`
- [ ] Task: O (`dmg-reviewer`) — ревью документов и приёмка по критериям spec 1, 2, 7, 8
- [ ] Task: O — `version` → `0.5.0`, коммит в репо пакета; **push `main` и тега `v0.5.0` — с подтверждения Нурболата**
- [ ] Task: Conductor - User Manual Verification 'Фаза 5' (Protocol in workflow.md)

**Критерии:** `bun run check`, `bun run e2e`, `bun run docs:covers --strict`, `bun run docs:jsdoc` зелёные; `git diff --stat src/graph src/arch` за задачу образца пуст; `grep -rn "ARC-13\|graph.json\|AppDef" docs/reference llms.txt` находит записи; отчёт `documentarian` без расхождений; тег `v0.5.0` создан и отправлен.

## Фаза 6: u7-school на `v0.5.0` (ФР-14, 15)

- [ ] Task: O — переход по порядку «Правка платформы `dmg-core`»: `#v0.5.0` во всех `package.json`, `bun install`, `bun run dmg:sync`, `bun run agents:sync`; SHA пакета — в коммите
- [ ] Task: S (`dmg-test-designer`) — red-тесты
    - [ ] конфиг проверок и граф зависимостей — от `AppDef` школы (имя, масштаб, 7 модулей)
    - [ ] `bun run graph`: корень — приложение, у всех узлов и рёбер поставщик, два прогона равны, признаки есть у UC и событий
    - [ ] тесты модулей домена — правка там, где изменился `normalize` (список — поиском)
    - [ ] Запуск — падают по делу
- [ ] Task: O (автор) — `AppDef` школы, `scripts/arch-check.ts`, `scripts/domain-check.ts`, `scripts/domain-arch.ts`, `scripts/graph.ts` и `bun run graph`, `graph.json` в `.gitignore`
- [ ] Task: S (`dmg-data-keeper`) — только чтение, `data/fixtures`: форматы лога операций, отсева повторов и inbox не изменились; живой `data/` не трогать
- [ ] Task: S (`documentarian`) — ФР-15: `roadmap.md`, `dmg-ui-entry.md`, версия в `AGENTS.md`, `CHANGELOG.md`
- [ ] Task: O (`dmg-reviewer`) — ревью; замечания error/warn исправлены
- [ ] Task: O — финальный гейт (`workflow.md`, «Гейт качества»): `bun run check`, `CI=true bun test`, `bun run arch:check`, сравнение с базовой линией, триаж и разбор трёх реестров долга — в `summary.md`
- [ ] Task: Conductor - User Manual Verification 'Фаза 6' (Protocol in workflow.md)

**Критерии:** `git grep -l '"dmg-core": "git+ssh' | xargs grep -L "#v0.5.0"` пуст; `bun run check`, `CI=true bun test`, `bun run arch:check` зелёные, тестов не меньше базовой линии; `bun run graph` дважды — `sha256sum` совпадает; `git check-ignore graph.json` печатает путь; `grep -n "0.5.0" AGENTS.md` находит версию; отчёт `dmg-data-keeper` без блокеров; `git diff package.json bun.lock` — только смена тега.

## Покрытие spec

| Критерий spec | Фаза |
|---|---|
| 1 расширение-образец | Ф5 (механизм — Ф1, Ф4) |
| 2 `graph.json`: корень, поставщики, детерминизм | Ф3, Ф5 — пакет; Ф6 — u7-school |
| 3 связи модулей подъёмом, сценарии сверены | Ф3 |
| 4 внешняя ссылка, монтирование | Ф1 |
| 5 подписка и цепочка в логе операций | Ф4, Ф5 |
| 6 текст отказа | Ф4 |
| 7 признаки в графе, `AppDef` без размещения | Ф2, Ф3, Ф6 |
| 8 гейт и документы пакета | каждая фаза, финал — Ф5 |
| 9 u7-school на `v0.5.0` | Ф6 |
| 10 записи | Ф6 |

## Риски

- **Ф2 — самая тяжёлая:** перевод состава модулей на `AppDef` задевает каркас `init`, `gen module` и e2e обоих профилей.
- **Тесты состава:** признаки меняют нормализованные формы — около десяти файлов тестов пакета пересчитываются явно.
- **Формат против §8:** разделитель `id`, место базовых ошибок ядра, внешние ссылки решаются в брифах Ф1 и Ф3 со сверкой.
- **Идентификаторы в данных** строятся от `OperationRef` и `eventId`, от `id` графа не зависят; подтверждает `dmg-data-keeper` в Ф6.
- **Число тестов графа:** перенос сверяется по сценариям (таблица брифа Ф3), а не по числу `it`.
- **C-DEBT-41 остаётся:** платформа даёт подписку, раннер переписывает `dmg-ui`.

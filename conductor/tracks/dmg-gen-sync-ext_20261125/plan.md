# План: `dmg-gen-sync-ext` — `gen` и `sync` принимают виды и роли от пакетов

Spec — [spec.md](./spec.md). Черновик — `dmg-tech-lead` по spec и коду, 2026-11-25; расхождения spec с кодом внесены в spec (Р-12…Р-15, ФР-1, ФР-2, ФР-4, ФР-7, ФР-9).

## Рамка

- **Где работаем.** Ф1–Ф4 — репо `~/dev/tools/dmg/dmg-core` (база `v0.8.1`, `038fe42`); Ф5–Ф7 — `~/dev/tools/dmg/dmg-ui` (база `v0.6.0`); Ф8–Ф9 — u7-school. В u7-school до Ф8 — только `conductor/`. Порядок правки платформы — [index.md](../../architecture/index.md), «Правка платформы `dmg-core`».
- **Гейт фазы** — `bun run check` репо фазы; запускает оркестратор, отчёту исполнителя не верит. В `dmg-core` перед тегом — ещё `bun run e2e`; в u7-school — `CI=true bun run check` и `bun run arch:check`.
- **TDD** — red → green по шагам: тесты и их запуск до реализации. Тесты затронутых модулей пересматриваются целиком (TST-08); удаление или смена утверждения — строкой «что защищал → где покрыто / почему не нужно» в `summary.md`.
- **Фикстура-поставщик** (Ф2) — реальный каталог рядом с тестами `dmg-core` (`package.json`, вход `dmg-core.ts`, `skills/`, `agents/roles/`): на ней проверяются и `sync`, и `gen`.
- **Теги и push** `dmg-core` (Ф4) — с подтверждения Нурболата (дано, `q_7ugfd3n7bn`); `dmg-ui` (Ф7) — сразу после зелёного `check`, без вопроса (указание Нурболата, 2026-11-26). Ф5 ждёт тега `dmg-core`, Ф8 — тега `dmg-ui`; до тега допустима локальная ссылка в scratchpad, без коммита.
- **Данные.** `data/` не трогается; проба на `courses` (Ф9) — только dry-run.
- **Коммиты** — по шагам после зелёного гейта, в репо шага; SHA коммитов пакетов — в коммитах u7-school. Промежуточное не пушится.
- **Одна фаза — одна сессия**; Ф1–Ф3 (одна подсистема) и Ф6–Ф7 можно вести в одной сессии, если фазы выйдут маленькими. Бриф фазы — `slices/phase-<N>.md`, в начале фазы.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1. `.dmg/` и читалка конфига | Стандарт — API пакета, единая точка чтения конфига | Opus, high | Sonnet, high | Opus | Opus |
| 2. `sync` от поставщиков | Стандарт — контракт доставки и метка, новая логика платформы | Opus, high | Sonnet, high | Opus | Opus |
| 3. `gen` от поставщиков | Стандарт — новый API поставщика, форма вида без образца | Opus, high | Sonnet, high | Opus | Opus |
| 4. Документы и `v0.9.0` | По образцу — гайд по образцу `graph-extension.md`, версия | — | — | `documentarian` — Sonnet; версия — оркестратор | Sonnet (сверка с кодом, `docs:impact`) |
| 5. Вид `ui-module` | Стандарт — первое воплощение вида UI, эталон для Ф6 | Opus, high | Sonnet, high | Opus | Opus |
| 6. Виды `story`, `screen`, `notification` | По образцу — три вида по эталону Ф5, один круг автора | оркестратор | Sonnet | Sonnet | Sonnet |
| 7. Роль и `v0.7.0` | По образцу — перенос роли и документы | оркестратор | — | Sonnet | Sonnet |
| 8. u7-school: подъём и конфиг | По образцу — механика: версии, перенос конфига, удаление `placeOf` | оркестратор | Sonnet (`domain-arch.test.ts`) | Sonnet; подъём версий — low | Sonnet |
| 9. Проба, документы, приёмка | По образцу — dry-run и документы | — | — | оркестратор; приёмка — `documentarian` и свежий читатель, Fable | — |

- Sonnet дважды красный на гейте по одной причине — шаг уходит на Opus. Отступления от таблицы и смена режима — строкой в «Пилот ролей» `summary.md`.

## Порядок

1. Ф1–Ф3 — `dmg-core`: конфиг в `.dmg/` → `sync` от поставщиков → `gen` от поставщиков.
2. Ф4 — документы `dmg-core`, `D-113`, тег `v0.9.0`.
3. Ф5–Ф7 — `dmg-ui`: эталонный вид → остальные виды → роль, `D-UI-N`, тег `v0.7.0`.
4. Ф8 — u7-school на новых версиях: `.dmg/config.json`, `layers`, роль из поставки.
5. Ф9 — проба на `courses`, документы проекта, приёмка, снятие заготовки.

Ф1 → Ф2 → Ф3 строго: Ф2 читает `providers` через читалку Ф1, Ф3 — `layers` и фикстуру Ф2. Параллельно ничего: одно рабочее дерево на репо.

---

## Фаза 1: `dmg-core` — `.dmg/` и читалка конфига [checkpoint: 78b8148]

- [x] Task: Базовая линия
    - [x] `bun run check` и `bun run e2e` в `dmg-core` на `HEAD`; `bun run check` в `dmg-ui` и в u7-school; числа `bun test` (pass, fail, файлы) трёх репо — в этот план
    - База (2026-11-25): `dmg-core` `038fe42` — 2239 pass / 0 fail / 181 файл, `e2e: ok`; `dmg-ui` `a367033` — 5433 / 0 / 272; u7-school `071308a` — 3683 / 0 / 361.
    - Наблюдение: `dmg-ui` `packages/tg-bot/testing/telegram-community-story.test.ts` («две реакции exclude одной группы идут по очереди…») упал один раз при трёх `check` параллельно; отдельно 3/3 и повторный `check` — зелёные. Флейк под нагрузкой — не трогаем, при повторе — в долг `dmg-ui`.
- [x] Task: Бриф (`dmg-tech-lead`) — `slices/phase-1.md`
    - [x] Границы: `src/gen/layout*`, `src/cli/{cli-config,dmg-core-cli,graph-command,main}*`, `src/cli/scaffold/*`, `scripts/consumer-check*`; полный список `rg "dmg-core\.json"`
    - [x] Класс чтения конфига (Р-13): `providers`, `layers` (Р-12), отказ на `dmg-core.json`; `init` — `mkdir` `.dmg/`; каркас `init --profile` и скрипт `graph`
    - Итог: `ProjectConfig` в `dmg-core/gen`; `settingsFrom`, `CliConfig.file`, `GenLayout.configFile` удаляются; `graph` конфиг не читает — legacy-отказа нет
- [x] Task: Red-тесты (`dmg-test-designer`)
    - [x] Читалка: новый путь, отказ на `dmg-core.json` (`gen`, `sync`, `init`, читалка), `layers` с `{m}` и `package`, неизвестное поле — отказ; `graph` по умолчанию — `.dmg/graph.json`; `init` пишет `.dmg/config.json`
    - [x] Запуск: красные по существу (386 pass / 34 fail, нет модуля `project-config`)
- [x] Task: Реализация (автор, Opus) — до зелёного `check` (`dmg-core` `42a899b`)
- [x] Task: Ревью (`dmg-reviewer`) — 0 error; warn/info закрыты в `42a899b`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: `dmg-core` — `.dmg/` и читалка конфига' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` пакета зелёный; число тестов = база + новые кейсы;
- проект с `dmg-core.json` — отказ с новым путём в каждой команде; проект без `providers` и `layers` ведёт себя как до трека;
- `dmg-core graph` создаёт `.dmg/graph.json`; `init` и каркас пишут `.dmg/config.json`;
- `rg "dmg-core\.json" src scripts` — только текст отказа.

## Фаза 2: `dmg-core` — `sync` от поставщиков [checkpoint: 9d6beaaea]

- [x] Task: Бриф (`dmg-tech-lead`) — `slices/phase-2.md`
    - [x] Границы: `src/cli/{marker,package-source,delivery,cli-config,dmg-core-cli,main}*`, экспорты `src/cli/index.ts`; место фикстуры-поставщика
    - [x] `Marker` с именем пакета (Р-15), `PackageSource` поставщика без общего блока и зависимостей каркаса (Р-7, Р-14), `Delivery` по объединению пакетов, `stale` по пакету; разбор `skills.names`, `roles.names` после загрузки поставщиков
    - Итог: новые `ProviderPackage` (поиск через вход `<пакет>/dmg-core`), `PackageSet` (владельцы, конфликты); `CliConfig(PackageSet)`; фикстура `src/testing/example-provider/`; `main.ts` без правок
- [x] Task: Red-тесты (`dmg-test-designer`) на фикстуре
    - [x] Доставка с меткой `<фикстура>@<версия>`; конфликт скила и роли — между поставщиками и с `dmg-core` — отказ с обоими владельцами; пакет убран из `providers` — `stale`; фильтры `names`; `agents/common.md` у поставщика — ошибка; без `providers` — как раньше; `Marker.strip` и `new Marker(version)` совместимы
    - [x] Запуск: красные по существу (`src/cli`: 211 pass / 21 fail / 5 файлов не собираются — нет `provider-package`, `package-set`); ориентир после реализации — 2327 тестов
- [x] Task: Реализация (автор, Opus) — до зелёного `check` (`dmg-core` `3440ca7`)
- [x] Task: Ревью (`dmg-reviewer`) — 0 error; major (CODE-04, TST-08) и minor закрыты в `3440ca7`, повтор — чисто
- [x] Task: Conductor - User Manual Verification 'Фаза 2: `dmg-core` — `sync` от поставщиков' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный; тесты `delivery`, `marker`, `package-source` — без смены прежнего поведения;
- критерий 1 spec в части `sync`: скил и роль фикстуры доставлены с её меткой, конфликт — отказ, убранный пакет — `stale`;
- формат метки `dmg-core@…` не изменился.

## Фаза 3: `dmg-core` — `gen` от поставщиков [checkpoint: d96043419]

- [x] Task: Бриф (`dmg-tech-lead`) — `slices/phase-3.md`
    - [x] Форма вида и поставщика, экспорты `dmg-core/gen` (ФР-1); разбор сырых аргументов видом, общие флаги — ядро; передача `layout` и `layers` планировщику; необязательность `gen.kernel`, `gen.assembly` для видов поставщика
    - Итог: `export const gen: GenProvider` во входе; вид — `{ name, usage, plan(args, { layout }) }`; новые `GenKinds`, `GenFlags`, `GenError.is`, `GenLayout.layer*`, `ProviderPackage.kinds()`; вход импортирует только `gen`; фикстура — вид `example-unit`
- [x] Task: Red-тесты (`dmg-test-designer`) на фикстуре
    - [x] Вид поставщика в dry-run и с `--write`; неизвестный вид — список видов с владельцами; конфликт «вид поставщика = свой вид» и «вид A = вид B» — отказ; план идёт через `applyPlan`
    - [x] Запуск: красные по существу (`src/gen src/cli`: 547 pass / 21 fail / 3 файла не собираются — нет `gen-flags`, `gen-kinds`); сверх брифа — `gen-flags.test.ts` (3 теста)
- [x] Task: Реализация (автор, Opus) — до зелёного `check` (`dmg-core` `9665ad5`)
- [x] Task: Ревью (`dmg-reviewer`) — 0 error; major (TST-08 `gen-flags.test.ts`) и minor закрыты в `9665ad5`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: `dmg-core` — `gen` от поставщиков' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` и `bun run e2e` зелёные; прежние тесты `gen` — без смены поведения (изменённые тексты подсказки перечислены в брифе);
- критерий 1 spec в части `gen`: вид фикстуры генерирует файлы, конфликт имени — отказ;
- ядро `gen` не содержит имён видов `dmg-ui` (`rg`).

## Фаза 4: `dmg-core` — документы, `D-113`, `v0.9.0` [checkpoint: ed74e0663]

- [x] Task: Документы (`documentarian`) (`dmg-core` `1822e40`, `da78709`)
    - [x] Гайд расширения `gen`/`sync` рядом с `graph-extension.md`: `providers`, вход `<пакет>/dmg-core`, `skills/`, `agents/roles/`, `layers`, метка, конфликты, `stale`; образец — фикстура
    - [x] `docs/guides/{project,index}.md`, `docs/reference/{layers,naming}.md`, `docs/concepts/layers.md`, `agents/README.md`, `skills/dmg-architecture/SKILL.md`, `README.md`, `llms.txt` — `.dmg/config.json`; `covers:`, `verified`
    - [x] `graph.json` → `.dmg/graph.json` — перечень мест в `slices/phase-1.md`, «Документы для Ф4»; `project-config.ts` — в `covers:`
    - Итог: гайд `docs/guides/provider-extension.md`; автор — `general-purpose` Sonnet (`documentarian` только читает), сверка — `documentarian` Sonnet: 1 error (`ProviderPackage` — только тип), 3 warn — закрыты оркестратором. `dmg-core.json` вне `decisions.md` — только как «прежний путь» в тексте отказа (`README.md`, `agents/README.md`, `guides/project.md`, `reference/naming.md`) — отступление от критерия, принято.
- [x] Task: Решение `D-113` в `docs/decisions.md` (со «Сценариями» и «Ценой») (`dmg-core` `fe2aaac`)
- [x] Task: Версия `0.9.0`, `check`, `e2e`, коммит; тег и push — вопрос Нурболату без таймаута
    - Версия — `dmg-core` `834e52e`; `check` 2359 / 0 / 187, `e2e: ok`; тег `v0.9.0` и push `main` — по ответу Нурболата (`q_7ugfd3n7bn`, A)
- [x] Task: Conductor - User Manual Verification 'Фаза 4: `dmg-core` — документы, `D-113`, `v0.9.0`' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` (с `docs:covers`, `docs:jsdoc`) и `e2e` зелёные;
- `rg "dmg-core\.json" docs agents skills README.md llms.txt` — только `decisions.md`; `rg "[^/]graph\.json"` там же — только история;
- `D-113` записано; тег `v0.9.0` — по ответу Нурболата.

## Фаза 5: `dmg-ui` — вход поставщика и вид `ui-module` [checkpoint: ab9fe0304]

- [x] Task: Бриф (`dmg-tech-lead`) — `slices/phase-5.md`
    - [x] Peer и dev `dmg-core` `0.9.0`; `exports["./dmg-core"]`; форма вида `ui-module` по таблице `naming.md` (D-UI-110) и учебному набору: описание, `logic`, каналы, `package.json` единиц (`layers.*.package`), зависимость раннера; как тест собирает план для `UiFileNames` без пустых зон
    - Итог: новый пакет `packages/gen` (вход `dmg-ui/dmg-core`), общие `FrontLayout`, `UiName` для Ф6; каналы — слои `fe-<канал>` из `layers`, шаблоны — `chat`, `web`, прочие — заметкой; раннер — аргументом `ui-module <модуль> [<раннер>…]`; версия `dmg-ui` единиц — строка корня проекта; `workspaces` — заметкой. Шаг 0 — подъём `dmg-core` оркестратором (`dmg-ui` `a2a3e7d`, `check` 5433 / 0 / 272)
- [x] Task: Red-тесты (`dmg-test-designer`)
    - [x] План `ui-module` совпадает с образцом учебного набора; `UiFileNames` по плану — без нарушений; состав `exports` (`checks/package-manifest.test.ts`)
    - [x] Запуск: красные по существу (5433 pass / 14 fail / 276 файлов, 2 файла не стартуют — нет `./ui-module-kind`; нет входа `dmg-ui/dmg-core`, строк направлений и зоны)
- [x] Task: Реализация (автор, Opus) — до зелёного `check` (`dmg-ui` `fd460f2`; 5485 / 0 / 277)
- [x] Task: Ревью (`dmg-reviewer`) — 0 error; 2 major (TST-08) и 6 minor закрыты в `fd460f2`; передачи в Ф6/Ф7 — в брифе
- [x] Task: Conductor - User Manual Verification 'Фаза 5: `dmg-ui` — вход поставщика и вид `ui-module`' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` пакета зелёный на `dmg-core` `v0.9.0`;
- `dmg-ui/dmg-core` резолвится потребителем; `ui-module` в dry-run даёт раскладку `naming.md`;
- `UiFileNames` по плану — пусто.

## Фаза 6: `dmg-ui` — виды `story`, `screen`, `notification` [checkpoint: c7952ae23]

- [x] Task: Постановка среза (оркестратор) — по эталону Ф5, `slices/phase-6.md`
    - Итог: общий построитель узла (экран, уведомление); `story <m> <сторис> <экран>` — со своим экраном `start`; уведомление без `event` (заметка); заглушки `load` с броском; проверка формы — `biome check` на применённом плане
- [x] Task: Red-тесты (`dmg-test-designer`): план каждого вида = образец учебного набора; `UiFileNames` — пусто; парные `.screen` + `.scode` + `.view`, `.notification` + `.ncode` + `.view`
    - Запуск: красные по существу (`packages/gen` + `checks/package-manifest`: 51 pass / 10 fail / 6 файлов не грузятся — нет `./{screen,story,notification}-kind`); ~+88 тестов; инвариант ширины Ф5 удалён — покрыт `biome check` применённого плана (`ui-module-kind.applied.test.ts`)
- [x] Task: Реализация (автор, Sonnet) — до зелёного `check` (`dmg-ui` `c1f199d`; 5567 / 0 / 284)
- [x] Task: Ревью (`dmg-reviewer`) — 0 error, 0 major; 2 minor закрыты в `c1f199d`, остальное — в брифе
- [x] Task: Conductor - User Manual Verification 'Фаза 6: `dmg-ui` — виды `story`, `screen`, `notification`' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный; критерий 3 spec — все виды Р-8 генерируют файлы без нарушений `NM-01`.

## Фаза 7: `dmg-ui` — роль, документы, `D-UI-N`, `v0.7.0` [checkpoint: 89fcccc4c]

- [x] Task: Роль `agents/roles/dmg-ui-author.md` — нейтральная к проекту (Р-9); проектное — список для Ф8 (`dmg-ui` `c8a4293`)
    - Список для Ф8 — `slices/phase-7.md`, «Передача в Ф8»
- [x] Task: Документы (`documentarian`): снять «генератора видов UI пока нет» (`naming.md` §1), гайд видов генератора, `llms.txt` (`dmg-ui` `c8a4293`)
    - Автор — `general-purpose` Sonnet, сверка — `documentarian` Sonnet: 2 error, 6 warn — закрыты оркестратором; гайд `docs/guides/gen-kinds.md`
- [x] Task: Решение `D-UI-N` (номер — по `numbering.md`) (`dmg-ui` `c8a4293`)
    - `D-UI-123` (пакет `gen`, вход `dmg-ui/dmg-core`, виды) и `D-UI-124` (итог `0.7.0`)
- [x] Task: Версия `0.7.0`, `check`, коммит; тег `v0.7.0` и push `main` и тега — сразу, без вопроса (указание Нурболата через herald, 2026-11-26)
    - `dmg-ui` `5d8d3df`; `check` 5567 / 0 / 284; тег `v0.7.0` и `main` запушены
- [x] Task: Conductor - User Manual Verification 'Фаза 7: `dmg-ui` — роль, документы, `D-UI-N`, `v0.7.0`' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный; в роли нет `legacy-ui`, `conductor/`, u7-school (`rg`);
- «пока нет» в `naming.md` снято; `D-UI-N` записано; тег `v0.7.0` запушен.

## Фаза 8: u7-school — подъём, `.dmg/config.json`, роль из поставки [checkpoint: 4f1499dc5]

- [x] Task: Подъём `dmg-core` `#v0.9.0`, `dmg-ui` `#v0.7.0` во всех `package.json`, `bun install` (`32399f7`)
- [x] Task: Конфиг (оркестратор) (`32399f7`)
    - [x] `git mv dmg-core.json .dmg/config.json`; `layers` — `ui`, `fe-app`, `fe-logic`, `fe-chat`, `chat-kit` с местами строго как в `placeOf` и `package`; `providers: ["dmg-ui"]` — в шаге роли (проектная копия роли без метки сделала бы `dmg:check` красным)
    - [x] `.gitignore`: `/graph.json` → `/.dmg/graph.json`; `scripts/agents-sync.ts`, `scripts/gen-e2e.e2e.ts`, `scripts/domain-arch{,.test}.ts`, `.agents-core/README.md` — новый путь; `check` 3683 / 0 / 361
- [x] Task: Red-тесты (`dmg-test-designer`): `scripts/domain-arch.test.ts` — мини-монорепо с `.dmg/config.json`, слой без места — отказ
    - Отказ — строка `ARC-13` `ArchChecker` (не бросок `at`); запуск 8 pass / 1 fail; тест «место слоя … не известно» удалён (TST-08)
- [x] Task: `scripts/domain-arch.ts` берёт `layers` через читалку; `frontLayers`, `placeOf` удалены (Sonnet) (`585e426`)
- [x] Task: Роль из поставки (`585e426`)
    - [x] Специфика u7-school из `dmg-ui-author` — в `.agents-core/common.md` («Срез UI в u7-school»)
    - [x] `git rm .agents-core/roles/dmg-ui-author.md` в одном шаге с `providers: ["dmg-ui"]`, `dmg:sync` и `agents:sync`; копия — метка `dmg-ui@0.7.0`
    - `gen:e2e`: `dmg-ui` в ссылках временного проекта, поставщики графа в `arch:check` копии (`dmg-test-designer`)
- [x] Task: Ревью (`dmg-reviewer`) — 0 error, 0 major; minor закрыты в `585e426`, `DomainArch.layers` оставлен (бриф); вне границ — документы `conductor/` → Ф9
- [x] Task: Conductor - User Manual Verification 'Фаза 8: u7-school — подъём, `.dmg/config.json`, роль из поставки' (Protocol in workflow.md)

**Критерии приёмки:**
- `CI=true bun run check` и `arch:check` зелёные; места слоёв `fe-*` — те же, что до фазы;
- `dmg-core.json` нет; `rg placeOf scripts` — пусто;
- `.agents-core/roles/dmg-ui-author.md` — копия с меткой `dmg-ui@0.7.0`.

## Фаза 9: u7-school — проба на `courses`, документы, приёмка [checkpoint: b4086e9d0]

- [x] Task: Проба (оркестратор): dry-run `gen ui-module courses runners/u7-bot`, `gen screen …`; вывод — в `summary.md`; `--write` нет (Р-10)
    - Четыре вида `dmg-ui` в dry-run; раскладка — по `naming.md` и `layers`; наблюдения — в «Кандидатах» `summary.md`
- [x] Task: Документы проекта (оркестратор): `conductor/architecture/{naming,index,agents,agent-roles,decisions,rules}.md`, `tech-stack.md`, `AGENTS.md`, `.agents-core/README.md`; `D-OS-N` — при необходимости
- [x] Task: Приёмка документации — `documentarian` и свежий читатель параллельно (Fable, [agents.md](../../architecture/agents.md) §10); правки — оркестратор
    - Сверка: 0 error, 8 warn, 14 info + 6 по пакетам; читатель: ~30 пробелов. Проектное закрыто, пакетное и вне трека — `summary.md`; `D-OS-N` не нужно
- [x] Task: Финальный гейт — `CI=true bun run check` трёх репо, сравнение чисел тестов с базовой линией Ф1, триаж — в `summary.md`
    - `dmg-core` `834e52e` 2359 / 0 / 187 (+120); `dmg-ui` `5d8d3df` 5567 / 0 / 284 (+134); u7-school 3683 / 0 / 361 (±0: +1 и −1 по TST-08 в Ф8); `arch:check` — 0
- [x] Task: Снять заготовку `conductor/roadmap/dmg-gen-sync-ext.md` и кандидата в `tracks.md`; `queue.md`, `roadmap.md`
- [x] Task: Conductor - User Manual Verification 'Фаза 9: u7-school — проба на `courses`, документы, приёмка' (Protocol in workflow.md)

**Критерии приёмки:**
- план dry-run: `platform/ui/src/courses`, `frontend/courses/logic/src`, `frontend/courses/chat/src`, `package.json` единиц, зависимость раннера — по `naming.md` (критерий 5 spec);
- `rg "dmg-core\.json" conductor/architecture AGENTS.md scripts .agents-core` — пусто;
- финальный гейт зелёный; убыль тестов — только по списку TST-08; заготовка снята (критерий 6).

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1, ФР-2 | 3 |
| ФР-3 | 2 |
| ФР-4 | 1 (читалка), 8 (проект) |
| ФР-5 | 1, 8 |
| ФР-6 | 2, 3 |
| ФР-7 | 5, 6, 7 |
| ФР-8 | 8, 9 |
| ФР-9 | 4, 7, 9 |
| Критерии 1–2 | 1–3 |
| Критерий 3 | 5–7 |
| Критерий 4 | 8 |
| Критерий 5 | 9 |
| Критерий 6 | 4, 7, 9 |

## Риски

- **Метка.** Смена формата `dmg-core@…` покраснила бы `dmg:check` потребителей — формат не меняется, тест совместимости (Р-15).
- **Две копии `dmg-core`.** Вход поставщика и `dmg-core` могут разрешиться в разные экземпляры — форма по признакам, не `instanceof`.
- **Пустые зоны `UiFileNames`.** Тест вида собирает план со всеми зонами (бриф Ф5).
- **Тег — ожидание.** Ф5 ждала ответа на push `dmg-core` (дан); тег `dmg-ui` в Ф7 — без вопроса.
- **Роль в Ф8.** Проектная копия без метки — «foreign» для `sync`; удаление и `sync` — одним шагом, `git checkout` для возврата запрещён.

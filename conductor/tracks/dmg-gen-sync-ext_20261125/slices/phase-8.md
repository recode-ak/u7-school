# Бриф среза: u7-school / Ф8 — места слоёв фронта из `.dmg/config.json`

Репо u7-school, HEAD `ff89b39c6`; база — `CI=true bun run check` 3683 pass / 0 fail / 361 файл на `dmg-core` `v0.9.0`, `dmg-ui` `v0.7.0` (`32399f7c1`). Spec: Р-4, Р-12, Р-13, ФР-4, ФР-8, критерий 4. Режим «По образцу». Постановка — оркестратор, 2026-11-26.

Уже сделано (`32399f7c1`): конфиг перенесён в `.dmg/config.json`, секция `layers` — `ui`, `fe-app`, `fe-logic`, `fe-chat`, `chat-kit` с местами, как их сейчас вычисляет `OpenSchoolArch.placeOf`. Срез убирает вычисление мест из проекта: `arch:check` берёт их из конфига.

**Запрет авторам кода (CODE-04):** в коде, JSDoc и тестах нет `Р-NN`, `ФР-N`, «Ф8», «бриф», «фаза», «трек».

## Границы

| Файл | Правка |
|---|---|
| `scripts/domain-arch.test.ts` | `dmg-test-designer`: red-тест решения 2, пересмотр блока `DomainArch.layers` (TST-08) |
| `scripts/domain-arch.ts` | автор: решение 1 |

**Не трогать:** `.dmg/config.json`, `scripts/open-school.graph.ts`, `scripts/arch-check.ts`, `scripts/gen-e2e.e2e.ts`, `.agents-core/`, `conductor/`, `data/`, `node_modules/`.

## Решения

1. **Места — из конфига.** `OpenSchoolArch.at(root, graph)`: `layers` = `GenLayout.read(root)` → `layerDirs()` (`dmg-core/gen`; каталоги от `root`, `{m}` не раскрыт — та же форма, что сейчас у `frontLayers`). `GenLayout.read` уже вызывается для `layout` — читать конфиг один раз. Методы `frontLayers` и `placeOf` удаляются; параметр `graph` остаётся (его `def` и `providers` уходят в `ArchApp`). JSDoc файла и `at`: места слоёв поставщиков — секция `layers` конфига проекта, а не имя слоя.
2. **Слой без места — нарушение `arch:check`, не бросок.** Сверку «слой поставщика графа ↔ место» делает `ArchChecker` (`dmg-core` `src/arch/layer-map.ts`, `undeclared()`): слой поставщика, которого нет в `ArchApp.layers`, — `ARC-13: слой <слой> поставщика <владелец> без каталога в ArchApp.layers`; место в конфиге без слоя у поставщиков — `ARC-13: ArchApp.layers.<слой> — слой не объявлен поставщиками графа`. `OpenSchoolArch` своей проверки имён слоёв не держит.
   - Red-тест: мини-монорепо (`Monorepo` из `dmg-core/testing`, как блоки ниже в файле) с `.dmg/config.json`, где из `layers` убран один слой фронта (например `chat-kit`), и настоящим `OpenSchoolGraph`; `ArchChecker.of(await OpenSchoolArch.at(mono.proj)).report()` содержит строку `ARC-13` про этот слой. Точный текст владельца — по факту запуска.
   - Тест «слой поставщика с именем вне раскладки фронта — отказ „место слоя … не известно“» описывает удаляемое поведение — удалить (TST-08, строкой в отчёте: что защищал → где покрыто).
3. **Места не меняются.** Тест `DomainArch.layers` («каталоги слоёв фронта — по именам слоёв поставщиков») — те же пять каталогов; переименовать под новый источник («из layers .dmg/config.json»), утверждение не менять. Это критерий «места `fe-*` — те же, что до фазы».

## Критерии приёмки

- `CI=true bun run check` зелёный; `bun run arch:check` — без новых строк;
- `rg "placeOf|frontLayers" scripts` — пусто;
- число тестов: база ± по отчёту test-designer (удалённый тест — строкой TST-08).

## Применимые ID

ARC-13, ARC-08 (`dmg-core` `rules.md`); D-UI-117 (`dmg-ui`); D-OS-6, D-OS-7 (`conductor/architecture/decisions.md`); TST-08, CODE-01, CODE-04 (`conductor/architecture/rules.md`).

## Отчёты

### `dmg-test-designer` (Sonnet), 2026-11-26

- `DomainArch.layers` — переименован («из layers .dmg/config.json»), утверждение прежнее (5 каталогов) — green.
- Новый блок «слой поставщика без места в конфиге»: мини-монорепо, копия `.dmg/config.json` без `chat-kit`, настоящий `OpenSchoolGraph`, пустой вход графа и реестр долга (без них `ArchChecker` бросает) — ровно одна строка `ARC-13` с `chat-kit`. Red: `Expected length: 1, Received length: 0`.
- TST-08: удалён тест «слой … вне раскладки фронта — отказ „место слоя … не известно“» — защищал бросок `at` на неизвестном имени; поведение отменено, сверку делает `ArchChecker` (`ARC-13`, новый тест). Строка «место без слоя у поставщиков» — тест `dmg-core`. Импорты `OpenSchoolAppDef`, `GraphProvider` удалены.
- Запуск: 8 pass / 1 fail / 9 тестов (было 9). Дублей вне границ нет.

### Автор (`general-purpose` Sonnet), 2026-11-26

- `OpenSchoolArch.at`: один `GenLayout.read(root)` → `dirs()` и `layerDirs()`; `frontLayers`, `placeOf` удалены; JSDoc файла — места из `layers`. Тесты 9 / 0, `biome`, `tsc`, `arch:check` — чисто. Сверх брифа — ничего. Доработка по ревью — шапка JSDoc.

### Шаг роли (оркестратор), 2026-11-26

- `git rm .agents-core/roles/dmg-ui-author.md` → `providers: ["dmg-ui"]` → `dmg:sync` → `agents:sync` одним шагом: копия с меткой `dmg-ui@0.7.0`, отличается от пакетной только меткой. Специфика u7-school (11 пунктов передачи Ф7) — `.agents-core/common.md`, «Срез UI в u7-school (dmg-ui-author)».
- `gen:e2e` упал: временный проект не находил `dmg-ui` (`providers`). `dmg-test-designer` (≈5k): `dmg-ui` в `VENDORS`; тест «arch:check без нарушений» — поставщики из `OpenSchoolGraph.providers`, а не `[]`: места теперь из конфига, и пустой список дал бы `ARC-13 … не объявлен поставщиками`.
- `check` 3683 / 0 / 361.

### `dmg-reviewer` (Sonnet), 2026-11-26

0 error, 0 major. Места слоёв совпадают с удалённым `placeOf`; роль — чистая копия поставки; CODE-04 — чисто.
- minor `common.md`: потеряны запрет оболочке импортировать `legacy-ui`, исключение `runners/<r>/tests/`, файлы эталона `school`; info — «в сообщениях проверок — решения, а не долг» → дописаны оркестратором.
- minor CODE-04 `domain-arch.ts:1-11`: шапка JSDoc длиннее лимита → автору.
- minor TST-08 `DomainArch.layers` повторяет `layers` конфига → **оставлен**: это не тест `layerDirs()`, а закрепление мест проекта (правка `layers` в конфиге — красный тест вместо молчаливого сдвига проверки слоёв).
- вне границ: `dmg-core.json` в `conductor/architecture/{naming,index,rules,decisions,agents}.md`; `naming.md:27` «генератор UI-видов не знает»; `index.md:11` «каталоги слоям назначает `OpenSchoolArch`» → задача документов Ф9.

## Передача в Ф9

- Документы проекта (задача Ф9): `conductor/architecture/naming.md:27` (генератор UI-видов теперь есть: `ui-module`, `story`, `screen`, `notification`), `index.md:11` (места слоёв — `layers` `.dmg/config.json`), `dmg-core.json` → `.dmg/config.json` в `naming.md`, `index.md`, `rules.md`, `decisions.md`, `agents.md`; `agent-roles.md` — роль `dmg-ui-author` из поставки `dmg-ui`.
- `bun run gen` без аргументов показывает виды `dmg-ui` — проба Ф9 запускается из корня.

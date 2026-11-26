# Итог трека `dmg-gen-sync-ext` (в работе)

Spec — [spec.md](./spec.md), план — [plan.md](./plan.md).

## Решено без вопроса

| Фаза | Вопрос | Решение | Переиграть |
|---|---|---|---|
| Ф1 | Где читалка конфига | `ProjectConfig` в `dmg-core/gen` (`cli` импортирует `gen`, не наоборот) | дёшево: реэкспорт |
| Ф1 | `GenLayout.settingsFrom`, `CliConfig.file`, `GenLayout.configFile` | удалены — один вход разбора и один источник пути | дёшево |
| Ф1 | Legacy-отказ у `graph` | нет: `graph` конфиг не читает (как `oplog`); «любая команда» Р-13 = читающая конфиг | дёшево |
| Ф1 | Цикл `layout ↔ project-config` (бриф давал `ProjectConfig.layout()`) | `GenLayout.from(config, root)`; `project-config.ts` импортирует из `layout.ts` только тип | дёшево |
| Ф2 | Сигнатура `CliConfig` | `CliConfig(packages: PackageSet)`, `PackageSet` в `dmg-core/cli`; внешних потребителей нет, запись — в `D-113` | дёшево: перегрузка `(core, providers)` |
| Ф2 | Поиск корня поставщика | через код-вход `<пакет>/dmg-core` (`Bun.resolveSync`) + подъём до `package.json` с тем же `name`; код в Ф2 не импортируется | дёшево |
| Ф2 | Явные `names` после `init` скрывают нового поставщика | без предупреждения; строка в гайд Ф4 | дёшево |
| Ф2 | Ревью: `catch` вокруг ролей поставщика, нет `version` | `ProviderError` — только ошибка `Role.parse`; `package.json без version` — отказ | дёшево |
| Ф2 | `PackageSource.scan` ≈ `Delivery.scan` | один класс `DirScan` (глушит только ENOENT) | дёшево |
| Ф2 | `*.test-kit.ts` в tarball | исключён в `files` `package.json` | дёшево |
| Ф3 | Форма экспорта входа | именованный `export const gen: GenProvider` (не `default`): вход открыт для будущих точек расширения | дёшево до `v0.9.0` |
| Ф3 | Разбор аргументов и план | один метод `plan(args, ctx)` (не `parse` + `plan`): без параметр-типа в массиве видов | дёшево до `v0.9.0` |
| Ф3 | Где импортировать вход | только в `gen`; `sync`/`check` чужой код не исполняют | дёшево: перенос в `load` |
| Ф3 | `GenError` в отдельном файле (отступление автора) | `src/gen/gen-error.ts`, реэкспорт из `cli.ts`: без цикла значений `cli` ↔ `gen-flags` | дёшево |
| Ф3 | Ревью: асинхронный `plan` поставщика — необработанное отклонение | принято как дефект поставщика; в гайде Ф4 — «`plan` синхронный» | дёшево: гасить `then` |
| Ф4 | `ProviderPackage` в `dmg-core/cli` — только тип, а гайд подавал как API | документы: «снаружи — только тип»; API не расширяем | дёшево: экспорт значения |
| Ф4 | `dmg-core.json` в документах вне `decisions.md` | оставлен как «прежний путь» в тексте отказа (4 места) — читателю нужен путь миграции | дёшево |
| Ф2 | Утверждение `toContain('dmg-core@1.2.3')` в прежнем тесте `marker` | снято: перекрыто точной строкой — согласованное отступление от критерия «без смены утверждений» | дёшево |
| Ф6 | Экран `start` сторис | аргументом `story <m> <сторис> <экран>` — сторис без экрана не собирается (`start` обязателен) | дёшево до `v0.7.0` |
| Ф6 | `event` уведомления | не создаётся (TODO и заметка): событие домена `layers` не знает; файл не соберётся до заполнения | дёшево: аргумент события |
| Ф6 | Код без `load` | заглушка `load(): Promise<never>` с броском TODO — без `dmg-core` (`ok`) в зависимостях единицы | дёшево |
| Ф6 | Проверка формы шаблонов | `biome check --config-path` по применённому плану вместо инварианта ширины | дёшево |
| Ф7 | Сценарии `D-UI-123` без `GR-UI-NN` (вопрос автора) | у «нового канала» — `GR-UI-05`; «вид `set`/оболочки» и «смена раскладки» — без ID: реестр `GR-UI` — рост фронта, а не генератора | дёшево: строка реестра и ссылка |
| Ф7 | Одна запись `D-UI-N` по плану | две: `D-UI-123` (пакет `gen`, вход, виды) и `D-UI-124` (итог `0.7.0`, как D-UI-122) — по форме репо | дёшево |
| Ф7 | Константы версий поставщиков графа | подняты до `0.7.0` вместе с `package.json` (тесты сверяют их с `version`; как в `0.6.0`) | — |
| Ф7 | Тег | аннотированный, пересказ `D-UI-124` (у `v0.6.0` — лёгкий) | дёшево |

## Пилот ролей

| Фаза | Шаг | Модель | Заметка |
|---|---|---|---|
| Ф1 | бриф | `dmg-tech-lead` Opus high | ≈154k, 8 мин; расширил границы (+5 файлов, только текст/путь) |
| Ф1 | red | `dmg-test-designer` Sonnet high | ≈113k, 3 мин; две доработки (типы `RoleTarget`, тест `from`; чистка по ревью) |
| Ф1 | реализация | `general-purpose` Opus | ≈184k, 11 мин; эскалация — цикл импортов и запрет править тест; доработка по решению оркестратора |
| Ф1 | ревью | `dmg-reviewer` Opus | ≈92k, 3 мин; 0 error, 6 warn (TST-08/09), 6 info — закрыты |
| Ф2 | бриф | `dmg-tech-lead` Opus high | ≈168k, 12 мин; расширил границы (+2 класса, фикстура, сборка в 2 тестах каркаса) |
| Ф2 | red | `dmg-test-designer` Sonnet high | ≈102k, 4 мин; 41 новый тест, прототип реализации в scratchpad для проверки выполнимости; доработка по ревью ≈76k |
| Ф2 | реализация | `general-purpose` Opus | ≈115k, 5 мин (по прототипу); две доработки по ревью ≈20k |
| Ф2 | ревью | `dmg-reviewer` Opus | ≈102k, 5 мин; 0 error, 5 major (CODE-04 `Р-NN` в коде, TST-08 дубли) — закрыты; повтор — 2 minor закрыты |
| Ф3 | бриф | `dmg-tech-lead` Opus high | ≈192k, 12 мин; +3 новых файла `src/gen` (`gen-kinds`, `gen-flags`, `gen-provider.types`), 25 red-сценариев, удалений нет |
| Ф3 | red | `dmg-test-designer` Sonnet high | ≈108k, 4 мин; сценарии 1–25 + `gen-flags.test.ts`; прототип в scratchpad — 605 / 0 |
| Ф3 | реализация | `general-purpose` Opus | ≈122k, 6 мин; без эскалаций; +2 файла (`gen-error.ts`, `gen-kinds.types.ts`); правка JSDoc по ревью |
| Ф3 | ревью | `dmg-reviewer` Opus | ≈105k, 5 мин; 0 error, 1 major (TST-08), 4 minor — закрыты `dmg-test-designer` (≈7k) |
| Ф4 | документы | `general-purpose` Sonnet | ≈135k, 3 мин; `documentarian` только читает — автор документов взят `general-purpose` (отступление от таблицы плана); `D-113` — оркестратор |
| Ф4 | сверка | `documentarian` Sonnet | ≈99k, 2 мин; 1 error (`ProviderPackage` экспортирован типом), 3 warn (`covers:`, конфликт ломает и `gen`) — правки оркестратора |
| Ф5 | бриф | `dmg-tech-lead` Opus high | ≈233k, 15 мин; новый пакет `packages/gen` (ядро запрещает `node:*` и слова канала), 17 red-сценариев; правка плана: файл теста `exports`, команда пробы Ф9 с раннером |
| Ф5 | red | `dmg-test-designer` Sonnet high | ≈132k, 5 мин; 14 новых тестов + 3 файла плана вида; прототип запрещён классификатором — тесты 7–17 на реализации не проверены; +2 теста сверх брифа |
| Ф5 | реализация | `general-purpose` Opus | ≈202k, 4 круга: эскалация (спецификаторы в строках тестов), перенос по ширине biome (`LineWidth`), импорт одного имени, правки ревью; +4 файла сверх брифа (`line-width`, `ui-module-sources`, `dmg-ui.const`, `.const`) |
| Ф5 | red, доработки | `dmg-test-designer` Sonnet | ≈27k за 4 доработки: `${…}` спецификаторы, инвариант ширины, удаления по ревью, ветки `RootManifest`, сверка `TAKEN_CHANNELS` |
| Ф5 | ревью | `dmg-reviewer` Opus | ≈128k, 6 мин; 0 error, 2 major (TST-08), 6 minor — закрыты; сверил шаблоны `biome check` и `tsc` в scratchpad |
| Ф6 | бриф | оркестратор (Opus) | по эталону Ф5; без `dmg-tech-lead` |
| Ф6 | red | `dmg-test-designer` Sonnet high | ≈200k, 11 мин; ~+88 тестов (таблицы по строке); `applyPlan` не экспортирован — применённый план через `DmgCoreCli`; `biome check` stdin непригоден — по каталогу |
| Ф6 | реализация | `general-purpose` Sonnet | ≈140k, 5 мин, один круг, без эскалаций; правки ревью ≈5k |
| Ф6 | ревью | `dmg-reviewer` Sonnet | ≈68k, 1 мин; 0 error, 0 major, 5 minor (2 закрыты: имена импортов `codeEdits`, общий `ModuleEdits`), 4 info |
| Ф7 | бриф | оркестратор (Opus) | без `dmg-tech-lead` |
| Ф7 | документы и роль | `general-purpose` Sonnet | ≈157k, 4 мин, один круг; роль, гайд `gen-kinds.md`, `naming.md` §3/§6, `rules.md`, `D-UI-123/124`, `README`, `llms.txt` |
| Ф7 | сверка | `documentarian` Sonnet | ≈107k, 3 мин; 2 error (в роли из проектной копии: `LocalZone`, `MdText`, `<M>Codes.of(facts)` — в пакете их нет), 6 warn (`node:*` → `node:fs`/`node:path`, отказы `ui-module`, ссылки в `node_modules`, `package` у `ui`) — правки оркестратором |
| Ф8 | подъём версий и конфиг | оркестратор (Opus) | механика `sed` и `git mv` — без субагента (план: Sonnet low); `providers` перенесён в шаг роли |
| Ф8 | бриф | оркестратор (Opus) | без `dmg-tech-lead` |
| Ф8 | red | `dmg-test-designer` Sonnet | ≈37k, 1 мин; 1 новый, 1 удалён (TST-08) |
| Ф8 | реализация | `general-purpose` Sonnet | ≈54k, 1 круг; доработка шапки JSDoc по ревью ≈1k |
| Ф8 | `gen:e2e` | `dmg-test-designer` Sonnet | ≈5k; `dmg-ui` в ссылках, поставщики графа в `arch:check` копии |
| Ф8 | роль и `common.md` | оркестратор (Opus) | 11 пунктов передачи Ф7 + 3 по ревью |
| Ф8 | ревью | `dmg-reviewer` Sonnet | ≈56k, 1 мин; 0 error, 0 major, 3 minor (2 закрыты, 1 оставлен по решению), вне границ — документы Ф9 |

## Удалённые и переписанные тесты (TST-08)

| Фаза | Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|---|
| Ф1 | `layout.test.ts`: 8 тестов `settingsFrom` | перенос | форма и ошибки `gen` → `project-config.test.ts`, «parse: gen» |
| Ф1 | `layout.test.ts`: «read — старый ключ…» | удалён | отказ старого ключа → «parse: gen» (старые ключи) + проброс отказа в `layout.test.ts` |
| Ф1 | `layout.test.ts`: «defaults … genDefaults» (новый, red) | удалён | деталь реализации → значения — «genDefaults — домен и реализация по умолчанию» |
| Ф1 | `main.test.ts:104–111`, `project-init.test.ts:105–125` (коллизия `dmg-core.json`) | переписаны | «каркас не затирает конфиг» → коллизия `.dmg/config.json`; старый файл — legacy-отказ `DmgCoreCli.init` |
| Ф1 | `dmg-core-cli.test.ts`: `roles.targets[0].format`, `.common` | перенос | форма цели → `project-config.test.ts` («форма skills, roles, instructions»); в CLI — один сквозной случай формы |
| Ф1 | `dmg-core-cli.test.ts`: строка `extra` | удалена | неизвестное поле → `project-config.test.ts` («parse: общая форма») |
| Ф1 | `dmg-core-cli.test.ts`: «ошибки конфига gen — с полем» (3 случая) | сведён к 1 | тексты `gen` → «parse: gen»; в CLI — сквозной: префикс, ничего не записано |
| Ф1 | `project-config.test.ts`: «read — ошибка формы», «константы пути» (новые, red) | удалены | дубль `parse` / тавтология → пути закреплены поведением `init`, `graph`, legacy-текстом |
| Ф1 | `project-scaffold(.monorepo).test.ts`: утверждение `ProjectConfig.parse(data).gen` | удалено | поглощено `config.parse(ProjectConfig.parse(data)).gen` |
| Ф2 | `dmg-core-cli.test.ts`: `describe('PackageSource')` (2 теста) | перенос | разбор поставки пакета → `package-source.test.ts`, «пакет dmg-core» |
| Ф2 | `marker.test.ts`: `toContain('dmg-core@1.2.3')` | снято | → точная строка `comment` в «метка dmg-core — строка прежняя целиком» |
| Ф2 | новые red: CLI «скил поставщика = скил dmg-core», «scoped-поставщик», «agents/common.md» (CLI); `package-set` «две роли у поставщиков», «общий блок»; `provider-package` «пакет без входа»; `package-source` «нет обоих каталогов» | удалены по ревью | → `package-set.test.ts` (конфликты), `marker.test.ts` и `provider-package.test.ts` (scoped), unit `package-source.test.ts` (`common.md`, каталоги), «пакета нет» (тот же отказ резолвера), сквозной CLI (общий блок) |
| Ф3 | `gen-flags.test.ts`: «позиционные в порядке ввода», «неизвестная опция» (новые, сверх брифа) | удалены по ревью | → `cli.test.ts` («опции», «uc: …», «ошибки на русском»), `main.test.ts` (позиционные вида поставщика, неизвестная опция с поставщиком) |
| Ф3 | `main.test.ts`: «вид поставщика, --write» (новый) | удалён по ревью | запись и зависимость корня → CLI «вид фикстуры с --write»; вывод «Изменён» → тесты своих видов того же файла |
| Ф3 | `main.test.ts`: `toContain(block)`, предусловие `not.toBeInstanceOf(GenError)` | сняты по ревью | блок → `gen-kinds.test.ts`; предусловие — свойство самого теста |
| Ф3 | `dmg-core-cli.providers.test.ts`: «неизвестный вид с фикстурой — подсказка» (новый) | удалён по ревью | транзит по слоям → `gen-kinds.test.ts` (USAGE), `main.test.ts` (usage с поставщиком), CLI «--write» (каталог доходит до `runGen`) |
| Ф3 | `layout.test.ts`: «root — корень проекта» (новый) | удалён по ревью | тавтология → путь `package.json` корня в `main.test.ts` «dry-run» |
| Ф5 | `ui-module-kind.test.ts`: «имя ui-module и подсказка аргументов» (новый) | удалён | `name`, `usage` вида → имя: `checks/package-manifest.test.ts` и первая строка dry-run `ui-module-kind.cli.test.ts`; `usage` — текст отказа «нет модуля» |
| Ф5 | `ui-module-kind.example.test.ts`: «`.of(ProfileUiModuleDef,`» (новый) | удалён | `.of(<Def>,` реестров → тесты текстов «канал chat», «канал web» в `ui-module-kind.test.ts` |
| Ф5 | `checks/package-manifest.test.ts`: ключи `exports` | смена утверждения | состав `exports` → тот же тест, + `./dmg-core` |
| Ф6 | `ui-module-kind.test.ts`: «UiModuleKind — ширина строк» (2 теста) | удалён | строки шаблонов `ui-module` ≤ 80 → `ui-module-kind.applied.test.ts`: `biome check` по файлам `ui-module` с длинным именем |
| Ф6 | `checks/package-manifest.test.ts`: виды `dmg-ui/dmg-core` | смена утверждения | состав видов → тот же тест, четыре вида |
| Ф8 | `scripts/domain-arch.test.ts`: «слой поставщика с именем вне раскладки фронта — отказ „место слоя … не известно“» | удалён | бросок `OpenSchoolArch.at` на неизвестном имени слоя → поведение отменено: места из `layers` конфига, слой без места — `ARC-13` `ArchChecker` (новый тест «слой поставщика без места в конфиге») |

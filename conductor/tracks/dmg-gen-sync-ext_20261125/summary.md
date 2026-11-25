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

## Пилот ролей

| Фаза | Шаг | Модель | Заметка |
|---|---|---|---|
| Ф1 | бриф | `dmg-tech-lead` Opus high | ≈154k, 8 мин; расширил границы (+5 файлов, только текст/путь) |
| Ф1 | red | `dmg-test-designer` Sonnet high | ≈113k, 3 мин; две доработки (типы `RoleTarget`, тест `from`; чистка по ревью) |
| Ф1 | реализация | `general-purpose` Opus | ≈184k, 11 мин; эскалация — цикл импортов и запрет править тест; доработка по решению оркестратора |
| Ф1 | ревью | `dmg-reviewer` Opus | ≈92k, 3 мин; 0 error, 6 warn (TST-08/09), 6 info — закрыты |
| Ф2 | бриф | `dmg-tech-lead` Opus high | ≈168k, 12 мин; расширил границы (+2 класса, фикстура, сборка в 2 тестах каркаса) |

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

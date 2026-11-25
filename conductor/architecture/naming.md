# Генератор в проекте

**Назначение:** как генератор пакета работает в u7-school. Сокращения, структура, имена и сам генератор — документация платформы [naming.md](../../node_modules/dmg-core/docs/reference/naming.md) (генератор — §5).

---

## Команда и раскладка

`bun run gen …` проекта — это `dmg-core gen …` из документации пакета. Раскладка — секция `gen` в [`dmg-core.json`](../../dmg-core.json):

| Поле | Значение в проекте |
|---|---|
| `kernel` | `platform/kernel/src` |
| `domain` | `platform/domain/src/{m}` |
| `backend` | `backend/{m}/src` (до 0.8.0 — `app`; старый ключ — ошибка, D-106 пакета) |
| `assembly` | `runners/assembly/src` — сборка (D-OS-4) |
| `domainImport` | `@u7-scl/domain/{m}` |
| `package` | `@u7-scl/be-{m}` — имя прикладного пакета; `gen module` объявляет его в `runners/assembly/package.json` |
| `appDef` | `platform/domain/src/open-school.app.ts` — генератор вставляет новый модуль в `modules` |

**Имя приложения — `open-school`** (`AppDef`, корневой сегмент `id` графа): так будет называться платформа. Репозиторий, корневой пакет (`u7-school`) и scope (`@u7-scl`) переименуют позже — до тех пор имя приложения расходится с именем пакета (правило пакета: имя приложения — имя пакета без scope). «U7 School» — физическая школа, объект в данных, а не приложение.

Из неё же `arch:check` берёт каталоги слоёв (`OpenSchoolArch` в `scripts/domain-arch.ts`: `layout` — `GenLayout.dirs()`), поэтому генератор и проверка не расходятся. Сквозную приёмку делает `scripts/gen-e2e.e2e.ts` (`bun run gen:e2e`, шаг `check`): срез `genprobe` во временной копии проекта со ссылками `node_modules` → biome, tsc, тесты, `ArchChecker`; рабочее дерево не меняется.

## Фронт

Фронт — три дерева (D-OS-7): описание `platform/ui` (`@u7-scl/ui`: Def набора, UI-модулей, сторис и экранов), код модуля `frontend/<m>/logic` (`@u7-scl/fe-<m>`: реестр, код экранов, тип и тестовые данные сборки), канал модуля `frontend/<m>/<канал>` (`@u7-scl/fe-<m>-<канал>`, сейчас `chat`: реестр представлений и представления). Генератор UI-видов не знает: файлы пишутся по образцу учебного набора `dmg-ui`. Виды, суффиксы, раскладка — `node_modules/dmg-ui/docs/reference/naming.md` §1–§5 (проверка `NM-01`); здесь — только привязка к монорепо.

- `package.json` и `tsconfig.json` нового пакета фронта — как у `frontend/school/*` (`extends: ../../../tsconfig.json`); `exports` — только `"."` (`src/index.ts`); запись `workspaces` (`frontend/*/*`) уже есть — добавить зависимость раннера и `bun install`.
- Папка сторис — в каждом из трёх деревьев; тип данных сборки — `*.types.ts`, данные для тестов — `*.test-kit.ts`.
- Реестр кода модуля, которому нужны данные сборки (сведения школы), — класс с фабрикой `<M>Codes.of(facts)` (`school-codes.ts` → `SchoolCodes`), сборка оболочки — так же (`OpenSchoolBotCodes.of(facts)`); в `naming.md` `dmg-ui` §1 это функция `<m>Codes`. Имя файла то же, `NM-01` его принимает; отступление — ООП проекта (класс с API вместо функции-помощника). Реестр без данных сборки и реестр представлений — значения по пакету (`schoolChatViews`).
- Оболочка канала — в раннере: `runners/<r>/src/ui/` (приложение UI, точки входа, сборки `AppCodeLoaders`/`AppChatViews`, вход графа).
- **Новый канал модуля** (`frontend/<m>/<канал>`, например `web`) — кроме пакета: канал в `OPEN_SCHOOL_CHANNELS` (`runners/<r>/src/ui/open-school-bot.const.ts`), override D-OS-7 на `frontend/*/<канал>/src/**` и его тесты в `biome.json`, зона в `LAYOUT.channels` (`scripts/ui-file-names.test.ts`). Без override npm-импорты канала молча не проверяются; карта линтера (`frontend/*/*/src`) и `UiCodeScanner` новый канал видят сами. `frontend/app`, `frontend/<канал>-kit` — места слоёв объявлены в `OpenSchoolArch`, а карта линтера, сканер (раскладка долга `DEBT_LAYOUT` в `scripts/arch-check.ts` — `frontend/*/*/src`), `workspaces` (`frontend/*/*`) и NM-01 их не знают: первый такой пакет добавляет себя во все пять мест.

## Новый прикладной пакет

`bun run gen module <m> --write`, затем `bun install`. При `gen.package` (`dmg-core.json`) генератор сам пишет пакет `backend/<m>/`: `package.json` (`@u7-scl/be-<m>`, `exports` `"."` — `src/index.ts`, зависимости `dmg-core`, `valibot`, `@u7-scl/domain`), `tsconfig.json` (`include: ["src"]`) и `@u7-scl/be-<m>` в `runners/assembly/package.json` (`naming.md` пакета `dmg-core`, «Пакеты в `monorepo`»). Руками:

- в `package.json` — `scripts` как у соседних пакетов (`lint`, `tslint`, `format`, `check` — их ждёт `scripts/agent-gate.ts`); зависимости — ровно то, что пакет импортирует (ARC-14, D-OS-4): `valibot` — только при схемах; другие `be-*` не объявляются (ARC-06);
- `src/index.ts`: `export { create<M>Module, type <M>Deps } from './<m>.module';`
- фабрику модуля в `U7App` (`runners/assembly/src/u7-app.ts`) — маркеров генератора в файле нет.

 Маски ARC-06/07 в `biome.json` больше не пополняются: объявление держит ARC-14, границы — `LayerChecker`.

Вход модуля домена для других — `contract.ts` (D-45): генератор создаёт заготовку `contract.ts`, дальше он пишется по образцу `platform/domain/src/wish/contract.ts`. Второй вход — `testing.ts` (D-70): фикстуры владельца для тестов зависимых (`@u7-scl/domain/<m>/testing`), импортирует только тестовый код; образец — `platform/domain/src/user/testing.ts`.

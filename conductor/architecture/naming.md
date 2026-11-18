# Генератор в проекте

**Назначение:** как генератор пакета работает в u7-school. Сокращения, структура, имена и сам генератор — документация платформы [naming.md](../../node_modules/dmg-core/docs/reference/naming.md) (генератор — §5).

---

## Команда и раскладка

`bun run gen …` проекта — это `dmg-core gen …` из документации пакета. Раскладка — секция `gen` в [`dmg-core.json`](../../dmg-core.json):

| Поле | Значение в проекте |
|---|---|
| `domain` | `domain/src/{m}` |
| `app` | `modules/{m}/src` |
| `domainImport` | `@u7-scl/domain/{m}` |
| `appDef` | `domain/src/open-school.app.ts` — генератор вставляет новый модуль в `modules` |

**Имя приложения — `open-school`** (`AppDef`, корневой сегмент `id` графа): так будет называться платформа. Репозиторий, корневой пакет (`u7-school`) и scope (`@u7-scl`) переименуют позже — до тех пор имя приложения расходится с именем пакета (правило пакета: имя приложения — имя пакета без scope). «U7 School» — физическая школа, объект в данных, а не приложение.

Она совпадает с `layout` приложения домена `DomainArch` (`scripts/domain-arch.ts`): конфиг проверок собран из входа графа (`{ ...OpenSchoolGraph, layout, … }`). Меняешь одно — меняй и другое; расхождение ловит приёмка `scripts/gen-e2e.e2e.ts` (`bun run gen:e2e`, шаг `check`; срез `genprobe` в настоящих каталогах → biome, tsc, тесты, `ArchChecker`).

## Пакет набора UI

Набор UI приложения — пакет `ui/<приложение>` (сейчас `ui/open-school`, имя `@u7-scl/ui`; при втором наборе — `@u7-scl/ui-<приложение>`), D-OS-1. Генератор UI-видов не знает: файлы пишутся по образцу учебного набора `dmg-ui` и эталону `ui/open-school`.

- `package.json`, `tsconfig.json`, скрипты — как у `modules/*`; `exports` — только `"."` (`src/index.ts`: Def набора, модулей, сторис, экранов, реестр кода, типы данных сборки; код экранов не отдаётся).
- `src/<набор>-ui.set.ts` — `UiSetDef`; `src/<набор>-codes.ts` — реестр кода; `src/<модуль>/` — `<модуль>.ui-module.ts`, `*.story.ts`, `*.screen.ts`, `*.code.ts`, `*.code.test.ts`, тип данных сборки `*.types.ts`, данные для тестов `*.test-kit.ts`.
- Канал — в раннере: `runners/<r>/src/ui/<канал>/` — `<приложение>.app.ts`, `<приложение>.const.ts` (точки входа), `<приложение>.views.ts`, `<модуль>/*.view.ts`, снимки примеров `*.preview.test.ts`.
- Новый пакет набора — запись в `workspaces` уже есть (`ui/*`); добавить зависимость раннера и `bun install`.

## Новый прикладной пакет

Генератор пишет только исходники. Для нового модуля пакет `modules/<m>/` заводится руками до `gen module`:

- `package.json`: `name` — `@u7-scl/<m>`, `private: true`, `type: module`, `module`/`exports` — `src/index.ts`, `scripts` как у соседних пакетов (`test`, `lint`, `tslint`, `format`, `check`), зависимости `@u7-scl/domain` и `dmg-core` — `workspace:*`;
- `tsconfig.json`: `{ "extends": "../../tsconfig.json", "compilerOptions": {} }`;
- `src/index.ts`: `export { create<M>Module, type <M>Deps } from './<m>.module';`.

Затем `bun install` и `bun run gen module <m> --write`.

Вход модуля домена для других — `contract.ts` (D-45): генератор создаёт заготовку `contract.ts`, дальше он пишется по образцу `domain/src/wish/contract.ts`. Второй вход — `testing.ts` (D-70): фикстуры владельца для тестов зависимых (`@u7-scl/domain/<m>/testing`), импортирует только тестовый код; образец — `domain/src/user/testing.ts`.

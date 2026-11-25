# Правила в проекте

**Назначение:** как каталог правил платформы применяется в u7-school. Сам каталог с ID (ARC, DOM, MAN, ERR, API, CODE, TST) — в пакете: [rules.md](../../node_modules/dmg-core/docs/reference/rules.md). Своих ID у проекта нет; правило меняется через решение D-NN ([decisions.md](./decisions.md) проекта или пакета).

---

## Где проверяется

- **lint** — `biome.json` корня (`overrides`; у пакета — свой `biome.json` в его репо), плагины — `node_modules/dmg-core/biome-plugins/*.grit` (правила DMG принадлежат пакету; корень подключает их из установленного пакета); тест правил проекта — `scripts/lint-rules.test.ts` на фикстурах `lint-fixtures/`, правил на коде пакета — `scripts/lint-rules.test.ts` на `lint-fixtures/` в репо пакета.
- **test** — `bun run arch:check` (`scripts/arch-check.ts`, конфиг проверок из входа графа, `scripts/domain-arch.ts`) и контрактные тесты; всё входит в `bun run check`.
- **review** — роль `dmg-reviewer` (`node_modules/dmg-core/agents/roles/dmg-reviewer.md` + общий блок проекта).

## Что блокирует, что нет

Блокируют проверки всего кода проекта: домен, модули, корень сборки, раннеры, пакеты набора UI и канал на `dmg-ui` (CODE-02 — lint и на них); код пакета проверяется в его репо. Lint ARC-06 — ранний `warn`, `arch:check` по ARC-06/07/08 — `error`. В UI (stories, рендереры) DOM-01 проверяется review: stories и экраны принимают решения только через доменный API, поля state/`view()` — только для рендеринга (D-72, DOM-18 — review).

## Привязка правил к пакетам проекта

| ID | В проекте |
|---|---|
| ARC-01 | платформа — `dmg-core` и `@u7-scl/core` (только `ui` и `shared`, кандидат на удаление при `dmg-ui`) |
| ARC-02 | домен — `@u7-scl/domain` (`platform/domain`), под ним `@u7-scl/kernel` (`platform/kernel`: `TimeZoneVo`, `LocalZone`; видит только корень `dmg-core` и `valibot` — lint, D-OS-3); импорт `@u7-scl/core` — только в Месте открытой записи долга ([code.md](../debt/code.md), поля Место/Признак/Корень), без маркера в коде |
| ARC-04 | контракт модуля — `@u7-scl/domain/<m>/contract` (публичны только `contract` и `testing`); пакету набора UI `ui/*` — тоже, плюс корень `@u7-scl/domain` (`AppDef`); в `scripts/` полный вход модуля — только в Месте записи долга (`DebtChecker`, ARC-12) |
| ARC-06 | прикладной пакет модуля — `backend/<m>` (`@u7-scl/be-<m>`); чужие пакеты — lint `warn` по модулю; корень сборки и раннеры — `arch:check` для всех пакетов (`checkModuleImports`, D-53) |
| ARC-07 | приложение (корень сборки) — `@u7-scl/assembly` (`runners/assembly/src`, `DomainArch.root`; ARC-08 к нему не применяется, D-OS-4): домен — только `contract`, прикладной пакет модуля — только вход `@u7-scl/be-<m>` (`index`). Lint дублирует для раннего сигнала: маска прикладных пакетов в `biome.json` пополняется с новым модулем |
| ARC-08 | входные адаптеры — `runners/*` (`src`) без сборки `runners/assembly` и пакеты набора UI `ui/*` (`src`); оба — в `DomainArch.runners`; вызов операций — через приложение; тесты вне `src` не проверяются |
| ARC-09 | окружение читает только `runners/*/src/main.ts` (lint на `platform/*/src` — в том числе домен и `kernel`, `backend/*/src`, `runners/*/src`, `ui/*/src`); `authoring/*` и `scripts/` — отдельные утилиты, вне правила; данные школы — через резолвер (`resolve.school`) или, в коде на `dmg-ui`, данными при сборке кода экранов |
| D-OS-1 | пакет набора UI `ui/*` импортирует только `dmg-ui` (корень; тестовые входы — в тестах), `dmg-core`, `valibot`, домен (корень, `contract`, `testing`), `@u7-scl/kernel` и свои файлы; канал на `dmg-ui` (`runners/*/src/ui/`) не импортирует `@u7-scl/core`, прежний UI раннера (`@u7-scl/bot`) и файлы раннера вне `src/ui/` (тесту канала — `*.test.ts`, `*.test-kit.ts` — открыты ещё файлы `runners/<r>/tests/` своего раннера); оба — без `MdText`, `init(resolve)`, полей с `!` и `AsyncLocalStorage` — lint (белый список пакета) и `arch:check` (`UiCodeScanner`) |
| ARC-10 | код приложения — `@u7-scl/*` (отсекает белый список импортов в `biome.json` пакета) |
| TST-06 | `bun run check` и `bun run arch:check` |

Тестирование бота — [ui/bot-test.md](./ui/bot-test.md).

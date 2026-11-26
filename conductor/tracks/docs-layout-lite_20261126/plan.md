# План: `docs-layout-lite` — документация процесса и определения в порядок

Spec — [spec.md](./spec.md). Трек только документации: `dmg-tech-lead` не нужен, TDD-шаги заменены проверками `docs --check`, `check` и `grep`. Процесс — [workflow.md](../../workflow.md).

## Порядок

1. Процесс: правило бюджета, скил `conductor-docs`, `workflow.md`.
2. Определение, roadmap, `lesson-design.md`, исключения и отложенное; финал.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 | **Стандарт** — ядро процесса, его читает каждая сессия; разрез требует суждения | оркестратор Opus | — (`docs --check`, `grep` секций) | Opus (`workflow.md`, скил) | оркестратор Opus + свежий читатель Sonnet |
| Ф2 | **По образцу** — сверка по коду и чистка по признаку «сделано / открыто»; разрез `lesson-design` по готовым границам | оркестратор Opus | — (`docs --check`, `check`) | определение и roadmap — `general-purpose` Sonnet; `lesson-design` и ссылки — flash `low` (`scripts/pi-role.ts`); исключения и отложенное — оркестратор | оркестратор Opus + свежий читатель Sonnet |

---

## Фаза 1: Процесс — бюджет, скил `conductor-docs`, `workflow.md` [checkpoint: c84094e]

Закрывает: ФР-1, ФР-2, ФР-3; критерии 1 (частично), 3.

- [x] Task: Базовая линия `3b5cc6b`
    - [x] `bun run check`, `CI=true bun test`, `bunx dmg-core docs --check` — числа в `summary.md` («Базовая линия»)
    - [x] Замер «до»: `wc -m` — `conductor/index.md`, `product.md`, `product-guidelines.md`, `tech-stack.md`, `workflow.md`, `.pi/skills/conductor-docs/SKILL.md`, `guides/lesson-design.md`, `roadmap.md` — в `summary.md`
- [x] Task: Правило бюджета и скил `conductor-docs` (ФР-1, ФР-3) `21fbcbb`
    - [x] Разбор скила: что проектное (архив, перенос, удаление), что пересказ `docs-format.md` пакета
    - [x] Скил — маршрут + проектные правила; бюджет — рекомендация, превышение — `docs.exempt` с причиной «удобство агента: …»
    - [x] Исключение скила снять (≤ 60) или переписать причину по ФР-1 — снято, 40 строк
- [x] Task: `workflow.md` (ФР-2) `148f2c1`
    - [x] Разбор секций: ядро цикла / справочное / устаревшее / повтор `AGENTS.md` и глобальной инструкции; `grep` ссылок на `workflow.md` и его якоря по репо (вне `conductor/archive/`) — якорей нет
    - [x] Новая структура по удобству агента; названия секций для скилов сохранены; «Хвосты приёмки» — с заголовком
    - [x] Справочное — листами: `workflow-commands.md`, `workflow-release.md`, строки в `conductor/index.md`
    - [x] `docs.exempt`: исключение снято (87 строк)
- [x] Task: Проверка Ф1 `f8f9025`
    - [x] `bunx dmg-core docs --check` зелёный; `grep` трёх названий секций по `workflow.md`; ссылки плана `courses` не битые
    - [x] Свежий читатель Sonnet: «как закрыть фазу», «как закоммитить» — путь и ответ в отчёте (`summary.md`)
- [x] Task: Conductor - User Manual Verification 'Фаза 1' (Protocol in workflow.md)

---

## Фаза 2: Определение, roadmap, `lesson-design`, исключения; финал [checkpoint: 5c24463]

Закрывает: ФР-4…ФР-8; критерии 1–7.

- [x] Task: Определение сверено с кодом (ФР-5; `general-purpose` Sonnet → приёмка Opus) `effd1d2`
    - [x] `product.md`: роли, модули, каналы — по `AppDef`, `platform/domain`, раннерам; имя Open School; неиспользуемое (REST Elysia, CLI) — удалить
    - [x] `tech-stack.md`: только то, что есть в `package.json` и коде
    - [x] `product-guidelines.md`: сверка с кодом и `docs/ux.md`, повторы — ссылкой
- [x] Task: Roadmap — только будущее (ФР-6; `general-purpose` Sonnet → приёмка Opus) `4339461`
    - [x] `roadmap.md`: убрать «Выполнено» и ✅-пункты, таблицу `dmg-core` по этапам — только несделанное
    - [x] `dmg-ui-design.md`, `dmg-ui-entry.md`: открытое — в заготовки треков или `roadmap/discussion.md`; файл без остатка удалить
    - [x] Ссылки на удалённое и срезанное — поправить (`grep` вне `conductor/archive/`)
- [x] Task: `lesson-design.md` (ФР-4) `3cff9d9`
    - [x] Границы разреза и имена листов — оркестратор; дубль заголовка снять
    - [x] Разрез и ссылки (`AGENTS.md`, `conductor/index.md`, скилы) — flash `low` (`scripts/pi-role.ts`); приёмка — оркестратор
- [x] Task: Исключения и отложенное (ФР-7, ФР-8; оркестратор) `3def18c`
    - [x] `docs.exempt`: нет причины «трек `docs-layout`»; `conductor/architecture/ui/` — D-OS-5
    - [x] `roadmap/docs-layout.md` — статус «перенос — с треком п. 17», сделанное этим треком убрать
    - [x] `queue.md` — перенос в п. 17; `tracks.md` — кандидат `[?]` на перенос
- [x] Task: Финал `eb0e4c2`
    - [x] Гейт: `bun run check`, `CI=true bun test`, `bunx dmg-core docs --check` — сравнение с базовой линией в `summary.md`
    - [x] Замер «после» — тот же список файлов (с новыми листами), сравнение в `summary.md`
    - [x] Свежий читатель Sonnet: «как закрыть фазу», «как закоммитить», «какой стек», «что дальше по roadmap»
    - [x] `summary.md` по Автопилоту п. 8; хвосты — по шагу «Хвосты приёмки» `workflow.md`
- [x] Task: Conductor - User Manual Verification 'Фаза 2' (Protocol in workflow.md)

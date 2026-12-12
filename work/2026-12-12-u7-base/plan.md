# План: «Перевод u7 на основу процесса из `dmg-core` + подъём на `v0.20.0`»

Spec — [spec.md](./spec.md). Ветка `work/u7-base` от `main` (`b8eb22f5f`), копия `~/dev/kalki/u7-school-base`.

## 0. Саммари

Три фазы, после каждой `check` зелёный:

1. **Подъём `dmg-core` на `0.20.0`** — версия во всех `package.json`, маршрут в `AGENTS.md` по D-129, ссылки на снятые пути пакета (`skills/dmg-architecture`, `docs/process.md`).
2. **Оглавление и процесс** — `docs/product/index.md`; менеджер, общий блок, процессы, контур платформы u7 → дополнения или удаление; вход из `llms.txt` и `AGENTS.md`.
3. **Специалисты** — одиннадцать листов → дополнения (facilitator удаляется); ux, ui, tester — как есть.

Затем приёмка: ревью работы целиком и свежий читатель. Фасилитация и архив — один раз на карту `legacy-process`.

## 1. Базовая линия

До работы (`main` `b8eb22f5f` + свежая копия по `docs/ops/commands.md` «Свежая копия»: `bun install`, `bun run graph`, `bun run seed:fixtures`): `check` на `0.19.1` не гонялся отдельно — у трека У зелёный, 5527 тестов. Проба `0.20.0` до заведения работы: 5553 теста зелёные, красное — только DOC-04 `roadmap/feature-modeling.md:3` (ссылка на снятый `docs/process.md` пакета).

## 2. Устройство

- **Форма** — `node_modules/dmg-core/docs/product/extending.md`: дополнение по тому же пути, `**Основа:**` относительной ссылкой в `node_modules/`, разделы «Знания проекта», «Дополнительно к `[«раздел»](…#якорь)`», «Вместо … — причина». Front-matter у дополнения нет.
- **Оглавление контура** `docs/product/index.md`: `**Основа:**` — оглавление `dmg-core` (у `dmg-ui 0.27.1` контура нет); строки — каждое дополнение и оглавление специалистов; листы-знания (`product.md`, `product-guidelines.md`, `about/personas/`) — не здесь, их зовут «Знания проекта» дополнений (`extending.md`: лист своего раздела проекта в оглавление контура не входит); специалисты — во вложенном `people/index.md` (дополнение оглавления специалистов: «Основа» + ux, ui, tester + дополнения специалистов + `common.md`). Один лист — в одном оглавлении.
- **Что куда** — таблица `u7-split.md` (репо `dmg-core`, `work/2026-12-12-process-new-format/`); при сомнении — сверка текста листа u7 с основой построчно: правило, которого нет в основе и которое школьное, — в дополнение; общее, которого нет в основе, — «Дополнительно к» с пометкой «до заявки» и строкой в журнал для заявки платформе.
- **Удаляются** (основа покрывает целиком): `processes/feature.md`, `refactoring.md`, `bugfix.md`, `processes/shared/design.md`, `facilitation.md`, `people/facilitator.md`, `platform/**`. Ссылки на них — на путь основы в `node_modules/dmg-core/docs/product/…` или на оглавление.
- **Ссылки в коде и скриптах** (`scripts/*.ts`, `agent-gate` и пр.) на удаляемые листы — переводятся в той же фазе, что удаление.
- **`docs.exempt`** для `docs/product/people/index.md` снимается: лист становится оглавлением.

## 3. Фазы

| Фаза | Что | Гейт | Ревью |
|---|---|---|---|
| Ф1 Подъём | `#v0.20.0` во всех `package.json`, `bun.lock`; `AGENTS.md`: маршрут — `node_modules/dmg-core/llms.txt` и менеджер основы, навык слоя `dmg-core` — `node_modules/dmg-core/docs/guides/index.md`; то же в `developer.md`, `tech-lead.md`; `roadmap/feature-modeling.md` — ссылка на основу; `docs/ops/commands.md` — оговорка про `sync` по факту `0.20.0`; `docs/tech-stack.md` — строка версии | `bun run check` | reviewer (Opus) |
| Ф2 Оглавление и процесс | `docs/product/index.md`; `manager.md`, `people/index.md` + `people/common.md`, `processes/development.md`, `shared/modeling.md`, `implementation.md`, `acceptance.md` → дополнения; удаление процессов и `platform/` по § 2; `llms.txt`, `AGENTS.md` («Вход», таблица «Куда идти») — на контур; `docs.exempt` | `bun run scripts/agent-gate.ts` | reviewer (Opus) |
| Ф3 Специалисты | architect, data-keeper, developer, documentalist, domain-modeler, product, reviewer, security-auditor, tech-lead, test-designer, user → дополнения; facilitator — удаление; ссылки | `bun run scripts/agent-gate.ts` | reviewer (Opus) |
| Приёмка | ревью работы целиком (знание не потеряно — spec § 1 п. 3); свежий читатель по критерию 4 | `bun run check` | reviewer (Opus), свежий читатель (Fable или Opus) |

Ритм: Ф1 — менеджер в шляпе developer (механика); Ф2 — менеджер в шляпах documentalist и tech-lead (эталон формы дополнения); Ф3 — задание исполнителю по эталону Ф2. Бриф фазы — `briefs/<n>-<фаза>.md`.

## 4. Подъём `dmg-ui`

Не в плане фаз: по сигналу координатора о выпуске `dmg-ui` — отдельный шаг (версия во всех `package.json`, `check`, «Основа» оглавления контура — на `dmg-ui`, если пакет принесёт контур; ux, ui, tester — по решению трека UI).

## 5. Риски

- Якоря разделов основы в ссылках «Дополнительно к» — DOC-04 проверяет; переименование в пакете поймает `docs:check` при подъёме.
- `scripts/agent-gate.ts`, `doc-links.ts` и тесты могут держать пути удаляемых листов — `grep` до удаления.
- Пересечение с DISC-OS-38 по файлам: на `b8eb22f5f` нет (`docs/product`, `AGENTS.md`, `llms.txt`, `docs/ops`, `package.json`); перед слиянием — сверка координатором.

## 6. Решено без человека

| Вопрос | Выбрано | Как переиграть |
|---|---|---|
| Ритм фаз | Ф2 сам менеджер (эталон), Ф3 — задание | Ф3 самому |
| Общее, которого нет в основе | «Дополнительно к» с пометкой «до заявки» + строка для заявки | «Вместо» с причиной или правка основы до перевода |

**tech-lead:** согласен — фазы рабочие по отдельности, гейт на каждой; пути скриптов — `grep` в брифе.
**architect:** согласен — состояния и данных не трогаем; версия пакета — одна на все `package.json`.

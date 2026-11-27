# План: `dmg-ui-story-entries` — входы сторис в графе

Spec — [spec.md](./spec.md). Черновик — `dmg-tech-lead` по spec и коду, 2026-11-27; расхождения внесены в spec (Р-2 — общий экран, ФР-1 — сборка из Def, ФР-5 — справочника свойств нет).

## Рамка

- **Где работаем.** Ф1 — репо `~/dev/tools/dmg/dmg-ui` (база `v0.10.2`, `69f4efe`); Ф2 — u7-school. В u7-school до Ф2 — только `conductor/`. Порядок правки платформы — [platform-edit.md](../../architecture/platform-edit.md).
- **Гейт фазы** — `bun run check` репо фазы (в `dmg-ui` ещё `bun run smoke`); запускает оркестратор, отчёту исполнителя не верит.
- **TDD** — red → green по шагам. Тесты с рукописными узлами `story` (правила ядра, `ui-ids`, `testing/ui-arch.ts`, `chat-ui`, `tg-bot`, `gen`) пересматриваются, а не глушатся: точный список — в брифе после прогона; удаление или смена утверждения — строкой в `summary.md`.
- **Учебный набор** `packages/example` не меняется без нужды (его читают тесты каналов): недостающие виды входа (вход не в `start`, пустой список) — `mini*`-набором в тесте; правка примера — вариант брифа.
- **Тег и push** `dmg-ui` `v0.11.0` — с подтверждения Нурболата (`herald ask` без таймаута); Ф2 ждёт тега. Push u7-school не нужен (только релизы).
- **Данные.** `data/` не трогается, выкатки нет.
- **Коммиты** — по шагам после зелёного гейта, в репо шага; SHA пакета — в коммите u7-school.
- **Одна фаза — одна сессия**; фазы маленькие — можно обе в одной, если контекст позволяет. Бриф фазы — `slices/phase-<N>.md`.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1. `dmg-ui`: свойство `startsFrom` | Стандарт — расширение схемы графа пакета (API платформы), правило общего экрана | `dmg-tech-lead` — Sonnet, приёмка — Opus | Sonnet, medium | класс входов и схема — Opus, medium; пересмотр тестов с рукописными узлами `story` по списку брифа и версия — **DeepSeek flash** | Opus, medium |
| 2. u7-school: подъём и документы | По образцу — подъём версии и документы, один круг | оркестратор | — | подъём версий, `bun install`, `sync` — **DeepSeek flash**; очередь и реестр — оркестратор | без ревью, если меняются только `package.json` и документы |

- **DeepSeek** (указание Нурболата, 2026-11-27: «deepseek где можно») — по [deepseek.md](../../architecture/deepseek.md): только механика по готовому списку или тестам, запуск — `scripts/pi-role.ts` в фоне, перед запуском — `free -h` (≥ 3 ГиБ); отчёту не верить — гейт и `git diff --numstat`. Роль для pi в репо `dmg-ui` — проверить, что `pi-role.ts` её находит (`<cwd>/.pi/agents/`); не находит — запуск из u7-school с путями в промпте. Документы пакета (`documentarian`) — Sonnet: решение и формулировки не механика.
- Sonnet дважды красный на гейте по одной причине — шаг уходит на Opus. Отступления — строкой в `summary.md`.

## Порядок

1. Ф1 — `dmg-ui`: класс входов сторис → схема и узел → документы, `D-UI-N`, версия `0.11.0`.
2. Тег `v0.11.0` и push — с подтверждения Нурболата.
3. Ф2 — u7-school на `v0.11.0`, сверка входов `courses`, очередь и реестр.

---

## Фаза 1: `dmg-ui` — свойство `startsFrom` [checkpoint: ec7f3cb]

- [x] Task: Базовая линия (2026-11-27)
    - [x] `bun run check` и `bun run smoke` в `dmg-ui` на `HEAD`; `bun run check` в u7-school; числа `bun test` (pass, fail, файлы) двух репо — в этот план
    - `dmg-ui` `69f4efe` (`v0.10.2`): `check` зелёный — 5728 pass, 0 fail, 295 файлов; `docs --check` — 45 документов без нарушений; `smoke git+file://…/dmg-ui#v0.10.2` — ok (13 входов, `tsc`)
    - u7-school `ae549f9`: `check` зелёный — 3738 pass, 0 fail, 369 файлов (+ 5 pass в 1 файле отдельного прогона)
    - `scripts/pi-role.ts` берёт роль из `.pi/agents/` u7-school (`import.meta.dir/..`), не из `--cwd`: запуск с `--cwd ~/dev/tools/dmg/dmg-ui` роль находит
- [x] Task: Бриф (`dmg-tech-lead`) — `slices/phase-1.md`
    - [x] Границы: `packages/core/src/graph/{ui-nodes,ui-props,ui-props.types,ui-graph-reader*}`, новый класс входов сторис (`DomainIds` для `id` события), версии поставщиков
    - [x] Правило общего экрана (Р-2), порядок записей (Р-5), список ломающихся тестов по прогону, вариант правки `example`
    - Принят без переписывания; ломается один тест (`ui-graph-provider.test.ts:257-279`), рукописных узлов `story` нет — пересмотр делает автор, DeepSeek — только версия
- [x] Task: Red-тесты (`dmg-test-designer`) — коммит вместе с реализацией (`dmg-ui` `9e15bd7`)
    - [x] Схема: узел `story` без `startsFrom` и запись с лишним ключом — отказ
    - [x] Виды входа: `entry` (с `name`), `notification` (с `event`), `action`, `redirect`; вход не в `start`; переходы внутри сторис, исход в свой экран и общий экран — не вход; пусто `[]`; порядок детерминирован
    - [x] `UiGraphReader.stories()` отдаёт `startsFrom` разобранным
    - [x] Запуск: красные по существу — `bun test packages/core/src/graph`: 288 pass, 4 fail (нет модуля `ui-story-entries`, нет ключа `startsFrom`)
- [x] Task: Реализация (автор, Opus) — класс входов, `UI_PROPS.story`, `UiStoryProps`, `UiNodes.storyNode` (`dmg-ui` `9e15bd7`)
- [x] Task: Пересмотр тестов с рукописными узлами `story` (DeepSeek flash, по списку брифа) — до зелёного `check` и `smoke` (`dmg-ui` `9e15bd7`)
    - Рукописных узлов нет; единственный тест (`ui-graph-provider.test.ts`, props `planTasks`) пересмотрел автор (Opus) в шаге реализации — DeepSeek не понадобился; `check` 5752 pass; `smoke` — в шаге версии
- [x] Task: Ревью (`dmg-reviewer`) — 0 error; замечания закрыты (`dmg-ui` `9e15bd7`; 2 warning + 3 info исправлены, см. бриф)
- [x] Task: Документы (`documentarian`) (`dmg-ui` `6bae3d3`)
    - [x] `D-UI-N` в `docs/decisions.md` (Р-1…Р-8, «Что сломано», «Переиграть»); уточнение строки узлов графа; описание вида узла `story` в `ui-kinds.ts`
    - [x] Гайды, где «откуда вход» собирается обходом (`docs:impact`); `llms.txt` — если меняется оглавление
    - [x] DISC-UI-9 снят из `discussion.md` (DISC-UI-10 не трогать)
    - Текст решения и записи «Что сломано» — оркестратор (Opus): у `documentarian` только чтение; его аудит — без `error`, гайды, справочники и `llms.txt` без правок
- [x] Task: Версия `0.11.0` (DeepSeek flash: `package.json`, `UI_VERSION` и версии поставщиков по образцу прошлых выпусков); `check` и `smoke` зелёные; коммит (`dmg-ui` `fff20ab`)
    - DeepSeek flash (`migrator`, pi `--cwd` = `dmg-ui`): 6 файлов, $0.009, 6 ходов, один круг; `check` 5752 pass / 298 файлов; `smoke git+file://…#main` — ok (установлен `0.11.0`); сверка версии по тегу — после тега
- [x] Task: Тег и push — `herald ask` без таймаута: тег `v0.11.0`, push `main` и тега (вопрос `q_uqwzyh4kze`, ответ A)
    - Тег `v0.11.0` (аннотированный) на `fff20ab`; push `main` (`69f4efe..fff20ab`), тега и `refs/notes/commits`; `smoke git+ssh://…#v0.11.0` — ok, версия сверена
- [x] Task: Conductor - User Manual Verification 'Фаза 1: `dmg-ui` — свойство `startsFrom`' (Protocol in workflow.md) (ec7f3cb, Автопилот)

**Критерии приёмки:**
- `bun run check` (с `docs:check`) и `bun run smoke` в `dmg-ui` зелёные; число тестов = база + тесты `startsFrom`, прочий рост объяснён;
- у каждого узла `story` графа есть `startsFrom`; тесты покрывают четыре вида входа, вход не в `start`, внутренние переходы, общий экран, пустой список;
- узел `story` без `startsFrom` отвергается схемой; `UiGraphReader.stories()` отдаёт его;
- версия `0.11.0`, `D-UI-N` записан, `grep DISC-UI-9 discussion.md` пуст;
- тег `v0.11.0` поставлен с подтверждения Нурболата.

## Фаза 2: u7-school — подъём и документы [checkpoint: 08a32cc]

- [x] Task: Подъём `dmg-ui` (DeepSeek flash) (87c44d1)
    - [x] `#v0.11.0` во всех `package.json`, где объявлен пакет (`git grep -l '"dmg-ui": "git+ssh'`); `bun install`; при изменении поставки — `bun run dmg:sync`, `bun run agents:sync`
    - [x] `bun run check` зелёный; коммит с тегом и SHA пакета
    - DeepSeek flash (`migrator`): 7 `package.json`, `bun.lock`, `dmg:sync` — маркеры версии в 3 файлах (`.agents-core/roles/dmg-ui-{author,ux}.md`, `.pi/skills/dmg-ui/SKILL.md`), `agents:sync` — без изменений; $0.006, 9 ходов, один круг; `check` 3738 pass / 369 файлов — как база
- [x] Task: Сверка графа (без коммита кода — только чтение)
    - [x] `bun run graph`: `startsFrom` сторис `courses` (`answerInvite` — ссылка `wishInvited` с событием и др.) совпадает с манифестами; расхождение — стоп и разбор
    - Совпадает: `answerInvite` — `notification` `wishInvited` → `streamInvite`, событие `open-school/wish/wish/invited`; `browseCourses` — `entry` `courses` приложения `openSchoolBot` → `courseCard`; `wishCourse` — `action` `courseCard/{myWish,want}` и `streamInvite/cancelWish` → `courseWish`; `wishModule` — `action` `streamInvite/cancelWish` → `moduleWish` (у `moduleCard` действия желания нет — как в манифесте); `exploreSchool` — `entry` `start` → `schoolHub`
- [x] Task: Документы
    - [x] `queue.md` — п. 10а вычеркнут со ссылкой на итог; `tracks.md` — кандидат снят; ID `D-UI-N` в `conductor/` — после тега (DOC-07)
    - Кандидата `[?]` в `tracks.md` нет — снят при создании трека; ID в `summary.md` — D-UI-133, D-UI-134; ссылка очереди на `summary.md` — переводится на архив при архивации
- [x] Task: Финальный гейт — `CI=true bun test` в обоих репо против базовой линии, триаж по [workflow.md](../../workflow.md)
    - u7-school `0f72535`: 3738 pass, 0 fail, 369 файлов — как база; `docs --check` — 107 документов без нарушений. `dmg-ui` `fff20ab`: 5752 pass, 0 fail, 298 файлов — как после Ф1. Красных нет — триаж не нужен
- [x] Task: Conductor - User Manual Verification 'Фаза 2: u7-school — подъём и документы' (Protocol in workflow.md) (08a32cc, Автопилот)

**Критерии приёмки:**
- везде `#v0.11.0`; `bun run check` u7-school зелёный;
- в графе у сторис `courses` со входом в манифесте `startsFrom` не пуст и совпадает с манифестом;
- очередь и реестр треков обновлены; финальный гейт — без регрессий.

## Покрытие spec

| Критерий spec | Фаза |
|---|---|
| 1. `startsFrom` и виды входа | Ф1 |
| 2. Схема и `UiGraphReader` | Ф1 |
| 3. `check`, `smoke`, версия, `D-UI-N`, DISC-UI-9 | Ф1 |
| 4. u7-school на `v0.11.0`, граф `courses` | Ф2 |
| 5. Очередь и реестр | Ф2 |

## Риски

- Строгая схема ломает тесты с рукописными узлами `story` в четырёх пакетах — список в брифе, пересмотр, не глушение.
- Общий экран двух сторис (`TaskList` у `planTasks` и `finishTasks`) — правило Р-2 закрепить в `D-UI-N`.
- Уведомления берутся из всего набора (Р-6), а рёбра `links` — из приложений: расхождение сознательное, в `D-UI-N`.

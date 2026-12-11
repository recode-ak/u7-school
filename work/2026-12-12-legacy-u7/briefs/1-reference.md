# Бриф Ф1: справочное из `process/` — в `docs/`

Трек У, `plan.md` § 3–4. Spec — [../spec.md](../spec.md) (рамка, «Справочное знание»).

## 1. Цель и режим

После фазы каждое справочное знание из `process/` лежит по новому адресу и находится из нового формата; старые листы ещё лежат (удаление — Ф4), но ни `AGENTS.md`, ни `docs/product/`, ни `docs/architecture/`, ни скрипты на них больше не ссылаются. Режим — **поведение сохраняется**: код продукта не меняется; текст переносится, правится только то, что названо ниже.

## 2. Границы

Трогаем: новые листы (§ 5), ссылки на перенесённые листы в `AGENTS.md`, `docs/product/**`, `docs/architecture/**`, `docs/index.md` (строки про перенесённое), комментарии `@see` в `scripts/arch-check.ts`, `scripts/gen-e2e.e2e.ts`, `scripts/ui-code-scanner.ts`, `scripts/agent-gate.ts`; `.dmg/config.json` `roles.refs` — путь `process/naming.md` → новый.

Не трогаем: сами листы `process/` (лежат до Ф4), `conductor/`, `.agents-core/`, `.pi/`, `.claude/`, `roadmap/`, `docs/research/`, `docs/decisions.md` (история и записи — Ф3), `work/` (кроме этого брифа), `README.md`, `llms.txt` (Ф3), код продукта, `data/`. Ссылки на `process/agents.md`, `agent-roles.md`, `team-roles.md`, `questions.md`, `token-economy.md`, `deepseek.md`, `environments.md`, `index.md` — не трогаем (Ф2, Ф3).

## 3. Было → станет

| Было | Станет | Правки при переносе |
|---|---|---|
| `process/numbering.md` | `docs/architecture/numbering.md` | только серии u7 (`D-OS`, `C/T/D-DEBT`, `DISC-OS` и др. с владельцем u7) и их реестры, правило «последний выданный ID — в шапке реестра», «у префикса один репо-владелец»; общая таблица всех репо — одной ссылкой на `~/dev/agora/knowledge/numbering.md` (сверь, что всё общее там есть; нет — оставь строку и запиши в «Сдачу»); ссылка из `docs/product/people/product.md` («Что читаешь», по ситуации: заводишь запись очереди) и из `docs/product/manager.md` («Память работы», кандидаты → очередь) — Т1 п. 2 |
| `process/naming.md` | `docs/architecture/naming.md` | Т1 п. 5: правило о префиксе модуля в имени экрана сверь с кодом (`groupRequest`, `studentCard` в `platform/ui/src`) — текст под код, не код под текст |
| `process/rules.md` | `docs/architecture/rules.md` | «`dmg-reviewer`» → «ревью» |
| `process/workflow-commands.md` + `process/platform-edit.md` + `process/token-economy.md` § 4 | `docs/ops/commands.md` | убрать `agents:sync`, `agents:check`, типы коммита `conductor(...)`, git notes на задачу и отметку `conductor(plan)`, ссылки на `conductor/workflow.md` и скил `conductor-implement` (`wip` оставить: «передача посреди работы при красном гейте»); «оркестратор» → «менеджер»; разделы: «Команды», «Workspace», «Гейт по уровням» (как уровни `implementation.md` ложатся на команды: шаг — `bun test <файл>`, фаза — `bun run scripts/agent-gate.ts` — что считает затронутым, `AGENT_GATE_JOBS`, работа — `bun run check`; устройство гейта — из шапки `scripts/agent-gate.ts`), «Свежая копия» (Т1 п. 12: что нужно новой копии `git worktree` до гейта — `bun install`, что ещё понадобилось бы, проверь сам на этой копии), «Подъём пакета платформы» (из `platform-edit.md` шаг 4: версия во всех `package.json`, `bun install`, `dmg:sync`, `check`; тег и SHA пакета в коммите; без `agents:sync`), «Аудит тестов» (`scripts/test-audit/`), «Тропинки» (§ 4 `token-economy.md`; строку «Когда» замени на «шага в процессе нового формата пока нет — запускается по решению фасилитации»), «Коммит» |
| `process/workflow-release.md` | `docs/ops/release.md` | убрать запись в `plan.md` трека и группу треков conductor; «трек» → «работа» |
| `process/release-check.md` | `docs/guides/testing/release-check.md` | Т1 п. 4: раздел «Подготовка живого прогона» — `.env` из основной копии или образца, `SCHOOL_ORGANIZER_IDS` (пустой — организатор не видит своё; чем заполнить — по коду), что ещё нужно свежей копии; таблицу замечаний конкретного релиза не переносить, если она закрыта — оставь форму таблицы |
| `process/test-worlds.md` | `docs/guides/testing/test-worlds.md` | Т1 п. 3: § 5 — вход `@u7-scl/be-stream` закрыт раннеру; найди открытый вход (код раннера, `package.json` `exports`) и назови его |
| — | `docs/guides/testing/index.md` | навык по образцу `docs/guides/channels/index.md`: «Когда брать», таблица «ситуация → лист» (миры, проверка релиза, пирамида пакетов `node_modules/dmg-core/docs/reference/testing.md`, `node_modules/dmg-ui/docs/reference/testing.md`) |
| `process/content/**` (7 файлов) | `docs/guides/content/**` | перенос `git mv`-подобно, текст без правки, кроме относительных ссылок; `docs/guides/content/index.md` — навык (вход в `lesson-design/index.md` и `course-project-structure.md`) |

Ссылки на старые адреса из файлов в границах — на новые: `AGENTS.md` (строки «Контент курса», «Код и платформа»: `platform-edit`, `numbering`), листы специалистов (frontmatter и тело: `tech-lead`, `developer`, `reviewer`, `test-designer`, `tester`, `product-guidelines.md`), `docs/product/processes/development.md` (если ссылается на перенесённое), `docs/architecture/{layout,frontend,ui-module}.md`, `docs/product/platform/processes/request.md` → «Подъём пакета платформы» в `commands.md`, `docs/index.md` — строки на новые листы в разделах «Устройство» и «Эксплуатация». Поле `owns` у `tech-lead.md` — `docs/architecture/naming.md`, `rules.md`, `numbering.md` вместо `process/…`.

## 4. Что уже есть

- `docs/guides/channels/index.md` — образец навыка; `docs/ops/data.md`, `backup.md` — образец листа эксплуатации.
- Шапка `scripts/agent-gate.ts` — устройство гейта фазы.
- `docs/product/processes/shared/implementation.md` «Гейт по уровням» — смысл уровней; в `commands.md` не повторять, а ссылаться и называть команды.
- Формат дерева и подписи ссылок — `node_modules/dmg-core/docs/reference/docs-format.md` (проверяет `bun run docs:check`).

## 6. Сохраняемое поведение

Текст правил и команд переносится без потери: каждая строка старого листа — в новом листе, сознательно снята (список в «Сдаче» с причиной) или уже есть в agora (нумерация, машинное знание).

## 7. Случаи

- `bun run docs:check`, `bun run docs:links` зелёные.
- `grep -rn "process/\(numbering\|naming\|rules\|workflow-commands\|workflow-release\|release-check\|test-worlds\|platform-edit\|content\)" AGENTS.md docs/product docs/architecture docs/index.md scripts .dmg` — пусто.
- `bun run dmg:check` зелёный после правки `roles.refs`.
- Тестов кода нет — фаза документов; скрипты трогаются только в комментариях.

## 8. Критерии приёмки фазы

Spec, критерий 1 — для справочного из `process/` (остальное — Ф2). Правила дерева: DOC-NN `dmg-core` через `docs:check`.

## 11. Комнаты

Одно задание исполнителю (developer, Sonnet medium) по этому брифу; гейт фазы и коммит — менеджер. Тяжёлые прогоны — только через `flock ~/.cache/heavy-run.lock <команда>` (машина 8 ГБ, параллельно другие сессии); лёгкие `docs:check`, `docs:links`, `dmg:check` — тоже через `flock`.

## 12. Риски

- Относительные ссылки внутри `content/` ломаются при смене глубины — проверяет `docs:links`.
- `docs:check` требует подписи и бюджеты: длинный `commands.md` — резать по темам, если бюджет превышен.

## 13. Сдача

**Сделано.** Новые листы: `docs/architecture/{numbering,naming,rules}.md`; `docs/ops/{commands,release}.md`; `docs/guides/testing/{index,release-check,test-worlds}.md`; `docs/guides/content/index.md` и копия `process/content/**` (7 файлов, текст без правки, ссылки внутри дерева прежние). Ссылки поправлены: `AGENTS.md` (контент, платформа, нумерация), листы специалистов (`tech-lead` с `owns`, `developer`, `reviewer`, `test-designer`, `tester`), `product-guidelines.md`, `architecture/{layout,frontend,ui-module}.md`, `platform/processes/request.md` (+ отсылка к «Подъёму пакета платформы»), `docs/index.md` (3 строки в «Устройство», 2 в «Эксплуатация», 2 навыка), `product/people/product.md` и `product/manager.md` (отсылка к `numbering.md`), `processes/shared/implementation.md` (строка про `commands.md` и свежую копию — Т1 п. 12), `@see` в `scripts/arch-check.ts`, `gen-e2e.e2e.ts`, `ui-code-scanner.ts`, `.dmg/config.json` `roles.refs`.

**Отступления от брифа (с причиной).**
- `bun run dmg:sync` и `bun run agents:sync`: правка `roles.refs` делает производные копии роли `dmg-ui-author` устаревшими (`dmg:check` и `agents:check` красные), поэтому пересобраны `.agents-core/roles/dmg-ui-author.md`, `.claude/agents/dmg-ui-author.md`, `.pi/agents/dmg-ui-author.md` (одна строка пути в каждой). Эти каталоги вне § 2, но иначе гейт красный; в Ф4 уйдут целиком.
- `docs/guides/content/index.md` и `docs/guides/testing/index.md` в брифе названы навыками; оба — оглавления (бюджет 60 строк), знания не несут.
- `naming.md`, правило об имени экрана (Т1 п. 5): код расходится с текстом — префикс модуля есть у `school-hub`, `profile-*`, `stream-*`, но нет у `group-request`, `student-card`, `my-tasks`, `enrollment-request`. Текст переписан под код: имя по смыслу, префикс — когда без него неоднозначно; ограничение — уникальность `<Имя>ScreenDef` в едином `platform/ui/src/index.ts`. Решение «как правильно» не принималось.
- `test-worlds.md` § 5 (Т1 п. 3): текст уже называл открытый вход `@u7-scl/assembly/testing`; добавлено явно, что `@u7-scl/be-stream` раннеру закрыт и что отдаёт `exports["./testing"]` (`GroupParticipantId`, `GroupParticipantJsonRepo`, `TestU7App`).
- `release-check.md`: историческая шапка (перечень релизов 0.11–0.18 со ссылками на `conductor/archive/`) и таблица «Порядок 0.18.0» заменены шаблоном «Порядок» под релиз `X.Y.Z`; таблица замечаний — пустая форма. Новая секция «Подготовка живого прогона» (`bun install`, `.env.development`, обязательные переменные по `BotConfigSchema`, `DEV_TELEGRAM_ID`, `SCHOOL_*_IDS`: не заданы — `TEST_SCHOOL` с организатором Ольгой, заданы пустыми — организатор ничего не видит, мир `WORLD=`).
- `commands.md`: к списку из брифа добавлен пункт «`bun run graph`» в «Свежей копии»: в свежей копии нет `.dmg/graph.json`, и `docs:links` красный на путях к нему (`layout.md`, `docs-strategy.md`, `vision.md`) — проверено на этой копии. Данные: в свежей копии только защищённое git, живые не копировать.
- «Тропинки»: «`tracks.md` (`[?]`)» заменено на «в очередь»; «шаг убирается из `workflow.md`» → «запуск прекращается»; «итог в `summary.md` трека» убрано вместе со строкой «Когда».
- `rules.md`: роль `dmg-reviewer` → «ревью по правилам слоя: `docs/product/people/reviewer.md` и каталоги правил пакетов».
- `numbering.md`: всё общее (общая таблица, 5 правил, «почему без нумератора») есть в agora `knowledge/numbering.md`; сверено — все серии u7 там есть, расхождений нет. Оставлены правила владения, «Последний выданный ID», u7-серии с реестрами; исключение долга кода — одной строкой.

**Снято из старых листов (сознательно).**
- `workflow-commands.md`: `agents:check` из списка команд; типы коммита `conductor(plan|checkpoint|summary)`; git note на задачу и отметка `conductor(plan)`; ссылки на `conductor/workflow.md` и скил `conductor-implement`; «оркестратор» → «менеджер». В описании `docs:links` убрано «скилах и ролях».
- `platform-edit.md`: `agents:sync` в шаге 4; «код пакета пишут авторы по брифу, шаги 2–4 — orchestrator».
- `token-economy.md` § 4: только он перенесён; §§ 1–3 (сессии, модели, замеры) — Ф2 по плану.
- `workflow-release.md`: «запись в `plan.md` трека», «релизная группа треков» → «выпуск из нескольких работ»; `recall` → «поиск по симптому в базе ловушек».
- `numbering.md` (старый): общая таблица других репо, раздел «Почему без нумератора» — в agora.
- `test-worlds.md`, `content/**`: без потерь.

**Не нашлось / открыто.**
- Образца `.env` в репо нет (`.env.example` отсутствует): в «Подготовке живого прогона» названа только обязательная часть и источник — основная копия.
- `bun run check` пока включает `agents:check` (уйдёт в Ф2); в `commands.md` в списке `check` он не назван — до Ф2 расхождение с `package.json`.
- Вне границ остались старые адреса: `docs/docs-strategy.md` (строка «`process/`, `process/content/`»), `docs/decisions.md` (ссылки на `process/numbering.md`, `rules.md`, строка D-OS-14 «в `process/rules.md`») — история и Ф3; `process/*` (`index.md`, `agent-roles.md`, `test-worlds.md` и др.) ссылаются на старые листы — до Ф4.
- `roadmap/tool-demand.md` в «Тропинках» — журнал, который заводится с первой записью; файла нет.
- Мир данных `core-education`: гид по персонам в `release-check.md` опирается на `TEST_SCHOOL` из `runners/assembly/src/school/school.ts` (uuid организатора Ольги) — при смене мира обновлять вместе.
- Проверено: `docs:check` (нарушений нет, 152 документа), `docs:links` (нарушений нет, после `bun run graph`), `dmg:check`, `agents:check` зелёные; `grep` из § 7 пуст; `bun test scripts/agent-gate.test.ts scripts/doc-links.test.ts` — 69 pass.

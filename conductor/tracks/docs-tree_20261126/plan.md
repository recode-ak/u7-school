# План: `docs-tree` — дерево документации и знания агентов

Spec — [spec.md](./spec.md). Черновик фаз — `dmg-tech-lead` (2026-11-26), расхождения spec с кодом внесены в spec (Р-14, ФР-2, критерий 8). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md). Следующий трек — [docs-layout](../../roadmap/docs-layout.md), затем продолжение `courses` (Р-1).

## Порядок

1. Базовая линия и замер «до».
2. `dmg-core`: правило формата → `docs --check` → реестры и `docs show` → `roles.refs` → общий блок, дерево, выпуск `v0.10.0`.
3. `dmg-ui`: подъём и дерево → знание из роли в листы, `dmg-ux`, скил, процесс UI, выпуск `v0.8.0`.
4. u7-school: подъём, конфиг, `docs/` и концепции модулей, реестры → горячий путь, процесс, «Сомнение» и «Навигация».
5. Финал: замер «после», свежий читатель, итог, хвосты для `courses` и `docs-layout`.

Без тега `dmg-core` `v0.10.0` фазы `dmg-ui` и u7-school стоят. Релизы `dmg-core` и `dmg-ui` (версия, push, тег) — без запроса (Нурболат, 2026-11-26); u7-school в треке не релизится и не пушится. Листы u7-school (`docs/ux.md`, `course`, `school`) можно писать параллельно Ф7–Ф8, в `docs.entries` они входят после подъёма.

## Модели и усилие

Правило, API пакета, роли — Opus; red-тесты — Sonnet; механика (конвертеры реестров, замена путей) — DeepSeek flash ([deepseek.md](../../architecture/deepseek.md)); ревью — Opus. Код `dmg-core` (Ф3–Ф5) пишет исполнитель без роли (`general-purpose` Opus с брифом, [agent-roles.md](../../architecture/agent-roles.md) §3: «правка пакета — автор без роли»).

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 | **Спайк** — метод замера и перечень закрепляющих тестов снимает только запуск | Opus | — | скрипт замера — Sonnet | Opus |
| Ф2 | **Стандарт** — правило — решение платформы | Opus `high` | — | Opus | Opus + свежий читатель |
| Ф3 | **Стандарт** — API пакета, граница форматов | Opus `high` | Sonnet `high` | Opus | Opus `high` |
| Ф4 | **Стандарт** — формат записи, поиск по поставщикам | Opus `high` | Sonnet `high` | код — Opus; конвертер — flash `low` | Opus |
| Ф5 | **Стандарт** — `sync`, `Delivery`, `Role` | Opus `high` | Sonnet `high` | Opus | Opus `high` + `dmg-security-auditor` Sonnet (конфиг) |
| Ф6 | **Стандарт** — общий блок и разрез знаний — смысловая работа | Opus | — | блок — Opus; разрез и подписи — Sonnet; ссылки — flash | Opus + `documentarian` + свежий читатель |
| Ф7 | **По образцу** — дерево по Ф6 | Opus | Sonnet (переписанные проверки) | разрез гайдов — Sonnet; конвертер — flash | Opus `high` |
| Ф8 | **Стандарт** — новая роль и скил, знание из роли в листы | Opus `high` | — | роль, процесс UI — Opus; скил — Sonnet | Opus `high` + свежий читатель |
| Ф9 | **По образцу** для реестров; концепции — Стандарт | Opus | Sonnet | реестры — flash; `docs/ux.md` — Opus; `course`, `school` — Sonnet | Opus |
| Ф10 | **Стандарт** — горячий путь и процесс | Opus | — | Opus; перенос ссылок — flash | Opus + `documentarian` + свежий читатель |
| Ф11 | **По образцу** | Opus | — | оркестратор; замер — скрипт Ф1 | Opus |

---

## Фаза 1: Базовая линия и замер «до» [checkpoint: d740ee66a]

Закрывает: ФР-8 (до); предпосылка критерия 5.

- [x] Task: Базовая линия трёх репо `8c49edf`
    - [ ] `dmg-core`, `dmg-ui`: `bun run check` (числа тестов); u7-school: `bun run check`, `CI=true bun test`, `arch:check`, `dmg:check`, `graph` — числа в `summary.md` («Базовая линия»)
- [x] Task: Замер «до» (ФР-8) `8c49edf`
    - [ ] Метод один на трек: токены ≈ символы / 3,5, скрипт в scratchpad (без зависимостей)
    - [ ] Пять задач: добавить UC; экран сторис; UX-сценарий постановки; ревью среза UI; новый канал — файлы пути входа (роль, общий блок, `AGENTS.md`, скил, `llms.txt`, оглавления до листа) и объём — таблица в `summary.md` («Замер до»)
- [x] Task: Закрепляющие тесты `8c49edf` — список того, что изменится: `docs-check.test.ts` (`dmg-core`), `docs-links.test.ts`, `guide-tasks.test.ts`, `rule-catalog.test.ts` (`dmg-ui`), `decisions-numbers.test.ts`, `subagent-gate.test.ts` (u7-school), `package-set.test.ts`, `package-source.test.ts` (состав ролей)
- [x] Task: Conductor - User Manual Verification 'Фаза 1' (Protocol in workflow.md)

Критерии приёмки Ф1:
- базовая линия записана числами;
- таблица «до» по пяти задачам и метод — в `summary.md`;
- список закрепляющих тестов — в `summary.md`.

## Фаза 2: `dmg-core` — правило формата документации [checkpoint: 0aba49d54]

Закрывает: ФР-1, формат записи Р-14; решение `D-114`.

- [x] Task: Бриф Ф2 `623c2c5` (`dmg-tech-lead` → приёмка Opus): формат записи реестра и строки таблицы, таблица серий, «Последний выданный ID» у решений или только уникальность, поиск `D-01…D-101`, согласование с D-59 (правило ссылается, не пересказывает)
- [x] Task: Лист правила `docs/reference/docs-format.md` (Opus) — `dmg-core` `e941de8`: виды (вход, оглавление, лист, реестр), бюджеты Р-8, подпись «когда читать», знание только в листе, две части документации проекта (Р-5), секция `docs` (`entries`, `exempt` с причиной, `generated`, числа), роль и скил (Р-9), `roles.refs` и признаки файла-дополнения (Р-2), «где искать» (Р-12), «Сомнение» и «Навигация» (Р-13), формат записи реестра (Р-14)
- [x] Task: `D-114` в `docs/decisions.md` — `dmg-core` `e941de8`
- [x] Task: Ревью Ф2 (`dmg-reviewer` Opus) и свежий читатель — отчёты в брифе
- [x] Task: Conductor - User Manual Verification 'Фаза 2' (Protocol in workflow.md)

Критерии приёмки Ф2:
- лист ≤ 150 строк, не пересказывает D-59;
- свежий читатель по листу отвечает, куда положить знание, подпись и запись реестра;
- `check` `dmg-core` зелёный.

## Фаза 3: `dmg-core` — `dmg-core docs --check` [checkpoint: e728663f6]

Закрывает: ФР-2.

- [x] Task: Бриф Ф3 `7880f40` (Opus `high`): классы команды, вид документа по месту и имени, обход от `docs.entries`, бюджеты, ссылки и якоря, подписи, `exempt`; секция `docs` в `ProjectConfig` (`SECTIONS`); команда в `main.ts` до загрузки пакета (как `oplog`, `graph`); вынос ссылок и якорей из `scripts/docs-check.ts`
    - Из Ф2: `DOC` — в `PACKAGE_RULE_PREFIXES` (`src/arch/violation.ts:32`), текст ARC-13 (`rules.md`) и перечень D-97 — одним коммитом с `RULE_RE`; `exempt` снимает только проверки вида, ссылки проверяются; в «Документы» брифа — `docs-format.md`
- [x] Task: Red-тесты `343d66c` (`dmg-test-designer`, Sonnet `high`) на фикстурах: каждое нарушение (бюджет, битая ссылка, битый якорь, длинная подпись, `exempt` без причины); вход по умолчанию `llms.txt`; проект без секции — как прежде; frontmatter не считается в бюджет, блоки кода считаются, но ссылки и ID в них не проверяются (бриф Ф2, Р-Ф2-12)
- [x] Task: Реализация `3c72624`, `343d66c` (`dmg-core`; `general-purpose` Opus): команда, текст «путь, правило, как исправить», код 1; `scripts/docs-check.ts` — только свои проверки (направления D-59, `GR-NN`, `@see`); дубли тестов — по TST-08, таблица «что защищал → где покрыто»
- [x] Task: Ревью Ф3 (`dmg-reviewer` Opus `high`) — отчёт и повторное ревью в [брифе](./slices/f3-docs-check.md)
- [x] Task: Conductor - User Manual Verification 'Фаза 3' (Protocol in workflow.md)

Критерии приёмки Ф3:
- red-тесты зелёные, не ослаблены;
- `bun src/cli/main.ts docs --check` выдаёт нарушения дерева `dmg-core` списком (в `check` — с Ф6);
- проверка ссылок и якорей — в одном месте.

## Фаза 4: `dmg-core` — реестры по ID: проверка и `docs show` [checkpoint: daf02c6c8]

Закрывает: ФР-2а (код, реестры `dmg-core`); предпосылка критерия 9.

- [x] Task: Бриф Ф4 `f1ee0e4f9` (Opus `high`): граница записи (заголовок до следующего того же уровня, вложенные списки; строка таблицы), таблица серий — строка «Серия» и «Архив» в шапке реестра (бриф Ф2, Р-Ф2-9, Р-Ф2-10), поиск по поставщикам через `ProviderPackage.entry` без исполнения кода, общий архив `D-01…D-101`, ID в `.ts` и блоках кода (замер ложных срабатываний в `dmg-core` и `dmg-ui` до включения)
    - Из Ф2: `GR-NN` — раздел-реестр с `**Серия:**`, объявленность ловит DOC-07 → что остаётся от GR в `scripts/docs-check.ts:166` (TST-08)
- [x] Task: Red-тесты `dmg-core` `3682847` (Sonnet `high`; коммит — с реализацией): `docs show <ID…>` — запись целиком, `--titles`, несколько ID из проекта и поставщика одним вызовом, несуществующий ID — код 1; дубль ID; «Последний выданный ID»; ссылка на несуществующий ID из `.md` и `.ts`
- [x] Task: Реализация `dmg-core` `3682847` (`general-purpose` Opus): чтение реестров, `docs show`, проверки ID в `docs --check`
- [x] Task: Конвертер решений `fd6289e8f`, `dmg-core` `a479204` (flash `low` — pi, $0.09; `convert-decisions.ts` в папке трека — для Ф7, Ф9; бриф Ф4, П-4): `docs/decisions.md` `dmg-core` (84 записи) → `### D-NN. …`; сверка числа и ID до/после; строки «Серия», «Архив» в шапках; D-60 — в группу «Доменный API»; «Карта линтера» `rules.md` — первая колонка «Правило»; `debt.md` — сверить; `discussion.md` — присвоить ID `DISC-<n>`
- [x] Task: Ревью Ф4 (`dmg-reviewer` Opus) — отчёт и правки в [брифе](./slices/f4-docs-registry.md)
- [x] Task: Conductor - User Manual Verification 'Фаза 4' (Protocol in workflow.md)

Критерии приёмки Ф4:
- `docs show D-114` печатает запись; дубль и битый ID — код 1;
- после конвертации число и список ID решений совпадают с исходными;
- `DebtChecker` и тесты каталога правил зелёные.

## Фаза 5: `dmg-core` — `roles.refs` в `sync` [checkpoint: 5058f886f]

Закрывает: ФР-3; код критерия 4.

- [x] Task: Бриф Ф5 `d340156d2` (Opus `high`): форма `roles.refs` (роль → пути от корня проекта), блок «Знания проекта», проверка в `Delivery.inspect`, отказы; оценка профита файла-дополнения (Р-2) — признаки в правило и `D-114`, код — только при найденном случае
- [x] Task: Red-тесты `dmg-core` `b83ca58` (Sonnet `high`; коммит — с реализацией): `neutral`, `claude`, `pi`; роль без ссылок — без блока; битая ссылка — отказ `sync`, `sync --check` код 1; неизвестная роль в `refs` — отказ; проект без `refs` — как прежде; повторный `sync` стабилен
- [x] Task: Реализация `dmg-core` `b83ca58` (`general-purpose` Opus): секция `roles.refs` (`project-config.ts`), `CliSettings`, `Role.render`/`renderEnv`, `Delivery.build`/`inspect`; `Marker` не меняется
- [x] Task: Документы `dmg-core` `b83ca58`: `agents/README.md`, `docs/guides/provider-extension.md` (секция конфига)
- [x] Task: Ревью Ф5 (`dmg-reviewer` Opus `high`; `dmg-security-auditor` Sonnet — пути из конфига) — отчёт и правки в [брифе](./slices/f5-roles-refs.md)
- [x] Task: Conductor - User Manual Verification 'Фаза 5' (Protocol in workflow.md)

Критерии приёмки Ф5:
- red-тесты зелёные; состав ролей в тестах поставки не затронут;
- пути `refs` вне корня проекта — решение аудитора принято или записано.

## Фаза 6: `dmg-core` — общий блок, процесс, дерево, выпуск [checkpoint: 2e1966a8b]

Закрывает: ФР-4, ФР-10 и ФР-11 в части `dmg-core`; критерии 1, 2, 8, 10 для пакета.

- [x] Task: Общий блок `agents/common.md` — `dmg-core` `3925174` (Opus): таблица «где искать» (нейтрально, «почему так → `docs show <ID>`»), пункты отчёта «Сомнение» и «Навигация»; нейтральность `docs/process.md`, ролей, скила (`grep conductor|u7-school` — ноль)
    - Итог: таблица — только в общем блоке, `docs-format.md` § 10 ссылается на него путём (D-59: справочник не ссылается на `agents/`); `process.md` § 4 — формат отчёта по общему блоку; нейтральность — ноль совпадений до правки
- [x] Task: Дерево `dmg-core` — `d482844`, `eeb9914` ([бриф](./slices/f6-tree.md)) (Opus + Sonnet): один список листов раздела; `llms.txt` ≤ 50 строк; подписи без фактов (факты — в листы); `docs/index.md`, `guides/index.md`, скил `dmg-architecture` не повторяют друг друга; `reference/naming.md`, `reference/graph.md` — разрез или `exempt` с причиной; ссылки — flash
    - Из Ф3: `README.md` — в дерево; ссылочная часть контракт-теста `scripts/docs-check.test.ts` (:245) и `checkDocs` в `consumer-check.ts` — снять или свести к `docs --check` (TST-08); оглавления-таблицы (`guides/index.md`, `concepts/index.md`) — списком с подписями (DOC-02); листов о раскладке `src/` пакета и о семантике `verified`/front-matter нет — кандидаты (навигация Ф3); CODE-04 машиной — ссылки на трек/бриф в комментариях кода пакета (кандидат ревью Ф3: в `rules.md` или долг)
    - Из Ф4: `guides/index.md:3`, `guides/_template.md:10` («ID правил проверяет `docs-check.test.ts`») — под `docs --check` вместе со снятием контракта
    - Из Ф4: контракт ID в `scripts/docs-check.test.ts` (`DocIds` по `readDocs`) — снять вместе со ссылочным, когда `docs --check` войдёт в `check` (бриф Ф4, Р-Ф4-19)
    - Из Ф5: листа об устройстве `sync` (`Delivery`, что доставляет пакет, что — сборщик проекта) нет — кандидат дерева (бриф Ф5, навигация)
    - Из Ф2: лист `docs-format.md` вписан и в `llms.txt`, и в `docs/index.md` — оставить одно место (DOC-03); `docs/index.md:75` «вход для человека / для агента» — под D-114 «вход один»; «где искать» — семь строк (§ 10 листа)
- [x] Task: `.dmg/config.json` пакета с секцией `docs`; `docs --check` в `check` — `eeb9914`: `docs:check` в `check`; конфиг не нужен — отличий от умолчаний нет (бриф, Р-Ф6-14)
- [x] Task: Приёмка дерева — `documentarian` и свежий читатель параллельно (+ `dmg-reviewer` Opus) — правки `a264d21`, `9f81501`; отчёты и решения П-1…П-7 — в [брифе](./slices/f6-tree.md)
- [x] Task: `D-114` — итог (бюджеты, что в `exempt`) — `dmg-core` `48145c3`
- [x] Task: Выпуск `v0.10.0`: `check`, `e2e`, `docs:covers --strict`, версия; push и тег — без запроса — `dmg-core` `bcc1716`, тег `v0.10.0` на GitHub; установка из git по тегу проверена (каркас `init` — `check` зелёный, `docs --check`, `docs show` у потребителя)
- [x] Task: Conductor - User Manual Verification 'Фаза 6' (Protocol in workflow.md)

Критерии приёмки Ф6:
- `docs --check` зелёный в `check` пакета; `llms.txt` ≤ 50 строк;
- `grep conductor|u7-school` по процессу, ролям, скилу, общему блоку — ноль;
- тег `v0.10.0` выставлен.

## Фаза 7: `dmg-ui` — подъём, реестры, дерево [checkpoint: 0dbffed49]

Закрывает: ФР-5 (дерево), ФР-2а (реестры `dmg-ui`).

- [x] Task: Подъём `dmg-core` `v0.10.0` (`devDependencies` тегом, `peerDependencies` `^0.10.0`), `bun install` — `dmg-ui` `5dd9d43`; [бриф Ф7](./slices/f7-tree.md)
- [x] Task: `.dmg/config.json` (секция `docs`), `docs --check` в `check` — `dmg-ui` `b18b272`: `docs:check` в `check`; конфиг не нужен — `exempt` нет
- [x] Task: Конвертация `docs/decisions.md` (124 записи) — `dmg-ui` `b18b272` скриптом Ф4 (flash), сверка числа и ID; строки «Серия» в шапках; `RuleCatalog.DECISION_DEF` и `checkDebt` (`checks/rule-catalog.ts`) — под новый формат или снять как дубль `docs --check`; `debt.md` — сверить; `discussion.md` — присвоить ID `DISC-UI-<n>`
    - Из Ф4: PG-08 в «Отвергнуто» (`decisions.md:390`) — переписать без ID (единственный DOC-07 замера); раздел-реестр `frontend-layers.md:62` — «Серия» первой строкой раздела (Р-Ф4-8)
- [x] Task: `dmg-ui` `b18b272` — Оглавления разделов; `llms.txt` ≤ 50 строк (15); разрез гайдов сверх бюджета (`frontend-tasks`, `web-channel`, `channel-package`, `story-screen-notification`, `telegram`, `reference/naming`) — Sonnet, ревью Opus
- [x] Task: `dmg-ui` `b18b272` — Проверки: `docs-links.test.ts` — удалить как дубль `docs --check` (TST-08, «что защищал → где покрыто»); `guide-tasks` — под новые листы; `rule-catalog` — сверить
- [x] Task: Ревью Ф7 (`dmg-reviewer` Opus `high`) и свежий читатель — отчёты и решения П-1…П-7 в [брифе](./slices/f7-tree.md)
- [x] Task: Conductor - User Manual Verification 'Фаза 7' (Protocol in workflow.md)

Критерии приёмки Ф7:
- `docs --check` зелёный в `check` `dmg-ui`; листы ≤ 150 строк или `exempt` с причиной;
- число тестов не выросло без нового поведения.

## Фаза 8: `dmg-ui` — роли, скил, процесс UI, выпуск [checkpoint: 2f13c13f7]

Закрывает: ФР-5 (роль, скил), ФР-6, ФР-10 в части `dmg-ui`; критерий 3.

- [x] Task: `dmg-ui` `a2154f6` ([бриф](./slices/f8-roles.md)) — Знание предмета из `dmg-ui-author` (сторис или экран, «Назад», доступность, подсказка и пр.) — в листы гайдов; роль — вопрос, способ работы, запреты, гейт, отчёт, таблица «вопрос → лист» (Opus)
- [x] Task: `dmg-ui` `a2154f6` — Роль `dmg-ux` (`agents/roles/dmg-ux.md`, Opus): вопрос, что читает (листы модели `dmg-ui`, отсылки проекта), чего не видит (домен, устройство), выход — сценарий на языке манифестов и «было → стало», только чтение
- [x] Task: `dmg-ui` `a2154f6` — Скил `skills/dmg-ui/SKILL.md` (Sonnet по образцу `dmg-architecture`); доставка `sync` скила поставщика
- [x] Task: `dmg-ui` `a2154f6` — Лист процесса UI (Opus): место `dmg-ux` в постановке, срез UI, порядок ролей UI; нейтрально к фреймворку, ссылка на процесс `dmg-core`
    - Из Ф7: листа о ведении документов `dmg-ui` нет — абзац «Что куда писать» README ушёл в роль и `docs/index.md` (сомнение ревью, [бриф Ф7](./slices/f7-tree.md) П-6): по образцу `writing-docs.md` `dmg-core` или ссылкой на него
- [x] Task: `D-UI-125` — `dmg-ui` `a2154f6`; записи `DISC-UI-4` (`dmg-ui`), `DISC-9` (`dmg-core` `d98e777`, не запушен — уйдёт с релизом)
- [x] Task: Ревью Ф8 (`dmg-reviewer` Opus `high`) и свежий читатель — отчёты и решения П-1…П-9 в [брифе](./slices/f8-roles.md), правки в `a2154f6`
- [x] Task: Выпуск `v0.8.0`: `check`, `smoke`; push и тег — без запроса — `dmg-ui` `63f2b41` (`D-UI-126`), тег `v0.8.0` на GitHub; `smoke` с GitHub по тегу — ok, `sync` доставляет скил и обе роли
- [x] Task: Conductor - User Manual Verification 'Фаза 8' (Protocol in workflow.md)

Критерии приёмки Ф8:
- `dmg-ui-author` и `dmg-ux` не пересказывают листы (ревью);
- процесс UI, роли, скил — без conductor и путей проекта (`grep`);
- тег `v0.8.0` выставлен.

## Фаза 9: u7-school — подъём, конфиг, концепции, реестры [checkpoint: 44b449a]

Закрывает: ФР-7 (конфиг, `docs/`, концепции), ФР-2а (реестры u7-school); критерии 4, 9.

- [x] Task: Подъём `dmg-core` `v0.10.0`, `dmg-ui` `v0.8.0` во всех `package.json`, `bun install`, `dmg:sync`, `agents:sync`; SHA пакетов — в коммит `15b3d1f`
- [x] Task: `.dmg/config.json`: `docs` (входы, `generated`, `exempt` холодных файлов с причиной «трек `docs-layout`»), `roles.refs` (`dmg-ux`, `dmg-ui-author`); встраивание `dmg-ux` по `agent-roles.md` §4.1 (строка в `agents.md`, гейт `subagent-gate.ts` — если пишущая) `71cb356`
    - Итог ([бриф Ф9](./slices/f9-u7.md), Р-Ф9-1…11): явных `names` нет; вход — корневой `llms.txt`; `refs` `dmg-ux` — в задаче «Каркас концепции» (листов ещё нет)
    - Из Ф8 ([бриф](./slices/f8-roles.md)): `skills.names`, `roles.names` u7-school — дописать скил `dmg-ui` и роль `dmg-ux` (явный список скрывает нового поставщика); из роли пакета `dmg-ui-author` снято проектное — «Код по проекту» (классы с зоной ответственности, функции с обоснованием, `*.types.ts`), «в оболочке канала не тянуть файлы раннера вне её каталога», «комментарии на русском» — в общий блок проекта или `roles.refs` `dmg-ui-author`; входы описания фронта к домену (корень, `contract`, `testing`) нигде не закреплены — `layers.md` `dmg-core` или `naming.md` `dmg-ui` (кандидат `DISC`)
    - Из Ф5: `roles.refs` — только после создания листов (битая ссылка — отказ `sync`); знание раздела «Срез UI в u7-school (dmg-ui-author)» `.agents-core/common.md:36-49` — в лист и `refs` `dmg-ui-author`, остаток поведения (≈ 960 знаков) — дополнение в `scripts/agents-sync.ts` или общий блок, по замеру после переноса (бриф Ф5, П-5)
- [x] Task: Ссылки u7-school на разрезанные листы `dmg-ui` — по таблице «Было → Стало» [брифа Ф7](./slices/f7-tree.md): `naming.md` §5/§7 → `naming-package.md`, `naming-check.md` (`.agents-core/common.md`, `.agents-core/roles/dmg-ui-author.md`, `.pi/skills/`, `.pi/agents/`); якоря `web-channel`, `frontend-tasks`, `channel-package`, `story-screen-notification`, `telegram` — `grep` старых путей `1e5edf364`
- [x] Task: Каркас концепции: `docs/index.md`, `docs/ux.md` (Opus; сведено из `product-guidelines.md` «UX и навигация», D-OS-8, `agents.md` §9.1 — источники ссылаются), `platform/domain/docs/{index,course}.md`, `platform/ui/docs/{index,school}.md` (Sonnet по коду, ревью Opus) — «Текущее состояние» → Def `420c9fbfd`
- [x] Task: Конвертация `conductor/architecture/decisions.md` (37 записей) скриптом (flash), строки «Серия» и «Архив» в шапке; `conductor/debt/*` — сверить; `decisions-numbers.test.ts` удалить в том же коммите (покрыто `docs --check`, TST-08) `dc5ef7fe8`
- [x] Task: `docs --check` в `bun run check` `6642e0fc5`
    - Из Ф4: до включения — замер ложных DOC-07 в u7-school методом брифа Ф4 (архив `D-NN`, `C-DEBT`, старые комментарии `.ts`)
    - Замер (до включения): ложных DOC-07 — 0 ([бриф Ф9](./slices/f9-u7.md), «Отчёт: реестры»)
- [x] Task: Ревью Ф9 (`dmg-reviewer` Opus) `1adaed286`
- [x] Task: Conductor - User Manual Verification 'Фаза 9' (Protocol in workflow.md)

Критерии приёмки Ф9:
- `docs --check` зелёный; `exempt` — только холодные файлы с причиной;
- `docs show D-114 D-UI-125 D-OS-<n>` — три записи из трёх репо одним вызовом;
- копия `dmg-ux` несёт «Знания проекта»; битая ссылка в `refs` — `sync --check` код 1;
- `check`, `arch:check`, `graph` зелёные, числа — в отчёт.

## Фаза 10: u7-school — горячий путь, процесс, сомнения [checkpoint: 8b7e012]

Закрывает: ФР-7 (горячий путь), ФР-10, ФР-11 в части проекта; критерии 2, 8.

- [x] Task: `AGENTS.md`, `.agents-core/common.md`, скил `architecture`, `conductor/architecture/index.md`: без пересказа путей пакетов — ссылки на входы; таблица «где искать» с путями проекта `b616071b9`
    - `index.md` — оглавление; факты — листы `layout.md`, `extract.md`, `platform-edit.md`; `exempt` снят
- [x] Task: `agents.md` — разрез на листы; `agents.md`, `agent-roles.md` — только привязка к conductor и принятое для школы; общее для любого продукта — в пакет или строкой в `discussion.md` пакета `579280b62`
    - Листы `phase-modes.md`, `environments.md`, `token-economy.md`; общее для любого продукта (режимы фазы, критерии годности ролей, приёмка документации двумя агентами) — `DISC-10` `dmg-core` `f5d1de6`, уйдёт с релизом
- [x] Task: `conductor/roadmap/discussion.md` (формат пакета); шаг «Хвосты приёмки» `workflow.md` — разбор «Сомнение» и «Навигация» `6d847681b`
- [x] Task: Приёмка — `documentarian` и свежий читатель (пять вопросов) `eea130b75`
    - 2 error, 6 warn, 10 minor; читатель — 5 из 5, путь 2–3 файла; разбор — [бриф Ф10](./slices/f10-u7.md), «Приёмка»
- [x] Task: Решения `D-OS-<n>`, если нужны — не нужны: части, «где искать» и сигналы — D-114 пакета и Р-11 spec; разрез с номерами разделов — тактика (Р-Ф10-4 брифа)
- [x] Task: Conductor - User Manual Verification 'Фаза 10' (Protocol in workflow.md)

Критерии приёмки Ф10:
- `docs.exempt` без `agents.md` и `architecture/index.md` (исключения Ф9 с причиной «Ф10»);
- горячие файлы ссылаются на входы пакетов, не перечисляют их документы (`grep`);
- процесс u7-school не пересказывает процесс пакетов (ревью);
- `docs --check` зелёный.

## Фаза 11: Финал [checkpoint: c1c9951]

Закрывает: ФР-8 (после), ФР-9; критерии 5, 6, 7, 10.

- [x] Task: Замер «после» тем же скриптом: по каждой задаче не длиннее, суммарно короче `e32031ab5`
    - Токены: каждый путь короче, сумма 62 693 → 48 491 (−23 %, после правок ревью финала); файлов 24 → 29 (сторис и канал — листы «Знаний проекта»); таблица — `summary.md`, «Замер после»
- [x] Task: Свежий читатель (без контекста трека): пять типовых вопросов — вход, оглавления, лист `2e38d931f`
    - Fable: 5 из 5 без поиска, путь в среднем 6,4 файла; 14 пробелов — 3 правки проекта, `DISC-UI-6` `dmg-ui` `0d01863`, остальные с причиной; разбор — `summary-tails.md`
- [x] Task: «Сомнение» и «Навигация» в отчётах ролей последних фаз; разбор — `summary-tails.md` `1183fd8ea`
    - Ф6–Ф10: 20 сигналов — 6 правкой дерева, 5 в `discussion.md` или `docs-layout`, 9 приняты с причиной; сигналы ревью Ф11 — с задачей ревью
- [x] Task: Финальный гейт трёх репо: `check`, `docs --check`; u7-school — `CI=true bun test`, `arch:check`, `dmg:check`, `graph`; сравнение с базовой линией, триаж красного `265d2560b`
    - Зелёный везде: `dmg-core` 2753/0, `dmg-ui` 5526/0, u7-school 3682/0; граф 195/252/0 как в базе; красного нет
- [x] Task: `summary.md`: замер до/после, решения без ответа, список правок в `courses` (бриф, план, ссылки); заготовка `docs-layout` — дополнить итогом; `queue.md` `d9a312ff5`
- [x] Task: Ревью финала (`dmg-reviewer` Opus) `acd1234dc`
    - 2 major (числа замера устарели, путь UX без скила `architecture`), 7 minor, 2 question — закрыты; критерии 1–10 закрыты; разбор — `summary-tails.md`
- [x] Task: Conductor - User Manual Verification 'Фаза 11' (Protocol in workflow.md)

Критерии приёмки Ф11:
- критерии spec 1–10 закрыты;
- `docs-layout` и очередь обновлены; хвосты — по шагу «Хвосты приёмки».

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1 | Ф2, итог Ф6 |
| ФР-2 | Ф3; в `check` — Ф6, Ф7, Ф9 |
| ФР-2а | Ф4 (код, `dmg-core`), Ф7 (`dmg-ui`), Ф9 (u7-school) |
| ФР-3 | Ф5, проверка Ф9 |
| ФР-4 | Ф6 |
| ФР-5 | Ф7, Ф8 |
| ФР-6 | Ф8, в u7-school — Ф9 |
| ФР-7 | Ф9, Ф10 |
| ФР-8 | Ф1, Ф11 |
| ФР-9 | Ф11 |
| ФР-10 | Ф6, Ф8, Ф10 |
| ФР-11 | Ф6, Ф10 |
| Критерий 1 | Ф6, Ф7, Ф9 |
| Критерий 2 | Ф6, Ф7, Ф10 |
| Критерий 3 | Ф8 |
| Критерий 4 | Ф5, Ф9 |
| Критерии 5, 6, 7 | Ф11 |
| Критерий 8 | Ф6, Ф8, Ф10 |
| Критерий 9 | Ф4, Ф9 |
| Критерий 10 | Ф6, Ф11 |

## Риски

- **Теги:** фазы 7–9 зависят от тега `dmg-core` `v0.10.0` (выпуск без запроса — в конце Ф6); `file:`-зависимость — только для проверки до выпуска, в коммит — тег.
- **Пустышка `decisions-numbers.test.ts`:** после конвертации регулярка найдёт ноль записей и пройдёт — удаление в одном коммите с конвертацией (Ф9).
- **Формат реестров:** ошибка ломает `DebtChecker`, каталоги правил, `docs-check.ts`; 245 записей — скриптом со сверкой числа и ID.
- **Ложные срабатывания ID в `.ts`** (примеры, блоки кода) — замер в Ф4 до включения проверки.
- **Разрез гайдов `dmg-ui`** ломает ссылки из документов и ролей u7-school — `docs --check` и `grep` старых путей в Ф9.
- **Замер без токенайзера** — приближение; сравнение честно только одним методом.
- **Объём:** одиннадцать фаз, три репо; тяжёлые — Ф6, Ф7, Ф8, Ф10. Сжатие при нужде — слить Ф5 с Ф6.

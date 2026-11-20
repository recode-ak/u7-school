# План: `dmg-ui-naming` — `dmg-ui`: структура и именование

Spec — [spec.md](./spec.md). Вход — [dmg-ui-naming.md](../../roadmap/dmg-ui-naming.md). Черновик плана дал `dmg-tech-lead`; spec утверждена Нурболатом 2026-11-20.

## Порядок простым списком

1. Закрепить принцип «польза на тест» в `dmg-core` и привязать к нему проект.
2. Записать соглашения `naming.md` пакета `dmg-ui` и сверить их с `dmg-core`.
3. Пересмотреть правила, проверки и тесты `dmg-ui` — выпилить лишнее.
4. Написать проверку имён и перевести на соглашения учебный набор ядра, затем остальные учебные файлы.
5. Привязать агентов, проверить роль на срезе, составить список по `school` для трека 3 и свести итог.

## Правила трека

- **Фаза — одна сессия.** Шаги: бриф (`dmg-tech-lead`) → red-тесты (`dmg-test-designer`, где есть код) → автор → гейт → ревью (`dmg-reviewer`) → правки → коммит. Бриф — `./slices/f<N>-<имя>.md`.
- **Автор** — `general-purpose` с выжимкой правил в промпте. Агенты не коммитят: коммит делает orchestrator после зелёного гейта.
- **Гейт** — `bun run check` и `bun run browser` пакета `dmg-ui`; для фаз с правкой u7-school — `bun run check` проекта. Запускает orchestrator, отчёту агента не верит.
- **Принцип «польза на тест» (ФР-10) — с Ф1 для всех ролей:** тесты затронутого модуля смотрятся целиком, лишнее удаляется сразу, каждое удаление — строкой «что защищал → где покрыто / почему не нужно» в `summary.md`. Число тестов — сигнал, не цель.
- **Репо:** `dmg-ui` — `~/dev/tools/dmg/dmg-ui`, база `452fc00`; `dmg-core` — `~/dev/tools/dmg/dmg-core`, правка — документы, `agents/`, `skills/` и `debt.md`; коммит в репо пакета отдельно, его SHA — в коммите u7-school. Автор коммитов — `recode-ak`.
- **Версия `dmg-ui` — `0.5.0`** (Ф7): переименования экспортов `dmg-ui/testing` — в список «что сломано в `0.5.0`» в `summary.md`. Тег `0.4.0` — на `452fc00` по чек-листам трека 2. Теги и push — вопросом Нурболату без таймаута.
- **Код u7-school не меняется:** только `conductor/`, `.agents-core/`, `.claude/skills/`. Подъём `dmg-core` и `dmg-ui` в проекте — трек 3.
- **Номера:** `D-UI-110+`, `DEBT-UI-58+` (шапка `debt.md`), `D-NN` `dmg-core` — следующий по его `decisions.md`; новый префикс правила — строкой в [numbering.md](../../architecture/numbering.md) в том же коммите.
- **Вопросы Нурболату** — по [questions.md](../../architecture/questions.md); очевидное orchestrator решает сам и записывает в `summary.md`.
- **Учёт ролей и моделей** — таблицей в `summary.md`: фаза, шаг, роль, модель и усилие, итог.

## Модели и усилие

| Фаза | Бриф | Red-тесты | Автор | Ревью |
|---|---|---|---|---|
| Ф1. Принцип | Sonnet, `high` | — | Opus (`dmg-core`); Sonnet (u7-school) | Sonnet, `high` |
| Ф2. `naming.md` | Sonnet, `high` | — | Opus | Opus, `high` |
| Ф3. Ревизия | Sonnet, `high` | Sonnet | Sonnet, `high` | Opus, `high` |
| Ф4. Проверка и ядро | Sonnet, `high` | Sonnet, `high` | Opus | Opus, `high` |
| Ф5. Перенос | Sonnet | Sonnet | Sonnet | Sonnet |
| Ф6. Агенты | Sonnet | — | Sonnet | Sonnet |
| Ф7. `school` и итог | Sonnet | — | Sonnet; записи — `low` | Sonnet; аудит — `documentarian`, Sonnet |

## Решения и вопросы к брифам

| Вопрос | Решение / первично | Как переиграть |
|---|---|---|
| Копии ролей `dmg-*` в u7-school (С-1) | **Решено orchestrator:** правка в `dmg-core/agents/`, `skills/`; копии доезжают `dmg:sync` при подъёме `dmg-core` в треке 3. До подъёма действует проектная привязка (`workflow.md`, `common.md`) | Подъём `dmg-core` отдельной задачей — дёшево |
| Таблица суффиксов (С-2) | **Нурболату — в Ф2 по брифу.** Набросок: `.set`, `.ui-module`, `.app`, `.story`, `.screen`, `.notification`, `.view`, `.views`; код экрана и уведомления — короткие сокращения в духе Dcs/Dqs (кандидаты `.scode` / `.ncode`) | Средне: переименование скриптом, проверка покажет места |
| Форма проверки для потребителя (С-3) | Класс в `dmg-ui/testing`, потребитель вызывает в своём тесте; Нурболату — в Ф4, если бриф видит другой путь | Новый подпуть `dmg-ui/arch` — средне |
| Место проверки имён | Расширение существующего сканера (`SourceTree` / `CoreImportScanner.scanLayout`), без нового прохода | Отдельный класс в `checks/` |
| Префикс правила | Новый (например, `NM-NN`) — правила `UI/PG/CH/TG` графовые, это файловое | Под `UI` |
| `.rule.ts`, `.routes`, `.placements`, `.wire`, `.arch`, `.story.test` | Закрепить с назначением в `naming.md` | Слить в общие по сверке |
| `.schema.ts`, `.guard.test.ts`, `.telegram-view.ts`, `-views.ts` | Переименовать в общие (`.types` / слово-имя, `.test`, `.view`, `.views`) | Закрепить |
| `conductor/debt/tests.md` и каталог Б-n | Реестр для новых дублей упраздняется (удаляются сразу); признаки Б-n — общее знание в `testing.md` пакета, в `debt/README.md` §3.1 — ссылка; открытые записи разбираются в Ф1 | Оставить реестр для недоделок (код есть, тестов нет) |
| Скорость `check` | Медиана трёх прогонов по шагам, допуск ±10 %; рычаг слабый (≈10 с, проверки репо — 0,7 с) — выигрыша не обещаем | Абсолютное число |
| Расхождение, где `dmg-ui` лучше `dmg-core` | Берём решение `dmg-ui`, в `dmg-core/debt.md` — запись | Правка `dmg-core` — по решению Нурболата |

## Фаза 1. Принцип «польза на тест» — `dmg-core`, затем u7-school [checkpoint: 85def99]

Цель: принцип сформулирован один раз в `dmg-core` и привязан в проекте до ревизии Ф3. Закрывает ФР-10, критерий 10 (копии ролей — после подъёма в треке 3).

- [x] Task: Базовая линия
    - [x] `dmg-ui`: `bun run check` — три прогона, медиана по шагам (`lint`, `tslint`, `test`); `bun run browser`; числа тестов и снимков — в `summary.md`
    - [x] u7-school: `bun run check`, `CI=true bun test`, `bun run arch:check` — числа в `summary.md`
- [x] Task: Бриф `f1-test-value.md` — тексты `testing.md` §5, TST-08, `D-NN`; полный список защитных формулировок поиском по `dmg-core` (`docs/`, `agents/`, `skills/`), `dmg-ui` (`docs/`) и u7-school (`conductor/workflow.md`, `.agents-core/`, `conductor/debt/`); судьба `debt/tests.md` и Б-n
- [x] Task: `dmg-core` — `docs/reference/testing.md` §5, `rules.md` TST-08, `decisions.md` (`D-NN`), `agents/roles/{dmg-test-designer,dmg-reviewer,dmg-tech-lead}.md`, `agents/common.md`, `skills/dmg-architecture` (где есть формулировки), признаки Б-n; `bun run docs:impact`, `check`; отдельный коммит (`dmg-core` `eabeaa5`)
- [x] Task: Ревью правок `dmg-core` — до работы в u7-school (правки — `dmg-core` `90f8f43`)
- [x] Task: u7-school — `workflow.md` (принцип 7, гейт п. 2), `.agents-core/roles/{migrator,dmg-ui-author}.md`, `.agents-core/common.md`, `conductor/debt/README.md` §3.1 и `tests.md`; `bun run agents:sync`; `dmg:sync` — не выполнять (трек 3), запись в `summary.md` `7e8fa1e`
- [x] Task: `dmg-ui` — сверка гайдов и `rules.md`: защитных формулировок нет, ссылки — на TST-08 (`dmg-ui` `553ca2e`: строка в `story-screen-notification.md` §9)
- [x] Task: Ревью правок u7-school; `bun run check` u7-school
- [x] Task: Conductor - User Manual Verification 'Принцип «польза на тест»' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** в `dmg-core` (`docs/`, `agents/`, `skills/`), `dmg-ui/docs` и проектных файлах u7-school нет формулировок «не удаляй и не меняй», «не исчезают», «не удаляются»; принцип содержит «тесты модуля пересматриваются целиком», «дубль удаляется сразу, без записи в долг», «каждое удаление — строкой "что защищал → где покрыто / почему не нужно"»; `dmg-core` `check` и `docs:impact` зелёные, коммит отдельный; `bun run check` u7-school — как в базе.

## Фаза 2. Соглашения: `naming.md` пакета `dmg-ui` [checkpoint: 4d3b85c]

Цель: словарь видов, дерево набора UI и пакета канала, таблица «`dmg-ui` ↔ `dmg-core`». Закрывает ФР-1, ФР-2, ФР-3, ФР-7; критерии 1, 4.

- [x] Task: Бриф `f2-naming.md` — таблица суффиксов и имён по инвентарю, дерево набора и канала, место тестов и фикстур, разовые суффиксы (закрепить / переименовать — список для Ф4–Ф5), таблица сверки с `dmg-core`, форма для снятия шаблонов
- [x] Task: Вопрос Нурболату — таблица суффиксов (С-2), пачкой по брифу
- [x] Task: `docs/reference/naming.md`; ссылки из `docs/`, `llms.txt`, README; `D-UI-110+`; таблица сверки — расхождения устранены или записью в `dmg-core/debt.md` (отдельный коммит); ссылка в [dmg-gen-sync-ext.md](../../roadmap/dmg-gen-sync-ext.md) (`dmg-ui` `5e0eb5f`; `DEBT-4` `dmg-core` — Ф4, вопрос 4-A)
- [x] Task: Ревью — документ против `dmg-core/naming.md`; аудит ссылок (`documentarian`)
- [x] Task: Conductor - User Manual Verification 'Соглашения: naming.md пакета dmg-ui' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** в `naming.md` — сокращения, дерево, имена, место тестов и фикстур; общие правила — ссылкой на §4 `dmg-core`; каждая строка таблицы сверки — «устранено» или «DEBT-N в `dmg-core`»; `docs-links.test.ts` и `bun run check` зелёные.

## Фаза 3. Ревизия правил, проверок и тестов `dmg-ui` [checkpoint: 9e59ba6]

Цель: выпилить дубли, мёртвые правила, лишние тесты и разовые исключения по принципу Ф1 — до проверки имён, чтобы она пристраивалась к оставшимся сканерам. Закрывает ФР-9; критерии 5, 8, 9 (часть).

- [x] Task: Бриф `f3-audit.md` — таблица «правило / проверка / тест — что защищает — чем дублируется — решение» по `rules.md`, `checks/`, снимкам и уровням (TST-08); кандидаты: `core-import-scanner*.test.ts` (5 файлов, ≈1500 строк), `.story.test.ts` против `acceptance/channels-story.test.ts`, `BROWSER_ALLOWED`, перечень `grammy` в `ExampleZoneScanner`, медленные из замера; правила графа удаляются только при проверке, что их не ждёт потребитель
- [x] Task: Red-тесты — только где удаляемое заменяется усиленным покрытием (R1–R3, в рабочем дереве `dmg-ui`, входят в коммит среза)
- [x] Task: Удаления и слияния; каждое — строка «что защищал → где покрыто / почему не нужно»
- [x] Task: Ревью — каждое удаление на «поведение не теряется»
- [x] Task: Гейт и замер скорости (`dmg-ui` `b2dd1cb`: 5231 pass, browser 38, `check` 9,90 с)
- [x] Task: Conductor - User Manual Verification 'Ревизия правил, проверок и тестов dmg-ui' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** у каждого удалённого — строка причины в `summary.md`; всё в `rules.md` проверяется или явно отдано ревью; разовых исключений нет, кроме обоснованных записью; `check` и `browser` зелёные; время `check` — не хуже базы.

## Фаза 4. Правило и проверка имён; учебный набор ядра [checkpoint: 4e8ec36]

Цель: правило, проверка тестом для пакета и потребителя, пилот переноса на `packages/core/testing/example`. Закрывает ФР-4, ФР-5 (часть); критерии 2, 3 (часть).

- [x] Task: Бриф `f4-name-check.md` — форма проверки (С-3), встраивание в сканер, правило и префикс, перенос учебного набора ядра, «что сломано» (`dmg-ui/testing`), затронутые тесты состава (`rule-catalog`, `guide-tasks`, `docs-links`, `package-manifest*`)
- [x] Task: Red-тесты — подложенные нарушения: неверный суффикс, имя не `<Имя><Вид>Def`, файл не в папке UI-модуля, тест не рядом, два вида под одним суффиксом
- [x] Task: Проверка и правило в `rules.md` + строка в `numbering.md`; перенос учебного набора ядра (`git mv`), ссылки в README и гайдах, `exports` (`dmg-ui` `631325d`, D-UI-112; `dmg-core` `5cc1516`, DEBT-4; `exports` не менялись — Q1 A)
- [x] Task: Ревью; orchestrator подкладывает нарушение (красно) и убирает (зелено); гейт (5275 pass, browser 38, `check` 10,10 с)
- [x] Task: Conductor - User Manual Verification 'Правило и проверка имён; учебный набор ядра' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** каждое подложенное нарушение — красный тест с понятным сообщением, на пакете — зелёный; пример вызова для потребителя в `naming.md`; учебный набор ядра — по соглашениям; переименованные экспорты — в «что сломано»; `.browser.test.ts` по-прежнему вне `bun test`; `check` и `browser` зелёные.

## Фаза 5. Перенос примеров каналов и `examples/*` [checkpoint: 3c8368ba7]

Цель: остальные учебные файлы по соглашениям, проверка — на всё дерево. Закрывает ФР-5; критерий 3. При нехватке сессии — 5а (`chat-ui`, `tg-bot`), 5б (`web-ui`, `examples/tg-bot`, `examples/web`).

- [x] Task: Бриф `f5-transfer.md` — таблица «было → станет»; сканеры с путями (`ExampleZoneScanner`, `BrowserGlobalScanner`, `DomSinkScanner`, зоны `CoreImportScanner`) — сканер после переноса не сканирует пустое множество; README и их тесты, гайды, `decisions.md`
- [x] Task: Характеризация путей, от которых зависят проверки
- [x] Task: Перенос по таблице (`git mv`), ссылки, снимки с новыми путями (`dmg-ui` `fffaaf3`, D-UI-113)
- [x] Task: Ревью по таблице брифа; гейт; запуск примеров в пределах гейта (5274 pass, browser 38, `check` 9,46 с)
- [x] Task: Conductor - User Manual Verification 'Перенос примеров каналов и examples' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** проверка имён покрывает набор, каналы и `examples/*`; `.snap` — изменились только пути; ссылки ведут (`docs-links.test.ts`); «что сломано» дополнен; `check` и `browser` зелёные.

## Фаза 6. Агенты [checkpoint: e1e7f2e83]

Цель: роли и скилы ведут на `naming.md` пакета. Закрывает ФР-8; критерий 11.

- [x] Task: Бриф `f6-agents.md` — проектные файлы (`.agents-core/roles/dmg-ui-author.md`, `common.md`, `.claude/skills/architecture/SKILL.md`); роли и скил `dmg-core` — только если без правки роль не находит `naming.md` (скил уже ведёт на `llms.txt` `dmg-ui`); ссылка и ID правила без пересказа таблиц; сценарий проверки роли
- [x] Task: Правки; `bun run agents:sync`, `bun run agents:check` (+ «Пакет набора UI» в проектном `naming.md` — ссылкой на §2–§3 пакета)
- [x] Task: Проверка роли — `dmg-ui-author` без подсказки по именам добавляет срез учебного набора (экран + уведомление) во временной ветке `dmg-ui` без коммита; проверка имён зелёная; итог — в `summary.md`, пробелы `naming.md` — исправлены; ветка удалена (`dmg-ui` `c23668a`: §5, DEBT-UI-58)
- [x] Task: Ревью; `bun run check` u7-school (0 error, 0 warning, 4 nit — исправлены; `dmg-ui` `615293b`)
- [x] Task: Conductor - User Manual Verification 'Агенты' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** в ролях и скилах — ссылка на `naming.md` и ID правила, таблиц имён нет; `agents:check` и `check` u7-school зелёные; проверка роли пройдена.

## Фаза 7. Сверка `school`, выпуск и итог [checkpoint: fc0ebdb70]

Цель: вход трека 3 и итог. Закрывает ФР-6; критерии 5–9 (итог).

- [x] Task: Список `ui/open-school` и `runners/u7-bot/src/ui` «было → станет» по `naming.md` — в [dmg-ui-stories.md](../../roadmap/dmg-ui-stories.md) §5 (код не правим) `6a87ef0` (прогон `UiFileNames`: 5 → 0; + снятие оговорок и моста в треке 3)
- [x] Task: Версия `dmg-ui` `0.5.0`; «что сломано в `0.5.0`»; записи в `queue.md`, `roadmap.md`, `tracks.md` (`dmg-ui` `603a016`, D-UI-114; `tracks.md` — `[x]` при завершении трека)
- [x] Task: Аудит документов (`documentarian`) — 0 error, 1 warning, 4 nit, исправлены (`dmg-ui` `3cbcd1e`)
- [x] Task: Финальный гейт — `dmg-ui` `check` (три прогона) и `browser`; u7-school `check`, `CI=true bun test`, `arch:check`; сравнение с базовой линией (5274 pass, `check` 9,73 с против 10,49; browser 38; u7-school 3681 pass, `arch:check` 0 — как в базе)
- [x] Task: `summary.md` — удалённое с причинами, замер «до / после», таблица сверки, решения без ответа, роли и модели; вопрос о тегах и push `fc0ebdb` (herald `q_ga2qrysvf3` — все A: теги `dmg-ui` `v0.4.0`, `v0.5.0`, `dmg-core` `v0.6.4` `3c7234b`, push обоих; `smoke` `v0.5.0` — ok)
- [x] Task: Conductor - User Manual Verification 'Сверка school, выпуск и итог' (Protocol in workflow.md) — по Автопилоту

**Критерии приёмки:** список по `school` — во входе трека 3; u7-school `check` и `arch:check` — как в базе; время `check` пакета не хуже базы; `summary.md` полный; `check` и `browser` пакета зелёные.

## Покрытие spec

| ФР / критерий | Фаза |
|---|---|
| ФР-10, кр. 10 | Ф1 (копии ролей — трек 3) |
| ФР-1, ФР-2, ФР-3, ФР-7, кр. 1, 4 | Ф2 |
| ФР-9, кр. 8 | Ф3, итог — Ф7 |
| ФР-4, кр. 2 | Ф4 |
| ФР-5, кр. 3 | Ф4 (ядро), Ф5 |
| ФР-8, кр. 11 | Ф6 |
| ФР-6, кр. 6 | Ф7 |
| кр. 5, 7, 9 | гейты фаз, итог — Ф7 |

## Риски

- **Зоны сканеров по путям** ломаются переименованием молча — Ф3 и Ф5 проверяют, что сканер не пуст.
- **Тесты состава** (`rule-catalog`, `guide-tasks`, `docs-links`, `package-manifest*`, `readme.test.ts`, `source-tree`) завязаны на имена — список в брифах Ф4–Ф5.
- **`.browser.test.ts`** держат `bunfig.toml` и `browser/run.ts` — менять синхронно или не менять.
- **Удаление в Ф3** — потеря поведения; ревью по строке «что защищал → где покрыто» обязательно.
- **Окно до трека 3:** копии ролей `dmg-core` в u7-school со старой формулировкой; проектный `common.md` её перекрывает.

# План: стратегия тестов и аудит «польза на тест» u7-school

**Трек:** `test-audit-u7_20261209` · [spec](./spec.md)
**Где:**
- u7-school — ветка `test-audit-u7` в основной копии `~/dev/kalki/u7-school`; слияние в `main` — Нурболат. Параллельно идёт трек «Мой профиль» (п. 24 очереди) в другой сессии — ветка и `git worktree` `~/dev/kalki/u7-school-my-profile`; правила соседства — § «Параллельный трек».
- Ф1 (правки знания) и Ф2 — также `~/dev/tools/dmg/dmg-core` и `~/dev/tools/dmg/dmg-ui`, ветка `test-audit-u7` в каждом; правка пакетов — по `process/platform-edit.md`. Один релиз каждого пакета — в Ф2.
- Push веток и тегов, слияние — с подтверждения Нурболата (без таймаута). `data/` не трогать.

**Общее для фаз аудита (Ф4–Ф8):**
- правила — итог Ф1 (документ `test-strategy.md` трека и закреплённые им гайды); вопрос к тесту — «какая ошибка в коде модуля уронит этот тест и только его?»;
- каждое удаление или слияние — строка «что защищал → где покрыто (файл и `it`) / почему не нужно» в `summary.md`; удаление без строки не принимается;
- в начале фазы — разметка-инвентаризация (flash: тесты, `it`, вероятный признак Б-n, грубые дубли), решения — Sonnet, спорное — Opus;
- ревью фазы — `dmg-reviewer` (**Opus, high** — по замеру Ф4, `inventory/f4/review-merged.md`): сверка с чек-листом правил Ф1 (критерий 4а), повторная проверка «где покрыто» не меньше чем у 20 % удалений; постановка — по образцу `inventory/f4/prompt-review.md`, в ней — мутации «добавить роль» у Policy;
- **до ревью — скрипты оркестратора** (`tools/`, черновики Ф4 параметризовать перед Ф5): сверка «где покрыто» и «Якорей» с деревом (ссылка на удалённый в фазе файл или `it` — ошибка) и дифференциальные мутации прод-кода модулей фазы (мутант жив на HEAD, убит до фазы — потерянная защита);
- переписывание (Б-16) или перенос теста на другой уровень — red нового места пишет `dmg-test-designer`, старый удаляется в том же коммите;
- прод-код не меняется, кроме мёртвого экспорта (Б-13) и задач ФР-2, ФР-7, ФР-8; найденная дыра покрытия — запись в долг, не новый тест;
- коммит — на модуль (или группу мелких), `bun run check` зелёный; число тестов модуля до → после — в таблицу `summary.md`;
- **порядок внутри фазы** (`test-strategy.md` § 6.2–6.3): сначала массовый проход по признакам (flash, отдельный коммит, одна строка на признак со списком `файл: it`), затем суждение по файлам;
- **направление:** тест нижнего уровня не удаляется со ссылкой «покрыто выше» (кроме Б-2, Б-18);
- **якоря:** тест, названный в «где покрыто», — в раздел «Якоря» `summary.md`; последующие фазы его не удаляют без переноса ссылки;
- чек-лист ревью — `test-strategy.md` § 7.

## Параллельный трек

Трек «Мой профиль» (п. 24) идёт одновременно в своей сессии и своём worktree (Нурболат, терминал, 2026-12-09). Правила соседства:

- **Чужую копию не трогать.** Этот трек работает только в `~/dev/kalki/u7-school`, профиль — только в `~/dev/kalki/u7-school-my-profile`; коммиты — каждый в свою ветку, `main` не трогает ни один (слияние — Нурболат).
- **Пакеты `dmg-core` и `dmg-ui` — только этот трек до релизов Ф2.** Правка пакета, нужная профилю (например, часы в контексте экрана для D-DEBT-13), — после тегов Ф2, на новых версиях, отдельной веткой в пакете. Обнаружил в пакете чужую ветку или незакоммиченные правки — `herald notify`, стоп.
- **Порядок слияния:** профиль сливается в `main` первым, если готов до Ф5. Тогда перед Ф5 — `git merge main` в `test-audit-u7`, его тесты входят в аудит Ф5–Ф8 обычным порядком. Профиль сливается позже — его новые тесты пишутся сразу по правилам Ф1 (`test-strategy.md` трека: профиль читает его после закрытия Ф1), аудит его модулей здесь не обязателен; при слиянии профиль подхватывает подъём версий пакетов из Ф2 (`package.json`, `bun.lock` — конфликт решается `bun install`).
- **Базовая линия и таблица «до → после»** считаются по модулям этой ветки. После `git merge main` тесты, пришедшие из профиля, в «до» и «после» отмечаются отдельной строкой и в рост или убыль не идут.
- **Сгенерированное** (`docs:gen`, `docs/state/`, `llms.txt`) при конфликте не правится руками — перегенерируется после слияния.
- **Общие файлы conductor** (`tracks.md`, `queue.md`, `roadmap/debt/`) — правка точечная, перед коммитом `git diff` только своих строк; конфликт при слиянии — сохранить обе стороны.
- **ФР-2** (`school-reviews.view.ts` ↔ `review-texts.ts` `peer-review`) и Ф6 касаются отзывов, которые читает профиль (S08, `ReviewCard`): перед ФР-2 — `herald notify` о выносе общего, чтобы профиль взял его после слияния, а не копировал.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1 Стратегия тестов (ФР-0) | Стандарт — правила пакетов, вопросы Нурболату | Opus (orchestrator), high | — (проверка — свежий читатель Sonnet, нарочно не сильнее исполнителей аудита) | инвентаризации A и C — Opus, xhigh (суждение: критический вердикт, ошибка размножится на Ф4–Ф8); B — Sonnet, high; документ и вердикты — Fable, high (стратегия, задаёт правила пакетов и всех фаз аудита); правила пакетов (`testing.md`, `rules.md`, гайды) — Opus, high, проектные документы — `documentarian` Sonnet | Opus, xhigh |
| 2 Пакеты: набор `VersionedRepository`, T-DEBT-24, релизы | Стандарт — API пакета | Sonnet, high | `dmg-test-designer` Sonnet, high | автор пакета Opus (`dmg-core`); `dmg-ui` — Sonnet; подъём версий — flash | Opus |
| 3 u7-school: json-репозитории на набор | По образцу — один образец, 15 повторов | orchestrator | — | Sonnet (первый файл — проверка Opus), остальные — flash | Sonnet |
| 4 Аудит `platform/` | Стандарт — первая фаза аудита, эталон строки «где покрыто» и чек-листа | orchestrator, high | `dmg-test-designer` при переписывании | разметка — flash; решения — Sonnet; эталонный модуль — Opus, xhigh | Opus, xhigh; замер — то же ревью на Opus high и Fable high |
| 5 Аудит `backend/` | По образцу Ф4 | orchestrator | так же | разметка — flash; решения — Sonnet | Opus, high — удаление теряет защиту незаметно |
| 6 Аудит `frontend/` + ФР-2, ФР-6 | По образцу Ф4 | orchestrator | так же | разметка — flash; решения, ФР-2, ФР-6 — Sonnet | Opus, high |
| 7 Аудит `runners/assembly`, `scripts/`, `authoring/` | По образцу Ф4 | orchestrator | так же | разметка — flash; решения — Sonnet | Opus, high |
| 8 Аудит `runners/u7-bot` (e2e) + ФР-5 | Стандарт — решение «единственный сквозной сценарий пути» | orchestrator, high | так же | разметка — flash; решения — Opus, xhigh | Opus, high (по итогу замера Ф4) |
| 9 Механика (ФР-7, ФР-8), финал | По образцу — механика по признаку | orchestrator | — | flash; `П-N`/`О-N` по списку — Sonnet | Sonnet; финальная сверка — Opus |

Эскалация в любой фазе: шаг дважды не вышел на Opus — Fable, high ([token-economy.md](../../../process/token-economy.md) § 2). Ревью Ф5–Ф8 — Opus high и скрипты оркестратора до ревью (замер Ф4: `inventory/f4/review-merged.md`).

Фазы большие (Ф5, Ф6 — по 151 файлу): при перегрузе фаза делится на две сессии по модулям (Ф5: `stream`, `course`, `user` | остальные; Ф6: `streams`, `learning` | остальные), граница — после коммита модуля, сжатием по Автопилоту.

## Фаза 1: стратегия тестов — разбор и закрепление (ФР-0) [checkpoint: 65e3751]

- [x] Task: Подготовка трека `c477022`
    - [x] ветка `test-audit-u7` в u7-school; базовая линия — `bun run check`, `CI=true bun test` (число тестов, файлов, секунды), время шагов `check` — в `summary.md`
    - [x] таблица «модуль → фаза аудита» по всем 558 тестовым файлам (`platform`, `backend`, `frontend`, `runners`, `scripts`, `authoring`) — в `summary.md`
    - [x] заготовка `roadmap/test-audit.md` удалена (ссылки на неё — на трек); в `roadmap/test-modes.md` — пункт «два мира тестов бота» (решение 1 spec)
- [x] Task: Инвентаризация A — пирамида домена и приложения, подмены, юнит и интеграция (Opus, xhigh, только чтение): `state`, Ar, Policy, DQS/DCS, UC, ER, Job, модуль, сборка приложения — «вид → чем проверяется → где закреплено (файл §) → как применяется в коде (2–3 модуля, `wish` — эталон) → чего нет / что лишнее»; что подменяется и что проверяется настоящим; граница юнит / интеграция `4b25c14`
- [x] Task: Инвентаризация B — пирамида UI, сквозные тесты, ручная проверка (Sonnet, high, только чтение): экран, сторис, `scode`, представление канала, UI-модуль, приложение UI, превью и снимки; `BotWorld`, `UiChatWorld`, стенограмма, живой прогон; кейсы `roadmap/test-modes/` — повторяемость кусков, размер, цена хранения и поиска против генерации `4b25c14`
- [x] Task: Инвентаризация C — проверки архитектуры (Opus, xhigh, только чтение): шаги `bun run check`, правила `arch:check` (ARC-*), `scripts/*.test.ts` и тест графа, тесты состава модуля (Б-7, D-67), `docs --check`, генератор e2e, правила линтера `CODE-*`/`DOM-*`/`TST-*`, `acceptance/` и `checks/` пакетов — что ловит, зачем, где описано, когда писать новую, пересечения, время `4b25c14`
- [x] Task: Документ разбора `test-strategy.md` трека (Fable, high; оркестратор сверяет): по каждому пункту ФР-0 — есть / где закреплено / чего недостаёт / избыточно / вердикт (оставить, изменить, добавить, убрать) с обоснованием «польза ↔ издержки (написание, сопровождение, время)»; решение по ручным кейсам; таблица, а не эссе `914c72e`
- [x] Task: Вопросы Нурболату — одним пакетом по `process/questions.md` (скил `questions`), только меняющее правила пакетов: новый или снятый ID, смена пирамиды, место гайда тестов UI; остальное — решаю сам, записью в документ. Ответы — в документ разбора `3a2ff29`
    - Ответы — `test-strategy.md` § 4.0: В-2 B, В-3 A, остальные A; В-5 расширен — (б) «фейк ≡ настоящий» в треке (Ф2, Ф3); В-6 — образец пакета в Ф2
- [x] Task: Правки знания — правила пакетов пишет Opus, проектные документы — `documentarian` (Sonnet), ревью Opus: общее — `dmg-core` (`testing.md`, `rules.md`, гайды видов), `dmg-ui` (раздел или гайд тестов UI) — коммиты в ветках пакетов, без тега; проектное — `docs/`, `process/`, каталог §3.1 `roadmap/debt/README.md`; маршрут — `llms.txt`, скилы `architecture`, `dmg-architecture`, `dmg-ui`; решение по ручным кейсам — в `roadmap/test-modes.md`; нейтральный принцип усилия (суждение над собранным контекстом — усилие выше; провал на сильнейшей модели — усилие, затем вопрос человеку) — в `docs/process.md` § 7 `dmg-core` `2e5e029`
    - `dmg-ui` `f132365`, `dmg-core` `c033fa2` (два решения пакета, «Уровни проверки», гайды, роли), проект `e753b4c` (каталог Б-n, рецепт проверки, `--strict`); ревью — Opus (xhigh): 3 error, 13 warning, 9 nit — исправлены (`dmg-core` `285bd46`, `dmg-ui` `32b935c`, проект `2e5e029`), после релиза — в задаче релизов Ф2
- [x] Task: Чек-лист ревью фаз аудита — список правил Ф1 с путями (для критерия 4а), в `test-strategy.md`; порядок и признаки аудита Ф4–Ф8 уточнены по итогу `a1a58363e`
- [x] Task: Проверка маршрута — свежий читатель (субагент без контекста трека, Sonnet): 12–15 вопросов «как и чем тестировать X» (state, Ar, Policy, DQS, UC, ER, Job, модуль, экран, `scode`, сторис, Def и манифест, e2e, ручной кейс, проверка архитектуры); ответ — правило и путь от `llms.txt` или скила не длиннее трёх переходов. Промах — правка маршрута, повтор до 100 % `01dcc95`
- [x] Task: Conductor - User Manual Verification 'Стратегия тестов' (Protocol in workflow.md) `65e3751`

**Приёмка Ф1:**
- в `test-strategy.md` — вердикт с обоснованием по каждому из 8 пунктов ФР-0 и решение по ручным кейсам;
- у каждого изменённого правила — файл и раздел; новых или снятых ID без ответа Нурболата нет;
- отчёт свежего читателя: все вопросы — с верным правилом и путём;
- `bun run check` u7-school и `check` обоих пакетов зелёные (документы, ссылки); число тестов не изменилось;
- базовая линия и таблица «модуль → фаза» в `summary.md`; `roadmap/test-audit.md` удалён, `roadmap/test-modes.md` дополнен.

## Фаза 2: пакеты — контрактный набор `VersionedRepository`, T-DEBT-24, релизы [checkpoint: ba8ed25]

- [x] Task: Бриф — `dmg-tech-lead` (`slices/versioned-repo-contract.md`): API фабрики набора в `dmg-core/testing` (что даёт наследник: конструктор, запись-образец, `stored()`/`write()`), состав (устаревшая версия, занятый uuid, записи нет, `VERSION_CONFLICT` по `expectedVersion`; фолбэки `BaseEntityFields` — нет, Б-9; «битая запись» — да, В-5; «фейк ≡ настоящий» — как наследник задаёт сценарии выборок `find*` один раз и прогоняет их на фейке и на json-repo, В-5), номер `D-NN` пакета по `process/numbering.md`, гайд testing-kit; T-DEBT-24 — какие тесты остаются владельцами свойств в `dmg-ui` `c3c379a`
- [x] Task: Red — `dmg-test-designer`: набор ловит сломанный наследник (мутации: не проверяет версию, перезаписывает занятый uuid); проходит на `MemoryRepo`/эталоне. Запустить и убедиться, что падают — 17 из 17 красные; коммит вместе с Green (`dmg-core` `03bed7f`)
- [x] Task: Green — автор пакета (Opus): фабрика в `dmg-core/src/testing`, экспорт, гайд, решение, `debt.md`/документы по `docs:impact`. `bun run check`, `bun run e2e` — `dmg-core` `03bed7f`
- [x] Task: Образец пакета (В-6): тесты учебного модуля `dmg-core` (`src/testing/example/**`) и шаблоны `gen` (`src/gen/kinds/*.ts`) — к пирамиде Ф1 (`test-strategy.md` § 5.2 П5, П7, П8, П13); заготовка — один настоящий red-сценарий или ничего; описания образца в гайдах `dmg-core` (`guides/aggregate.md` «Образец», `policy.md`, `module.md`, `job.md`, `reference/gen.md`) — по новым тестам образца; известное: `task.ar.test.ts` — два отказа по статусу у `complete` и round trip `snapshot`, `todo.module.test.ts` — своя `awaitingBus()` и `mkdtempSync` вместо `AwaitingBus`/`useTempDir`, `task.policy.test.ts` — свой помощник субъекта (ревью Ф1); гайд testing-kit — ссылка из `testing.md` § 3–4 и `guides/repo.md` на набор (Opus, high); `bun run check`, `bun run e2e` — `dmg-core` `75a6267`
- [x] Task: T-DEBT-24 в `dmg-ui` (Sonnet): по одному тесту владельца на свойство, мусорные записи `disabled` — один параметризованный; строки «что защищал → где покрыто»; `bun run check`, `bun run smoke` — `dmg-ui` `393a5b7`
- [x] Task: Ревью — `dmg-reviewer` обоих пакетов; правки — `dmg-core` `52d5e9f`, `dmg-ui` `6335f4c`, `a6e391c` (DEBT-UI-71)
- [x] Task: Релизы по `RELEASING.md` пакетов: `dmg-core` (с правками знания Ф1), затем `dmg-ui` на новый `dmg-core`; тег и push — `herald ask` без таймаута; подъём версий в u7-school (flash), `bun install`, `bun run check`; после подъёма — в проектных документах заменить обходы на прямые ссылки: лист «Тесты UI» `dmg-ui` (`docs/architecture/ui-module.md`, `AGENTS.md`, скил `architecture`), решение пакета «объявленное держит снимок» → его ID (`docs/decisions.md` D-OS-17, роль аудитора), «Уровни проверки» (ревью Ф1, #22); до релиза проект и параллельный трек видят старые правила установленного пакета (ревью Ф1, #16) — `dmg-core` v0.19.0 `d9b89e5`, `dmg-ui` v0.26.0 `3165587` (push — подтверждение Нурболата в терминале); подъём `9ccd7e6`, ссылки `4c6d903`
- [x] Task: Conductor - User Manual Verification 'Пакеты: набор VersionedRepository, T-DEBT-24, релизы' (Protocol in workflow.md) `ba8ed25`

**Приёмка Ф2:**
- red набора был красным, зелёный после; набор роняет мутантов;
- в `dmg-ui` по каждому свойству T-DEBT-24 один тест владельца, строки удалений в `summary.md`;
- вне ФР-3 и ФР-4 тесты пакетов не тронуты (`git diff --stat` против базы ветки);
- теги пакетов есть, версии в `package.json` u7-school подняты, `bun run check` зелёный.

## Фаза 3: u7-school — json-репозитории на контрактный набор (ФР-3) [checkpoint: 23de439]

Объём расширен по Ф1: вместе с переводом на набор — «битая запись», фолбэки, «невалидный JSON», «корень не массив», повтор инвариантов state удаляются (`test-strategy.md` § 6.2 п. 4); выборки `find*` — сценарии один раз, прогон на фейке и на json-repo («фейк ≡ настоящий», В-5).

- [x] Task: Образец — `backend/wish/src/infra/wish.json-repo.test.ts` на набор (Sonnet, проверка Opus) `2ed17d8`: копии проверок версий удалены, своё поведение репозитория осталось; строки «что защищал → где покрыто»
- [x] Task: Остальные 14 `backend/*/src/infra/*.json-repo.test.ts` и новый `group-setup.json-repo.test.ts` по образцу (flash) `774a719` `5e5eb91` `00d172e`; `bun run check` (`sync-stream-content.uc.test.ts` — в Ф5 как UC: `expectedVersion` вне набора, бриф Ф2, Р-1)
- [x] Task: Ревью — `dmg-reviewer` (Sonnet)
- [x] Task: Conductor - User Manual Verification 'json-репозитории на набор' (Protocol in workflow.md)

**Приёмка Ф3:**
- `grep -rn "VersionConflict\|VERSION_CONFLICT" backend/*/src/infra/*.json-repo.test.ts` — только вызов набора и своё поведение (по строкам `summary.md`);
- 16 json-repo-тестов используют набор (15 + первый у `group-setup`, рост числа тестов — этим); число тестов — против базы; `bun run check` зелёный.

## Фаза 4: аудит `platform/` (127 файлов) [checkpoint: 984d4ee]

- [x] Task: Разметка `platform/kernel`, `platform/domain` (flash) — таблица тестов с вероятным признаком `9c56124`
    - разметка — `inventory/f4/markup.md` (flash, $0.19); массовый проход по § 6.3 — flash ($0.03), список сверен оркестратором: 2078 → 2036; `*.marks.test.ts` — к суждению (снимок не показывает `F.service`, ветки `variant`, payload событий)
- [x] Task: Эталонный модуль домена (Opus) — решения и строки «где покрыто» как образец для Ф5–Ф8; уточнение чек-листа ревью `36598bf6d`
    - `wish` 154 → 82; бриф `slices/audit-domain.md` (уроки эталона), чек-лист § 7 п. 3, 13
- [x] Task: Остальные модули домена (Sonnet), в том числе Б-6 `step.state`, `user.state`, `snapshot-diff.dqs`; `platform/kernel/src/local-zone.test.ts`; Б-18 (тест Def в домене ↔ тест UC модуля) `9fb7826` `2eb05cb` `06c02bc` `3624b75` `160332a` `dc1a44314`
    - Sonnet ×5 в две волны; `platform/domain` 2078 → 1134, `platform/kernel` 49 → 22; T-DEBT-15 случаи `platform/` разобраны; Б-18 — `get-review-occasions.uc` (домен) удалён; дыры — T-DEBT-27
- [x] Task: Ревью — `dmg-reviewer` (Opus, xhigh) по чек-листу Ф1 `a12f4b1b3` `6f410e26c` `55ff49939`
    - три ревьюера параллельно (Opus xhigh — основное, Opus high и Fable high — замер), сводка `inventory/f4/review-merged.md`: ≈30 верных находок, 5 blocker — правки Sonnet, повторное ревью Opus high без `error`; уроки брифа 12–15
- [x] Task: Замер усилия и модели — то же ревью того же diff суждений (без массового коммита) на Opus high и Fable high (только чтение, без правок): находки (совпали / только у одного / ложные), токены, время; вывод — в § 3 `process/token-economy.md` (и polis по `kinship.md`), усилие ревью Ф5–Ф8 — по итогу `6f410e26c` polis `ccb935c`
    - Opus xhigh 8 находок ≈ $20, Opus high 10 (3 blocker) ≈ $13, Fable high 18 (2 blocker) ≈ $43; пересечение ≈ пусто; Ф5–Ф8 — Opus high и скрипты оркестратора до ревью (сверка ссылок, дифференциальные мутации, метки с `docs:gen --check`)
- [x] Task: Conductor - User Manual Verification 'Аудит platform' (Protocol in workflow.md)

**Приёмка Ф4:** каждый тестовый файл `platform/` в таблице «оставить / переписать / удалить»; известные случаи T-DEBT-15 этого раздела разобраны поимённо; строки удалений; ревью без открытых `error`; `bun run check` зелёный.

## Фаза 5: аудит `backend/` (151 файл) [checkpoint: e7634ff]

- [x] Task: Разметка `backend/*` (flash) `58939e1`
    - разметка — `inventory/f5/markup.md` (flash, $0.21, 77 ходов): 152 файла, 865 `it`; из 72 «массовых» сверкой оркестратора оставлено 50 (`inventory/f5/prompt-mass.md`), 22 — к суждению (`fetch`, `Err` чужого UC, ветка Job, своя схема); бриф суждения — `slices/audit-backend.md`
- [x] Task: `backend/stream`, `backend/course`, `backend/user` (Sonnet); smoke модуля по строке «Модуль» (решение пакета о пирамиде): `stream` — переездом теста T-DEBT-25 (ФР-5), `course` — новый, `wish` и `peer-review` — на настоящий репозиторий; отступление от «новых тестов нет» — в `summary.md`: Б-1 — матрица Policy и решения Ar в UC; у UC остаётся своя ответственность (загрузка, Policy, ошибки, `callers`, вход, запись в UoW) `324cd7e` `c401770` `58f27924e`
    - массовый проход backend 1310 → 1253; stream 754 → 512 (smoke +3, T-DEBT-25 закрыт), course 186 → 162 (smoke +1), user 69 → 52; Sonnet ×5 в две волны; дыры — T-DEBT-27; урок волны 1 — `flock` для мутаций общего файла
- [x] Task: `backend/peer-review`, `backend/questionnaire`, `backend/wish` (в том числе `cancel-wish.uc.test.ts`), `backend/dossier` (Sonnet) `52ef95f` `f0840ee` `eafe2a6`
    - wish 92 → 68 (Б-13 `WishAr.create` удалён), peer-review 99 → 90, questionnaire 95 → 68; smoke трёх модулей на настоящих json-репозиториях; dossier — тестов нет, схемы-заготовки за `T-DEBT-13`; Sonnet ×3 параллельно; дыры UC и Job — `T-DEBT-27`; урок — свой подкаталог scratchpad
- [x] Task: Скрипты оркестратора до ревью (по замеру Ф4): черновики `tools/*.draft.txt` → параметризованные скрипты трека (база фазы, каталоги) — сверка «где покрыто» и «Якорей» с деревом, дифференциальные мутации прод-кода модулей фазы, снятие меток с `docs:gen --check`; прогон на Ф5, находки — авторам до ревью `9f3460f` `8ad9d92`
    - `tools/{links,diff-mutants,marks}.ts` (запуск — шапка файла); ссылки: 1840, устаревших имён 11 — поправлены, итог 0 ошибок; мутации: 2135, выжили 268, потерянная защита 5 → возвращена (`8ad9d92`, повтор — 0), дыры 263 — T-DEBT-27; метки: в `backend/` нет, `platform/ui` `stream-data.ts:137` — ничем (хвост к Ф6)
- [x] Task: Ревью — `dmg-reviewer` (Opus, high) по чек-листу Ф1, постановка по образцу `inventory/f4/prompt-review.md` `7f098d6`
    - постановка `inventory/f5/prompt-review.md`, отчёт `inventory/f5/review-opus-high.md`: 3 blocker, 3 major, 8 minor — все blocker «добавить ветку» / подмена правила (вне операторов скрипта); правки Sonnet: 9 `it` возвращены + 1 новая строка (stream 512 → 520, course 162 → 164), урок 16 в брифе; повторное ревью — без error, minor доправлены; операторы `diff-mutants.ts` — хвост до ревью Ф6
- [x] Task: Conductor - User Manual Verification 'Аудит backend' (Protocol in workflow.md) `e7634ff` (Автопилот — пройдена, отчёт в git note)

**Приёмка Ф5:** как Ф4; Б-1 по `course`, `stream`, `peer-review`, `questionnaire`, `wish` разобран поимённо.

## Фаза 6: аудит `frontend/` (151 файл), ФР-2, ФР-6 [checkpoint: 6aef6b5]

- [x] Task: Разметка `frontend/*` (flash) `1d0c42c`
    - разметка — `inventory/f6/markup.md` (flash, $0.19, 70 ходов): 151 файл, 2017 тестов; маркер Б-20 скриптом — `inventory/f6/snap-literals.txt` (278 литералов тестов, дословно в снимках превью); из 129 «массовых» сверкой оркестратора оставлено 54 (`inventory/f6/prompt-mass.md`): транзит `ncode`, «ссылок нет», двери и выходы без параметров, экраны без чтений, Б-12, Б-7; Б-20, Б-15, Б-11 — к суждению (условные строки вида — ветки); бриф суждения — `slices/audit-frontend.md`
- [x] Task: `frontend/streams`, `frontend/learning` (Sonnet): Б-20 (транзит по слоям), Б-4 сторис ↔ `scode` `1c96d75` `d08bfbe`
    - массовый проход frontend 2017 → 1958 (flash, $0.05); суждение Sonnet ×3 параллельно: streams 829 → 460 (75 → 51 файл: 22 вида — тексты держат снимки, 2 `ncode` без ветвления), learning 518 → 308; дыры — T-DEBT-27
- [x] Task: `frontend/app`, `courses`, `home`, `mentoring`, `peer-review`, `questionnaire`, `school` (Sonnet); `school-community.scode.test.ts` против `reads` в `scripts/open-school.graph.test.ts` `aea5e7d`
    - суждение Sonnet ×3 параллельно: 1418 → 1257 (mentoring 94, school 23, home 8, courses 63, peer-review 88, questionnaire 92, app 121); `school-community` «UC при открытии не вызываются» удалён (С-14); дыры — T-DEBT-27; сомнения к ревью (двери Б-22 — подмена цели, `confirm` вне снимка) — в брифе
- [x] Task: ФР-6 — `movedTo`, `campaignOf`, `foreign` в `@u7-scl/fe-app/testing` (вход `./testing` проверить), тест-киты фронт-модулей на них (Sonnet) `02db7da35`
- [x] Task: ФР-2 — подписи исходов автора-студента: `school-reviews.view.ts` на общий источник с `review-texts.ts` по `docs/ux.md` §7 (Sonnet; снимки — пересборкой с просмотром разницы)
    - Закрыта до трека коммитом `21a8742d4` (2026-11-27, «Карточка отзыва — одна на отзыв и одна везде»): подписи исходов лежат только в `peer-review/chat/src/shared/review-texts.ts`, `school-reviews.view.ts` показывает общую `ReviewCardText`, снимок превью отзывов о школе берёт подписи из неё. Проверено grep и снимком. Отметка — решение Нурболата (herald `q_0axs9xyme7`, ответ A). Профилю notify не нужен: общее не выносилось.
- [x] Task: Скрипты оркестратора до ревью (как Ф5): `tools/{links,diff-mutants,marks}.ts` на слоях `frontend/<m>` и `platform/ui/src/<m>`; до прогона — операторы `diff-mutants.ts` «подмена правила той же Policy», «`|| <роль соседнего правила>`», «литерал союза в `=== 'x'`» (хвост ревью Ф5, `summary.md` «Хвосты»), проверка на базе Ф5; находки — авторам до ревью `c1e0a93a2` `71ebefa16`
    - операторы: правило/признак → соседнее, `||` соседняя роль, литерал союза; вердикты «снимок» (`docs:gen --check`) и «тип» (`tsc` пакета для `if (!x.ok) return x;`); на `a14374432` ловят blocker 1, 2, 3, 6 ревью Ф5; на HEAD Ф5 — ещё 18 потерь `get-stream.uc.ts:76–79` → возвращены; фронт (3846 мутантов, 1 ч 45 мин): 117 «убиты на базе» → 32 тест-киты, 91 + 1 держит тип, **16 потерь** (литералы союза `stream-enrolled`, `step-done`, `session-texts`) → возвращены; ссылки — 5 неточных имён поправлены; метки — `enrollmentKey` `F.sensitive` ничем → тест меток + обсуждение «метки данных экрана в снимке» `dmg-ui` `8421c0f`; по ходу (вопросы Нурболата): правило «одно знание — одно место» и причина находки / фильтр нового правила — `dmg-core` `569aeef`, `9cbfa57`, `dmg-ui` `4d1a93c`, u7 `2837552f2` (без тегов)
- [x] Task: Ревью — `dmg-reviewer` (Opus, high) по чек-листу Ф1, постановка по образцу `inventory/f5/prompt-review.md` (Б-1 поимённо, мутации «добавить ветку», урок 16 брифа Ф5) `1ce27abed` `9a18ad375` `882903730` `2432c58ab` `df2e8307b`
    - постановка `inventory/f6/prompt-review.md`, отчёт `inventory/f6/review-opus-high.md` (впервые со столбцом «причина»): 6 blocker, 3 major; 5 blocker — урок 16 (код экрана сам делит статус), причина «машина»: оператор «литерал союза» не видел союзы `v.picklist` и захватывал префикс вызова → скрипт исправлен; 1 blocker — `confirm` не в снимке (урок 7) → проводка на действие, `dmg-ui` `fa9b140`; двери без параметров — «цель держит `tsc`» неверно → решение Нурболата A (herald `q_o1tgyc4cri`): таблица дверей на экран (16 экранов), `dmg-ui` `965ecd1` + обсуждение 47; Б-22 без дверей (`roadmap/debt/README.md`); правки Sonnet ×3 шага; повторное ревью — 1 blocker (`study-progress`), его держит снимок превью; повторный прогон «литерал союза» Ф4–Ф6: Ф6 — 19 кандидатов, все держит превью; **Ф4 — 20 потерь в домене** (`inventory/f6/f4-lost-union.jsonl`) → возвращены; `check` 5143 pass
- [x] Task: Conductor - User Manual Verification 'Аудит frontend' (Protocol in workflow.md)

**Приёмка Ф6:** как Ф4; `grep -rn "function movedTo\|function campaignOf\|function foreign\|const movedTo\|const campaignOf\|const foreign" frontend/*/logic/src` пуст; подписи исходов — в одном месте; тексты экранов не изменились (снимки).

## Фаза 7: аудит `runners/assembly`, `scripts/`, `authoring/` [checkpoint: b7efa103e]

- [x] Task: Разметка (flash) `a1bc0867f` `4097f7dd8`
    - разметка — `inventory/f7/markup.md` (flash, $0.26, 132 хода): 49 файлов, 466 тестов; массовый список почти точен — 41 → 40 (`inventory/f7/prompt-mass.md`); массовый проход (flash, $0.02): вердикты Ф1 § 3.3 и D-OS-17 — `scripts/` 318 → 278 (`graph-diff.ts` удалён); суждение — `runners/assembly` (78 `it` к суждению), прочие `scripts/`, `authoring/`
- [x] Task: Первой задачей — `UiAppTestScanner` на `*.scode.test.ts`/`*.ncode.test.ts` (TST-09) и `arch:check` в режим пакета `scripts/agent-gate.ts` (`test-strategy.md` § 3.3) `b7b70b8a9`
    - TDD: red — 2 сцены сканера, 5 тестов гейта; на дереве 79 тестов `scode`/`ncode` без нарушений; `Runner` гейта получает `GateJob` (каталог и скрипт); DISC-OS-31 снят, TST-09 в `process/rules.md`, гейт — `environments.md`, `deepseek.md`; `scripts/` 278 → 281
- [x] Task: `runners/assembly` — все файлы (`u7-app*.test.ts`, `u7-caller-resolver*.test.ts` и прочие): дубль соседнего или дымового (Sonnet) `422cb1992` `93d5f354d`
    - бриф `slices/audit-assembly-scripts.md`; Sonnet параллельно со `scripts/`: 132 → 84 (16 → 14 файлов), 36 мутаций; одно ребро — один тест, UC одного модуля — вниз, oplog — один прогон; T-DEBT-15 «дубли сборки» разобраны поимённо; дыры — T-DEBT-27 (ребро `requestApproved → fulfillWish` — только Def и снимок)
- [x] Task: `scripts/*.test.ts` (27) — по вердиктам инвентаризации C Ф1: проверки архитектуры и тесты скриптов; `authoring/w3school` (6) (Sonnet) `f331b4bd9` `93d5f354d` `8164e9f61`
    - scripts 281 → 273 (формы разбора импорта — `import-targets.test.ts`, Б-3; повторы CLI `dmg-core` — ссылкой на тест пакета), authoring 16 → 14 (один Б-10 ошибочен — возвращён оркестратором); вердикты Ф1 «добавить» — оркестратор: зона `frontend/app/src` у `UiCodeScanner`, фикстуры API-05, API-07 (мутация: без плагинов падают обе); `scripts/` 273 → 276
- [x] Task: Ревью — `dmg-reviewer` по чек-листу Ф1 `b409934c8` `af1337fca`
    - скрипты до ревью: ссылки 0 ошибок; дифференциальные мутации 837 — потерянная защита `eventBus` → возвращена (ложная — сломанный мутант `arch-check.ts:108`); постановка `inventory/f7/prompt-review.md`, отчёт `inventory/f7/review-opus-high.md`: 1 blocker (`bridge` в середине имени), 3 major (проводка ростера в `U7App.callers`, порт репозитория кампаний, якоря тестов Ф8), 9 minor — правки Sonnet: assembly 84 → 85, scripts 276 → 280; вердикт `requestApproved → fulfillWish` — снимка достаточно
- [x] Task: Conductor - User Manual Verification 'Аудит assembly, scripts, authoring' (Protocol in workflow.md) (Автопилот — пройдена, отчёт в git note)

**Приёмка Ф7:** как Ф4; вердикты Ф1 по проверкам архитектуры применены.

## Фаза 8: аудит `runners/u7-bot` (сквозные тесты), ФР-5

- [x] Task: Разметка `runners/u7-bot/tests/**` (flash): e2e ↔ сторис, `scode`, юнит-тесты оболочки (`stale-buttons`, `update-dispatcher`, `telegram-guests`) — совпадения имён, фикстур, строк `10bf5f74f`
    - база: u7-bot 79 файлов, 1214 тестов, 50,05 с; e2e 26 файлов, 272 теста, 46,4 с; `Bun.sleep` 112 (e2e 107); разметка `inventory/f8/markup.md` (flash, $0.30, 114 ходов): 749 `it`, массовых 2 → в суждение (массового коммита нет); бриф `slices/audit-u7-bot.md`
    - хвосты Ф7 до ревью: операторы `diff-mutants.ts` (пустой аргумент, соседний ключ константы, `includes` → первый), фикстуры в копиях, сверка чистого прогона; на HEAD Ф7 — 8 потерь проводки сборки (`DATA_FILES`, `inviteUrl`), держат только тесты бота → якоря брифа, `inventory/f8/assembly-wiring.sh`
- [ ] Task: e2e (26) и integration (Opus; паузы `Bun.sleep` не заменяются — В-5, мера — их число и секунды e2e до → после): оставить там, где e2e — единственный сквозной сценарий пути; Б-4 — дубль нижнего уровня удаляется; сборка миров не меняется (решение 1 spec)
- [ ] Task: остальные тесты раннера (Sonnet)
- [ ] Task: ФР-5 — `tests/mentor/mentor.integration.test.ts` в `backend/stream` (интеграция UC на json-repo) или удалить при равном там; каталог `tests/mentor` удалён (Sonnet)
    - сделано в Ф5 (шаг «группы и smoke»): smoke `backend/stream/src/stream.module.test.ts`, каталог `tests/mentor` удалён, T-DEBT-25 снят; в Ф8 — отметить
- [ ] Task: Ревью — `dmg-reviewer` по чек-листу Ф1
- [ ] Task: Conductor - User Manual Verification 'Аудит u7-bot' (Protocol in workflow.md)

**Приёмка Ф8:** как Ф4; каталога `runners/u7-bot/tests/mentor` нет; у каждого оставленного e2e — путь человека, который больше нигде сквозь стек не проверяется.

## Фаза 9: механика (ФР-7, ФР-8) и финал

- [ ] Task: ФР-7 (flash): `#x` → `private x`, `public` убран в классах `runners/u7-bot/src/infra/**`, `runners/assembly/src/**`; исключения `!runners/…` override CODE-02 в `biome.json` сняты; `bun run check`
- [ ] Task: ФР-8 (flash, затем Sonnet по списку `П-N`/`О-N`): ссылки на требования треков в комментариях (41 файл) — своими словами или `D-NN`; `bun run check`
- [ ] Task: Долг — снять T-DEBT-12, T-DEBT-15, T-DEBT-24, T-DEBT-25, T-DEBT-26, C-DEBT-60, C-DEBT-62 из `roadmap/debt/`; ссылки на них в документах; `bun run docs:gen`
- [ ] Task: Финальный гейт — `bun run check`, `CI=true bun test`: числа и время против базовой линии, триаж красного (workflow «Финальный гейт»)
- [ ] Task: Сверка критериев spec 0–6 — `dmg-reviewer` (Opus); расхождения правил Ф1 с практикой — раздел `summary.md` (критерий 4а)
- [ ] Task: Conductor - User Manual Verification 'Механика и финал' (Protocol in workflow.md)

**Приёмка Ф9:**
- признаки C-DEBT-60 и C-DEBT-62 в своих Корнях пусты; в override CODE-02 нет `!runners/…`;
- записи долга сняты, `docs --check` и ссылки зелёные;
- `bun run check` зелёный; число тестов и время против базы в `summary.md`, рост времени не больше 20 с;
- таблица «модуль: тестов до → после» и строки удалений — полные (критерии 1, 2).

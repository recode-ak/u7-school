# План: `dmg-ui-layout` — раскладка фронта в `dmg-ui`

Spec — [spec.md](./spec.md). Черновик — `dmg-tech-lead` (Opus) по spec и коду обоих пакетов, 2026-11-24.

## Рамка

- **Где работаем.** Фазы 1–2 — репо `~/dev/tools/dmg/dmg-core` (база `v0.7.0`, `0d16cd6`); фазы 3–9 — репо `~/dev/tools/dmg/dmg-ui` (база `v0.5.1`, `b0a3f9c`); фаза 10 — оба. Пути `src/…` ниже — в `dmg-core`, `packages/…`, `checks/…`, `examples/…` — в `dmg-ui`. В u7-school меняется только `conductor/`.
- **Гейт фазы** — в пакете фазы: `bun run check`; где указано — ещё `bun run e2e`, `docs:covers --strict` (`dmg-core`), `bun run browser`, `bun run smoke` (`dmg-ui`). Запускает оркестратор, отчёту исполнителя не верит. Гейт u7-school треком не затрагивается.
- **`dmg-core` внутри трека.** `dmg-ui` ставит его как `git+file:///home/nur/dev/tools/dmg/dmg-core#<SHA>`; правка `dmg-core`, найденная в фазах `dmg-ui`, — новый SHA без релиза, с прогоном гейта `dmg-core`. В `bun.lock` `dmg-ui` до фазы 10 — локальный путь: ничего не пушится.
- **Коммиты.** Пакет — коммиты в его репо после зелёного гейта, по шагам фазы. u7-school — `plan.md` и контрольная точка фазы; SHA коммитов пакетов — в сообщении контрольной точки. Push и теги — только в фазе 10, по ответу Нурболата.
- **Одна фаза — одна сессия**; на границе фазы — сброс (Автопилот, п. 5). Фазы 2, 4, 5, 6, 9 заранее поделены на части: часть — отдельный шаг с коммитом, при нехватке сессии — отдельная сессия. Бриф фазы — `slices/phase-<N>.md`, в начале фазы.
- **TDD:** тест до реализации; тесты затронутых файлов пересматриваются целиком, каждое удаление — строкой «что защищал → где покрыто / почему не нужно» (TST-08).
- **Мандат:** требование не ложится на решение пакета — пересмотреть решение, не обходить. Развилка «пересмотреть или обойти» — один вопрос Fable (Р-15).
- **Документы `dmg-ui`** не ссылаются на spec, фазы и `conductor/` (проверка `track-references`).
- **Роли.** «Автор пакета» и «механик» — `general-purpose` с брифом фазы; перекладка файлов — `migrator`; бриф — `dmg-tech-lead`; red-тесты — `dmg-test-designer`; файлы UI учебного проекта — `dmg-ui-author`; ревью — `dmg-reviewer`; сверка документов — `documentarian`.

**Базовая линия** (чтением, 2026-11-24): `dmg-core` `0d16cd6` — 2193 pass / 0 fail / 179 файлов (итог трека 1). `dmg-ui` `b0a3f9c` — 270 файлов `*.test.ts`, из них 9 `.browser.test.ts`. Числа `check`, `e2e`, `browser`, `smoke` — первые задачи фаз 1 и 3.

## Модели и усилие

| Фаза | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|
| 1. `dmg-core`: слой по модулям | Opus, high | Opus, high | Opus, high | Opus |
| 2. `dmg-core`: отступление, проект без домена | Opus, high | Opus, high | Opus, high; документы — Opus | Opus |
| 3. `dmg-ui`: переход и решения | Opus, high (3b) | — | 3a — flash; 3b — Opus, high | Opus |
| 4. Слои фронта | Opus, high | Opus, high | 4a — Opus; 4b — Opus, high | Opus, high |
| 5. Реестры на модуль | Opus | Opus | Opus (5a, 5b) | Opus |
| 6. Граф без реализаций, единица выноса | Opus | Opus; 6b — high | Opus | Opus |
| 7. Перекладка и `NM-01` | Opus, high (таблица путей) | Opus | `migrator` — flash; `NM-01` — Opus | Opus, только diff и чек-лист |
| 8. Расширение и граница модулей | Opus | Opus | Opus; файлы UI — Sonnet (`dmg-ui-author`) | Opus |
| 9. Документы | — | автор | Opus (гайды выноса — high); 9b, пути и ссылки в существующих гайдах — flash | Opus |
| 10. Сверка, приёмка, релиз | — | — | сверка и приёмка — Fable; правки — Opus; релиз — оркестратор | — |

Sonnet дважды упал на гейте по одной причине — шаг перезапускается на Opus. Отступления от таблицы — строкой в «Пилот ролей» `summary.md`.

**DeepSeek (с фазы 2; Нурболат, 2026-11-24: квоты Claude уходят быстро).** `flash` — DeepSeek через `scripts/pi-role.ts`, правила — [deepseek.md](../../architecture/deepseek.md). На flash идёт только механика по готовой таблице или тестам: переход на SHA (3a), перекладка файлов (7), пути и ссылки в документах (9b). Бриф, red-тесты, код платформы, решения, документы по смыслу и ревью остаются на Opus; файлы UI (8) — на Sonnet (у flash были регрессии видимого поведения, deepseek.md §2). Релиз (10) делает сам оркестратор: промпт дороже работы, а теги и push — по ответу Нурболата.
- **Запуск в репо пакета:** `--cwd ~/dev/tools/dmg/dmg-ui`. Роль `pi-role.ts` берёт из `<cwd>/.pi/agents/`, а у пакетов этого каталога нет — до первого запуска (фаза 3) поправить скрипт, чтобы роль бралась из u7-school, тестом.
- **Гейт после запуска** — `bun run check` пакета (не `agent-gate.ts` u7-school), `git diff --numstat` (нет ли удалённых проверок), grep-критерии брифа.
- **Эскалация:** flash дважды красный по одной причине — шаг уходит на Sonnet, затем на Opus.
- **Учёт:** после фазы со flash — строка в `summary.md` (шаги, $, круги доработок, замечания ревью) и сверка с deepseek.md §5.

## Порядок

1. `dmg-core`: слой поставщика (фазы 1–2).
2. `dmg-ui`: переход на него и решения (фаза 3).
3. Слои, реестры, граф без реализаций (фазы 4–6).
4. Учебный проект: перекладка с `NM-01`, затем расширение с правилами границы модулей (фазы 7–8).
5. Документы, сверка, приёмка, релиз обоих пакетов (фазы 9–10).

Фазы 1–2 дают API, на котором стоит фаза 4 (сцены без домена, слои по модулям поставщика). API `dmg-ui` меняется до перекладки: `migrator` кладёт реестры модулей сразу на итоговые места. `NM-01` и перекладка — одна фаза: репо проверяет им всё своё дерево, старое и новое дерево одним правилом не проходят. Правило «во вспомогательный модуль ведут ≥2 модулей» вводится вместе с расширением набора — на нынешнем наборе оно красное. Документы — после кода: ссылки ведут на новые файлы.

---

## Фаза 1: `dmg-core` — слой по модулям поставщика и свой вход слоя [checkpoint: 83c5af4]

Р-3 а, б. Поставщик объявляет слой по своим модулям со своим входом и доступом «только свой модуль».

- [x] Task: Базовая линия `dmg-core`
    - [x] `bun run check` и `bun run e2e` на `0d16cd6`; числа и время — в этот план
    - Итог (2026-11-24): `check` — зелёный, 2193 pass / 0 fail / 179 файлов, 4290 `expect`, 22 с (тесты 12,8 с); `e2e` — ok, 17 с
- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-1.md`
    - [x] Форма `SourceLayer` (модули поставщика, вход слоя, режим «только свой модуль») и структурный `LayerPlace.module`; сверка префикса ID у `LayerAccess.rule` (ARC-13)
    - [x] Раздел образца `screen` на описание (ось платформы приложения) и исполнение (по модулям поставщика)
    - [x] Текст `D-110`: «Сценарии» (`GR-01`, `GR-02`), «Цена», «Что сломано»; таблица судьбы тестов
    - Тактические Т-1…Т-4 — по рекомендации (бриф, «Решения оркестратора»): Р-3 в–е — `D-111`; `others: 'none'` — на игрушечном поставщике; каталог `{m}` без модуля — в фазу 2
- [x] Task: Red-тесты `layer-map` и `layer-checker` (`dmg-test-designer`) — в коммите реализации (red-коммит отдельно не делается)
    - [x] `{m}` по модулям поставщика; каталог, совпавший с модулем `AppDef`
    - [x] Свой модуль — любой файл, чужой — нарушение; чужой модуль того же слоя — только через вход слоя (ссылка слоя на себя в `sees`)
    - [x] `dependsOn` к слою по модулям поставщика не применяется; префикс ID у доступа
    - Red: 549 pass / 19 fail (`src/arch`, `src/testing/example`) — R1–R17, переписанный `:870`, загрузка `screen.test.ts`; R18 — разрешающий, зелёный
- [x] Task: Реализация (автор пакета) — `dmg-core@41f0623`
    - [x] Тип слоя, `LayerMap`, `LayerChecker`; образец `screen`, `ScreenArch`
    - [x] `D-110` в `docs/decisions.md`
    - Итог: 2215 pass / 0 fail / 179 файлов (2193 + R1–R18 + 4: описание не видит сборку; `'none'` с `entries` — отказ; `'none'` с `own`; корень слоя при `'none'`), удалений нет; `check`, `e2e` зелёные
- [x] Task: Ревью (`dmg-reviewer`) — без `error`; 2 warning, вопрос и 3 nit внесены в `41f0623`; R15 оставлен (ловит конфликт префикса только через ID доступа)
- [x] Task: Conductor - User Manual Verification 'Фаза 1: dmg-core — слой по модулям поставщика' (Protocol in workflow.md)

**Критерии приёмки:**
- `bun run check` и `bun run e2e` `dmg-core` зелёные;
- именованный тест на каждую подзадачу red-тестов;
- `ArchChecker.of(ScreenArch)` чист со слоями по модулям `screen`;
- новых упоминаний `dmg-ui` нет: `git diff 0d16cd6 | rg '^\+.*dmg-ui'` пуст.

## Фаза 2: `dmg-core` — отступление через долг, проект без каталогов фреймворка, документы [checkpoint: 9d66ddaa1]

Р-3 в, г, д, е. Части: 2a — код, 2b — документы.

- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-2.md`
    - [x] Вход реестра долга в `ArchApp`, место у нарушения, пометка «отступление разрешено» у правила слоя поставщика
    - [x] Форма «домен пакетом»: нет мест фреймворка, `FileChecker` не запускается
    - [x] ARC-16 — замыкание входа графа в `single`; экспорт фикстуры `Monorepo` из `dmg-core/testing`
    - [x] Каталог по шаблону `{m}` без модуля — нарушение ARC-13 (Т-3 брифа фазы 1); D-106…D-109 без ссылки на трек
    - Решения Б-1…Б-13; В-1 → A (только отступления, `DebtChecker` отдельно); `docs:covers --strict` красный уже на базе — закрывает 2b; ожидаемо R19–R41, 2235 pass
- [x] Task: Red-тесты (`dmg-test-designer`) — в коммите реализации (red-коммит отдельно не делается)
    - [x] Импорт с записью долга проходит; без записи — нарушение; запись без нарушения — нарушение; запись на ARC-06/07/08 не подавляет
    - [x] Проект без `layout`: `arch:check` проходит, импорт пакета домена слоями не проверяется
    - [x] `single`: вход графа доходит до реализации — ARC-16
    - Red: 2212 pass / 15 fail / 2227 тестов — R19–R40 (R39 охранный, зелёный), R34/R35 переписаны, ожидания `layer-checker.test.ts:1194`, `:1317`; R41 — шаг `e2e`
- [x] Task: 2a — реализация (автор пакета) — `dmg-core@4ab3899`
    - Итог: 2235 pass / 0 fail / 181 файл, удалений нет; `check`, `e2e` зелёные; R22 — правка фикстуры тест-дизайнером (`undefined` → значение по умолчанию)
- [x] Task: 2b — документы (автор пакета) — `dmg-core@eaa30f2`
    - [x] `rules.md` (ARC-12, ARC-13, ARC-16), `guides/graph-extension.md` (слой по модулям, вход, отступление, проект без домена), `reference/layers.md`, `concepts/layers.md` («Почему так»)
    - [x] `D-111` (Р-3 в–е) с «Что сломано»; `verified:` у затронутых документов
    - [x] Из ревью фазы 1: `graph-extension.md` §4 «Образец» (`:62-63` — два слоя `screen`/`screen-code`), шаг 5 и ловушки; `covers` + `src/testing/example/screen-code/**`; `guides/index.md:5`, `llms.txt:37`, `README.md:105` — `screen-code/`
    - Итог: `check` (2235 pass), `docs:covers --strict`, `e2e` зелёные; D-111 уточнён под код; «реализаций» → «реализаций фреймворка» в ARC-13
- [x] Task: Ревью (`dmg-reviewer`) — без `error`; правки — `dmg-core@4fb9e13`: тест R42 (`others: 'none'` с `debt`), CODE-04 ×3, ловушка `debt` в `graph-extension.md` §6, устаревший glob в ARC-12, `DEBT-6` (`DebtChecker` не сверяет `idPrefix`, было до фазы); итог 2236 pass
- [x] Task: Conductor - User Manual Verification 'Фаза 2: dmg-core — отступление через долг и проект без домена' (Protocol in workflow.md)
    - SHA фазы: `dmg-core@4fb9e13` (2a `4ab3899`, 2b `eaa30f2`, ревью `4fb9e13`) — для 3a

**Критерии приёмки:**
- `check`, `e2e`, `docs:covers --strict` `dmg-core` зелёные;
- тесты критерия 1 spec на образце `screen`;
- `rg dmg-ui src docs skills agents` — новых вхождений нет;
- `version` не меняется (тег — фаза 10); SHA — в этом плане.

## Фаза 3: `dmg-ui` — переход на новый `dmg-core` и решения [checkpoint: 822d0cf]

`dmg-ui` зелёный на новом `dmg-core`; решения и каталог правил — контракт для фаз 4–9.

- [x] Task: Базовая линия `dmg-ui`
    - [x] `bun run check`, `bun run browser`, `bun run smoke` на `b0a3f9c`; числа — в этот план
    - Итог (2026-11-25): `check` — зелёный, 5294 pass / 0 fail / 261 файл, 17081 `expect`, 22 снимка, 12 с (тесты 8,4 с); `browser` — 43 pass / 9 файлов, 24 с; `smoke git+file:///…/dmg-ui#v0.5.1` — ok, 11 входов, 5 с
    - Ловушка для фазы 10: `smoke` требует у `devDependencies.dmg-core` адрес `git+…#v*` — на SHA из 3a он откажет до тега `dmg-core` `v0.8.0`
- [x] Task: `pi-role.ts`: роль из u7-school при `--cwd` в чужом репо (TDD; до первого запуска flash)
    - Роль — всегда `.pi/agents/` u7-school (`PiRoleRun.roleFile`); неизвестная роль — отказ до запуска pi; +2 теста
- [x] Task: 3a — переход (механик, flash) — `dmg-ui@1d59f6c`
    - [x] `devDependencies` → `git+file:///…/dmg-core#<SHA фазы 2>`, `peerDependencies` → `^0.8.0`
    - [x] Глубокие импорты образца `screen` (`ui-graph-provider.test.ts`); текст о `todo/contract.ts` в `decisions.md`
    - Итог: база была `dmg-core` `v0.6.3` (не 0.7.0); импорты `screen` не менялись (файлы на месте); правки — запретные сегменты клиентской сборки `examples/web` (`app/` → `backend/`, `runner/` → `runners/`) и их тесты (+1 `expect`), пути в D-UI-93 (оркестратор) и в «Нужно от `dmg-core`». `check` 5294 pass / 261 файл, `browser` 43 pass; flash — 33 хода, $0.04, 1 круг
- [x] Task: 3b — бриф (`dmg-tech-lead`) — `slices/phase-3.md`
    - [x] Тексты `D-UI-116…`: оси и слои фронта; реестры на модуль и граф без реализаций; папки сторис, граница модулей, вспомогательный модуль, `NM-01`; переиспользование и отступление; `GR-UI` и форма решения
    - [x] Пометки «Заменено» и «Уточнено»: D-UI-1, 6, 32, 50, 58, 110, 112, 113 и решения о `presents`, UI-06, CH-01
    - [x] Номера правил `UI-28…` и какое из них допускает отступление
    - Решений шесть: D-UI-116…D-UI-121 (D-UI-121 — учебный проект, сейчас: В-2 → A); пометки у 23 записей; правила UI-28…UI-37, отступление — только UI-32; В-1, В-2 → A, Б-5 принято
- [x] Task: Решения и каталог правил (автор пакета) — `dmg-ui@715af54`
    - [x] `decisions.md`: шапка (цель, правило пересмотра, поля «Сценарии» и «Цена»), решения
    - ~~`rules.md`: строки новых правил, новый способ проверки UI-06 и CH-01 — целевое состояние~~ — снято (бриф, В-1 → A): `RuleCatalog` требует ID в коде, строки — с кодом в фазах 4, 6, 8; номера — в D-UI-117…D-UI-120
    - [x] `docs/concepts/frontend-layers.md` — назначение и реестр «Сценарии роста» `GR-UI-01…07` (бриф, Б-3)
    - [x] Цель пакета в `README.md`
    - Итог: тексты брифа без отклонений; `check` 5294 pass / 261 файл; критерии брифа 2–8 сходятся; к фазе 9 — `README.md:5` (учебный набор в `packages/core/testing/example`) станет неверной после D-UI-121
- [x] Task: Строка реестра `GR-UI` в `conductor/architecture/numbering.md` (u7-school)
- [x] Task: Ревью (`dmg-reviewer`): решения против мандата — нет костылей, у каждого усложнения есть сценарий
    - 1 error (ARC-14 не держит npm-подпути — и в spec), 6 warning, 8 nit — правки `dmg-ui@cc4fe90`; В-С1 «UI-37 и меню» → A по таймауту (`q_gm5ehmt6uk`): переходы из корневых сторис набора не учитываются; строка UI-37 для фазы 8 в брифе поправлена
    - Разовый 1 fail в одном прогоне автора, далее 11 прогонов зелёные — нестабильный тест, не пойман
- [x] Task: Conductor - User Manual Verification 'Фаза 3: dmg-ui — переход и решения' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@cc4fe90` (3a `1d59f6c`, решения `715af54`, ревью `cc4fe90`); `dmg-core@4fb9e13` без изменений

**Критерии приёмки:**
- `bun run check` `dmg-ui` зелёный, число тестов равно базовой линии;
- `git diff --stat b0a3f9c -- packages examples` — только правки 3a;
- у каждого нового `D-UI` есть «Сценарии» и «Цена»; номера правил закреплены в D-UI-117…D-UI-120, `rules.md` не менялся (В-1).

## Фаза 4: `dmg-ui` — слои фронта [checkpoint: 62220b3]

ФР-3. Части: 4a — сцены без домена, 4b — слои и правила.

- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-4.md`
    - [x] Имена слоёв, оси, `sees` и `seenBy` по таблице видимости spec; канал поверх канала (`telegram` над `chat`); отказ имён `app` и `<канал>-kit`
    - [x] Форма сцен `ArchApp` без домена; `RuleCatalog` по `rule: 'UI-NN'`
    - [x] Учесть: `ArchApp.debt` принимает только префикс `DEBT` или `<X>-DEBT`, а `DebtChecker` не сверяет `idPrefix` (DEBT-6 `dmg-core`) — серия `DEBT-UI` молча пропадёт; реестр долга мини-проекта UI-32 — с допустимым префиксом (бриф фазы 3, расхождение 7)
    - Итог: 13 мест `...ExampleArch` (не 9); `dmg-core` не меняется; DEBT-6 не срабатывает (`ArchApp.debt` отказывает исключением, `DebtChecker` в `dmg-ui` не запускается), префикс мини-проекта — `C-DEBT` (Б-10); фронт ↔ бэк — вариант мини-проекта с `layout` (Б-11); `UiGraphSpec.channels` обязателен; Т-1…Т-6 → A, стратегических нет; `numbering.md` §1 — пример суффикса без `C-DEBT-UI`
- [x] Task: 4a — сцены без домена (автор пакета) — `dmg-ui@3a17420`
    - [x] `ui-arch.ts`, `telegram-graph-scene.ts`, четыре `sceneOf`, три учебных `.arch.ts`; без слоёв, гейт зелёный
    - Итог: 13 мест, `scene/scene-entry.ts`; `check` 5294 pass / 261 файл; сверх брифа — комментарий `example-dialog.arch.test.ts:6`; устаревший комментарий «`ExampleArch`» в `checks/core-import-scanner.ts:235`, `:367` — в 4b
- [x] Task: 4b — red-тесты на мини-проекте во временном каталоге (`dmg-test-designer`)
    - [x] Каждая строка таблицы видимости — разрешённый и запрещённый импорт
    - [x] Импорт между модулями с записью долга и без; отказ имён модулей
    - Итог: +30 тестов, 24 red по сути; каналы в тестах ядра — `dialog`/`voice`/`site` (`ChannelWordScanner`, D-100)
- [x] Task: 4b — реализация (автор пакета) — `dmg-ui@d62bb72`
    - [x] `UiGraphProvider.layers()`, параметр каналов, правила; `RuleCatalog`
    - [x] Каталоги слоёв у сцен и учебных `.arch.ts`
    - Итог: `UiLayers`, `UiGraphSpec.channels` обязателен; `check` 5324 pass / 262 файла; тесты не правились; `rules.md` — раздел «Слои фронта»
- [x] Task: Ревью (`dmg-reviewer`)
    - 0 error, 3 warning, 4 nit — все приняты, правки `dmg-ui@62b30ac` (5325 pass / 262 файла); цикл баз каналов — в фазу 9 (D-UI-117)
    - Удалён тест (TST-08, для `summary.md` фазы 10): «ui: импорт своего каталога — без нарушений» — защищал «ui видит разрешённое» → покрыт тестом «ui, fe-app, канал модуля и kit видят kernel и contract.ts» (`ui-layers.test.ts`); был слепым: свой каталог слоя свободен в `LayerChecker.sameLayer`
- [x] Task: Conductor - User Manual Verification 'Фаза 4: dmg-ui — слои фронта' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@62b30ac` (4a `3a17420`, 4b `d62bb72`, ревью `62b30ac`); `dmg-core@4fb9e13` без изменений; Автопилот — проверка оркестратором

**Критерии приёмки:**
- `bun run check` `dmg-ui` зелёный;
- именованный тест на каждый пункт критериев 2 и 3 spec и на отказ имён (критерий 6) — на мини-проекте;
- в отчётах `arch:check` сцен нет строк `ARC-13`.

## Фаза 5: `dmg-ui` — реестры на модуль [checkpoint: df0275b]

ФР-4. Части: 5a — код экранов и исполнитель, 5b — представления и каналы.

- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-5.md`
    - [x] Классы реестра модуля и сборки; ключ — Def, идентификаторы — в сборке; перекрытие `over` у модуля
    - [x] Таблица судьбы тестов полноты (`code-loaders`, UI-06)
    - Итог: сборки `AppCodeLoaders`/`AppChatViews`/`AppPageViews`/`AppExampleViews` на `ModuleRegistries`, проверка — `UiCompleteness` (UI-06); модули приложения — хозяева сторис, их экранов, уведомлений и экранов входов (Б-4); мост графа до фазы 6 — `presented()` у сборок (Б-8); `PageClient`, `ChatExamples` — в 5a (потребители кода); `UiServer` кода не берёт — `UiNotifier`; D-UI-118 правится на месте (Б-13); Т-1…Т-8 → A, стратегических нет
- [x] Task: 5a — red-тесты и реализация (`dmg-test-designer`, автор пакета) — `dmg-ui@0b85398`
    - [x] `CodeLoaders` модуля; сборка: нет реестра, лишний, два реестра одного модуля — отказ с именами
    - [x] `ScreenRuntime`, `UiServer`, `ScreenPreview`, `ExamplePreview`, `RuntimeKit`, `ui-cut-scene`
    - Итог: `UiCompleteness`, `ModuleRegistries`, `AppCodeLoaders`; сверка области у `ScreenRuntime`, `ScreenPreview`, `UiNotifier`, `Conversations`; `PageClient`, `ChatExamples` — тип сборки; `check` 5354 pass / 263 файла (+29 тестов, удалений нет), `browser` 43/9; D-UI-118 правлен на месте
- [x] Task: 5b — red-тесты и реализация (`dmg-test-designer`, автор пакета) — `dmg-ui@3abf090`
    - [x] `ChatViews` (`of`, `over`), `PageViews`; беседа, `PageClient`, `ChatExamples`, рендереры
    - [x] Привязки примера — реестры по модулям, на старых местах
    - Итог: `AppChatViews`, `AppPageViews`, `AppExampleViews`; `ExampleViews` по модулю; мост графа — `presented()` у сборок до фазы 6; `check` 5370 pass / 265 файлов (+16, удалено 9 по TST-08 — бриф, «Отчёты»), `browser` 43/9, снимки без изменений
- [x] Task: Ревью (`dmg-reviewer`) — `dmg-ui@bfe38bc`
    - 0 error, 1 warning, 5 nit; принято: дубль-тест «AppChatViews: вне приложения» удалён (→ A-02), помощник `withTodo`, перенос JSDoc; `check` 5369 pass / 265 файлов
    - В фазу 7: правила «вне модуля»/«два для» — в одном месте (L-02, L-03), у остальных реестров — тест на связку; общий помощник фильтра `required(app)` — только в `testing`
- [x] Task: Conductor - User Manual Verification 'Фаза 5: dmg-ui — реестры на модуль' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@bfe38bc` (5a `0b85398`, 5b `3abf090`, ревью `bfe38bc`); `dmg-core@4fb9e13` без изменений; Автопилот — проверка оркестратором

**Критерии приёмки:**
- `bun run check` `dmg-ui` зелёный;
- тесты критерия 5 spec, кроме CH-01;
- у каждого прежнего теста полноты — новый или строка «где покрыто»;
- `rg 'CodeLoaders\.of\(.*Set|ChatViews\.of\(.*Set|PageViews\.of\(.*Set' packages examples` пуст.

## Фаза 6: `dmg-ui` — граф без реализаций и единица выноса фронта [checkpoint: 029dc4d]

ФР-5, ФР-9. Части: 6a — граф, 6b — тест единицы выноса.

- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-6.md`
    - [x] Судьба тестов UI-06 и CH-01; класс проверки CH-01 в `dmg-ui/chat-ui/testing`
    - [x] Фикстура единицы выноса: `Monorepo` из `dmg-core/testing`, `dmg-ui` — заглушка с `exports`
    - Итог: CH-01 — класс `ExampleLimits` (`testing/limits/`, вход `dmg-ui/chat-ui/testing`) на `AppChatViews` и `ChatExamples`, вызов — E-01, E-02; `ChatExamples` — во вход `testing`; `StubViewProvider` удаляется; строки UI-06 и CH-01 — раздел «Проверки единицы» `rules.md`; 6b — `ui-layers.units.test.ts` на `Monorepo`, U-01…U-06, `dmg-core` без правок; В-1 → A по таймауту (DEBT-UI-60), Т-1…Т-8 → A
- [x] Task: 6a — red-тесты и реализация (`dmg-test-designer`, автор пакета) — `dmg-ui@6f28acf`
    - [x] `ChatGraphProvider` и `PageGraphProvider` без `views` и `examples`; `presents` удалён из видов, поставщиков и `UiGraphReader`; правило графа UI-06 удалено
    - [x] CH-01 — класс проверки, вызов в тесте единицы
    - [x] DEBT-UI-23 снят из `debt.md` строкой «где покрыто» (асинхронная сборка `ArchApp` нужна была только CH-01 в графе; бриф фазы 3, расхождение 8)
    - Итог: `ExampleLimits` (`readonly id = 'CH-01'`) и `ChatExamples` — `chat-ui/testing/limits/`, вызов — E-01, E-02; `StubViewProvider` удалён; `rules.md` — раздел «Проверки единицы»; D-UI-118 правлен на месте, DEBT-UI-60 (В-1 → A); `check` 5358 pass / 265 файлов (−15 по TST-08, +4), `browser` 43/9; DEBT-UI-23 → сборка `ArchApp` синхронна, `await` верхнего уровня — только `main.ts` примеров
- [x] Task: 6b — тест единицы выноса (`dmg-test-designer`) — `dmg-ui@38b0bac`
    - [x] Пакеты Р-11 проходят ARC-14…16
    - [x] Ловится: описание объявляет реализацию фронта; вход графа доходит до представления; канал модуля → чужой модуль мимо `exports`; необъявленная зависимость
    - Итог: `packages/core/src/graph/ui-layers.units.test.ts`, U-01…U-06 на `Monorepo` из `dmg-core/testing`, зелёные сразу (характеризация); `dmg-core` без правок; `check` 5364 pass / 266 файлов; находка — у нарушений ARC-14…16 `Violation.file` пуст (отбор по тексту строки), в фазу 10
- [x] Task: Ревью (`dmg-reviewer`) — `dmg-ui@4e73407`
    - 0 error, 1 warning, 4 nit — приняты все: плейсхолдеры и якорь `rules.md`, `readonly` у `ExampleLimits.check`, `fileLinesOf`, U-07 (UI-32 по имени пакета); `check` 5365 pass / 266 файлов
    - В фазу 9: устаревшие места гайдов (`channel-package.md`, `messenger-package.md`, `web-channel.md`, D-UI-58) — бриф, «Что берут следующие фазы»; в фазу 10: `Violation.file` у ARC-14…16 в `dmg-core`
- [x] Task: Conductor - User Manual Verification 'Фаза 6: dmg-ui — граф без реализаций' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@4e73407` (6a `6f28acf`, 6b `38b0bac`, ревью `4e73407`); `dmg-core@4fb9e13` без изменений; критерии приёмки — `check` зелёный, `rg presents|presentedBy|presented()` пуст, CH-01 ловит превышение (C-01, C-03, C-07), тест единицы зелёный; Автопилот — проверка оркестратором

**Критерии приёмки:**
- `bun run check` `dmg-ui` зелёный;
- `rg -n "presents|presentedBy|presented\(\)" packages examples` пуст;
- CH-01 ловит превышение лимита тестом единицы;
- тест единицы выноса зелёный.

## Фаза 7: `dmg-ui` — учебный проект: перекладка и `NM-01` [checkpoint: 3c255abcb]

ФР-7, ФР-8 (перекладка). Один гейт в конце. В-1 и В-2 spec решены: web в проекте один — DOM, проект — `packages/example/`.

- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-7.md`
    - [x] `packages/example/`, вход `dmg-ui/example`, направление «тестовый код пакетов → `example`» — по D-UI-121 (уточнение, если таблица путей разойдётся); `dmg-ui/testing` без набора, `RuntimeKit` — на `dmg-ui/example` (В-2)
    - [x] Каналы `chat`, `telegram`, `web` (DOM); текстовый набор web — внутренняя фикстура тестов `web-ui`, `DEBT-UI-42` — новое место (В-1); раннеры Telegram, web, приёмка
    - [x] Таблица «старый путь → новый» по всем файлам (около 200); `ArchApp` проекта со слоями и `graphEntry`
    - [x] `tsconfig` (DOM для web), скрипты `example:*`, `browser/`
    - [x] Зоны `checks/` (`PackageManifest`, `PackageDirections`, `CoreImportScanner`, `ExampleZoneScanner`, `BrowserGlobals`, `DomSink`): что снимается со строкой «где покрыто», что остаётся; `guide-tasks`, `docs-links`
    - Итог: 225 файлов в таблице путей (вызовы 1, 2a–2c); `packages/example/src/{platform/ui,frontend,runners}`, раннеры `dialog`, `tg-bot`, `web`; приёмка — в корне репо; два `ArchApp` (`dialog`, `web`) с общими местами и `<имя>.graph.ts`; `web-kit` и `telegram-kit` — уже в Ф7 (замыкание видов); `UiNamesLayout` — поля `ui`/`logic`/`channels`/`kits`/`shells` (Б-21); коммиты A (шаг 0 + вызов 1), B (вызов 2 + проверки репо), C (`NM-01`); стратегических вопросов нет, Т-1…Т-12 → A
- [x] Task: Перекладка (`migrator`, flash, два вызова: набор и привязки; запускаемые примеры → раннеры) — `dmg-ui@9560c36`, `8c8eb7c`
    - [x] `git mv` по таблице; импорты потребителей (около 130 файлов); снимки; ссылки в документах
    - Итог: A `9560c36` — шаг 0 `PackageDirections` (Opus) + вызов 1 flash ($0.18, 0 кругов), `check` 5387/266; B `8c8eb7c` — вызов 2 flash (186 переносов) + шаг 3 проверки репо и TST-08 (Opus): `*` в зонах CoreImportScanner, зоны слоёв фронта и раннеров, `staysInZone` снят, V-03/P-03/E-03 удалены; `check` 5368/266, `browser` 43/9, проба и `example:web` стартуют, снимки R100; отчёты — бриф, «Отчёты»
- [x] Task: Red-тесты `UiFileNames` (`dmg-test-designer`) — в коммите `dmg-ui@00a21a6`
    - [x] Новые зоны; общий экран и экран одной сторис — по импортам `.story`; глубина; `.scode` в описании; зеркало дерева в `logic` и канале
    - Итог: `ui-file-names.test.ts` пересмотрен целиком, 48 → 75 (сценарии 1–24 брифа, удалённых без замены нет); ARC-16 на сборке видов — характеризация, зелёный сразу
- [x] Task: `NM-01` и гейт репо (автор пакета) — `dmg-ui@00a21a6`
    - [x] `UiFileNames`; проверка репо на новых зонах; `arch:check` проекта — в `check`
    - [x] Пример теста потребителя в `naming.md` §7
    - Итог: `UiNamesLayout` Б-21; классы `UiNamesZones`, `UiScreenStories`, `UiFilePlace`; LAYOUT репо — 0 нарушений; `arch:check` проекта — `example-*.arch.test.ts` в `bun test`; `check` 5396/266, `browser` 43/9
- [x] Task: Ревью (`dmg-reviewer`): diff с `-M`, чек-лист «путь ↔ таблица» — `dmg-ui@2a2da7a`
    - 0 error, 3 warning, 4 nit: браузерные зоны web — `forbiddenPaths` на чужие каналы и раннеры (`*` в путях зон), тест web-графа на узлы `dialog`, причина исключений ARC-09 в `rules.md`; слияние тестов `PackageDirections` (−11), лишний `ArchChecker` убран; `check` 5389/266, `browser` 43/9
- [x] Task: Conductor - User Manual Verification 'Фаза 7: dmg-ui — перекладка учебного проекта' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@2a2da7a` (A `9560c36`, B `8c8eb7c`, C `00a21a6`, ревью `2a2da7a`); `dmg-core@4fb9e13` без изменений; критерии приёмки — `check` и `browser` зелёные, `example:tg:probe` и `example:web` стартуют, grep старых путей (с `(?!-world)`) — только история `decisions.md` и проза `naming.md`, NM-01 на проекте — 0 нарушений, `arch:check` проекта в `check`, перекладка и `NM-01` — разные коммиты; Автопилот — проверка оркестратором

**Критерии приёмки:**
- `bun run check` и `bun run browser` `dmg-ui` зелёные; `example:tg:probe` и `example:web` стартуют;
- старые пути остались только по таблице брифа: `rg 'testing/example|examples/(web|tg-bot)/src' packages examples acceptance browser checks docs llms.txt README.md package.json`;
- тесты критерия 7 spec; `arch:check` учебного проекта чист;
- коммиты: перекладка и `NM-01` — отдельно.

## Фаза 8: `dmg-ui` — расширение учебного проекта и граница модулей [checkpoint: 64599c3de]

ФР-6, ФР-8 (формы).

- [x] Task: Бриф фазы (`dmg-tech-lead`) — `slices/phase-8.md`
    - [x] Состав: второй раздел с `leads` в `users`; общий экран в `shared/` модуля; кирпич через `public.ts`; `web-kit`; `TaskLines` → `logic` модуля `todo`
    - [x] Правила графа: экраны сторис — её модуля; переход, исход и ссылка уведомления в чужой модуль — только `start`; вспомогательный модуль — ≥2 модулей; свойство узла `uiModule`
    - [x] Тесты состава без счёта узлов; памятка «как добавить вид»
    - Итог: второй раздел — `profile` (`checkProfile` → `viewUser`), только в `exampleDialog`; кирпич `AccountStatus` — `users/chat/public.ts`; 13 файлов DOM-помощников → `web-kit`, `chat-kit` не создаётся; UI-35 (экраны модуля), UI-36 (исход и ссылка уведомления), UI-37 (вспомогательный) + `section` у `uiModule` через `UiSections`; отказ сторис `shared`; копия проекта — K-01…K-08; коммиты A (тесты состава) → B (расширение, проба DEBT-UI-58) → C (правила) → D (ревью); стратегических нет, Т-1…Т-14 → A; `dmg-core` без правок
- [x] Task: Red-тесты (`dmg-test-designer`) — тесты состава в `dmg-ui@ce9db6f` (A), правила — в коммите C `502bb48`
    - [x] Правила графа на сценах
    - [x] Нарушения критерия 2 spec на копии учебного проекта во временном каталоге; отступление с записью долга и без
    - Итог: A — 15 файлов тестов состава на свойства (проба шага 2: 54 → 3 разрешённых красных), −2 (слияние, удаление счёта рёбер), `check` 5387/266; правила — S-01…S-08, R35/R36/R37, P-01, P-02, K-01…K-08 (K — зелёные сразу), помощник `UiSetScene`; red 10 fail по нужным причинам
- [x] Task: Реализация (автор пакета; файлы UI — `dmg-ui-author`) — `dmg-ui@2154ecf` (B), `502bb48` (C)
    - [x] Правила, свойство узла; расширение проекта
    - [x] Тесты состава — на свойства; `DEBT-UI-13` и `DEBT-UI-58` сняты из `debt.md`
    - Итог: B (Sonnet) — раздел `profile` (`checkProfile` → `viewUser`, только `exampleDialog`), кирпич `AccountStatus` через `users/chat/public.ts`, `TaskLines` → `todo/logic/shared`, 12 DOM-помощников → `web-kit`, реестры в пяти сборках; `check` 5394/267, `browser` 43/9, снимки — только `mainMenu start`; C (Opus) — `UiSections`, `section`, UI-35…37, отказ сторис `shared`, `rules.md`, памятка §10 `story-screen-notification.md`, `debt.md`; `check` 5423/272, `browser` 43/9
- [x] Task: Ревью (`dmg-reviewer`) — `dmg-ui@20782bf`
    - 0 error, 3 warning, 7 nit — приняты все: определение раздела (вопрос `q_uhfueaff6u` → A, Нурболат: раздел — сторис, в которую ведут только корневые или никто; D-UI-119 уточнён, S-05, S-09); `DEBT-UI-61` (`ModuleSpecifiers` берёт спецификаторы из комментариев); памятка; `SHARED_FOLDER` в `core/src`; `check` 5424/272, `browser` 43/9
    - В фазу 9: `decisions.md:166` (D-UI-13 «27 правил»); устаревший §9 `story-screen-notification.md`; «Что сломано» — UI-35…37, `section`, сторис `shared`, пути `web-kit` и `TaskLines`; кто читает `section` (MCP, документация по графу)
- [x] Task: Conductor - User Manual Verification 'Фаза 8: dmg-ui — расширение учебного проекта' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@20782bf` (A `ce9db6f`, B `2154ecf`, C `502bb48`, ревью `20782bf`); `dmg-core@4fb9e13` без изменений; критерии приёмки — `check` и `browser` зелёные, `example:tg:probe` и `example:web` стартуют (B), тесты критериев 2, 3, 6, 8 (K-01…K-08, S/R35–37/P-01/P-02, `section` на учебном проекте), чисел состава в тестах нет; Автопилот — проверка оркестратором

**Критерии приёмки:**
- `bun run check` и `bun run browser` `dmg-ui` зелёные;
- тесты критериев 2, 3, 6, 8 spec;
- в тестах состава нет чисел узлов и рёбер — по списку брифа;
- приёмка на двух каналах и запускаемые примеры работают.

## Фаза 9: `dmg-ui` — документы

ФР-10…13. Автор — оркестратор в своей сессии (как фаза 7 трека 1). Части: 9a — концепт, справочник, новые гайды; 9b — существующие гайды, вход документации, «Что сломано».

- [x] Task: 9a — концепт и справочник — `dmg-ui@76cbe05`
    - [x] `docs/concepts/frontend-layers.md` по шаблону `dmg-core`: схема, «Как это работает», `GR-UI-01…07` со статусом, «Почему так»
    - [x] `reference/naming.md`: дерево, виды и точки регистрации, имена пакетов, проверка
    - Итог: бриф — `slices/phase-9.md` (входы фаз 3–8 со статусом); концепт — 7 шагов, таблица «экран / сторис / модуль», 11 строк «Почему так»; `naming.md` §1–§6, §8 на трёх деревьях, пакеты `monorepo`; `check` 5424/272
- [x] Task: 9a — новые гайды — `dmg-ui@645a595`
    - [x] `guides/extract-frontend-module.md`, `guides/shared-brick.md`: шапка «вживую не проверено», по шагам «держит проверка структуры / пишется руками»
    - Итог: вынос пары и канала целиком — 8 шагов «машина / руками», канал на базе, оболочка разработки, CH-01 через DEBT-UI-60; кирпич — `kit`, `public.ts`, карточка, веб-компонент, отступление UI-32; ссылки из концепта и `naming.md`; `check` 5424/272
- [x] Task: Проверка ID `GR-UI-NN` в `RuleCatalog` (TDD) — `dmg-ui@a12924b`
    - Итог: `RuleCatalog.checkScenarios` — каждое `GR-UI-NN` из `packages`, `checks`, `docs`, `README.md`, `llms.txt`, `debt.md` объявлено строкой таблицы реестра концепта; red 6 fail → green; мутация `GR-UI-99` в гайде роняет тест по репо; строка в `rules.md` «Вспомогательные проверки»; `check` 5430/272 (+6)
- [x] Task: 9b — существующие гайды и вход — `dmg-ui@3f9b9d1`, `f9679d1`, `2d64c87`
    - [x] Шесть гайдов — новые пути (flash, по таблице фазы 7) и API (оркестратор); уточнения заготовки §3.7 (уведомление, `refresh`, области; MCP и документация по графу)
    - [x] `README.md`, `llms.txt`, `debt.md`; «Что сломано в `0.6.0`»; пометки решений
    - Итог: flash не нужен — пути перевела фаза 7, остаток — API (Opus); гайды на реестрах модуля и графе без `presents`; цикл баз каналов — отказ поставщика (TDD); D-UI-122 «Что сломано в `0.6.0`»; README/llms.txt под `0.6.0`; DEBT-UI-5 → DEBT-UI-61; `check` 5432/272
- [x] Task: Ревью (`dmg-reviewer`) — `dmg-ui@070ffae`
    - 2 error (`views` у `ChatAppSpec` в `messenger-package.md`, состав `dmg-ui/web-ui/testing` в `web-channel.md`), 4 warning, 9 nit — приняты все; версии поставщиков графа — в фазу 10; ветка хвоста цикла баз — тест (+1); spec: видимость `<канал>-kit`; ответы на вопросы 2–7, 9, 10, 12 заготовки §6 найдены в документах; `check` 5433/272
- [x] Task: Conductor - User Manual Verification 'Фаза 9: dmg-ui — документы' (Protocol in workflow.md)
    - SHA фазы: `dmg-ui@070ffae` (9a `76cbe05`, `645a595`; проверка `a12924b`; 9b `3f9b9d1`, `f9679d1`, `2d64c87`; ревью `070ffae`); `dmg-core@4fb9e13` без изменений; критерии приёмки — `check` 5433/272 зелёный (`docs-links`, `guide-tasks`, `track-references`, `rule-catalog`), `browser` 43/9, `GR-UI-99` ловится (`checkScenarios`, мутация), у D-UI-116…121 «Сценарии» и «Цена», D-UI-122 по образцу D-UI-114; Автопилот — проверка оркестратором

**Критерии приёмки:**
- `bun run check` `dmg-ui` зелёный (`docs-links`, `guide-tasks`, `track-references`, `rule-catalog`);
- необъявленный `GR-UI-99` ловится;
- у `D-UI-116…` есть «Сценарии» и «Цена»; «Что сломано в `0.6.0`» — по образцу D-UI-114.

## Фаза 10: сверка, приёмка, релиз [checkpoint: см. summary.md]

ФР-14, ФР-15.

- [x] Task: Сверка документов обоих пакетов с кодом (`documentarian`, Fable) — отчёты в [phase-10.md](slices/phase-10.md)
- [x] Task: Приёмка документации — свежий читатель (Fable, не модель-автор) только по документам `dmg-ui` и `dmg-core` отвечает на вопросы 2–7, 9, 10, 12 заготовки §6; ответы сверяются с §3 — 9 из 9 сходятся, замечания Ч-1…Ч-13 в [phase-10.md](slices/phase-10.md)
- [x] Task: Правки по расхождениям (автор пакета, Opus) — `dmg-core@9188330`, `dmg-ui@27c6703`
- [x] Task: Финальный гейт и сравнение с базовой линией
    - [x] `dmg-core`: `check`, `e2e`, `docs:covers --strict`; `version` `0.8.0` — `dmg-core@79c0e7e`: `check` 2236 / 0 / 181 файл, `e2e` ok, `docs:covers --strict` зелёный
    - [x] `dmg-ui`: `check`, `browser`; `version` `0.6.0`; версии поставщиков графа `UI_VERSION`, `CHAT_VERSION`, `TELEGRAM_VERSION`, `PAGE_VERSION` — `0.6.0` — `dmg-ui@7253784`: `check` 5433 / 0 / 272, `browser` 43 / 0 / 9
    - [x] Число тестов до и после: `dmg-core` 2193 / 179 → 2236 / 181 (+43); `dmg-ui` 5294 / 261 → 5433 / 272 (+139), `browser` 43 / 9 → 43 / 9; удалённые тесты — списком в `summary.md`
- [x] Task: Релиз (оркестратор) — по ответу Нурболата, вопрос без таймаута (`q_89yrx57yhr` → A, 2026-11-25)
    - [x] Тег `dmg-core` `v0.8.0` и push — `main` `0d16cd6..79c0e7e`
    - [x] `dmg-ui`: `devDependencies` на `#v0.8.0`, `bun install`, `check`, `smoke`; тег `v0.6.0` и push — `dmg-ui@9577e0a`, `main` `b0a3f9c..9577e0a`; `check` 5433 / 0 / 272; `smoke` ok на локальном клоне и из GitHub по тегу (12 входов, `dmg-ui` 0.6.0, `tsc`)
- [x] Task: Итог трека
    - [x] Заготовка [project-layout.md](../../roadmap/project-layout.md): отметка трека 2, отступления, «Что сломано» для треков 3 и 4
    - [x] `summary.md`; `tracks.md`, `queue.md`; архив
- [x] Task: Conductor - User Manual Verification 'Фаза 10: сверка, приёмка, релиз' (Protocol in workflow.md)

**Критерии приёмки:**
- все гейты зелёные; убыль тестов объяснена списком;
- ответы читателя ведут к `frontend-layers.md`, гайдам и решениям;
- теги поставлены после ответа Нурболата.

---

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1 | 1 (а, б, `D-110`, `screen`), 2 (в, г, д, е, документы) |
| ФР-2 | 3 |
| ФР-3 | 3 (номера), 4 |
| ФР-4 | 5 |
| ФР-5 | 6 |
| ФР-6 | 8 |
| ФР-7 | 7 |
| ФР-8 | 7 (перекладка, `checks/`, `arch:check` в `check`), 8 (формы, `DEBT-UI-13`, `DEBT-UI-58`, памятка) |
| ФР-9 | 6 |
| ФР-10 | 9 |
| ФР-11 | 3 (решения, каталог), 9 («Что сломано», пометки) |
| ФР-12 | 7 (`naming.md` §7), 9 |
| ФР-13 | 9; роль `dmg-ui-author` — «Что сломано», 10 |
| ФР-14 | 10 |
| ФР-15 | 3 (`numbering.md`), 10 (заготовка) |
| Критерий 1 | 1, 2 |
| Критерий 2 | 4 (мини-проект), 8 (учебный проект) |
| Критерий 3 | 2, 4, 8 |
| Критерий 4 | 2, 6, 7 |
| Критерий 5 | 5, 6 (CH-01) |
| Критерий 6 | 4 (имена), 8 (правила графа) |
| Критерий 7 | 7 |
| Критерий 8 | 7, 8 |
| Критерий 9 | 10 |
| Критерий 10 | 3, 9, 10 |
| Критерий 11 | 10 |

## Риски

- **Место учебного проекта** — `packages/example/` (В-2): таблица направлений пакетов и входы `exports` меняются; публичный `RuntimeKit` стоит на наборе. Ошибка в таблице путей — повторная перекладка около 200 файлов.
- **ARC-13 на 46 тестовых файлах** после объявления слоёв: без формы «проект без домена» сцены не собрать — фаза 4 жёстко зависит от фазы 2.
- **Итерации API `dmg-core`** из фаз `dmg-ui`: новый SHA, гейт `dmg-core` заново.
- **Фаза 7 большая:** перекладка, снимки, `tsconfig` для DOM, зоны проверок, ссылки документов; `browser` требует Chrome.
- **Запреты npm-спецификаторов** в `single` держат только проверки репо `dmg-ui`: потребитель в `single` их не получает — строка в концепт или запись долга.
- **Решения пишутся до кода** (фаза 3) и могут разойтись с реализацией — сверка в фазах 9 и 10.
- **Слом для треков 3 и 4:** формат графа (`presents`, свойство `uiModule`), реестры на модуль, `ExamplePreview`, `RuntimeKit`, слои фронта в `arch:check` u7-school.

## Решено без вопроса

Вопрос → выбор → как переиграть.

1. Как `dmg-ui` получает новый `dmg-core` внутри трека → `git+file` по SHA, теги — в фазе 10 → релиз `dmg-core` после фазы 2 с отдельным вопросом о теге.
2. Слой по модулям поставщика → список имён модулей у слоя, структурный `LayerPlace.module` → поставщик передаёт объекты, похожие на `ModuleDef`.
3. «Свой модуль — любой файл, чужой — нет» → новый режим доступа → два слоя на канал.
4. Чужой модуль того же слоя → ссылка слоя на себя в `sees` (уже работает) → отдельное поле.
5. Проект без своего домена → форма `layout` «домен пакетом», `FileChecker` не запускается → флаг в `ArchApp`.
6. ARC-16 для входа графа в `single` → да → только тест единицы выноса.
7. Фикстура мини-монорепо → экспорт из `dmg-core/testing` → своя фикстура в `dmg-ui`.
8. Сцены правил `dmg-ui` → `ArchApp` без домена со своим `project` → слои по флагу поставщика.
9. Каналы мессенджера → `chat` и `telegram` поверх `chat` → один `telegram` без общего слоя.
10. Цель-адрес исхода и ссылка уведомления в чужой модуль → как переход, только `start`; вход приложения свободен → снять с правила.
11. `DEBT-UI-13` → `logic` модуля `todo`; `kit` показывается на DOM-помощниках web → `frontend/app`.
12. `CoreImportScanner` → снимаются только относительные части зон примера → линтер слоёв поставщика в `dmg-core`.
13. Отступление в учебном проекте → тест с реестром во временном каталоге → живая запись и `DebtChecker` в `check` репо.
14. Роль `dmg-ui-author` → трек 4, здесь строка «Что сломано» → правка в этом треке с выходом за `conductor/`.
15. Проверка ID `GR-UI-NN` → в `RuleCatalog` → без проверки.
16. Версии → `dmg-core` `0.8.0`, `dmg-ui` `0.6.0` → по `RELEASING.md`.

# Бриф среза: dmg-ui-naming / Ф3 — ревизия правил, проверок и тестов `dmg-ui`

Базы: `dmg-ui` `5e0eb5f` (HEAD после Ф2), `dmg-core` `90f8f43`, Bun 1.4.4. Черновик — `dmg-tech-lead` (Sonnet, `high`); решения orchestrator — раздел «Решения orchestrator». Фаза: `checks/`, тесты пакетов, `docs/reference/rules.md`, `docs/decisions.md` пакета. Код `packages/**/src` (кроме `*.test.ts`), `dmg-core` и u7-school не меняются.

Замер (три прогона `bun test --reporter=junit`, медиана по файлам):
- `bun test`: 5463 pass / 0 fail, 257 файлов, 22 снимка, 17 480 `expect()`. Сумма файлов ≈ 6,56 с, строка `Ran` — 6,60–6,69 с.
- Все 43 правила графа покрыты своим тестом, ни одно не удаляется (раздел 2).
- Всё, что удаляется или сливается, — разделы 3–7, с оговоркой «проверяет `dmg-test-designer`».

## Решения orchestrator

1. **Открытый вопрос `PG-01…07` → A (оставить).** Не стратегический: spec велит удалять правило графа, только если его не ждёт потребитель; `PG` ждёт срез web (roadmap). Переиграть: снять правила отдельной задачей.
2. **U-20 (слияние таблиц-строк `channel-word-scanner*`, `dom-sink`, `channel-decision` в один `it`) — не делать.** Это не дубли: каждая строка — свой случай словаря или приёмника с понятным отказом. Слияние уменьшает число тестов, но пользы не добавляет («число — сигнал, не цель», ФР-10). Дубли внутри таблиц (одно и то же слово дважды, одинаковый класс разными путями) — удалить по U-8/U-21. Переиграть: слить отдельным шагом.
3. Нумерация разделов «Было → станет» выровнена: red-тесты — раздел 10.

## Расхождения spec и плана с кодом

| # | Где | В spec/плане | Факт | Влияние |
|---|---|---|---|---|
| 1 | План, Ф3 | «`core-import-scanner*.test.ts` (5 файлов, ≈1500 строк)» | **6 тестовых файлов** (`.test`, `.chat-ui`, `.example`, `.example-web`, `.layout`, `.web-ui`), **1420 строк, 329 тестов, 0,057 с (0,9 % `bun test`)**; сканер — 539 + 27 строк | сжатие — ради поддержки, ускорения не даст |
| 2 | Spec, нефункц.; план | «≈10 с, проверки репо — 0,7 с» | `checks/`: 28 файлов, 1090 тестов, **0,62 с (9,5 %)**. Крупнее — **36 файлов `*.rule.test.ts`, 239 тестов, 1,78 с (27 %)**: ≈8 мс на тест — сборка `ArchApp` в каждом | рычаг слабый; цель «не хуже базы» |
| 3 | План, Ф3 | «`BROWSER_ALLOWED` — разовое исключение» | `browser-globals.ts:39` — **зона** клиента примера (`examples/web/src/client/`), D-UI-85. Разовые исключения — таблица 5 | |
| 4 | `rules.md`, «Проверки репо» | таблица проверок | **`GuideTaskChecker` (`checks/guide-tasks.ts`) нет**; перечня исключений нет | критерий 8 — правка документа |
| 5 | Spec, ФР-6 | `runners/bot/src/ui` | `runners/u7-bot/src/ui` | Ф7 |
| 6 | Базовая линия | 5462 pass, 17 479 `expect()` | после Ф2 — **5463 pass, 17 480** (+1 тест `docs-links`) | база Ф3 — 5463 |
| 7 | Spec, ФР-9 | «правило, которое больше ничего не защищает» | среди 43 правил графа таких нет | ФР-9 по правилам — запись «проверено, лишних нет» |

## Границы

- **`dmg-ui`** (`~/dev/tools/dmg/dmg-ui`):
  - `checks/*.ts` и `checks/*.test.ts`;
  - тесты `packages/**`, `examples/**`, `acceptance/`, `browser/` — только удаление, слияние и замена тестов из брифа;
  - `docs/reference/rules.md` (раздел «Проверки репо»);
  - `docs/decisions.md` — новая `D-UI-111` и пометки «уточнено D-UI-111» в конце D-UI-61, D-UI-68;
  - `README.md`, `debt.md` — только если сверка найдёт упоминание удалённого.
- **u7-school:** только `summary.md` трека (orchestrator).
- **`dmg-core`:** не правится.
- **Не трогать:**
  - `packages/*/src/**` кроме `*.test.ts`, любые `*.rule.ts`, тексты нарушений — правила видит u7-school (раздел 2);
  - переименования файлов, суффиксы, папки — Ф4–Ф5;
  - `*.snap` (22 снимка, 3 файла) — пути меняет Ф5;
  - `browser/*.browser.test.ts` (38 тестов, ≈22 с, вне `check`): проверяют DOM, которого нет в `bun test`;
  - `tsconfig.json`, `biome.json`, `bunfig.toml`, `package.json`.
- **Новых зависимостей нет.** `TrackReferenceScanner`: в документах `dmg-ui` нельзя писать «бриф», `ФР-N`, `Ф3`, `u7-school`, `conductor/`.

## Решения брифа

Переиграть можно до старта автора.

1. **Принцип:** TST-08, `testing.md` §5 и §5.1 `dmg-core` — тест защищает то, чего не защищает другой. Дубль удаляется сразу, без записи в долг. «Слить» — только где строки действительно повторяют один класс случая (U-8, U-21); табличные тесты словарей не сливаются (решение orchestrator 2).
2. **Правила графа не удаляются** (раздел 2): у каждого есть тест, `UI`/`CH`/`TG` — в `arch:check` u7-school, `PG` ждёт среза web. «Мёртвых» нет: `UI-10` в `rules.md` отмечено как дубль `UI-08` для ядра, но `chat-ui` ставит узлы с `notifiedBy`/`refreshedBy` (`chat-ui/src/graph/chat-graph-provider.ts`, `chat-kinds.ts`).
3. **`BrowserGlobalScanner`: сузить шаблон `BROWSER` до имён, которых не видит `tsc`.**
   - Опыт: временный файл с 18 строками в копии `tsconfig.json` даёт TS2304/TS7017 на `XMLHttpRequest`, `indexedDB`, `HTMLElement`, `requestAnimationFrame`, `window`, `document`, `history`, `location`, `self`, `globalThis.document|window`.
   - `tsc` не флагует (типы Bun): `WebSocket`, `EventSource`, `localStorage`, `sessionStorage`, `navigator`, `BroadcastChannel`, `addEventListener` — остаются в шаблоне вместе с проверкой `ENV` (`Bun`/`process` в `web-ui/src`).
   - Удаляются альтернативы: `window.*`, `document.*`, `history.*`, `location.*`, `globalThis|self.<root>`, ключи `window['…']`, деструктуризация из `window|globalThis|self`, имена `XMLHttpRequest`, `indexedDB`, `HTMLElement`, `requestAnimationFrame`.
   - Опора — `tsconfig.test.ts` «lib без DOM» и «types без dom» (остаются). Корневая программа `tsc` видит `packages`, `checks`, `acceptance`, `examples`, `browser`; исключён только клиент примера (своя программа с DOM).
   - Переиграть: вернуть альтернативы.
4. **`NetworkGlobalScanner`: убрать `WebSocket`, `XMLHttpRequest`, `EventSource`.** `WebSocket` и `EventSource` ловит `BrowserGlobalScanner` (зона `packages/` включает `tg-bot/src`; тест — `browser-globals.test.ts:36`), `XMLHttpRequest` — `tsc`. Остаются `fetch`, `Bun`, `process`. С `arc-09-no-env.grit` (`biome.json:54`) пересекается частично (`process.env`/`Bun.env`), `Bun.file`, `Bun.serve`, `fetch` плагин не ловит — проверка остаётся.
5. **`ExampleZoneScanner`: явные списки → шаблон `grammy-*`.**
   - `ADAPTER_FILES` (`example-zone-scanner.ts:18`, 6 имён) и `ADAPTER_MODULES` (`:27`, 2) → правило «адаптер — `examples/tg-bot/src/grammy-*.ts`, его `*.test.ts` и `*.types.ts`».
   - В списке фантом `grammy-bot-api.types.ts` (есть `grammy-bot-api.ts`, `.test.ts`, `grammy-polling.ts`, `.test.ts`, `.types.ts`).
   - `ADAPTER_CLIENTS = ['main.ts', 'probe.ts']` (`:32`) остаются — содержание D-UI-68.
   - Реальный скан (`example-zone-scanner.test.ts:256`) берёт `['packages','checks','acceptance','examples','scripts']`; из-за `checks` в четырёх тестах имя библиотеки собрано из частей (`['gram','my'].join('')`: `core-import-scanner.test.ts:7`, `.chat-ui`, `.example-web`, `example-zone-scanner.test.ts:12`). **`checks` убрать из реального скана, обход «из частей» снять** в четырёх файлах.
6. **Остальные исключения остаются и записываются** в `D-UI-111` и `rules.md`: `BROWSER_ALLOWED`, `BROWSER_ADAPTERS`, `ADAPTER_CLIENTS`, `page-channel.const` в зонах `CoreImportScanner`. Каждому — «зачем» и тест, что исключение не фантом (для `BROWSER_ADAPTERS` есть, `browser-globals.test.ts:394`).
7. **`tg-bot` `*.story.test.ts` против `acceptance/channels-story.test.ts`:** Telegram-проводку (формы вызовов Bot API: `sendMessage`/`editMessageText`, `callback_data`, `answerCallbackQuery`, предел 4096, отказы порта) оставить; содержание экрана, которое проверяют `acceptance` и `chat-ui`, — удалить из `tg-bot` (U-14…U-16).
8. **Транзит литералов по слоям** (раздел 7): сначала проверяет `dmg-test-designer` (читает, не удаляет), автор удаляет по его списку. Без вердикта дизайнера ничего не удаляется.
9. **Скорость.** Выигрыш от удалений — доли процента. Общую сборку графа между тестами правил не делать: связывает тесты, ≈0,3 с (≈4 %) — в пределах шума. Цель — «не хуже базы».
10. **Снимки** (3 файла, 22) оставить: витрина учебного набора (`example-preview.test.ts`, `example-telegram-preview.test.ts`), на неё ссылаются гайды.
11. **`D-UI-111`** — «Ревизия правил, проверок и тестов» (после `D-UI-110`): что снято и почему (сужение двух сканеров, шаблон `grammy-*`, реальный скан без `checks`), перечень оставшихся исключений, принцип TST-08 ссылкой. Старые записи не переписываются; в D-UI-61 и D-UI-68 — пометка «уточнено D-UI-111».
12. **`rules.md`, «Проверки репо»:** описания `BrowserGlobalScanner`, `NetworkGlobalScanner`, `ExampleZoneScanner` — по новому поведению; строка `GuideTaskChecker` («утверждения гайда «Задачи фронта» опираются на живой тест или код»); строка «Исключения проверок» со ссылкой на `D-UI-111`. Таблицы правил и «Ограничения правил» не меняются.
13. **Глубже не пересматриваются:** `ChannelWordScanner`, `ChannelDecisionScanner`, `DomSinkScanner`, `BotTokenScanner` (уникальны: словарь, приёмники DOM, токен), `TrackReferenceScanner`, `DocsLinkChecker`, `ModuleSpecifiers`, `PackageDirections`.

## Шаги

| Шаг | Роль | Что делает |
|---|---|---|
| 1 | orchestrator | Перед стартом — `bun run check` и `bun run browser` в `dmg-ui` зелёные |
| 2 | `dmg-test-designer` (Sonnet, `high`) | Red-тесты R1–R3 (раздел 10), каждый сначала красный. Затем **верифицирует** разделы 6–7: по каждому тесту — «подтверждаю: где покрыто — файл и `it`» или «снимаю: причина»; таблица в отчёте. Не удаляет |
| 3 | автор (`general-purpose`, Sonnet, `high`) | По решениям 3–6 и подтверждённому списку: `checks/*.ts`, удаление и слияние тестов, `rules.md`, `decisions.md`. Каждое удаление — строка в отчёте по заготовкам раздела 6 |
| 4 | orchestrator | Гейт: `bun run check` (3 прогона, медиана `lint`/`tslint`/`test`), `bun run browser`; сверка с разделом 8 |
| 5 | `dmg-reviewer` (Opus, `high`) | По каждой строке «что защищал → где покрыто»: файл и `it` существуют и упадут при потере поведения; ни одно правило не тронуто; `git diff --name-only` вне границ; документы против кода сканеров |
| 6 | автор | Правки по ревью |
| 7 | orchestrator | Строки в `summary.md`, коммит `dmg-ui` после зелёного гейта |

## Было → станет

### 1. Замер: топ-10 файлов по времени (медиана трёх прогонов)

| # | Файл | Тестов | Время, с | Примечание |
|---|---|---|---|---|
| 1 | `packages/web-ui/src/graph/page-url-rules.test.ts` | 77 | 0,558 | `ArchApp` в каждом тесте |
| 2 | `acceptance/channels-story.test.ts` | 72 | 0,558 | два канала на живом наборе |
| 3 | `packages/web-ui/src/client/page-client.test.ts` | 282 | 0,206 | |
| 4 | `examples/web/src/view/region-frame.test.ts` | 42 | 0,180 | |
| 5 | `packages/chat-ui/src/graph/rules/example-limits.rule.test.ts` | 18 | 0,167 | CH-01 |
| 6 | `examples/web/src/view/example-views.test.ts` | 43 | 0,145 | |
| 7 | `packages/tg-bot/src/graph/rules/telegram-key.rule.test.ts` | 13 | 0,145 | граф на каждый ключ |
| 8 | `packages/chat-ui/src/conversation/conversations.test.ts` | 53 | 0,135 | |
| 9 | `packages/chat-ui/src/graph/rules/community-capabilities.rule.test.ts` | 13 | 0,129 | CH-03 |
| 10 | `examples/web/src/server/example-web-server.test.ts` | 39 | 0,103 | |

Сумма топ-10 — 2,33 с (35 % от 6,56 с). Все `core-import-scanner*.test.ts` — 0,057 с, `checks/` — 0,62 с, 36 файлов `*.rule.test.ts` — 1,78 с. По пакетам: `core` 1,12 с (784 теста, 73 файла), `chat-ui` 1,18 (1001, 47), `tg-bot` 0,74 (593, 25), `web-ui` 1,27 (1289, 47), `examples` 1,04 (614, 32), `acceptance` 0,56 (72, 1), `checks` 0,62 (1090, 28). Сырые junit — scratchpad сессии брифа, в репо не хранятся.

### 2. Правила `rules.md` (43 ID): чем проверяется

Все 43 ID есть в коде и в таблицах (`rule-catalog.test.ts:165`). Тест — рядом, `<правило>.rule.test.ts`, в скобках число тестов. Решение по всем — **оставить**.

Потребитель u7-school:
- `scripts/open-school-ui.graph.ts:14-57` подключает `UiGraphProvider`, `ChatGraphProvider`, `TelegramGraphProvider` — активны `UI-01…27`, `CH-01…03`, `TG-01…06`;
- `scripts/arch-check.test.ts:68-107` ждёт тексты `CH-02`, `TG-05`, `UI-05`;
- ссылки на ID: `runners/u7-bot/src/ui/bot/open-school-bot.const.ts:8` (TG-05), `scripts/open-school-ui.graph.ts:21` (CH-01);
- `PG-01…07` (`PageGraphProvider`) пока не подключены — ждут срез web.

| ID | Проверка (тест) | Гайды / решения | Решение |
|---|---|---|---|
| UI-01 | `story-callers` (4) | 2 / 4 | оставить |
| UI-02 | `screen-without-story` (2) | 1 / 0 | оставить |
| UI-03 | `transition-outside-story` (6) | 1 / 5 | оставить |
| UI-04 | `exit-without-outcome` (3) | 1 / 1 | оставить |
| UI-05 | `transition-outside-app` (14); u7-school `arch-check.test.ts:85` | 1 / 3 | оставить |
| UI-06 | `screen-without-presentation` (6) | 2 / 2 | оставить |
| UI-07 | `unreachable-screen` (5) | 2 / 2 | оставить |
| UI-08 | `reads-only-query` (3) | 1 / 2 | оставить |
| UI-09 | `invokes-only-command` (2) | 1 / 1 | оставить |
| UI-10 | `event-node-command` (4); `chat-graph-provider.test.ts` | 2 / 2 | оставить (узлы канала) |
| UI-11 | `visible-without-screen` (3) | 1 / 0 | оставить |
| UI-12 | `screen-uses-hidden` (3) | 1 / 3 | оставить |
| UI-13 | `filled-texts` (15) | 1 / 1 | оставить |
| UI-14 | `schema-field-texts` (7) | 1 / 3 | оставить |
| UI-15 | `catches-of-uc` (4) | 1 / 0 | оставить |
| UI-16 | `primary-action` (3) | 1 / 0 | оставить |
| UI-17 | `refresh-record` (7) | 1 / 0 | оставить |
| UI-18 | `recipient-fields` (7) | 1 / 1 | оставить |
| UI-19 | `strict-params` (4) | 1 / 0 | оставить |
| UI-20 | `examples-by-schema` (5) | 1 / 2 | оставить |
| UI-21 | `local-action-names` (2) | 1 / 1 | оставить |
| UI-22 | `orphan-reference` (8) | 1 / 3 | оставить |
| UI-23 | `story-form` (3) | 1 / 1 | оставить |
| UI-24 | `story-leads` (7) | 1 / 3 | оставить |
| UI-25 | `exit-targets` (6) | 1 / 2 | оставить |
| UI-26 | `sensitive-examples` (11) | 2 / 2 | оставить |
| UI-27 | `unsupported-field-kind` (10) | 4 / 3 | оставить |
| PG-01, PG-02 | `page-rules.test.ts` (8) | 2, 1 / 3, 2 | оставить |
| PG-03…PG-07 | `page-url-rules.test.ts` (77) | 1, 0, 1, 0, 2 / 3, 1, 1, 1, 3 | оставить |
| CH-01 | `example-limits` (18); u7-school `open-school-ui.graph.ts:21` | 3 / 6 | оставить |
| CH-02 | `entry-point` (11); u7-school `arch-check.test.ts:68` | 2 / 2 | оставить |
| CH-03 | `community-capabilities` (13) | 4 / 5 | оставить |
| TG-01 | `telegram-via` (3) | 3 / 1 | оставить |
| TG-02 | `telegram-key` (13) | 1 / 0 | оставить |
| TG-03 | `telegram-duplicate` (5) | 1 / 0 | оставить |
| TG-04 | `telegram-reserved` (8) | 2 / 3 | оставить |
| TG-05 | `telegram-start` (5); u7-school `arch-check.test.ts:68` | 1 / 0 | оставить |
| TG-06 | `telegram-menu` (9) | 3 / 1 | оставить |

Тесты состава правил (`ui-rules.test.ts`, «ровно TG-01…TG-06» — `telegram-graph-provider.test.ts:60`, «PG-01…PG-07» — `page-graph-provider.test.ts:164`, CH — `chat-graph-provider.test.ts`) — оставить: единственная проверка регистрации правила в поставщике.

**Критерий 8, второе направление:** каждая строка «Проверки репо» имеет тест (раздел 3); `GuideTaskChecker` проверяется (`guide-tasks.test.ts`, 31), но в `rules.md` не описан — решение 12.

### 3. Проверки репо: чем дублируются

| Проверка | Что защищает | Чем дублируется | Решение |
|---|---|---|---|
| `PackageDirections` (51) | направления между `packages/*`, выход за каталог, соседи по имени входа | частично `CoreImportScanner` | оставить |
| `CoreImportScanner` (329, 6 файлов) | импорты по зонам (D-UI-70, 76, 85, 98) | `PackageDirections` (соседи) | оставить сканер и `scanLayout` (опора Ф4); тесты — U-4…U-8 |
| `ChannelWordScanner` (164, 3 файла) | нейтральность ядра, `chat-ui`, `web-ui` (D-UI-100) | ничем | оставить |
| `NetworkGlobalScanner` (17) | сеть и среда в `tg-bot/src` (D-UI-61) | `WebSocket`, `EventSource` — `BrowserGlobalScanner`; `XMLHttpRequest` — `tsc`; `process.env` — `arc-09` | сузить (решение 4) |
| `BrowserGlobalScanner` (130) | браузерные глобалы вне клиента, `Bun`/`process` в `web-ui/src` | `tsc` ловит часть имён | сузить (решение 3); тесты — U-19 |
| `DomSinkScanner` (54) | приёмники разметки и исполнения строки | ничем | оставить |
| `ChannelDecisionScanner` (49) | слова решения о доступности в каналах (D-UI-98) | ничем | оставить |
| `ExampleZoneScanner` (81) | `grammy` только в адаптере `examples/tg-bot`; пример не выходит за каталог | для `examples/web` — пересечение с зонами `CoreImportScanner`; для `tg-bot` уникальна | оставить; решение 5; U-21 |
| `BotTokenScanner` (25) | токен BotFather, `.env` в `.gitignore` | ничем | оставить |
| `RuleCatalog` (25) | код ↔ `rules.md`, `D-UI-N` ↔ `decisions.md`, нумерация долга | ничем | оставить; U-1…U-3 |
| `DocsLinkChecker` (26), `TrackReferenceScanner` (38) | ссылки; запретные слова в доках | ничем | оставить |
| `GuideTaskChecker` (31) | «Проверено:» гайда «Задачи фронта» | ничем | оставить; описать (решение 12) |
| `PackageManifest*` (38, 4 файла) | состав входов `exports` | `tsc` и smoke состав не видят | оставить; тавтологии — U-9…U-11 |
| `tsconfig.test.ts` (10), `browser-split.test.ts` (5) | tsconfig без DOM, разделение `bun test` и `browser` | частично друг друга | U-12, U-13 |
| `ModuleSpecifiers`, `SourceTree`, `TextTree`, `SourceFile` | вспомогательные | — | **не удалять: опора Ф4** (раздел 9) |

### 4. Тесты `checks/` по файлам

| # | Файл (тестов) | Решение | Ссылка |
|---|---|---|---|
| 1 | `rule-catalog.test.ts` (25) | слить 7 → 1 цикл по `RULE_PREFIXES` | U-1…U-3, R1 |
| 2 | `core-import-scanner.test.ts` (69) | оставить механику («набор зон», `:191`, 7 тестов) и «на реальном X — ноль нарушений» (6); остальное — по строкам зон | U-4…U-8 |
| 3 | `core-import-scanner.web-ui.test.ts` (108) | удалить 18 тестов циклов `NEIGHBOURS`, оставить цикл клиента; удалить 4 «`*.test.ts` вне зоны» | U-4, U-5 |
| 4 | `core-import-scanner.chat-ui.test.ts` (50) | удалить 4 «`*.test.ts` вне зоны» (`:49, 111, 154, 245`); остальное — U-8 | U-5 |
| 5 | `core-import-scanner.example.test.ts` (20) | удалить 1 «`*.test.ts` вне зоны» (`:55`) | U-5 |
| 6 | `core-import-scanner.example-web.test.ts` (75) | удалить `:193`; из двух «`.test.ts` вне зоны» удалить `:111`, оставить `:167` | U-5, U-7 |
| 7 | `core-import-scanner.layout.test.ts` (7) | удалить `:43`, `:59` — дубли `:33`, `:53`. **Оставить 5: опора Ф4** | U-6 |
| 8 | `package-manifest.test.ts` (19) | удалить 8 | U-9 |
| 9 | `package-manifest.web-ui.test.ts` (5) | удалить `:89` | U-10 |
| 10 | `package-manifest.testing.test.ts` (7) | 7 → один точный список имён `dmg-ui/testing` | U-11, R3 |
| 11 | `tsconfig.test.ts` (10) | 10 → 4, «lib без DOM» и «types без dom» — **оставить** | U-12 |
| 12 | `browser-split.test.ts` (5) | удалить 2 | U-13 |
| 13 | `browser-globals.test.ts` (130) | по решению 3: тесты вынесенных имён; зоны × `WebSocket` (10) → 3; `dir × примеры` → 1 на класс. Точное число — отчёт автора | U-19 |
| 14 | `network-globals.test.ts` (17) | по решению 4: 3 строки `forbidden`, поправить «фикстура со всеми глобалами» | U-18 |
| 15 | `example-zone-scanner.test.ts` (81) | по решению 5: перекрёстные произведения → по одному представителю на класс; тесты на фантом `.types` → R2 | U-21, R2 |
| 16 | `channel-word-scanner*.test.ts`, `dom-sink-scanner.test.ts`, `channel-decision-scanner.test.ts` | **оставить** (решение orchestrator 2); удалить только точные дубли строк, если найдутся | — |
| 17 | `package-directions.test.ts` (51) | оставить механику (`:20-108`) и «таблицу репо»; дубли внутри таблицы — на усмотрение автора, строкой в отчёте | — |
| 18 | остальные (`bot-token`, `docs-links`, `guide-tasks`, `track-references`, `module-specifiers`, `source-tree`, `package-manifest.chat-ui`) | оставить | — |

### 5. Разовые исключения и allowlist

| # | Место | Что | Основание | Решение |
|---|---|---|---|---|
| E-1 | `browser-globals.ts:39` `BROWSER_ALLOWED` | зона `examples/web/src/client/` | D-UI-85 | оставить, записать в `D-UI-111` |
| E-2 | `browser-globals.ts:44` `BROWSER_ADAPTERS` | `page-browser-socket.ts`, `page-history.types.ts` | клиент получает среду аргументом; тест «адаптер существует» есть | оставить, записать |
| E-3 | `example-zone-scanner.ts:18` `ADAPTER_FILES`, `:27` `ADAPTER_MODULES` | список файлов адаптера (один фантом) | D-UI-68 | **заменить шаблоном `grammy-*`** |
| E-4 | `example-zone-scanner.ts:32` `ADAPTER_CLIENTS` | `main.ts`, `probe.ts` | D-UI-68 | оставить, записать |
| E-5 | `core-import-scanner.ts:154, 186, 206` | `${PAGE}/page-channel.const` в зонах клиента, сервера и графа | имя канала и версия поставщика в корне; комментарий `:199` | оставить, записать |
| E-6 | `rule-catalog.test.ts:8`, `track-references.test.ts:8` `SELF` | сканер не читает собственные файлы | фикстуры содержат искомые слова | оставить |
| E-7 | 4 теста: `['gram','my'].join('')` | обход самосрабатывания на `checks/` | реальный скан с `checks` | **снять** (решение 5) |
| E-8 | `acceptance/channels-story.test.ts:1532` `LIAR` | единственная подмена `ScreenCode` | D-UI-102 | оставить; путь меняет Ф4 |

### 6. Заготовки «что защищал → где покрыто / почему не нужно»

Колонку «где покрыто» подтверждает `dmg-test-designer` (шаг 2); U-14…U-16 — только с его подтверждением.

| ID | Что удаляется | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| U-1 | `rule-catalog.test.ts:54` «префиксы правил репо — UI, PG, CH, TG» | копия константы `RULE_PREFIXES` | тавтология (TST-09); заменено R1 |
| U-2 | `rule-catalog.test.ts:58, 63, 70` (CH-версии) | совпадение, нет записи, запись без правила — для CH | те же сценарии для UI/PG (`:21, 26, 33`); R1 — по всем префиксам |
| U-3 | `rule-catalog.test.ts:173, 190, 205` | «каталог видит CH-01…TG-06» | `:165` + R1 |
| U-4 | `core-import-scanner.web-ui.test.ts` 7 циклов `NEIGHBOURS` (18 из 21; цикл клиента остаётся) | соседи `chat-ui`/`tg-bot`/`web-ui` в зонах `web-ui` | `package-directions.test.ts` «таблица репо»; закрытый белый список — `core-import-scanner.test.ts:217` |
| U-5 | 10 тестов «`*.test.ts` вне зоны» (`web-ui` ×4, `chat-ui` ×4, `example` ×1, `example-web` `:111`) | `exclude: ['.test.ts']` в зонах | механика — `core-import-scanner.test.ts:263`; потеря `exclude` краснит «на реальном …» |
| U-6 | `layout.test.ts:43, 59` | корень `web-ui`, новый подкаталог | `:33`, `:53`; пакеты — один список `CHANNEL_PACKAGES` |
| U-7 | `example-web.test.ts:193` | «входов примера нет в `exports`» | `package-manifest.test.ts:12`; `PackageManifest.entries()` бросает на цель вне `packages/` (`:183`) |
| U-8 | строки зон в `core-import-scanner.{chat-ui,web-ui,example,example-web}.test.ts`, повторяющие класс запрета | один запрет разными спецификаторами | один тест на строку конфигурации зоны; список — отчёт автора |
| U-9 | `package-manifest.test.ts`: 6 «резолвится по имени пакета», «граф в корень не попадает», «цели входов web-ui» | импорт входа, граф не в корне, цель `web-ui` | `toBeDefined()` на импорте — тавтология; точный `toEqual` состава; `:12`, `:28`, smoke `:51` |
| U-10 | `package-manifest.web-ui.test.ts:89` | «внутренние помощники не экспортируются» | `:72` (точный `toEqual(WEB_UI)`) |
| U-11 | `package-manifest.testing.test.ts`: 7 → 1 | состав `dmg-ui/testing` | один точный список (R3); «каталогов страницы в ядре нет» — некролог (`testing.md` §5) |
| U-12 | `tsconfig.test.ts`: 10 → 4 | lib, types, `exclude`, `include`, программа примера | «lib без DOM» и «types без dom» остаются; `extends`, `exclude: []` — копии конфигурации, ловят `tslint` и тест `include` |
| U-13 | `browser-split.test.ts`: «bunfig содержит шаблон», «tsconfig include содержит browser» | шаблон игнора; `include` | первый тест запускает `bun test` с копией `bunfig.toml`; `tsconfig.test.ts` |
| U-14 | `telegram-back.story.test.ts`: `:278`, `:296`, `:314` | цепочка «Назад», листание, одноимённые подписи | `acceptance` сценарии 2, 6 и «подписи вариантов …» (`:1466`); логика пути — `chat-ui` |
| U-15 | `telegram-fields.story.test.ts`: 5 из 7 | вопросы и замечания полей | `acceptance` сценарий 5 (`:844-1022`), `:768`; `chat-ui/…/conversation-field-texts.test.ts:359`. Остаются «кнопки «Да»/«Нет» без style/disabled» и «журнал логгера: введённых … нет (ERR-07)» |
| U-16 | `telegram-help.story.test.ts`: 3 из 6 | содержание справки | `chat-ui/…/conversation-help.test.ts:457, 469, 430`; `acceptance` сценарий 7. Остаются «один `sendMessage` без кнопок», «≤ 4096 знаков», «отказ Bot API» |
| U-17 | `page-url-rules.test.ts` «Два приложения web в одном поставщике» (`:733`): 3 из 4 | узлы, `opens`, `presents`, три поставщика | `page-graph-provider.test.ts` `:311, 338, 394`. Остаётся «граф собирается: код 0» (`:767`) |
| U-18 | `network-globals.test.ts`: 3 строки (`WebSocket`, `XMLHttpRequest`, `EventSource`) | глобалы сети в `tg-bot/src` | `browser-globals.test.ts:36`; `XMLHttpRequest` — `tsc` |
| U-19 | `browser-globals.test.ts`: тесты вынесенных имён (решение 3) | `window.*`, `document.*`, `history.*`, `location.*`, `globalThis|self`, деструктуризация, `XMLHttpRequest`, `indexedDB`, `HTMLElement`, `requestAnimationFrame` | `tsc` (TS2304 на корневой программе); `tsconfig.test.ts` «lib без DOM» |
| U-21 | `example-zone-scanner.test.ts`: перекрёстные произведения; тест на фантом `grammy-bot-api.types.ts` | `places × specifiers`, `names × specifiers`, `dirs × specifiers` | один представитель на класс; фантом закрывает R2 |

Оценка по перечисленному (U-1…U-18 без U-8): ≈78 тестов из 5463 (1,4 %), плюс U-8, U-19, U-21 — по отчёту автора. Нижняя оценка, не цель.

### 7. Кластеры транзита по слоям (проверяет дизайнер)

Признак §5.1: один литерал в ожидании в нескольких файлах разных слоёв. По каждому — слой-владелец (где текст строится) плюс один сквозной; остальные — «специфично слою» (оставить: своя форма вывода) или «транзит» (кандидат в U-n с «где покрыто»). `browser/` не удалять.

| Литерал | Файлы (слои) |
|---|---|
| «Слишком много открытых задач» — 12 | `core` `availability.test.ts`, `screen-help.test.ts`, `task-list.test.ts`; `chat-ui` `help-text.test.ts`; `web-ui` `page-form-model.test.ts`; `tg-bot` `telegram-disabled.story.test.ts`; `acceptance`; `examples/web` ×4 (`help-lines`, `region-frame`, `region-controls`, `example-views`); `browser/example-web-disabled` |
| «Номер части списка, с первой» / «Части начинаются с первой» — 11 | `core` ×3 (`screen-logic`, `ui-graph-provider`, `task-list`); `chat-ui` `conversation-field-texts`; `web-ui` ×2; `tg-bot` `telegram-fields.story`; `acceptance`; `examples/tg-bot` `example-bot`; `examples/web` `region-controls`; `browser` |
| «Срочное напоминание придёт сразу» — 6 | `core` `task-card`; `tg-bot` `telegram-fields.story`; `acceptance`; `examples/web` ×2; `browser` |
| «Выполненную задачу нельзя вернуть в работу.» — 5 | `core` ×3, `web-ui` ×2 |
| «Название не может быть пустым» — 5 | `core` `action-input`; `web-ui` ×2; `examples/web` ×2 |
| «Только чтение: изменения недоступны» — 4 | `chat-ui` ×2, `core` `screen-help`, `acceptance` |

Ещё без вердикта (дизайнер решает, не удалять без подтверждения):
- `examples/{web,tg-bot}/src/readme.test.ts`: проверки «README ↔ код» оставить; форму таблицы («пунктов ровно 43», «заголовок колонки», «четыре ячейки», «Итог сброшена», «Е10 не засчитывается за Е1») — решает дизайнер.
- `acceptance/channels-story.test.ts` «состав приёмки» (`:1527`) — оставить; путь `liar-assigned.code.ts` (`:1532, 1550`) и регулярка `/\.(code|screen|story)\.ts$/` (`:1387`) сломаются в Ф4 (раздел 9).

### 8. Скорость и базовая линия

База Ф3 (`dmg-ui` `5e0eb5f`): `bun test` — 5463 pass, 257 файлов, 22 снимка, 17 480 `expect()`; `bun run check` (база трека `452fc00`, медианы) — `lint` 0,99 с, `tslint` 2,01 с, `test` 7,52 с, итого **10,49 с** (допуск ±10 % — до 11,54 с); `bun run browser` — 38 pass, ≈22 с.

Гейт Ф3: три прогона `bun run check`, медиана по шагам. Хуже базы — разобрать по `--reporter=junit`, фазу не принимать.

### 9. Опоры для Ф4–Ф5

**Не удалять и не менять форму** (проверка имён Ф4 строится на них): `checks/source-tree.ts` (`SourceTree.read`, `SourceFile`) и `source-tree.test.ts`; `checks/text-tree.ts`, `checks/module-specifiers.ts`; `CoreImportScanner.scanLayout` и `core-import-scanner.layout.test.ts` (после Ф3 — 5 тестов); `PackageManifest.entries()`/`entryDirs()`; `RuleCatalog` (после R1 префикс `NM` добавляется в `RULE_PREFIXES`); `docs-links.test.ts` `REQUIRED`; `tsconfig.test.ts` «lib без DOM», «types без dom».

**Сломаются в Ф4–Ф5** (вход брифов): точные списки `package-manifest.{web-ui,chat-ui,testing}.test.ts` и `WEB_UI`; `core-import-scanner.web-ui.test.ts:345, 413, 419`, `core-import-scanner.layout.test.ts:26` (`example-pages.arch.ts`, `example-pages.app`); `acceptance/channels-story.test.ts:1387, 1532, 1550`; в Ф5 — `page-url-rules.test.ts` и `page-rules.test.ts` не рядом со своими файлами: разнести по правилам.

### 10. Red-тесты (`dmg-test-designer`)

| # | Файл | Что пишется | Красный, потому что |
|---|---|---|---|
| R1 | `checks/rule-catalog.test.ts` | цикл по `RULE_PREFIXES`: для каждого префикса «правило в коде без записи — нарушение» и «запись без правила — нарушение» | заменяет U-1…U-3; проверка вручную: убрать `TG` из списка — красный, вернуть |
| R2 | `checks/example-zone-scanner.test.ts` | (а) `import 'grammy'` в `examples/tg-bot/src/grammy-anything.ts` и `grammy-anything.types.ts` — чисто; (б) то же в `example-bot.ts` — нарушение; (в) `./grammy-anything` из `example-bot.ts` — нарушение, из `main.ts` и `*.test.ts` — чисто | на текущем `ADAPTER_FILES` (а) и (в) красные |
| R3 | `checks/package-manifest.testing.test.ts` | точный `toEqual` списка имён `Object.keys(await import('dmg-ui/testing')).sort()` | проверка вручную: временный лишний экспорт в `packages/core/testing/index.ts` — красный; вернуть |

## Сохраняемое поведение

- Поведение пакета, тексты нарушений правил графа, снимки, экспорты `dmg-ui` — как есть; u7-school не затронут.
- Проверки репо ловят то же, кроме двух осознанных сужений (решения 3–4: имена, которые ловит `tsc`; дубль `WebSocket`/`EventSource` в `tg-bot/src`) и реального скана `ExampleZoneScanner` без `checks`.
- **Тесты состава** (падают при удалении или добавлении элемента): `package-manifest.{test,web-ui,chat-ui,testing}.test.ts`, `ui-rules.test.ts`, «ровно TG-01…TG-06», «PG-01…PG-07», `rule-catalog.test.ts`, `docs-links.test.ts` (`REQUIRED`), `readme.test.ts`, `acceptance` «состав приёмки». В u7-school ID правил `dmg-ui` ждёт только `scripts/arch-check.test.ts:68-107` — не затрагивается.

## Внешние зависимости

Новых `dependsOn`, чужих контрактов нет. `dmg-core` `^0.6.3`, `arc-09-no-env.grit`, `code-02-class-members.grit` — только читаются. Долг не гасится и не заводится (`DEBT-UI-5` остаётся); записи в `dmg-core/debt.md` не нужны.

## Открытые вопросы

Нет: `PG` — решение orchestrator 1.

## Правила (ID `rules.md`)

- **`dmg-core`:** TST-08, TST-09, TST-10, TST-05, TST-07, CODE-04, ARC-09, ARC-13.
- **`dmg-ui`:** все 43 `UI`/`PG`/`CH`/`TG` без изменений; D-UI-61, 68, 70, 76, 85, 98, 100; новая `D-UI-111`.

## Документы

`dmg-core` не правится: `docs:impact` не нужен. Документы `dmg-ui` проверяют `docs-links.test.ts`, `rule-catalog.test.ts`, `track-references.test.ts`.

| Документ | Что |
|---|---|
| `docs/reference/rules.md`, «Проверки репо» | описания `BrowserGlobalScanner`, `NetworkGlobalScanner`, `ExampleZoneScanner`; строка `GuideTaskChecker`; строка «Исключения проверок» (E-1, E-2, E-4, E-5) → `D-UI-111` |
| `docs/decisions.md` | `D-UI-111` после `D-UI-110`; «уточнено D-UI-111» в конце D-UI-61 и D-UI-68 |
| `docs/guides/web-channel.md:44` | `PackageDirections` и `CoreImportScanner` остаются — не затронуто |
| `README.md`, `llms.txt`, `debt.md` | сверка упоминаний удалённого; пусто — не трогать |

## Критерии приёмки

1. `bun run check` и `bun run browser` `dmg-ui` зелёные; число тестов итогом — в `summary.md` с разложением «удалено / добавлено / слито» по U-n и R-n.
2. У каждого удалённого или слитого теста — строка «что защищал → где покрыто / почему не нужно»; «где покрыто» — файл и `it`, существующие в дереве.
3. `git diff --name-only` не содержит `*.rule.ts`; `rule-catalog.test.ts:165` зелёный; `rules.md` описывает все проверки репо, включая `GuideTaskChecker`.
4. `rg "ADAPTER_FILES|ADAPTER_MODULES|\['gram'" checks` — пусто; `BROWSER_ALLOWED`, `BROWSER_ADAPTERS`, `ADAPTER_CLIENTS`, `page-channel.const` названы в `D-UI-111` и `rules.md`.
5. Вне границ правок нет: `git diff --name-only | rg '^packages/.*/src/' | rg -v '\.test\.ts$'` пусто; нет правок `*.snap`, `tsconfig.json`, `biome.json`, `bunfig.toml`, `package.json`.
6. Опоры Ф4 целы (раздел 9).
7. R1 и R2 были красными до правки, R3 проверен подложенным экспортом.
8. Медиана трёх `bun run check` по шагам не хуже базы 10,49 с (до 11,54 с).
9. Ревью (`dmg-reviewer`, Opus): без `error`; каждое удаление сверено на «поведение не теряется»; сужения 3–5 корректны (`tsc` флагует названные имена; реальный скан `ExampleZoneScanner` не пуст — `files.length > 0`).

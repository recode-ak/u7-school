# Бриф Ф1: f1-scaffold — каркас и переезд диалогового канала

Репо: `~/dev/tools/dmg/dmg-ui`, база `c8bdc2f`. Базовая линия: 883 pass, 89 файлов, 14 снимков. Черновик — `dmg-tech-lead` (Sonnet), решения — orchestrator. Правила `rules.md` dmg-core не применяются; применимы документы пакета (`docs/guides/channel-package.md`, `docs/decisions.md`, `docs/reference/rules.md`).

## Границы

- **Меняем:** `packages/core/testing/**`, новые `packages/chat-ui/**` и `packages/tg-bot/**`, `package.json` (exports), `tsconfig.json`, `checks/**`, `scripts/consumer-smoke.sh`, новый корневой каталог `acceptance/`, документы пакета из раздела «Документы».
- **Не трогаем:** `packages/core/src/**` (кроме импортов и ожиданий в `*.test.ts`, см. «Тесты, которые остаются в ядре»), код u7-school. `biome.json` правок не требует: плагины `code-02` (`packages/**`) и `arc-09` (`packages/*/src/**`) уже накрывают новые каталоги.
- **Поведение не меняется.** Имена файлов и идентификаторов прежние, включая `DIALOG_CHANNEL = 'dmg-ui-dialog'`.
- **Ограничение на текст в репо пакета:** `TrackReferenceScanner` запрещает в коде и документах пакета слова трека: «бриф», «Ф<N>», «фаза N», «ФР-N», «критерий N», `conductor/`, `u7-school`.

## Решения брифа

1. **Раскладка `chat-ui`** (Т1, Т3 — приняты):
   - `packages/chat-ui/src/` — вход `dmg-ui/chat-ui`. Код диалога — в `src/dialog/`, плюс `src/index.ts` с теми же именованными реэкспортами, что у `testing/dialog/index.ts`.
   - `packages/chat-ui/testing/` — вход `dmg-ui/chat-ui/testing`: привязка примера и сквозной тест диалога.
2. **Входы:**

   | Ключ exports | Имя входа | Цель |
   |---|---|---|
   | `./chat-ui` | `dmg-ui/chat-ui` | `./packages/chat-ui/src/index.ts` |
   | `./chat-ui/testing` | `dmg-ui/chat-ui/testing` | `./packages/chat-ui/testing/index.ts` |
   | `./tg-bot` | `dmg-ui/tg-bot` | `./packages/tg-bot/src/index.ts` (пустой каркас: `export {}` и комментарий) |
   | `./testing/fixtures` | `dmg-ui/testing/fixtures` | `./packages/core/testing/fixtures.ts` (новое, решение 3) |

   `dmg-ui/tg-bot/testing` в Ф1 не заводится (появится с подставным портом Bot API), имя зарезервировано в `D-UI-34`.
3. **Общие помощники тестов ядра → вход `dmg-ui/testing/fixtures`** (В1, см. «Открытые вопросы»). Тесты диалога используют внутренние помощники ядра: `T0` и `oplogRecords` (`ui-server-fixture.ts`), `RuntimeKit` и `testRenderContext` (`ui-runtime-fixture.ts`), `StubViewProvider` (`ui-graph-fixture.ts`), `ArchReport` (`ui-arch.ts`). Вход `packages/core/testing/fixtures.ts` реэкспортирует ровно эти шесть имён. `dmg-ui/testing` не растёт, тест «заглушки не экспортируются» остаётся.
4. **Привязка примера в `chat-ui/testing` берёт Def примера по имени `dmg-ui/testing`**, канал — по имени `dmg-ui/chat-ui`. Не экспортирован только тип `TaskRow`: добавить `type TaskRow` в `packages/core/testing/index.ts`.
5. **Ядерные тесты отвязываются от `ExampleDialogAppDef`** (Т4): `packages/core/testing/ui-app-fixture.ts` — внутренний `ExampleStubAppDef`, копия приложения UI с теми же сторис, уведомлениями и входами, `name: 'exampleStub'`, `channel: 'dmg-ui-stub'`; наружу не экспортируется. Страничное приложение взять нельзя: `ChannelWordScanner` ловит `Pages` в тестах `packages/core/src`. Делается первым, отдельным зелёным шагом до переезда.
6. **Приёмочный тест монорепо — `acceptance/channels-story.test.ts`** (Т2; имя прежнее, 4 теста). Импорт только по именам входов: `dmg-ui`, `dmg-ui/server`, `dmg-ui/testing`, `dmg-ui/chat-ui`, `dmg-ui/chat-ui/testing`, `dmg-ui/testing/fixtures`. Правки: `tsconfig.json` (`include` += `"acceptance"`), `track-references.test.ts` (сканируемые каталоги += `acceptance`), зона в `CoreImportScanner`.
7. **`ChannelWordScanner` получает список слов параметром** (Т5): без аргумента — список ядра, 62 теста не меняются; для `chat-ui` — второй список. Форма — на усмотрение автора.
8. **`grammy`.** Сканер `grammy` и каталог `examples/` — Ф11. В Ф1 — зона `packages/tg-bot/src/` с белым списком его не пропускает (один red-тест с `import 'grammy'`).
9. **`D-UI-34`:** пакеты `chat-ui` и `tg-bot` в `packages/`; направление ядро ← `chat-ui` ← `tg-bot`; входы из таблицы; `dmg-ui/testing` без диалога; вход `fixtures`; приёмочный тест на уровне монорепо; `dmg-ui/tg-bot/testing` зарезервирован. В `D-UI-4`, `D-UI-31`, `D-UI-32` — пометка «заменено D-UI-34 в части…» (формат — шапка `docs/decisions.md`).

## Шаги

Порядок автора: (1) подготовка — зелёная до переезда; (2) один проход «переезд + приёмочный тест» (между ними красный: `channels-story.test.ts` импортирует диалог из `./index`); (3) проверки установки и документы. Коммит фазы — один на шаг с зелёным `check`; red-тесты входят в коммит закрывающего их шага.

### Шаг A. `dmg-test-designer`: red-тесты

Файлы только в `checks/`. Критерий: `bun test checks/` красный именно этими тестами; существующие зелёные не сломаны (кроме правок ожиданий состава входов).

| Файл | Что |
|---|---|
| `checks/package-directions.test.ts` (+ `describe` «таблица репо») | на `PackageDirections.standard(PackageManifest.read(ROOT))`, фикстуры `SourceFile.of`. Зелёные: `chat-ui` → `dmg-ui`, `dmg-ui/graph`, `dmg-ui/server`, `dmg-ui/testing`; `tg-bot` → ядро и `dmg-ui/chat-ui`. Красные: ядро → `dmg-ui/chat-ui` и `dmg-ui/tg-bot`; `chat-ui` → `dmg-ui/tg-bot`; `packages/core/testing` → `dmg-ui/chat-ui/testing`; `chat-ui` → `../../core/src/x` и `dmg-ui/packages/core/...`; `chat-ui/src` → `dmg-ui/chat-ui` (свой каталог); `chat-ui/testing` → `dmg-ui/chat-ui` зелёный; пакет вне таблицы → «обнови таблицу». |
| `checks/channel-word-scanner.chat-ui.test.ts` (новый) | словарь мессенджеров на фикстурах в памяти: нарушение на каждое слово (файл, строка, текст); регистр, camelCase, snake_case; разрешённые слова не срабатывают; на реальном `packages/chat-ui` (src и testing) — ноль нарушений. Фикстура на диске не кладётся (ломала бы biome, tsc и соседние сканеры). |
| `checks/package-manifest.test.ts` (правка) | ключи exports — `.`, `./chat-ui`, `./chat-ui/testing`, `./graph`, `./server`, `./testing`, `./testing/fixtures`, `./tg-bot`. |
| `checks/package-manifest.testing.test.ts` (правка) | из состава `dmg-ui/testing` убрать имена диалога и привязки (`ExampleDialogAppDef`, `exampleDialogViews`, `ExampleDialogArch`, `DialogChannel`, `DialogViews`, `ScreenPresenter`, `NotificationPresenter`, `DialogGraphProvider`, `DialogRenderer`); в «не экспортируются» добавить `Dialog*`, `Example*Dialog*`, шесть имён `fixtures`, `TaskLines`. |
| `checks/package-manifest.chat-ui.test.ts` (новый) | состав `dmg-ui/chat-ui` (`DialogChannel`, `DialogViews`, `ScreenPresenter`, `NotificationPresenter`, `DialogGraphProvider`, `DialogRenderer`, `DIALOG_CHANNEL`); состав `dmg-ui/chat-ui/testing` (`ExampleDialogAppDef`, `exampleDialogViews`, `ExampleDialogArch`); состав `dmg-ui/testing/fixtures` — ровно шесть имён; `dmg-ui/tg-bot` резолвится и пуст; `dmg-ui/testing` не содержит ни одного имени из `dmg-ui/chat-ui`. |
| `checks/core-import-scanner.chat-ui.test.ts` | `git mv` из `core-import-scanner.dialog.test.ts`, пути → `packages/chat-ui/src/dialog/…` (9 тестов канала). Describe «помощник рендера» (5 тестов) переносится в `core-import-scanner.example.test.ts`. Новые: зоны `chat-ui/testing`, `tg-bot/src` (`import 'grammy'` — нарушение), `acceptance/` — по таблице «Сканеры». |
| `checks/core-import-scanner.test.ts` (правка) | «на реальном репо — ноль нарушений» — для `packages/core`, `packages/chat-ui`, `packages/tg-bot`, `acceptance`. |
| `checks/core-import-scanner.example.test.ts`, `core-import-scanner.page.test.ts` (правка) | убрать привязку диалога из ожиданий; пример по-прежнему не импортирует привязку страниц. |

### Шаг B. Автор (`general-purpose`): подготовка

`packages/core/testing/fixtures.ts`, `packages/core/testing/ui-app-fixture.ts`, `package.json` (exports `./testing/fixtures`), `type TaskRow` в `packages/core/testing/index.ts`, правки тестов ядра из раздела «Тесты, которые остаются в ядре». Критерий: все прежние тесты зелёные (кроме red шага A, закрываемых шагом C).

### Шаг C. Автор: переезд и приёмочный тест

Переезд — `git mv`, содержимое не переписывать; правятся только импорты, комментарии-ссылки на старые пути и экспорты.

- `git mv packages/core/testing/dialog/* packages/chat-ui/src/dialog/` — 16 файлов кода и 7 тестов.
- `git mv packages/core/testing/example/dialog packages/chat-ui/testing/example` (9 файлов), затем `index.ts` → `packages/chat-ui/testing/index.ts`.
- `dialog-story.test.ts` → `packages/chat-ui/testing/`; `example-graph.test.ts` → `packages/chat-ui/testing/example/`.
- `channels-story.test.ts` → `acceptance/`.
- Новые: `packages/chat-ui/src/index.ts`, `packages/tg-bot/src/index.ts` (`export {}`).
- Правки: `packages/core/testing/index.ts`, `packages/core/testing/example/index.ts`, `checks/package-directions.ts` (`TABLE`: `core: []`, `'chat-ui': ['core']`, `'tg-bot': ['core', 'chat-ui']`), `checks/core-import-scanner.ts` (зоны), `checks/channel-word-scanner.ts` (список параметром).
- **Preview:** разделить `packages/core/testing/preview/example-preview.test.ts` по describe «ExamplePreview через DialogRenderer — снимки примеров»: он и 7 снимков переезжают в `packages/chat-ui/testing/example/example-preview.test.ts` и `__snapshots__/` рядом, дословно, без `-u`. В ядре остаются 7 тестов о `PageRenderer`.

Критерий: `bun run check` зелёный; `git diff -M --stat` показывает переименования.

### Шаг D. Автор: проверки установки и документы

`scripts/consumer-smoke.sh`, `tsconfig.json`, документы из раздела «Документы», `D-UI-34`.

### Шаг E. Ревью (`dmg-reviewer`)

Дифф читается как перенос; каждый сканер проверен фикстурой с нарушением; пути в документах живые.

## Было → станет

### Файлы кода

| Было | Станет |
|---|---|
| `packages/core/testing/dialog/*.ts` (16 файлов: `dialog-channel.const`, `dialog-channel`, `dialog-delivery`, `dialog-graph-provider`, `dialog-graph-provider.types`, `dialog-identity`, `dialog-renderer`, `dialog-replies`, `dialog-traces`, `dialog`, `dialog.types`, `dialog-views`, `dialog-views.types`, `index`, `input-draft`, `ref-table`) | `packages/chat-ui/src/dialog/` (те же имена) |
| `packages/core/testing/example/dialog/*` (9 файлов: `assigned-tasks.view`, `example-dialog.app`, `example-dialog.arch`, `example-dialog.views`, `index`, `task-card.view`, `task-lines`, `task-list.view`, `task-notes.view`) | `packages/chat-ui/testing/example/*`; `index.ts` → `packages/chat-ui/testing/index.ts` |
| — | `packages/chat-ui/src/index.ts`, `packages/tg-bot/src/index.ts`, `packages/core/testing/fixtures.ts`, `packages/core/testing/ui-app-fixture.ts`, `acceptance/` |

### Старые тесты → новые

| Старый путь | Новый путь | Тестов |
|---|---|---|
| `packages/core/testing/dialog/dialog.test.ts` | `packages/chat-ui/src/dialog/dialog.test.ts` | 12 |
| `.../dialog/dialog-delivery.test.ts` | `packages/chat-ui/src/dialog/dialog-delivery.test.ts` | 4 |
| `.../dialog/dialog-graph-provider.test.ts` | `packages/chat-ui/src/dialog/dialog-graph-provider.test.ts` | 3 |
| `.../dialog/dialog-resume.test.ts` | `packages/chat-ui/src/dialog/dialog-resume.test.ts` | 4 |
| `.../dialog/dialog-steps.test.ts` | `packages/chat-ui/src/dialog/dialog-steps.test.ts` | 4 |
| `.../dialog/input-draft.test.ts` | `packages/chat-ui/src/dialog/input-draft.test.ts` | 5 |
| `.../dialog/ref-table.test.ts` | `packages/chat-ui/src/dialog/ref-table.test.ts` | 2 |
| `packages/core/testing/dialog-story.test.ts` | `packages/chat-ui/testing/dialog-story.test.ts` | 1 |
| `packages/core/testing/example/example-graph.test.ts` | `packages/chat-ui/testing/example/example-graph.test.ts` | 3 |
| `packages/core/testing/preview/example-preview.test.ts`, половина «DialogRenderer» | `packages/chat-ui/testing/example/example-preview.test.ts` | 7 (+7 снимков) |
| `.../preview/__snapshots__/example-preview.test.ts.snap`, 7 записей «DialogRenderer» | `packages/chat-ui/testing/example/__snapshots__/example-preview.test.ts.snap` | — |
| `packages/core/testing/channels-story.test.ts` | `acceptance/channels-story.test.ts` | 4 |
| `checks/core-import-scanner.dialog.test.ts`, describe канала | `checks/core-import-scanner.chat-ui.test.ts` | 9 |
| `checks/core-import-scanner.dialog.test.ts`, describe помощника рендера | в `checks/core-import-scanner.example.test.ts` | 5 |

Итого переезжает 63 теста (34 + 1 + 3 + 7 + 4 + 9 + 5). Не удаляется ни одного. Дублей (TST-08) нет, кроме `TaskLines` в двух привязках — DEBT-UI-13 пакета.

### Тесты, которые остаются в ядре (меняются импорты и ожидания; число тестов прежнее)

| Файл | Что меняется |
|---|---|
| `packages/core/src/address/ui-ids.test.ts` | `ExampleDialogAppDef` → `ExampleStubAppDef`; ожидание `'exampleDialog'` → `'exampleStub'` |
| `packages/core/src/manifest/ui-app-def.test.ts` | то же; ожидание формы подстроить под фикстуру |
| `packages/core/src/graph/ui-graph-provider.test.ts` | то же; строки ожиданий `exampleDialog -> …` и `channel: 'dmg-ui-dialog'` |
| `packages/core/src/server/ui-notifier.test.ts` | то же (импорт и 2 использования) |
| `packages/core/testing/page/page-assembly.test.ts` | импорт `../example/dialog` → фикстура; текст `'канала dmg-ui-dialog, а не dmg-ui-pages'` → `'канала dmg-ui-stub, а не dmg-ui-pages'` |
| `packages/core/testing/page/client/page-views.test.ts` | только комментарий про `DialogViews` |
| `packages/core/testing/example/pages/example-pages-graph.test.ts` | `not.toContain('exampleDialog')` → `'exampleStub'` |
| `packages/core/testing/preview/example-preview.test.ts` | убрать импорты диалога и диалоговый describe |

## Сканеры

- **Список слов `chat-ui`:** латиница — `telegram`, `tg`, `whatsapp`, `slack`, `discord`, `viber`, `grammy`, `telegraf`, `baileys`, `twilio`, `webhook`, `keyboard`, `markup`, `mrkdwn`; русские основы — `телеграм`, `ватсап`, `вотсап`, `слак`, `клавиатур`. Поля API (`reply_markup`, `parse_mode`, `callback_data`) ловятся токенами `markup` и `keyboard`.
- **Разрешены в `chat-ui`:** сообщение, кнопка, чат, `message`, `button`, `chat`, `bot`/бот, `signal`/сигнал, мессенджер, `callback`, `entity`, `link`, `emoji`. Слово `entities` в список запретов не входит (Т6: слишком общее).
- `packages/tg-bot` этим сканером не проверяется.
- **Зоны `CoreImportScanner`:**

  | Зона | Белый список | Относительные |
  |---|---|---|
  | `packages/chat-ui/src/` (кроме `.test.ts`) | `valibot`, `dmg-core`, `dmg-core/graph`, `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph` | только внутри `packages/chat-ui/src` |
  | `packages/chat-ui/testing/` (кроме `.test.ts`) | плюс `dmg-core/arch`, `dmg-core/testing`, `dmg-core/testing/example`, `dmg-ui/testing`, `dmg-ui/chat-ui` | только внутри `packages/chat-ui/testing` |
  | `packages/tg-bot/src/` (кроме `.test.ts`) | `valibot`, `dmg-core`, `dmg-core/graph`, `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-ui/chat-ui` | только внутри `packages/tg-bot/src` |
  | `acceptance/` (все файлы) | не ограничен | запрещены в `packages/**` |

  `forbidden` — общий список (`node:*`, `bun:*`, встроенные, `dmg-core/gen`, `dmg-core/cli`); для `chat-ui/src` и `tg-bot/src` также `dmg-ui/testing`, `dmg-core/testing*`. Зоны ядра не меняются, кроме снятия привязки диалога.
- **Направления** (`PackageDirections`): правка только `TABLE`.

## Проверки установки

- `scripts/consumer-smoke.sh`: импорты `dmg-ui/chat-ui`, `dmg-ui/chat-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-ui/tg-bot`; шапка (число входов); для `dmg-ui/tg-bot` — флаг «может быть пустым». Запуск вне `check`: `bun run smoke git+file://$PWD#<sha>` после коммита (нужны сеть и ssh для `dmg-core`).
- `tsconfig.json`: `include` += `"acceptance"`.
- `package.json`: только `exports`; версия `0.1.0` (подъём — в релизной фазе); `peerDependencies` не меняются.

## Документы (минимум фазы: битые ссылки и состав входов)

| Документ | Что поправить |
|---|---|
| `README.md` | таблица «Входы», путь образца `packages/core/testing/dialog/` → `packages/chat-ui/src/dialog/`, счёт входов |
| `llms.txt` | привязки к каналам, список входов |
| `docs/guides/channel-package.md` | ссылки на `testing/dialog/*` и `dialog-story.test.ts`; `ExampleDialogArch` — из `dmg-ui/chat-ui/testing` |
| `docs/guides/story-screen-notification.md` | ссылка на `dialog-story.test.ts`, `ExampleDialogArch` |
| `debt.md` | пути в DEBT-UI-10 и DEBT-UI-13 |
| `docs/decisions.md` | `D-UI-34`; пометки у D-UI-4, D-UI-31, D-UI-32 |
| `docs/reference/rules.md` | `PackageDirections`, `CoreImportScanner` (новые зоны), `ChannelWordScanner` (второй список) |

## Расхождения spec/plan с кодом пакета

1. Ядерные тесты импортируют `ExampleDialogAppDef` — нужна нейтральная фикстура приложения UI в ядре (решение 5).
2. Тесты диалога используют внутренние помощники ядра — вход `dmg-ui/testing/fixtures` (В1).
3. Не чистый `git mv`: `example-preview.test.ts` со снимками и `core-import-scanner.dialog.test.ts` — смешанные, разрезаются; снимки переносятся дословно.
4. `smoke` падает на пустом входе — для `tg-bot` флаг «может быть пустым».
5. `biome.json` правок не требует.
6. «`grammy` только из `examples/`» — в Ф1 покрывается белым списком зоны `tg-bot/src`; сканер — Ф11.
7. В гайдах «сквозной сценарий (TST-09, один)» — их два; правка текста — Ф12.

## Открытые вопросы

- **В1 (стратегический) — решён: A, ответ из herald 2026-11-17 (`q_lgj33s64j6`), не таймаут.** Вход `dmg-ui/testing/fixtures` — ровно шесть имён, `dmg-ui/testing` не растёт, запись `D-UI-34`. Отвергнуто: B — экспорт из `dmg-ui/testing`; C — копии в `chat-ui/testing`.
- **Тактические Т1–Т6** — приняты по рекомендации `dmg-tech-lead`: код диалога в `src/dialog/`; приёмочный тест в `acceptance/`; тестовый вход `dmg-ui/chat-ui/testing`; фикстура ядра `exampleStub` / `dmg-ui-stub`; список слов — параметром сканера; `entities` не запрещается.

## Критерии приёмки Ф1

1. `bun run check` зелёный.
2. Все 883 теста базовой линии проходят; плюс новые; файлов не меньше 89; снимков 14 (7 в ядре, 7 в `chat-ui`), без `-u` и «obsolete».
3. В `packages/core` нет кода диалога: `find packages/core -ipath '*dialog*'` пуст; `grep -rn "DialogChannel\|DIALOG_\|ExampleDialog\|exampleDialog\|dmg-ui-dialog" packages/core` пуст.
4. `dmg-ui/testing` без диалога — тест состава входа.
5. Тест направлений зелёный на репо и красный на фикстурах обратных импортов.
6. Сканер слов `chat-ui`: ноль нарушений на `packages/chat-ui`; красный на фикстуре в памяти; 62 теста сканера ядра без изменений.
7. `acceptance/channels-story.test.ts` зелёный (4 теста).
8. Список «старый тест → новый» выполнен без потерь (63 теста).
9. `consumer-smoke.sh` обновлён; запуск после коммита зелёный либо «не запущено: причина».
10. Документы поправлены; `docs-links`, `rule-catalog`, `track-references` зелёные; есть `D-UI-34`.
11. `packages/tg-bot` — пустой каркас.

## Отчёты

(дополняются по шагам)

### Шаг A — red-тесты (`dmg-test-designer`, Sonnet, 2026-11-17)

Проверено orchestrator: `bun test checks/` — 325 pass, 102 fail (427 тестов, 15 файлов; было 323); `bun test packages` — 560 pass; `bun run lint` зелёный; `tsc` красный только на ещё не существующих входах и `ChannelWordScanner.chatUi`. Тесты лежат незакоммиченными до шага C.

| Файл | Тесты |
|---|---|
| `checks/package-directions.test.ts` | +17 (describe «таблица репо»: 8 разрешённых направлений, 9 нарушений) |
| `checks/channel-word-scanner.chat-ui.test.ts` | новый, 49 |
| `checks/package-manifest.test.ts` | правка 1 (ключи exports) |
| `checks/package-manifest.testing.test.ts` | правка 3, +1 |
| `checks/package-manifest.chat-ui.test.ts` | новый, 12 |
| `checks/core-import-scanner.chat-ui.test.ts` | `git mv` из `.dialog.test.ts`: 9 перенесено, +3 канала, +12 `chat-ui/testing`, +11 `tg-bot/src`, +8 `acceptance/` |
| `checks/core-import-scanner.example.test.ts` | +5 перенесённых («помощник рендера»); describe «привязка примера к каналу» (3 теста) переехал в `core-import-scanner.chat-ui.test.ts` как «тестовый вход канала» |
| `checks/core-import-scanner.page.test.ts` | правка 2 |
| `checks/core-import-scanner.test.ts` | «на реальном репо» — по 4 каталогам |

Формы API для автора:

1. `ChannelWordScanner.chatUi(): ChannelWordScanner` — статическая фабрика со списком слов `chat-ui`; `new ChannelWordScanner()` — список ядра.
2. `CoreImportScanner.standard()` — новые зоны по таблице «Сканеры», сигнатура прежняя.
3. `PackageDirections` — правится только `TABLE`.
4. Список разрешённых слов `chat-ui` включает `callback_data` и `entities`: поля API ловит только токен `markup`.

### Шаги B и C — подготовка и переезд (автор `general-purpose`, Sonnet, 2026-11-17) — `dmg-ui` `6807eab`

Гейт orchestrator: `bun run check` зелёный — biome 325 файлов, `tsc` чистый, 987 pass, 0 fail, 92 файла, 14 снимков (7 в ядре, 7 в `chat-ui`), без `-u`. `find packages/core -ipath '*dialog*'` и `grep` по именам диалога в `packages/core` пусты. В коммите 34 переименования; `checks/core-import-scanner.dialog.test.ts` и `example/dialog/index.ts` git показывает парой «удалён — добавлен» из-за объёма правок.

Отклонения от брифа (приняты):

1. Тест «в привязках каналов нет кода, экранов и сторис примера» (`acceptance/channels-story.test.ts`) читает каталоги привязок по новым путям — правка пути, не логики.
2. В `checks/track-references.test.ts` кроме каталога `acceptance` поправлено название теста.
3. Зона `acceptance/` в `CoreImportScanner` — `forbiddenPaths: ['packages']`, пустой `forbidden`.
4. Битые ссылки документов (`README.md:54`, `docs/guides/channel-package.md` — 5 ссылок, `docs/guides/story-screen-notification.md:127`) поправлены в этом же коммите: иначе `docs-links` красный. Остальные правки документов — шаг D; в `llms.txt:3` и `debt.md:64` остались старые пути текстом.

### Шаг D — проверки установки и документы (автор `general-purpose`, Sonnet, 2026-11-17) — `dmg-ui` `bfe34a5`

Гейт orchestrator: `bun run check` зелёный — 987 pass, 0 fail, 92 файла, 14 снимков. `bun run smoke "git+file://$PWD#bfe34a5"` — `smoke: ok`: восемь входов (21 / 7 / 5 / 29 / 6 / 7 / 3 / 0 экспортов), `tsc --noEmit` у потребителя чистый.

- `scripts/consumer-smoke.sh` — восемь входов, `dmg-ui/tg-bot` может быть пустым.
- `README.md`, `llms.txt`, гайды, `docs/reference/rules.md` — состав входов, пакеты каналов, зоны сканеров.
- `docs/decisions.md` — `D-UI-34` (раздел «Пакеты каналов»), пометки у D-UI-4, D-UI-31, D-UI-32.
- `debt.md` — пути в DEBT-UI-10 и DEBT-UI-13; у DEBT-UI-13 уточнены «Суть» (привязки в разных пакетах) и «Погашает» (вход, доступный обеим привязкам).

### Шаг E — ревью (`dmg-reviewer`, Sonnet, 2026-11-17) — diff `c8bdc2f..bfe34a5`

Блокеров (`error`) нет. Дифф читается как перенос: 22 переименования с содержимым, 7 снимков диалога дословны, сценарии старой базы покрыты (сверка по junit-отчётам), ядро чистое, новый код минимален, `consumer-smoke.sh` верен.

| № | Место | Суть | Severity | Решение |
|---|---|---|---|---|
| 1 | `checks/core-import-scanner.ts` | файлы пакетов `chat-ui` и `tg-bot` вне `src/` и `testing/` не сканируются; у `tg-bot/testing` зоны нет | warning | правка: зона `tg-bot/testing` и тест-страж «файл пакета канала лежит в известной зоне» |
| 2 | `checks/channel-word-scanner.chat-ui.test.ts` | обход реального кода — только `src` и `testing` | note | правка: обход всего `packages/chat-ui` |
| 3 | `checks/core-import-scanner.ts`, зона `acceptance/` | спецификатор `dmg-ui/packages/…` или `dmg-ui/chat-ui/src/…` не ловится (страхует только `tsc`) | warning | правка: в `acceptance/` из `dmg-ui*` разрешены только имена входов; тест на фикстуре |
| 4 | `checks/package-directions.test.ts` | нет фикстуры `core/src` → `../../chat-ui/…` | note | правка: тест |
| 5 | `README.md`, таблица «Входы» | у `dmg-ui/chat-ui` в «Чего не тянет» — «граф ядра», а пакет импортирует `dmg-ui/graph` | warning | правка |
| 6 | `docs/decisions.md`, D-UI-34 | «относительный импорт из каталога пакета запрещён» — запрещён выходящий за каталог пакета | note | правка формулировки; название D-UI-4 не трогаем |
| 7 | три теста `packages/core/testing/**` | комментарии ядра называют пакет `chat-ui` | note | правка: без имени пакета выше по направлению |
| 8 | `checks/package-manifest.testing.test.ts` | нет теста, что `ExampleStubAppDef` не экспортируется | note | правка: имя в список «не экспортируются» |
| 9 | `checks/package-manifest.chat-ui.test.ts`, `checks/channel-word-scanner.chat-ui.test.ts` | кандидаты в чистку тестов: три теста «резолвится по имени» дублируют «состав»; «`dmg-ui/testing` не содержит имён chat-ui» дублирует тест состава `dmg-ui/testing`; «список ядра по-прежнему ловит страницу» дублирует тест сканера ядра | note | запись «лишний тест» в `debt.md` пакета |

### Правки по ревью (автор `general-purpose`, Sonnet, 2026-11-17) — `dmg-ui` `df2caad`

Гейт orchestrator: `bun run check` зелёный — biome 326 файлов, `tsc` чистый, 1005 pass, 0 fail, 93 файла, 14 снимков; `smoke: ok` на `df2caad`. Все девять находок закрыты, повторное ревью не требуется (`error` не было).

- Находки 1, 3: `CoreImportScanner` — зона `packages/tg-bot/testing`; страж раскладки `CoreImportScanner.scanLayout` (файл пакета канала вне `src/` и `testing/` — нарушение, `checks/core-import-scanner.layout.test.ts`); в `acceptance/` спецификаторы `dmg-ui/*` — только имена входов из `exports` (поле зоны `entriesOnly`, имена — из `PackageManifest`). Красными до правки были 14 новых тестов.
- Находки 2, 4, 8: обход сканера слов — весь `packages/chat-ui`; охранные тесты «ядро → `chat-ui` относительным путём» и «`ExampleStubAppDef` не экспортируется».
- Находки 5–7: README, формулировка D-UI-34, комментарии тестов ядра без имени пакета канала.
- Находка 9: `DEBT-UI-15` в `debt.md` пакета — лишние тесты проверок входов, триггер — следующая правка состава входов.

### Итог фазы и вход Ф2

- Коммиты `dmg-ui`: `6807eab` (переезд), `bfe34a5` (документы, smoke), `df2caad` (правки по ревью). Не запушены: вместе с двумя коммитами базы уйдут с релизом `v0.2.0`.
- Числа: 1005 pass (база 883), 93 файла (89), 14 снимков (14).
- Вход Ф2: код канала — `packages/chat-ui/src/dialog/` (имена прежние, контракт не заморожен, D-UI-5); новые каталоги `src/` получают зону автоматически, новый каталог верхнего уровня в пакете канала требует зоны (страж раскладки). Сканер слов `chat-ui` обходит весь пакет: слова из списка «Сканеры» в общей части запрещены.

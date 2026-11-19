# Бриф среза: `dmg-ui/f1-browser` (Ф1 трека `dmg-ui-stories-channels`)

Черновик — `dmg-tech-lead` (Sonnet), 2026-11-19; проверено на Bun 1.4.4, Google Chrome 150.0.7871.114 (`/usr/bin/google-chrome`, `google-chrome-stable`; `chromium` нет), uid 1000. Машина и есть сервер — Chrome сервера = этот Chrome.

## Границы

Репо `~/dev/tools/dmg/dmg-ui` (база `a5dd095`). u7-school меняется только в `conductor/`.

**Создаётся:**
- `bunfig.toml` (корень);
- каталог `browser/` (не в `exports`): `chrome-locator.ts`, `chrome-process.ts`, `active-port.ts`, `cdp-connection.ts`, `browser-page.ts`, `browser.ts`, `example-web-fixture.ts`, `run.ts`, `bunfig.toml`, их `*.test.ts` и сценарии `*.browser.test.ts`;
- `checks/browser-split.test.ts`.

**Меняется:**
- `package.json`: скрипт `browser`, `engines.bun`;
- `tsconfig.json`: `include` + `"browser"`;
- `checks/tsconfig.test.ts`: тест на `include`;
- `checks/core-import-scanner.ts` и его тест: зона `browser/`;
- `biome.json`: `overrides[includes]` плагина CODE-02 (class-members) + `browser/**`;
- `docs/decisions.md`: решение `D-UI-103`;
- `docs/guides/web-channel.md` §15: строка «Браузер» со ссылкой на каталог и абзац «когда браузерный тест» (список ФР-12).

**Не трогать:** `exports`, `packages/*`, код `examples/web` (сервер стартует программно как есть), состав `check`.

## Решения брифа (тактика)

1. **Исключение из `bun test`:** корневой `bunfig.toml` с `[test] pathIgnorePatterns = ["**/*.browser.test.ts"]` (проверено: браузерный файл пропущен). Подвох: при игноре `bun test ./путь.browser.test.ts` файл не находит. **Схема запуска:** `browser/bunfig.toml` с пустой `[test]`, команда `bun test --config=browser/bunfig.toml .browser.test.ts` — игнор снят, фильтр по суффиксу берёт только браузерные файлы.
2. **`bun run browser` = `bun browser/run.ts`.** Раннер ищет Chrome; нет — сообщение «Chrome не найден: искали `CHROME_BIN`, `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`; задайте `CHROME_BIN`», код 1, тесты не стартуют. Иначе `Bun.spawn` команды п. 1, код выхода — её. Браузерные файлы при прямом запуске бросают тот же `ChromeNotFoundError` из `Browser.launch()`. Без совпавших файлов `bun test` выходит с кодом 1 — молчаливого пропуска нет.
3. **Где клиент:** корневой `browser/` рядом с `acceptance/`; все `*.browser.test.ts` — плоско там же (один каталог, один фильтр, без новой зоны в `examples/**`).
4. **Chrome:** `--headless=new`, `--no-first-run`, `--no-default-browser-check`, `--disable-gpu`, `--user-data-dir=<mkdtemp с префиксом dmg-ui-chrome->`, `--remote-debugging-port=0`, `about:blank`. Порт и путь — из `DevToolsActivePort` профиля (опрос файла раз в 25 мс до 15 с — чтение файла, не таймер теста, TST-04). `--no-sandbox` не добавлять (uid 1000); root/контейнер — `CHROME_FLAGS` отдельным срезом при нужде.
5. **Зависимостей нет.** `engines.bun`: минимальная версия Bun с `pathIgnorePatterns` — по релизным заметкам; не найдено — `>=1.4.4`. Запись в `D-UI-103`.
6. **Страница примера:** `ExampleWebServer.start({ port: 0, dataDir: tmp, delayMs: 0, logger })` → `{ port, origins, stop }` (`examples/web/src/server/example-web-server.ts`, образец — `example-web-server.test.ts`). Вход: `goto(origin)` → «Кто вы?» → клик по кнопке «Анна» (POST `/_enter/anna`, 303) → загрузка.
7. **Ожидание в странице** без таймеров теста: `Runtime.evaluate` с `awaitPromise` и `MutationObserver`; один верхний срок на `waitFor`, ошибка называет селектор.
8. **`browser/` — в корневом `tsconfig`** (DOM не нужен: код страницы — строки для `evaluate`).

## Устройство (класс на файл)

- `ChromeLocator` — `static find(env, which = Bun.which): string`; `CHROME_BIN` (нет файла → ошибка с путём), затем имена по списку; ничего → `ChromeNotFoundError` (текст п. 2).
- `ActivePort` — `static parse(text): { port, path } | undefined` (частичный файл → `undefined`).
- `ChromeProcess` — `static launch(binary)`; `endpoint`; `close()` убивает процесс, ждёт выход, удаляет профиль; идемпотентен.
- `CdpConnection` — `static open(url)`; `send<T>(method, params?, sessionId?)` (счётчик id, ожидающие; `error` → бросок с `method`; закрытие сокета → отказ всех ожидающих); `once(event, sessionId?)`; `close()`.
- `BrowserPage` — `goto(url)` (ждёт `Page.loadEventFired`), `evaluate<T>(js)` (`returnByValue`, `exceptionDetails` → бросок), `waitFor(selector)`, `click(selector)`, `text(selector)`. Цель — `Target.createTarget` + `Target.attachToTarget { flatten: true }`.
- `Browser` — `static launch(env = process.env)` → `newPage()`, `close()` (страницы, соединение, процесс).
- `ExampleWebFixture` — сервер примера на порту 0 над `useTempDir`; `origin`; `enterAs('anna')`; `stop()`.
- `browser/run.ts` — раннер п. 2.

`press`, `back()`, `activeElement` — Ф2 и Ф4, заранее не делать.

## Red-тесты (`dmg-test-designer`)

**Обычные (`.test.ts`, в `check`, без Chrome):**
- `browser/active-port.test.ts`: две строки → порт и путь; пусто, одна строка, мусор → `undefined`.
- `browser/chrome-locator.test.ts` (подставные `env`, `which`): `CHROME_BIN` побеждает; `CHROME_BIN` на несуществующий файл → ошибка с путём; порядок имён; ничего → `ChromeNotFoundError` с `CHROME_BIN` и списком имён.
- `browser/cdp-connection.test.ts` на настоящем WebSocket `Bun.serve`: ответ по id; `error` → бросок с методом; закрытие → отказ ожидающих; `once` ловит событие нужной сессии; параллельные `send` не путаются.
- `checks/browser-split.test.ts` (процессы `bun test` во временном каталоге, TST-02): подложенный падающий `x.browser.test.ts` и зелёный `y.test.ts` → `bun test` код 0, браузерный не запущен; `bun test --config=<repo>/browser/bunfig.toml .browser.test.ts` → браузерный запущен; в `package.json` есть `browser`, в `check` его нет; `tsconfig.json include` содержит `browser`; корневой `bunfig.toml` содержит шаблон.
- `browser/run.test.ts`: `bun browser/run.ts` с `CHROME_BIN=/нет/такого` и пустым `PATH` → код 1, сообщение в stderr, тесты не запускались.
- `checks/core-import-scanner.test.ts`: `browser` среди реальных каталогов; зона `browser/` разрешает `node:*`, `bun:*`, `dmg-ui/*`, относительные импорты из `examples/web/src/server`.

**Браузерные (`browser/*.browser.test.ts`, только `bun run browser`):**
- `browser.browser.test.ts`: `Browser.launch` → `evaluate('1+1') === 2`; после `close()` процесса и профиля нет.
- `example-web.browser.test.ts` (smoke): `enterAs('anna')` → в DOM корневой элемент приложения примера, «Кто вы?» ушло.

## Было → станет

| Было | Станет |
|---|---|
| `bun test` берёт всё | `*.browser.test.ts` игнорируются корневым `bunfig.toml` |
| браузерной проверки нет | `bun run browser` — клиент DevTools и smoke |
| `tsconfig` include: packages, checks, acceptance, examples | + `browser` |
| `engines.bun >=1.3.1` | по п. 5 |
| гайд web-канала §15 «Браузер» — только ручной | + `browser/` и правило ФР-12 |

## Сохраняемое поведение

- `bun run check` зелёный, тестов не меньше базы (5025 / 22 снимка / 230 файлов) плюс новые; браузерные в `check` не входят.
- `checks/tsconfig.test.ts`, `checks/core-import-scanner.test.ts` — дополняются, прежние утверждения не меняются. Тесты состава репо и `package.json` — запустить и сверить.
- Срез добавочный: старые тесты не убираются.

## Правила (ID)

TST-02, TST-04, TST-05, TST-07, TST-08, CODE-02, CODE-04, ARC-09 (окружение читает раннер; `Browser.launch(env)` — параметр). Графовые правила `UI`/`CH`/`TG`/`PG` не касаются. Решения пакета: D-UI-68, D-UI-85; новое D-UI-103.

## Критерии приёмки

1. `bun run browser` на Chrome 150 — зелёный, 2 браузерных файла.
2. Без Chrome (`CHROME_BIN=/нет`, пустой `PATH`) — код 1 и сообщение с `CHROME_BIN`; тест `run.test.ts`.
3. `bun test` не берёт `*.browser.test.ts` (тест `browser-split`); `bun run check` не запускает Chrome.
4. Зависимости не прибавились (`git diff package.json bun.lock`).
5. `bun run check` зелёный; `tsc` видит `browser/`; biome чистый без глушения.
6. После тестов нет осиротевших процессов Chrome и профилей `dmg-ui-chrome-*` во временном каталоге; `close()` идемпотентен.

## Уточнение spec

ФР-11 «`bun run browser` запускает только браузерные тесты» — через `browser/bunfig.toml` и `--config` (при `pathIgnorePatterns` фильтр файлы не видит). Утверждённого не меняет — запись в `summary.md`.

## Отчёт автора (general-purpose, Sonnet `high`)

- Создано: корневой `bunfig.toml`; `browser/` — `bunfig.toml`, `active-port.ts` (+ `.types.ts`), `chrome-locator.ts` (`ChromeNotFoundError`), `chrome-process.ts`, `cdp-connection.ts` (+ `.types.ts`), `browser-page.ts`, `browser.ts`, `example-web-fixture.ts`, `run.ts`.
- Изменено: `package.json` (скрипт `browser`, `engines.bun >=1.4.4`), `tsconfig.json`, `biome.json` (CODE-02 + `browser/**`), `checks/core-import-scanner.ts`, `docs/decisions.md` (D-UI-103), `docs/guides/web-channel.md` §15, `README.md`, `llms.txt`.
- Гейт: `check` 5058 / 22 снимка / 235 файлов; `browser` 7 / 0, 2 файла (~12 прогонов подряд стабильно); утечек нет; без Chrome — код 1.
- Отступления: `BrowserPage.clickToLoad` (подписка на загрузку до клика — гонка навигации после POST `/_enter`); `ActivePort`, `ChromeLocator` — `protected constructor` + статический фасад (biome `noStaticOnlyClass`); Chrome `detached: true`, после выхода — `SIGKILL` группе (иначе дочерний процесс дописывал профиль после удаления); ключ `/_enter/<ключ>` литералом (зона `browser/` не видит `common/` примера); `Browser.close()` не закрывает вкладки отдельно; номер ФР из документов убран (сканер `track-references`); `engines.bun >=1.4.4` — точная версия фичи `pathIgnorePatterns` не найдена.
- Правок red-тестов нет.

## Отчёт ревьюера (`dmg-reviewer`, Sonnet)

Без `error`.

| ID | файл | суть | severity |
|---|---|---|---|
| — | `browser/browser-page.ts` | висящее обещание `once('Page.loadEventFired')` при броске действия → unhandled rejection | warn |
| — | `browser/browser.ts` | `chrome.close()` после `connection.close()` без `finally` | warn |
| TST-08 | `browser/browser.browser.test.ts` | `close()` без `try/finally` в тесте профиля | warn |
| — | `browser/cdp-connection.ts` | `send`: запись `pending` при броске `socket.send` | info |
| — | `browser/cdp-connection.ts` | `JSON.parse` без защиты | info |
| — | `browser/chrome-process.ts` | `detached` — сигналы раннера не доходят до группы | info |
| TST-04 | `browser/example-web.browser.test.ts` | `waitFor` несуществующего ждёт 5 с | info |
| — | `llms.txt` | ссылка «Браузерные тесты» без якоря | info |

Кандидаты в чистку тестов: два теста порядка имён `chrome-locator.test.ts`; 5-секундный `waitFor` — оба взяты в правки фазы.

Решение orchestrator: правятся все `warn` и info `send`, `waitFor`, `llms.txt`, дубль `chrome-locator`; `detached` без обработчика сигналов и `JSON.parse` — приняты как есть.

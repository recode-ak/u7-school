# Бриф Ф2. Инструменты ядра

> План — [plan.md](../plan.md), Ф2. Процесс — `node_modules/dmg-core/docs/product/processes/shared/design.md`, «Бриф фазы». Комната брифа — комната координатора; участники — tech-lead домена, tech-lead скриптов, test-designer, security-auditor (вход `dmg-core call`). Пишется до закрытия Ф1 по коду `main` и пакетам `0.21.0`/`0.33.0` (копия спайка); Ф1 трогает другие файлы.

## 1. Цель и режим

Свои копии инструментов — на пакет: проверка статики агрегата линтером, ручной вызов UC — `dmg-core call`, скрипты пакета единицы — `gen.packageScripts`. Режим — **поведение сохраняется**.

## 2. Границы

Трогаем: `biome.json`; `platform/domain/src/stream/student/student.ar.ts` и вызовы его фабрик (`backend/stream/src/student/uc/enroll-student.uc.ts`, тесты `student.ar.test.ts`, `backend/stream/src/infra/student.json-repo.test.ts`, остальные — по `git grep 'StudentAr\.\(enroll\|request\)('`); `platform/domain/src/stream/stream/stream.ar.ts` (три помощника правки); `.dmg/config.json`; `scripts/` (фабрика вызова, снятие `call-uc.ts`); документы со ссылками на `call-uc` и `docs/roadmap/dmg-cli.md`; запись C-DEBT-42.

Не трогаем: `scripts/_app.ts` по существу (им пользуются `_course-client.ts`, `update-stream-snapshot.ts`) — только комментарий со ссылкой на `call-uc`; `CHANGELOG.md` и `docs/research/` — история; данные `data/`.

## 3. Было → станет

- **Линтер:** строка DOM-19 карты линтера `node_modules/dmg-core/docs/reference/rules.md` («Карта линтера») — в `biome.json`: плагин `dom-19-ar-static-factories.grit`, путь `platform/domain/src/**/*.ar.ts`, тестовые файлы исключены (как в спайке).
- **`StudentAr`:** `static enroll(input, at)` → `static createEnrolled(input, at)`; `static request(…)` → `static createRequested(…)` (порождение с доменным именем — в `create*`, образец из решения выпуска ядра: `enroll` → `createEnrolled`). Сигнатуры, события и состояние те же.
- **`StreamAr`:** `private static touchedFields`, `editValue`, `writeField` — все три о правке `StreamEdit` → один класс правки (значение-объект над `StreamEdit`: «какие поля затронуты», «значение поля», «записать поле в черновик») в соседнем файле домена `stream`; `StreamAr` вызывает его. Имя — по `docs/guides/architecture/naming.md`. Класс, а не свободные функции — правило проекта «класс с зоной ответственности» (AGENTS.md, «Код и платформа»).
- **Ручной вызов UC:** `bun run scripts/call-uc.ts <uc> '<json>' [actorId]` → `APP_DATA_DIR=<каталог> bunx dmg-core call <модуль>.<uc> --input '<json>' --user <uuid> [--live]` (гайд — `node_modules/dmg-core/docs/guides/call.md`).
  - Секция `.dmg/config.json`: `"call": { "app": "scripts/call-app.ts", "live": ["data"] }` (на проде корень проекта — `/srv/open-school`, его `data` — тот же относительный путь; сверить с `docs/guides/ops/data.md`).
  - Фабрика `scripts/call-app.ts`: `export default (dataDir) => CallApp` над `OpenSchoolApp` со школой `TEST_SCHOOL`, `mode: 'development'` — как `scripts/_app.ts`; без `start()` таймеров Job (реакции подписываются в конструкторе — сверить); `process.env` не читает (ARC-09). Адаптер формы: `api` ← `apiApp`; `callers.resolve(user, trace)` → `Result`: `user` задан, а резолвер вернул гостя — `Err` «пользователь не найден» (так было в `call-uc`); `user` не задан — гость (так у пакета).
  - **«Только через бота»:** `api.dispatchByName` в фабрике отказывает командам из `scripts/bot-only-commands.ts` (`BotOnlyCommands`) — как `call-uc` сейчас.
  - `scripts/call-uc.ts` удаляется; ссылки — на `dmg-core call`.
- **`gen.packageScripts`:** в `.dmg/config.json` — скрипты, которые сейчас у пакетов модулей (`backend/wish/package.json`: `test`, `lint`, `tslint`, `format`, `check`) — набор и порядок по факту пакетов.
- **Документы:** `backend/user/about.md`, `docs/guides/ops/data.md`, `docs/guides/architecture/layout.md`, `docs/roadmap/index.md`, `docs/roadmap/stages.md`, `platform/domain/src/wish/contract.ts`, `scripts/bot-only-commands.ts`, `scripts/_app.ts` — `call-uc` → `dmg-core call`; `docs/roadmap/dmg-cli.md` удалить (критерий C-DEBT-42 закрыт пакетом; интерактивная консоль — не критерий), запись C-DEBT-42 удалить из `docs/roadmap/debt/code.md` («Последний выданный ID» не трогать).

## 4. Что уже есть

- Фабрика-образец — учебный `ExampleApp` пакета (`node_modules/dmg-core/src/testing/example/runners/assembly/example-app.ts`), тест фабрики — `node_modules/dmg-core/docs/guides/app.md` § 6.
- Сборка — `runners/assembly/src/open-school-app.ts`, резолвер — `open-school-caller-resolver.ts`, школа — `TEST_SCHOOL`.
- `BotOnlyCommands` — `scripts/bot-only-commands.ts` и его тест.

## 5. Контракты

- `scripts/call-app.ts`: `export default (dataDir: string): CallApp` (тип — `dmg-core/cli`).
- `StudentAr.createEnrolled`, `StudentAr.createRequested` — прежние сигнатуры.
- Класс правки потока — внутренний для домена `stream`, наружу (`contract`) не экспортируется.

## 6. Сохраняемое поведение

- Агрегаты: те же события, состояния, отказы; тесты домена и бэкенда без изменения ожиданий (кроме имени фабрики).
- Ручной вызов: тот же UC по имени, отказ командам «только через бота», отказ на неизвестного пользователя, лог операций с каналом `cli`. Меняется: имя UC — `<модуль>.<uc>` (имя Def), вызывающий — явно `--user` (умолчание «Нурболат» уходит, решение плана); каталог — `APP_DATA_DIR` вместо `data` по умолчанию; живой каталог без `--live` — отказ (было: без защиты).

## 7. Случаи

Ритм: агрегаты — «пачкой» (характеризация есть, переименование); фабрика — «по одному» (новое).

1. Линтер со строкой DOM-19 — 0 нарушений (было 5).
2. Тесты `StudentAr`, `StreamAr` и бэкенда `stream` — зелёные без смены ожиданий.
3. Фабрика (тест рядом, `scripts/call-app.test.ts`): над временной копией fixtures `dispatchByName` UC-запроса отвечает `ok`; команда из `BotOnlyCommands` — отказ; `resolve` известного uuid — `ok(user)`, неизвестного — `Err`, без uuid — гость.
4. Ручная проверка команды (в сдачу, не тест): `APP_DATA_DIR=<копия fixtures вне data/> bunx dmg-core call user.<query> --user <uuid из fixtures>` — `ok`; `APP_DATA_DIR=data bunx dmg-core call …` без `--live` — отказ до загрузки (на живом каталоге НИЧЕГО не вызывать с `--live`).

Не проверяем повторно: защиту `live`, разбор argv — тесты пакета.

## 8. Критерии приёмки фазы

- `bunx biome check .` со строкой DOM-19 — зелёный; `git grep -n 'static enroll\|static request' -- '*.ar.ts'` — пусто.
- `git grep -n 'call-uc\|dmg-cli\.md' -- . ':!work/archive' ':!CHANGELOG.md' ':!docs/research'` — только `work/2026-12-12-platform-upgrade/` (бриф, план, spec).
- C-DEBT-42 нет в `docs/roadmap/debt/code.md`; `bunx dmg-core docs --check` и `bun run docs:links` зелёные.
- `bun run check` зелёный.
- Правила: DOM-19, ARC-09, CODE-04.

## 9. Документы

Перечислены в п. 3; `docs/state/` — `bun run docs:gen`, если граф изменился.

## 10. Доступ (security-auditor)

`dmg-core call` — вход оператора с правом действовать от имени любого `--user`. Взгляд: (1) живой каталог защищён `call.live: ["data"]` — `data/fixtures` лежит внутри `data` и тоже требует `--live`, поэтому проверка на fixtures — на копии вне `data/` (гайд, § 4); (2) неизвестный `--user` — отказ, а не тихий гость; (3) команды «только через бота» — отказ; (4) вывод несёт личные данные — в документе предупреждение (гайд § 5). **security-auditor:** согласен при выполнении (1)–(4).

## 11. Не покрыто платформой

Отказ «только через бота» и отказ на неизвестного пользователя — у пакета нет; решение — обёртка в фабрике продукта, без заявки (частное продукта).

## 12. Комнаты

Одно задание разработчику (test-designer и developer — одна шляпа). Коммит и гейт — менеджер.

## 13. Риски, решено без человека, вопросы

- **Риск:** `data/fixtures` внутри живого корня — проверка на fixtures теперь только на копии; записать в `docs/guides/ops/data.md`.
- **Решено без человека:** класс правки потока вместо свободных функций (правило проекта); имя UC — по Def, без kebab-case.
- **Вопросов нет.**

## Вердикты

**tech-lead домена:** согласен — фабрики `create*`, правка потока — класс.
**tech-lead скриптов:** согласен — фабрика над сборкой, обёртки отказов, `call-uc` снят.
**test-designer:** согласен — характеризация агрегатов есть, фабрика — тест рядом.
**security-auditor:** согласен — см. п. 10.

## 14. Сдача

**Статус:** готово.

**Что сделано**
- `biome.json`: плагин DOM-19 на `platform/domain/src/**/*.ar.ts` без тестов; нарушений 0 (плагин проверен временным файлом с `static enroll` — краснит).
- `StudentAr`: `enroll` → `createEnrolled`, `request` → `createRequested`; вызовы и тесты переименованы.
- `StreamAr`: три помощника правки вынесены в класс `StreamEditChange` (`stream/stream/stream-edit.ts`; тип `StreamEdit` и `EditableField` — `stream-edit.types.ts`, из `stream.ar.ts` `StreamEdit` реэкспортируется, внешний импорт не менялся). Наружу из `contract` не экспортируется.
- `scripts/call-app.ts` (+ `call-app.test.ts`), секция `call` и `gen.packageScripts` в `.dmg/config.json`; `scripts/call-uc.ts` и `docs/roadmap/dmg-cli.md` удалены; C-DEBT-42 удалён; документы из п. 3 обновлены, `docs/guides/ops/data.md` — порядок `dmg-core call`, проверка только на копии вне `data/`.
- Отказы фабрики — через `ErrorDef` группы `CALL` (`CALL_BOT_ONLY`, `CALL_USER_NOT_FOUND`) в самой фабрике.

**Отступления**
1. C-DEBT-76 (вне брифа): признак `StudentAr\.request\(` после переименования перестал находить код, `arch:check` краснел ARC-12 («долг погашен»). Долг не погашен (две фабрики, выбор в UC остаётся), поэтому поправил заголовок и признак на `createRequested`.
2. Тест фабрики: ритм «по одному» соблюдён для шагов 1–2 (красный: нет модуля; красный: отказ бота не наступал). Тесты resolve (известный, неизвестный, гость) написаны после реализации резолвера, красного шага для них не было — реализация писалась вместе с отказом бота.
3. `gen.packageScripts`: по `backend/wish` (`bun test`); у одного пакета в репо `--pass-with-no-tests` — его скрипты расходятся с конфигом.
4. Запрос неизвестного UC/модуля фабрика не отвергает сама — отдаёт пакету (`OPERATION_NOT_FOUND`).

**Проверки**
- `bun test scripts/call-app.test.ts` — 5 pass; тесты `StudentAr`, `StreamAr`, бэкенд `stream` — зелёные без смены ожиданий.
- `bunx biome check .` — зелёный, 0 нарушений DOM-19. `git grep 'static enroll\|static request' -- '*.ar.ts'` — пусто. `git grep 'call-uc\|dmg-cli\.md'` вне архива/CHANGELOG/research — только `work/2026-12-12-platform-upgrade/`.
- `dmg-core docs --check`, `docs:links`, `docs gen --check` — зелёные.
- `flock … bun run check` — зелёный, 39 с; `bun test`: **5776 pass, 0 fail** (было 5771; +5 — тесты фабрики).
- **Ручная проверка (п. 7.4)** на копии `/tmp/claude-1000/s/533600603627/scratchpad/call-fixtures`: `APP_DATA_DIR=<копия> bunx dmg-core call user.listUsers --user 44444444-…` — `ok`, код 0, 0,25 с; неизвестный `--user` — `CALL_USER_NOT_FOUND`, код 1; `stream.createStream` — `CALL_BOT_ONLY`, код 1. `APP_DATA_DIR=data` без `--live` — «каталог данных … живой (call.live)», код 1, до загрузки приложения. `--live` не использовался, `data/` не менялся.

**Два вопроса**
- Все ли крайние случаи: да — известный/неизвестный/отсутствующий пользователь, команда бота, запрос ok. Не покрыто тестом: неизвестный UC (делает пакет).
- Лишние тесты: нет; 5 тестов, каждый — свой отказ или путь.

**Удалённые тесты:** нет.

**Замечания ревью Ф1:** (1) `dev-persona.test.ts` — в проверку перенаправления добавлен `deleteMessage`; (2) `frontend.md` — в перечень `fe-app` дописан `ContactNick`; (3) `contact-links.ts` — JSDoc `static of` переписан на невыводимое (правило ника). Тесты dev-persona — 20 pass.

**Сомнения:** (а) `ErrorDef` в скрипте — в графе его нет, код `CALL_*` внутренний; (б) ключ `.dmg/config.json` после `format` — прежний вид (массивы в строку).

**Хвосты:** C-DEBT-76 остаётся (см. отступление 1); `docs/research` и `CHANGELOG.md` с упоминаниями `call-uc` не тронуты (по брифу).

## Ревью

**reviewer:** согласен после правок — К4, К5 выполнены, поведение `dmg-core call` и безопасность входа сохранены, тесты не потеряны; отступления 1, 2, 4 приняты (2 — ритм нарушен, защита есть: в фасилитацию), 3 не принято.
Замечания и что сделано (менеджер, попутно с Ф3):
1. `gen.packageScripts`: `bun test` без `--pass-with-no-tests`, хотя флаг у 18 пакетов единиц из 29 и `gen ui-module` берёт скрипты отсюда же (новый пакет экрана без тестов упадёт) — флаг в `test` и `check` (умолчание пакета).
2. `docs/guides/ops/data.md` потерял порядок работы с живым каталогом — строка о `--live`: подтверждение Нурболата, бот остановлен, `bun run backup`, реакции других модулей.
3. `scripts/_app.ts`: комментарий `NUR_UUID` о ручном вызове неверен — снят хвост.
4. `scripts/call-app.ts`: шапка длиннее 6 строк без `@see` (CODE-04) — `@see` на гайд пакета.
5. Нет фикстуры DOM-19 в `lint-fixtures/` — `lint-fixtures/platform/domain/src/m/dom-19.ar.ts.txt`.
6. (вопрос) Тест фабрики копирует dev-мир `data/fixtures` по пути от каталога запуска — свой мир `seedWorldFixtures`, как `update-stream-snapshot.test.ts`.
7. Заголовки `describe` `StudentAr.enroll`/`request` — переименованы. 8. Заголовок «домен не пишется» без проверки — «отказ до вызова UC». 12. Файл класса `StreamEditChange` — `stream-edit-change.ts`. 13. `docs/roadmap/stages.md` — `dmg-cli` из будущих треков снят.
Не делали: 9 (слить два теста `resolve` — разные утверждения, оставлено), 11 (реэкспорт типа `StreamEdit` из файла класса — внешний импорт сохранён, выгоды мало). Заметка 10 (ручной вызов пускает все 8 модулей `AppDef`, `call-uc` знал 5; расширение закрыто `BotOnlyCommands` по всему `AppDef` и `callers` UC) — в журнал.

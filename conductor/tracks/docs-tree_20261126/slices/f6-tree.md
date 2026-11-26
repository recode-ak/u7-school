# Бриф Ф6: `dmg-core` — дерево документации, `docs --check` в `check`

Трек — [spec.md](../spec.md) (ФР-4, ФР-10, ФР-11, критерии 1, 2, 8, 10), [plan.md](../plan.md) «Фаза 6». Режим «Стандарт». Бриф — оркестратор (Opus, 2026-11-26, база `dmg-core` `3925174`), без черновика `dmg-tech-lead`: дерево задано D-114, решать по коду почти нечего — расхождения сверены `grep` и `docs --check`.

Правило — `node_modules`-независимо: `~/dev/tools/dmg/dmg-core/docs/reference/docs-format.md` (§ 1 виды и бюджеты, § 3 подписи, § 4 знание только в листе, § 7 секция `docs`), решение D-114 («Вход один»: `llms.txt` — вход для агента и человека; `docs/index.md` — оглавление `docs/`, не вторая карта; README — витрина, ведёт на вход). Чтение записи — `bun src/cli/main.ts docs show D-114` в корне пакета.

## Задача 1 (сделано): общий блок

`dmg-core` `3925174`: таблица «где искать» и пункты «Сомнение», «Навигация» — в `agents/common.md`; `docs-format.md` § 10 ссылается на общий блок путём (D-59: справочник не ссылается на `agents/`); `process.md` § 4 — формат отчёта по общему блоку. Нейтральность (`grep -iE "conductor|u7-school"` по `docs/process.md`, `agents/`, `skills/`) — ноль до и после.

## Замер на базе (`docs --check`, 16 нарушений)

- DOC-02 в `llms.txt` (13 строк: подписи 151–554 знака, 4 ссылки без подписи) и `docs/index.md:60` (122 знака);
- DOC-01 `docs/reference/naming.md` — 167 строк без front-matter (бюджет 150). `graph.md` в бюджете — не трогать.

Повторы списков (DOC-03, ревью): листы `reference/` перечислены в `llms.txt` и `docs/index.md`; гайды — в `llms.txt`, `docs/index.md` («Начни отсюда»), `guides/index.md`, скиле (§ 3 «Виды: …»); «Суть» `docs/index.md` повторяет таблицу README «Что даёт из манифеста»; раскладка примера — в `llms.txt` (Optional) и `guides/index.md:5`.

## Решения брифа

| # | Вопрос | Решение | Почему |
|---|---|---|---|
| Р-Ф6-1 | Карта входа | `llms.txt` — суть (1–2 строки) и ссылки: `docs/index.md`, скил, роли (`agents/README.md`), `debt.md`, `discussion.md`, `README.md`; `## Optional` — учебный модуль (на лист Р-Ф6-5). Листов `docs/` вход не перечисляет | D-114 «вход один», DOC-03: вход ссылается на оглавление |
| Р-Ф6-2 | `docs/index.md` | Только список с подписями «когда читать» (≤ 60 строк): `reference/index.md`, `guides/index.md`, `decisions.md` (подпись — «почему так; запись по ID — `dmg-core docs show`»), `process.md`, `writing-docs.md`, `concepts/index.md` последним («гайда и правил не хватает, чтобы понять устройство» — смысл `Optional` D-59). «Суть» — удалить (есть в README); «Начни отсюда» — подписи списка и есть маршрут по задаче; «Документы» — в оглавления разделов; «Как устроена документация» — в лист Р-Ф6-4 | DOC-03; подпись — ситуация читателя |
| Р-Ф6-3 | `reference/index.md` | Новое оглавление: все листы `reference/` списком с подписями (rules, layers, domain-modeling, naming, gen, manifests, graph, errors-result, caller, transport, oplog, testing, typescript, docs-format, example) | один список листов раздела |
| Р-Ф6-4 | Где «Как устроена документация» | Новый лист `docs/writing-docs.md` (корень `docs/` — направления D-59 не ограничены): типы D-59 и направления ссылок, кто и когда актуализирует (`covers:`, `docs:impact`, `docs:covers`, `verified` — смысл и подлог), «что куда писать», ссылка на `docs-format.md` за видами и бюджетами. Закрывает кандидата Ф3 «семантика `verified`/front-matter» | знание — в листе; ведение документов пакета — одна тема |
| Р-Ф6-5 | Раскладка учебного модуля | Новый лист `docs/reference/example.md`: раскладка `src/testing/example` (из `guides/index.md:5` и `llms.txt` Optional), вход `dmg-core/testing/example` (`ExampleApp` и др., D-101, D-104), `example-provider`. `guides/index.md` и вход ссылаются | факты из подписей — в лист |
| Р-Ф6-6 | `guides/index.md`, `concepts/index.md` | Таблицы → список `- [Вид](./x.md) — когда открыть`; колонка «Образец» `guides/index.md` — в § «Образец» гайда, где там нет пути (сверить каждый; у `extract-module.md` образца нет — так и оставить). Абзац «Без отдельного гайда» — ссылками на `reference/index.md` | DOC-02 (план, «Из Ф3») |
| Р-Ф6-7 | `naming.md` сверх бюджета | Разрез: § 5 «Генератор `dmg-core gen`» → `reference/gen.md` (свой front-matter `covers:` — пути генератора из `naming.md`), в `naming.md` — ссылка. Ссылки «`naming.md` §5» внутри пакета → `gen.md` (6 мест: `llms.txt`, `README.md:75`, `agents/README.md:58`, скил, `guides/provider-extension.md:33`, `guides/project.md:18,90`). Ссылки из `dmg-ui` и u7-school — Ф7, Ф9 (`grep` там) | DOC-01; одна тема на лист |
| Р-Ф6-8 | Скил `dmg-architecture` | Маршрут без списков: § 3 «Виды: …» → ссылка на `guides/index.md`; вход — `llms.txt` (а не `docs/index.md`); § 2 — ссылки на `naming.md` и `gen.md`; знания (суффиксы, `GenLayout.dirs()`) — только если их нет в листе, иначе убрать | DOC-09: скил — маршрут |
| Р-Ф6-9 | README | Лист дерева (≤ 150): раздел «Документация» — одна ссылка на `llms.txt` и строка про скил; остальное не трогать | D-114: README — витрина, ведёт на вход |
| Р-Ф6-10 | Отсылки «что куда — `docs/index.md`, «Как устроена документация»» | `agents/common.md:46`, `agents/roles/dmg-tech-lead.md:66` → `docs/writing-docs.md` пакета | лист Р-Ф6-4 |
| Р-Ф6-11 | Кандидаты навигации Ф3/Ф5: лист о раскладке `src/` пакета; лист об устройстве `sync` (`Delivery`) | Не писать: раскладка `src/` — `package.json` `exports` и JSDoc юнитов; доставка для проекта — `agents/README.md` «Доставка», внутреннее — JSDoc `Delivery`. Записать `DISC-6` в `discussion.md` пакета: «нужны ли листы о `src/` и `sync`» — сигнал «Навигация» Ф3, Ф5 | в треке без случая потребителя; обсуждение дешевле листа |
| Р-Ф6-12 | CODE-04 машиной (кандидат ревью Ф3: ссылки на трек и бриф в комментариях кода пакета) | `DISC-7` в `discussion.md`: правило `CODE-04` — проверка `grep` по `src/**/*.ts` на «трек», «бриф», «Ф<n>» в комментариях; решение — при следующем случае | ratchet — при повторе |
| Р-Ф6-13 | Ссылочный и ID-контракт `scripts/docs-check.test.ts` | Шаг 2: тест «документация пакета (контракт)» — убрать проверку ссылок (`checkLinks`) и тест DOC-07 по `readDocs`, направления D-59 и `@see` оставить (TST-08: покрыто `docs --check` в `check`). `consumer-check.ts` (`checkLinks` по установленному пакету) — свести к `DocsChecker` (или CLI `docs --check`) в корне распакованного пакета; `checkLinks`/`readDocs`, оставшиеся без вызывающих, — удалить | Р-Ф4-19; одно место проверки ссылок |
| Р-Ф6-14 | `.dmg/config.json` пакета | Секция `docs` — только то, что отличается от умолчания (`entries` по умолчанию `llms.txt`); `exempt` — пусто, если всё в бюджете. `check` — `… && bun src/cli/main.ts docs --check` (скрипт `docs:check`) | ФР-4; без лишних полей |

## Границы

Только репо `~/dev/tools/dmg/dmg-core`. Шаг 1 — документы: `llms.txt`, `README.md`, `docs/index.md`, `docs/writing-docs.md` (новый), `docs/reference/{index,example,gen,naming}.md`, `docs/guides/index.md`, `docs/guides/_template.md:10`, `docs/guides/*.md` (только § «Образец» и ссылки на `naming.md` §5), `docs/concepts/index.md`, `skills/dmg-architecture/SKILL.md`, `agents/common.md:46`, `agents/roles/dmg-tech-lead.md:66`, `discussion.md` (DISC-6, DISC-7; «Последний выданный ID»). Шаг 2 — код: `scripts/docs-check.{ts,test.ts}`, `scripts/consumer-check.{ts,test.ts}`, `.dmg/config.json`, `package.json` (`check`). Не трогать: `docs/decisions.md` (D-114 — задача «итог» оркестратора), `src/`, тексты листов сверх названного.

## Шаги

1. **Документы** (`general-purpose` Sonnet): Р-Ф6-1…12. Знание не терять: каждый удалённый абзац — в лист (какой — по решению) или в отчёт «уже есть в <путь>». Гейт шага: `bun src/cli/main.ts docs --check` — 0 нарушений; `bun run check` зелёный (ссылки и направления держит ещё `scripts/docs-check.test.ts`).
2. **Код** (`general-purpose` Opus): Р-Ф6-13, Р-Ф6-14; TST-08 — строка «что защищал → где покрыто» на каждый снятый тест. Гейт: `bun run check` (с `docs --check`), `bun run e2e`, если есть.
3. **Приёмка** (оркестратор): `documentarian` и свежий читатель параллельно — задача плана «Приёмка дерева».

## Критерии приёмки

- `docs --check` — 0 нарушений и входит в `bun run check`; `llms.txt` ≤ 50 строк.
- Каждый лист `reference/`, `guides/`, `concepts/` перечислен ровно в одном оглавлении; вход листов `docs/` не перечисляет (`grep -c "docs/reference/" llms.txt` — 0).
- Подписи — ситуация читателя, без классов, методов, чисел (ревью).
- `grep -rniE "conductor|u7-school" docs/process.md agents/ skills/` — 0.
- Знание из удалённых абзацев найдено в листах (свежий читатель, `documentarian`).

## Правила

DOC-01, DOC-02, DOC-03, DOC-09 (`rules.md` пакета), D-59 (направления), TST-08, CODE-04.

## Отчёт исполнителя (шаг 1)

`general-purpose` Sonnet (≈ 123 тыс. токенов, 28 вызовов, 3 мин), `dmg-core` `d482844`. Гейт оркестратора: `docs --check` — 0 нарушений (было 16, документов 64), `check` — 2748 pass.

- Новые: `docs/writing-docs.md` (55), `reference/index.md` (21), `reference/example.md` (37), `reference/gen.md` (84). `llms.txt` 50 → 16, `docs/index.md` 90 → 12, `naming.md` 179 → 108 (§ 5 — заглушка-ссылка на `gen.md`), README 120 → 115; `guides/index.md`, `concepts/index.md` — списки; скил — маршрут (39 строк); DISC-6, DISC-7.
- Знание удалённых абзацев: «Суть» `docs/index.md` — уже в README; «Как устроена документация» — `writing-docs.md`; колонка «Образец» — § «Образец» гайдов (сверены 15); факты подписей `llms.txt` — уже в листах; раскладка примера — `example.md`.
- Отклонения (приняты): `Optional` `llms.txt` ведёт на код учебного модуля, а не на `example.md` (иначе вход повторяет строку `reference/index.md`); ссылки `example.md` на `guides/` — кодом (D-59); `covers:` `naming.md` сужен до `src/arch/file-checker.ts` — сверит `documentarian`; ссылки на `naming.md` §5 в D-106 (`decisions.md`) и в `dmg-ui`, u7-school — не тронуты (реестр хранит историю; Ф7, Ф9).
- Навигация: в брифе не хватило номеров параграфов `docs-format.md` для подписей (§ 3) — время на поиск. Сомнение: нет.

## Отчёт исполнителя (шаг 2)

`general-purpose` Opus (≈ 102 тыс. токенов, 25 вызовов, 4 мин), `dmg-core` `eeb9914`. Гейт оркестратора: `check` — 2750 pass, `docs --check` чисто; `e2e` — зелёный (исполнитель).

- `scripts/docs-check.test.ts`: снят `checkLinks` (→ `docs:check`, DOC-04 по дереву) и тест DOC-07 (→ `docs:check`, те же `DocSources`); добавлен тест «каждый документ пакета — в дереве `docs --check`» — без него снятие `checkLinks` ослабило бы проверку для документов-сирот (отклонение принято).
- `scripts/consumer-check.ts`: `checkPackageDocs` — `docs --check` установленного CLI в корне поставки (проверяет код поставки, ловит и выпавший реестр); `checkLinks` удалён, `readDocs` остаётся (направления, `@see`, `covers-check`, `jsdoc-check`).
- `.dmg/config.json` не создан (Р-Ф6-14 по итогу): отличий от умолчаний нет, `.dmg/` не в `files` — проверка репо и поставки совпадают без файла.
- Битая ссылка → красный `check` (два способа, откат); поставка без листа → `consumer-check` код 1.
- Сомнение: `process.md` `verified` отстал от правки `agents/` — оркестратор сверил и выставил `verified: d482844` в том же коммите. Навигация: вызывающие `readDocs` — только `grep` по `scripts/` (норма для внутренних скриптов).

## Приёмка: ревью, `documentarian`, свежий читатель

Параллельно по `b83ca58..eeb9914`: `dmg-reviewer` Opus (≈ 149 тыс., 6 мин), `documentarian` Opus (≈ 151 тыс., 7 мин), свежий читатель Sonnet (≈ 112 тыс., 1 мин).

- **Свежий читатель** — 6 из 6 вопросов, путь 2–5 файлов от `llms.txt` без `grep`. Сбивали: подписи «Решения» и «Как устроено и почему» `docs/index.md` почти совпадают; подпись «Роли» `llms.txt` не ведёт автора поставщика; `decisions.md` по теме не читается — только по ID из листа (так задумано: реестр, `docs show`).
- **Ревью** — 1 blocker: снятый тест DOC-07 держал объявление серий (`grammar().find('GR-01 ARC-13 D-114')`); без него выпавшая строка `**Серия:**` молча выключает DOC-07 (проверено на копии). 11 minor (CODE-04 шапки `consumer-check.ts`, допущение «у пакета нет `.dmg/config.json`» без комментария, непокрытая ветка «код ≠ 0 без строк», факты в «Назначении» `guides/index.md`, потерянная ссылка `manifests.md` §3, подписи `concepts/index.md` = `reference/index.md`, пересказ § 4 в `writing-docs.md`, префикс пути и «процесс проекта» в `common.md`, `verified` `naming.md`, фраза скила), 1 question (правила и стоп-сигналы в скиле), 1 вне границ (D-114 «concepts — в `Optional`»). Сомнение: выпадение серии ловить машиной в `docs --check`, а не контракт-тестом в каждом репо.
- **`documentarian`** — контракт не расходится; `covers:` `gen.md`, `naming.md`, `example.md`, `writing-docs.md` неполны или широки; направления и состав `check` в `writing-docs.md` неточны; повторы README ↔ `example.md`, `provider-extension.md:50` ↔ `gen.md:55`; буква D-59 отстала (reference → reference, `covers:` у любого листа); порядок строк `llms.txt:5` vs 7–8. Вне пакета (Ф9): `.agents-core/roles/documentarian.md:25` и копии ролей ведут в «`docs/index.md`, «Как устроена документация»». Сомнение: норма `verified` — в `docs-format.md`, а не в `writing-docs.md`.

## Решения по приёмке

| # | Замечание | Решение |
|---|---|---|
| П-1 | blocker TST-08 (серии) | Автору шага 2: вернуть контракт «реестры пакета объявляют серии пакета»; машинная проверка выпадения серии — `DISC-8` (сомнение ревьюера) |
| П-2 | minor по коду (CODE-04, допущение, ветка «код ≠ 0», JSDoc «входы») | Автору шага 2 |
| П-3 | minor по документам, `covers:`, повторы, подписи (читатель, ревью, `documentarian`) | Автору шага 1 одним списком |
| П-4 | Скил: правила и стоп-сигналы (question) | Убрать по DOC-09: § 4 — маршрут к `rules.md`, `testing.md` без пересказа TST-08; § 5 — ссылка на «Остановись» общего блока ролей (стоп-сигналы для любого агента — там) |
| П-5 | Норма `verified` в `writing-docs.md` (сомнение `documentarian`) | Оставить: это ведение документов самого пакета (скрипты репо), а не правило дерева для проекта; `docs-format.md` — на грани бюджета |
| П-6 | D-114 «concepts — в `Optional`»; буква D-59 | Задача «итог»: уточнение в D-114 — concepts последним пунктом оглавления `docs/`; reference → reference и `decisions.md`, `covers:` — у любого листа |
| П-7 | «и перед релизом» в `writing-docs.md` — шага аудита в `RELEASING.md` нет | Убрать из листа: аудит перед релизом — в процессе проекта, не пакета |

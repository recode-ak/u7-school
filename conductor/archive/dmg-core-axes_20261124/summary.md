# Итог трека `dmg-core-axes` — оси и единица выноса в `dmg-core`

Spec — [spec.md](./spec.md). План, брифы фаз и отчёты ролей — в истории git (план и брифы — коммит архивации и ранее; контрольные точки Ф1–Ф9: `b70f18abe`, `c927dac8c`, `15b8c0896`, `7574d50b7`, `38e83980d`, `f57123f3d`, `c0937d2b3`, `47249194b`, `27c22d1d5`).

**Цель** (мандат spec): `dmg-core` — база для проектов, которые начинают модульным монолитом и дёшево уходят в сервисы. **Итог:** `dmg-core` `0.7.0` со сломом — четыре оси (фреймворк → платформа приложения → реализации → раннеры), сборка в раннерах, слои как данные с одним проверяющим, единица выноса (ARC-14…16), сценарии роста `GR-01`/`GR-02`. Репо пакета `~/dev/tools/dmg/dmg-core`, база `v0.6.4` (`3c7234b`); в u7-school менялся только `conductor/`.

## Базовая линия → итог

| | База `3c7234b` | Итог |
|---|---|---|
| `bun test` (в `check`) | 2082 pass / 0 fail / 176 файлов | 2193 pass / 0 fail / 179 файлов |
| `check` целиком | зелёный, 12,7 с | зелёный, ~22 с тестов |
| `e2e` (оба профиля) | ok | ok (`monorepo` — изолированная установка со стражем) |
| `docs:covers --strict` | чист | чист |
| `version` | `0.6.4` | `0.7.0` |

## Сделано по фазам

| Фаза | Пакет | Что |
|---|---|---|
| 1. Решения и правила | `9d33e90` | D-106…D-109 («Сценарии», «Цена»), пометки «Заменено» D-02, D-04, «Уточнено» D-50, D-52, D-53; ARC-14…16 в `rules.md`; серия `GR` в `numbering.md` u7-school |
| 2. Учебное приложение | `23ba554` | `src/testing/example` в форме `single`: `platform/{kernel,domain}`, `backend/<m>`, `runners/{assembly,cli}`; `screen/` на месте |
| 3. Ключи `gen` | `06429f5`, `c45ae41`, `0926295` | `backend`, `assembly`, `kernel`; старые `app`/`compositionRoot` — ошибка с новым именем; `ModuleLayout { domain, backend }` |
| 4. Каркас и генератор | `8a85b5d`, `eac4528`, `8d0770c`, `a32db36` | `init` обоих профилей по новой раскладке; `gen module` → `backend/<m>` (`@<scope>/be-<m>`); карта линтера со scope |
| 5. Проверяющий слоёв | `ec9dc13`, `bea5bea`, `b1d3f9a`, `068c795`, `056ffd0` | `LayerChecker` + `LayerMap` вместо `AssemblyChecker` и импортной части `FileChecker`; `ArchApp = GraphApp & LayerPlaces`; слой поставщика `GraphProvider.layers?()` (`screen`, `SCR-02`); группа выходов ARC-02 снята; `gen module app` — отказ |
| 6. Единица выноса | `476092d`, `f13ce53`, `82051a4`, `0db67fb` | `UnitChecker` (ARC-14…16) на изолированной установке workspaces; `ArchApp.graphEntry` |
| 7. Документы | `d073fcc`, `5fcb820`, `269f105`, `b879272`, `cb7599f` | `concepts/layers.md` («Сценарии роста», «Почему так»), `reference/layers.md` (таблица видимости), гайды, новый `guides/extract-module.md`, `DEBT-5`; проверка ID `GR-NN` в `docs-check` |
| 8. Словарь | `10badcd`, `55ea74c`, `6d8d208`, `f93e2ed`, `791343a` | «фреймворк», «платформа приложения», «пакет реализации модуля», «раннеры» — документы, JSDoc, сообщения, скил, роли, шаблоны |
| 9. Релиз и приёмка | `ee04f80`, `4b7733c`, `957c2e5`, `0d16cd6` (тег `v0.7.0`, push по ответу Нурболата) | сверка `documentarian` (Fable) и приёмка свежим читателем (Fable): критерий 7 выполнен; правки 3 major + 9 minor + 8 замечаний читателя; «Что сломано» D-106…D-108 дополнено; найден шов удалённого модуля — `DEBT-5` сужен; `GenLayout.module()` удалён |

## Что сломано для треков 2 и 3

Полный список — «Что сломано» D-106, D-107, D-108 (`docs/decisions.md` пакета); здесь — что касается каждого потребителя.

**Трек 3 — u7-school** (`dmg-core.json`, `scripts/{arch-check,domain-arch,gen-e2e}.ts`, их тесты):

- `dmg-core.json` `gen.app` → `gen.backend` (ошибка чтения, без псевдонима); нужен `gen.kernel`, `gen.assembly`; значения по умолчанию сменились — без секции `gen` раскладка `single`.
- `ArchApp`: `layout` — `GenLayout.dirs()` вместо `(m) => layout.module(m)` (`scripts/domain-arch.ts:37`; `GenLayout.module()` удалён); `root` удалён; обязательны `project`, `runners`, `graphEntry`; новое `layers` (каталоги слоёв поставщиков, иначе ARC-13).
- `AssemblyChecker`, `DomainEntries`, импортные правила `FileChecker` — удалены; ARC-02/04/06/07/08 и TST-07 даёт `LayerChecker` по путям; `kernel` → домен — новое нарушение ARC-02.
- Учебное приложение: `dmg-core/testing/example/todo/contract` → `…/platform/domain/todo/contract` (и `users/*`, `example.app`).
- В `monorepo` (после переезда, трек 3) — новые нарушения ARC-14…16; пакет `workspaces` без `name` — исключение.
- Модуль с именем `app` в `AppDef` — исключение `LayerMap`.

**Трек 2 — `dmg-ui`** (`ArchApp` — 32 вхождения, `ArchChecker` — 7, `dmg-core/testing/example/screen*` — 5):

- Литералы `ArchApp` — новая форма (как выше); для слоёв своих поставщиков — `GraphProvider.layers?()` и каталоги в `ArchApp.layers` (Р-15).
- `dmg-core/testing/example/screen` — место прежнее; `screen.arch`, `screen.test` переехали в `example/` (Ф5), слой `screen` — образец слоя поставщика (`SCR-02`).

## Решено без ответа

Стратегические вопросы, решённые без ответа Нурболата: вопрос → выбор → почему → как переиграть.

1. **Шов удалённого модуля** (Ф9, `q_99t0hwfjk8`, A по таймауту). Варианты: A — только документы (сузить `DEBT-5`, шов в гайде выноса «руками, вживую не проверено»); B — A + тест шва в пакете (два `ApiApp`, JSON-транспорт); C — B + готовый класс прокси-фабрики. Выбран A: Р-10 («вынос не проверяется вживую»), правка документов дешёвая. Переиграть: B — один тест на образце `todo`/`users` (временный тест автора уже был зелёным), снять пункт «теста шва нет» в `DEBT-5`.

Решения плана «Решено без вопроса» (1–14) и брифов — тактические или приняты при планировании; как переиграть — там же. Из них стоит знать:

- 13 — то же, что п. 1 выше.
- 14 — `GenLayout.module()` удалён (вызывающих нет, JSDoc ложен) → вернуть метод, если понадобится треку 3.
- Ф7: раннер → другой раннер-процесс слои не ограничивают (раннеры — один слой; границу пакетов держат ARC-14/15) → раннеры по отдельности в `FRAMEWORK_LAYERS`.
- Ф7: несуществующий `ArchApp.project` — исключение, а не тихий пропуск → снять проверку в `LayerMap`.
- Ф8, развилка 7: заголовки решений (D-28, D-50) не переименовываются — имя решения; суть уточняют пометки.

## Удалённые тесты

TST-08: «что защищал → где покрыто / почему не нужно». Подробные таблицы были в брифах фаз (история git, `slices/phase-*.md`).

- **Ф3** (−2, `0926295`): `app-module.test.ts` «корень сборки не на /src — зависимость вручную с каталогом» и «своя раскладка без gen.assembly — правок нет, общая подсказка» → `app-wiring.test.ts` (те же случаи у владельца логики `AppWiring`; ложного `src/app/app.ts` нет — `main.test.ts:101`).
- **Ф4** (`a32db36`): `project-scaffold.test.ts` «CallerResolver — результат с отказом делегирования» → e2e «tsc чист» и тест каркаса `DELEGATION_DENIED`; `.monorepo.test.ts` — «пути от root», «.gitignore содержит graph.json», «acme.app.ts — маркеры», «app.ts — маркеры» → `project-scaffold.test.ts` (шаблоны общие для профилей); «domain/src/index.ts экспортирует AppDef» — слит в «вход домена — только AppDef»; «arch-check.ts» сужен; e2e `escape-app.ts` → `escape-runners.ts`; `lint-map.test.ts` — итерация `monorepo` в «каждый плагин» → итерация `single`; «monorepo: kernel не видит домен», «домен видит вход @<scope>/kernel, но не подпути» → e2e `platform/kernel/src/domain.ts`, `platform/domain/src/v/kernel{,-deep}.ts`.
- **Ф5** (−30 в 5b, −4 в 5c): `assembly-checker.test.ts` — 17 тестов → `layer-checker.test` (те же смыслы ARC-06/07/08, TST-07, внешний модуль, самый глубокий каталог); «без корня — проверять нечего», «без корня — только раннеры», «только раннеры — путь от общего предка» — отменённое поведение (`root` удалён, D-107). Импортные тесты `file-checker.test.ts` — 13 (ARC-04 мимо входа, вход из `ArchApp`, матрица внешних модулей ×4, вне `dependsOn`, TST-07 ×4, ARC-06 чужая реализация, внешний без проверки импортов) → те же случаи в `layer-checker.test`. e2e `SINGLE_VIOLATIONS`/`MONOREPO_VIOLATIONS` `escape-runners.ts`, `escape-backend.ts` (4) — группа выходов линтера снята (D-107) → «домен → реализация, сборка, раннер — ARC-02» (`layer-checker.test`) и e2e `escape.ts` в блоке `ArchChecker`.
- **Ф6** (−1, `0db67fb`): `unit-checker.test` «ARC-14: объявленный import type» → «ARC-14: необъявленный import type» и «ARC-15: входы из exports … — можно»; регулярное выражение одно для `import` и `import type` — своей мутации нет (TST-09).
- **Ф8** (−1, `f93e2ed`): `scripts/covers-check.test.ts` «covers пакета (контракт) > каждый путь covers находит файлы» → шаг `docs:covers` в `bun run check` (`missing` → код 1); логика `checkCovers` — юнит-тесты того же файла. Заодно ушёл флак (тест обходил историю git под нагрузкой).
- **Ф9** (−1, `ee04f80`): `src/gen/layout.test.ts` «module — домен и реализация модуля для ArchApp.layout» — защищал удалённый метод; каталоги модуля — тесты `domainDir`/`backendDir`. «read — раскладка из секции gen…» переписан на `domainDir`/`backendDir`.

Ф1, Ф2, Ф7 — удалений нет (Ф7: +5 — проверка `GR-NN` в `docs-check` и исключение `LayerMap` на несуществующий `project`; 2190 → 2195).

## Пилот ролей

| Фаза | Бриф | Тесты | Реализация | Ревью | Отступления от таблицы «Модели и усилие» |
|---|---|---|---|---|---|
| 1 | `dmg-tech-lead`, Opus high | — | автор пакета (`general-purpose`), Opus high | `dmg-reviewer`, Opus | — |
| 2 | `dmg-tech-lead`, Sonnet | — | `migrator`, Sonnet low | `dmg-reviewer`, Opus, только diff | — |
| 3 | `dmg-tech-lead`, Sonnet | автор, Opus | автор, Opus | `dmg-reviewer`, Opus | — |
| 4 | `dmg-tech-lead`, Opus | автор, Opus | автор, Opus (4a, 4b) | `dmg-reviewer`, Opus | фаза разделена на 4a/4b — не уложилась в сессию |
| 5 | `dmg-tech-lead`, Opus high | `dmg-test-designer`, Opus high | автор, Opus high (5a–5c) | `dmg-reviewer`, Opus | — |
| 6 | `dmg-tech-lead`, Opus high | `dmg-test-designer`, Opus high | автор, Opus high (6a, 6b) | `dmg-reviewer`, Opus high | — |
| 7 | — | автор | **оркестратор (Opus) в своей сессии** | `dmg-reviewer`, Opus | автор — не субагент: документы и `scripts/` (agents.md §4.0, «текущая сессия») |
| 8 | `dmg-tech-lead`, Sonnet | — | механик, Sonnet | `dmg-reviewer`, Opus, только diff | — |
| 9 | — | — | сверка `documentarian` — **Fable** (в роли — Sonnet); приёмка — Fable; правки — автор, Opus; релиз — Sonnet low | — | `documentarian` запущен на Fable: приёмка — свежий читатель, не модель-автор |

Что показал пилот:

- **`documentarian` + свежий читатель на Fable** нашли то, что ревью diff по фазам пропустило: устаревшие обещания в старых решениях (D-42, D-49, `external`) и ложную запись долга (`DEBT-5` — шов есть). Сверка «документы целиком против кода» перед релизом себя оправдала.
- **Эскалация автора по факту кода** (Ч1/Ч2) сработала: бриф допускал оба исхода, автор проверил временным тестом и не стал править вслепую.
- Sonnet для механики (Ф2, Ф8) — без повторов на Opus; падений на гейте по одной причине дважды не было.
- Ловушка среды: субагент может упасть на `EAI_AGAIN` — продолжать через `SendMessage`.

## Что осталось за Нурболатом

- Тег `v0.7.0` и push — сделаны по ответу Нурболата (`main` `3c7234b..0d16cd6`); установка из git проверена (`RELEASING.md` п. 4).
- Треки 2 (`dmg-ui`) и 3 (u7-school) — переход на `0.7.0` по разделу «Что сломано»; до них оба остаются на прежнем теге.
- Решение «Шов удалённого модуля» (п. 1 «Решено без ответа») — при желании переиграть на B.

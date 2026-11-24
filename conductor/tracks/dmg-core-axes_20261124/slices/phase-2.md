# Бриф среза: dmg-core-axes / Фаза 2 — учебное приложение в форме `single`

> Черновик — `dmg-tech-lead` (Sonnet), 2026-11-24. Стратегических вопросов нет; рекомендации «Открытых вопросов» 1–5 приняты оркестратором как тактические (п. 4 — передать фазе 5).

База — `dmg-core@9d33e90`. Пути — от корня пакета `~/dev/tools/dmg/dmg-core`, если не сказано иное.

## Границы

- **Меняем:**
  - `src/testing/example/**` (118 файлов: пути и импорты);
  - 30 файлов `src/**` вне примера (раздел B);
  - `src/cli/scaffold/app-sources.ts:20` — только комментарий;
  - `biome.json`;
  - `lint-fixtures/src/testing/example/**` (пути; импорты внутри 2 файлов);
  - `scripts/docs-check.test.ts` (тестовые данные);
  - `docs/**` (ссылки, `covers:`, ARC-11, DOM-11), `llms.txt`.
- **Не трогать (фазы 3–5, 8):**
  - ключи `gen`: `src/gen/layout*`, `ModuleLayout.app`, `ArchApp.root/runners/layout`, `AssemblyChecker`, `FileChecker`;
  - каркас `init` и его тесты: `src/cli/scaffold/*` (кроме комментария `app-sources.ts:20`), `src/cli/main.test.ts`, `src/cli/dmg-core-cli.test.ts` — пути `src/app/todo`, `src/runner/main.ts`, `src/domain/shared/app-user.ts` там принадлежат **генерируемому** проекту;
  - `docs/guides/project.md:41`, `README.md:56,73` — раскладка каркаса (фаза 4);
  - слова «прикладной слой», «платформа» (фаза 8); `verified:` (фаза 7);
  - `package.json` (экспорт `./testing/example/*` — маска), `scripts/consumer-e2e.sh` (нужны только `screen/screen.graph.ts` и `index.ts` — на месте), `skills/`, `agents/`, `README.md` — путей, которые меняются, в них нет.
- **Поведение и API не меняются:** вход `dmg-core/testing/example` (D-101) и имена экспортов прежние. Новых тестов нет, `dmg-test-designer` не нужен.

## Решения брифа

1. **Имена файлов не меняются**, только каталоги. `shared/app-user.ts` → `platform/kernel/app-user.ts`; `index.ts` у `kernel` не создаётся (вход — фаза 5).
2. **`example.app.ts` → `platform/domain/`.** Импорты `./todo`, `./users` остаются валидными.
3. **`app/*.ts` (6 файлов) → `runners/assembly`**: 4 исходника (`example-app`, `.types`, `example-caller-resolver`, `example-delegation-store`) и 2 теста (`example-app.test`, `example-delegation.test`).
4. **`git mv` в порядке без коллизий каталогов** (шаг 2).
5. **Алиасы `#core/testing/example/…` остаются алиасами, относительные — относительными**; переписывается только путь.
6. **Покрытие линтера сохраняется точно** (`biome.json`):
   - `todo/**`, `users/**`, `shared/**` → `platform/**`;
   - `app/**` → два паттерна: `backend/**` и `runners/assembly/**` (не `runners/**` — иначе cli получит новые правила);
   - `!…/runner/main.ts` → `!…/runners/cli/main.ts` (исключение ARC-09, `biome.json:238`).
7. **`example.app.ts` впервые попадает под override домена** (`platform/**`: ARC-10, DOM-01, DOM-14). Файл чистый; красный `biome` — находка для отчёта, а не повод исключать файл.
8. **`lint-fixtures` переезжают тем же `git mv`**: `lint-rules.test.ts` копирует их по тем же путям и запускает `biome` с `biome.json` пакета — без перекладки пропадут ожидаемые ошибки (DOM-01, DOM-11, DOM-14, DOM-17, API-07, TST-07, ARC-11).
9. **`scripts/docs-check.test.ts`** — тестовые данные (5 вхождений `testing/example/todo/...`) обновить: не падают, но врут о раскладке.
10. **DOM-11:** «`F.*` / `shared`» → «`F.*` / `kernel`» только в `rules.md:72` и стрелка в `decisions.md:220`; остальные упоминания `<domain>/shared` (`manifests.md:44`, `guides/state.md:16`, `naming.md:48-49`, `guides/index.md:27`) описывают каркас — фазы 4/8.
11. **`decisions.md:220`, `:341`** — заменить только путь (`:341` — ссылка, иначе упадёт проверка ссылок); смысл решений не менять. `decisions.md:38` (D-106, «Что сломано») нарочно содержит пары старый → новый — не трогать.

## Шаги

Исполнитель — `migrator` (Sonnet, low). Ревью — `dmg-reviewer` (Opus), только diff, чек-лист «путь ↔ таблица A».

1. **Перемещение** в `src/testing/example`:
   ```
   mkdir -p platform/domain platform/kernel backend runners
   git mv todo platform/domain/todo
   git mv users platform/domain/users
   git mv example.app.ts platform/domain/example.app.ts
   git mv shared/app-user.ts platform/kernel/app-user.ts      # shared/ исчезает
   git mv app/todo backend/todo
   git mv app/users backend/users
   git mv app runners/assembly                                 # остались 6 файлов
   git mv runner runners/cli
   ```
   Зеркально — `lint-fixtures/src/testing/example/{app → backend, todo → platform/domain/todo}` (21 файл).
2. **Алиасы `#core/testing/example/…`** (94 вхождения внутри примера + 30 файлов вне):
   - `example/todo/` → `example/platform/domain/todo/`;
   - `example/users/` → `example/platform/domain/users/`;
   - `example/shared/` → `example/platform/kernel/`;
   - `example/app/(todo|users)/` → `example/backend/\1/`;
   - `example/app/example-` → `example/runners/assembly/example-`;
   - `example/runner/` → `example/runners/cli/`;
   - `example/example.app` → `example/platform/domain/example.app`.
3. **Относительные импорты через границы** (24):
   - `index.ts` (7): `./app/…` → `./runners/assembly/…`, `./example.app` → `./platform/domain/example.app`, `./shared/…`, `./todo/contract`, `./users/contract` → `./platform/...`;
   - `example.graph.ts`: `./example.app` → `./platform/domain/example.app`;
   - `screen/` (9: `tasks.screen`, `tasks-screen`, `screen.test`, `screen.graph`): `../todo/contract`, `../example.app`, `../shared/app-user`, `../app/example-{app,caller-resolver}` → `../platform/domain/...`, `../platform/kernel/app-user`, `../runners/assembly/...`;
   - `runners/assembly`: `../shared/app-user` → `../../platform/kernel/app-user` (6); `example-app.ts`: `./todo/index`, `./users/index` → `../../backend/todo/index`, `../../backend/users/index`;
   - `runners/cli` (7): `../app/...` → `../assembly/...`.

   Без правок: `example.arch.ts → ./example.graph`, `screen/screen.arch.ts → ../example.arch`, `example-entry.test.ts → ../../../package.json`, внутримодульные относительные импорты.
4. **`example.arch.ts`** — раздел D, JSDoc (строки 6–8) — только пути.
5. **Вне примера** — раздел B.
6. **`biome.json`** — решение 6; **`lint-fixtures`** — импорты в 2 файлах: `dom-01.uc.ts.txt` (`#core/testing/example/todo/state` → `…/platform/domain/todo/state`), `backend/infra/task.repo.ts.txt` (`../../todo/task/task.state` → `../../platform/domain/todo/task/task.state`).
7. **`bun run format`**: пересортировка импортов ожидаема; посторонние правки — нет.
8. **Тесты, закрепляющие пути** — «Сохраняемое поведение».
9. **Документы** — раздел C; `llms.txt:47`; `covers:`; `@see` в `runners/assembly/example-caller-resolver.ts:45`; `app-sources.ts:20`; комментарий `runners/cli/main.ts:6`; ARC-11, DOM-11 (раздел E).
10. **Проверки:** `bun run check` → `bun run e2e` → команды «Критериев приёмки».

## Было → станет

### A. Пути (`src/testing/example/`, 118 файлов, ни один не удаляется)

| Старый путь | Файлов | Новый путь |
|---|---|---|
| `shared/app-user.ts` | 1 | `platform/kernel/app-user.ts` |
| `todo/**` | 36 | `platform/domain/todo/**` |
| `users/**` | 14 | `platform/domain/users/**` |
| `example.app.ts` | 1 | `platform/domain/example.app.ts` |
| `app/todo/**` | 28 | `backend/todo/**` |
| `app/users/**` | 8 | `backend/users/**` |
| `app/example-app{,.test,.types}.ts`, `app/example-caller-resolver.ts`, `app/example-delegation-store.ts`, `app/example-delegation.test.ts` | 6 | `runners/assembly/<те же имена>` |
| `runner/**` (`example-cli*`, `example-cli-delegation.test`, `example-env*`, `main`, `main.test`) | 9 | `runners/cli/<те же имена>` |
| `screen/**` | 11 | на месте (только импорты) |
| `example.arch.ts`, `example.graph.ts`, `index.ts`, `example-entry.test.ts` | 4 | на месте |

### B. Файлы вне примера (30 в `src/`)

Алиасы `#core/testing/example/...`:
- `src/app/`: `api-app/api-app.test.ts` (7), `app.fixture.ts`, `client/module-api.test.ts`, `events/{event-envelope,event-subscriber,in-proc-event-bus}.test.ts`, `facade/module-facade.test.ts`, `job/job-from-def.test.ts`, `module/module-from-def.test.ts`, `operation/operation-from-def.test.ts`, `oplog/record-mask.test.ts`, `reaction/reaction-from-def.test.ts`, `uow/{repository,unit-of-work}.test.ts`, `use-case/use-case-from-def.test.ts`;
- `src/domain/aggregate/snapshot-json.test.ts`;
- `src/testing/{memory-repo,stub-facade}.test.ts`;
- `src/arch/arch-checker.test.ts` (3 места).

Относительные (`../testing/example/…`, `./example/…`):
- `src/arch/arch-checker.test.ts:5-7`, `src/arch/provider-rule-checker.test.ts:2`;
- `src/graph/domain/{domain-provider,domain-provider.lift,domain-provider.edges,domain-ids,app-graph}.test.ts`, `domain-provider.fixture.ts:25`;
- `src/testing/index.ts:13`, `src/testing/{memory-bus,awaiting-bus}.test.ts`;
- `src/cli/main-graph.test.ts:180` (путь в строке-шаблоне).

Комментарий: `src/cli/scaffold/app-sources.ts:20` — `{app,runner,shared}` → `{runners/assembly,runners/cli,platform/kernel}`. Без правок: `src/arch/arch-report.test.ts`.

### C. Документы и прочее (вхождений)

| Файл | Вхождений |
|---|---|
| `biome.json` | 9 (решение 6) |
| `docs/guides/use-case.md` | 7 |
| `docs/concepts/reading-a-module.md` | 7 (+ короткие формы, строки 23, 34) |
| `docs/guides/{app,delegation}.md` | по 6 |
| `docs/guides/{repo,module,job,event-reaction,aggregate}.md`, `docs/concepts/rule-placement.md` | по 5 |
| `docs/guides/{state,policy,facade,events,errors}.md` | по 4 |
| `docs/concepts/domain.md`, `docs/decisions.md` (220, 341) | по 2 |
| `docs/guides/index.md` | 1 + ≈11 коротких форм (строки 5, 11–24) |
| `docs/reference/{testing,oplog,rules,graph}.md`, `docs/concepts/{uc-path,manifests,errors,caller,aggregate-lifecycle}.md`, `llms.txt` | по 1 |
| `scripts/docs-check.test.ts` | 5 (решение 9) |

`covers:` (`verified:` не трогать):
- `concepts/reading-a-module.md:3-4` → `platform/domain/todo/**`, `backend/todo/**`;
- `concepts/rule-placement.md:5-8` → `platform/domain/todo/task/…` (3) и `backend/todo/infra/task.json-repo.ts`;
- `concepts/domain.md:6` → `platform/domain/todo/**`;
- `guides/delegation.md:4-5` → `runners/assembly/example-{caller-resolver,delegation-store}.ts`.

`guides/graph-extension.md:17` (`screen/**`) — без правок.

### D. `example.arch.ts` в текущем API

```ts
export const ExampleArch: ArchApp = {
  ...ExampleGraph,
  entry: 'contract',
  layout: (m) => ({
    domain: join(import.meta.dir, 'platform', 'domain', m),
    app: join(import.meta.dir, 'backend', m), // ключ `app` — прежний, переименует фаза 3
  }),
  root: join(import.meta.dir, 'runners', 'assembly'),
  runners: [join(import.meta.dir, 'runners', 'cli')],
};
```

Сообщения `AssemblyChecker` строят путь от общего предка баз (`assembly-checker.ts:55-63,131-133`): был `example` (`app/…`, `runner/…`), станет `example/runners` (`assembly/…`, `cli/…`). Множество нарушений то же, меняется текст путей.

### E. ARC-11 и DOM-11 (`docs/reference/rules.md`)

- `:51` ARC-11: `testing/example/{todo,users}` → `testing/example/platform`; остальной текст — без изменений.
- `:72` DOM-11: «`F.*` / `shared`» → «`F.*` / `kernel`» (решение 10).
- «Карта линтера» (`:11-35`) — фазы 4–5.

## Сохраняемое поведение

- Вход `dmg-core/testing/example` отдаёт то же; `example-entry.test.ts` (5 тестов) — без правок.
- `ArchChecker.of(ExampleArch)` и `ArchChecker.of(ScreenArch)` — 0 нарушений; `arch-report.test.ts` — без правок.
- **2082 pass / 176 файлов**, удалений нет (TST-08: нечего удалять).
- Меняются тесты, закрепляющие пути или тексты:
  - `src/arch/arch-checker.test.ts:75-117`: строки 88, 90, 115 — спецификаторы → `…/platform/domain/…`; префикс `app/${file}` → `assembly/${file}`; `runner/example-cli.ts` → `cli/example-cli.ts`; комментарии 77–78, 102, 107; порядок элементов — по факту;
  - `scripts/docs-check.test.ts:9,22,31,33,94`;
  - `src/cli/main-graph.test.ts:180`;
  - `scripts/lint-rules.test.ts` не правится — зависит от перекладки `lint-fixtures` и `biome.json`.
- Каркас, `gen`, `init`, `project-scaffold.e2e.test.ts` — не затронуты.

## Расхождения плана с кодом

1. Критерий `rg` плана неполный: не видит импорты без хвостовой `/`, `example/example.app`, формы `example/<m>`, фигурные скобки, короткие формы в `guides/index.md` и `reading-a-module.md`, каталоги `scripts/`, `lint-fixtures/`. Расширенные команды — в «Критериях».
2. «≈29 исходников вне примера» → 30 файлов другого состава (добавлены `src/testing/index.ts`, `memory-bus.test.ts`, `awaiting-bus.test.ts`; `arch-report.test.ts` без правок).
3. «≈180 в 39 файлах» не воспроизводится: по критерию плана — 45 файлов / 132; по расширенному — 60 / 231 (32 / 107 вне `src/`). `README.md`, `skills/`, `agents/` правок не требуют.
4. `lint-fixtures` в плане нет — 21 файл по зеркальным путям.
5. В `arch-checker.test.ts` меняются тексты отчёта (префиксы путей ARC-07/08), не только спецификаторы.
6. Исключение ARC-09 (`biome.json:238`) в плане не упомянуто.

## Открытые вопросы — решены

1. DOM-11 / `shared` → решение 10 (только `rules.md:72` и `decisions.md:220`).
2. Пути в `decisions.md:220,341` → решение 11.
3. `kernel` без `index.ts` → решение 1; вход — фаза 5.
4. `screen/` импортирует из `runners/assembly` (`tasks-screen.ts`: тип `ExampleCallerResolver`; `screen.test.ts`: `ExampleApp`) — **передать фазе 5**: `screen → assembly` разрешить в видимости слоя поставщика либо переложить тип в `kernel`/контракт.
5. `docs-check.test.ts` → решение 9.

## Правила (ID `rules.md`)

ARC-11 (текст, override, фикстура), DOM-11 (текст), ARC-09 (исключение `main.ts`), ARC-10, DOM-01, DOM-14, DOM-17, API-07, TST-07 (override и фикстуры по новым путям), ARC-02/04/06/07/08 (поведение `ArchChecker` на `ExampleArch` прежнее), TST-08, CODE-04, D-59, D-101, D-106 («Что сломано» (6)).

## Критерии приёмки

- `bun run check` и `bun run e2e` зелёные; `bun run docs:covers` без предупреждений о несуществующих масках.
- `rg 'testing/example/(app|runner|shared|todo|users)/' src docs skills agents llms.txt README.md biome.json` пуст.
- Расширенные проверки пусты (кроме `docs/decisions.md:38`):
  ```
  rg -n "testing/example/(app|runner|shared|todo|users)\b|example/example\.app|example/\{|example/(app|runner)/<m>|example/<m>" src docs skills agents llms.txt README.md biome.json package.json scripts lint-fixtures debt.md RELEASING.md
  rg -n "\bexample/(todo|users|shared|app|runner)\b|'\./example/example\.app'" src docs llms.txt scripts lint-fixtures
  find lint-fixtures -path '*testing/example/app*' -o -path '*testing/example/todo*'
  ```
- 2082 pass / 176 файлов; `ExampleArch` и `ScreenArch` чисты.
- `git diff -M --stat`: 118 + 21 переименований, правки — только пути, импорты, комментарии, `biome.json`, документы.
- Ревью `dmg-reviewer` по чек-листу «путь ↔ таблица A».

---

## Отчёты

**Перекладка** (`migrator`, Sonnet). Шаги 1–10 по брифу; `check` — 2082 pass / 176 файлов, `e2e` ok; `biome` на `example.app.ts` под override домена чист. Отступления (приняты ревьюером):
- правила шага 2 задевали id модулей графа (`'example/todo/createTask'` в `src/graph/domain/*.test.ts`, `screen.test.ts`, `graph-extension.md:66`, `graph.md:28`) — id возвращены, переписаны только пути;
- `backend/{todo,users}/*.module.ts`: `../../shared/app-user` → `../../platform/kernel/app-user` — бриф пропустил;
- `lint-fixtures` — 26 файлов, а не 21 (ошибка счёта брифа); 2 из них git видит как D+A — изменился только импорт.

**Ревью** (`dmg-reviewer`, Opus): error и major нет; переезды и цели импортов сверены скриптом по таблице A — 0 расхождений. Minor исправлены исполнителем: JSDoc `example.arch.ts` (вернуть фразу о составе, единая форма путей), `guides/app.md:29` (`backend/<m>/index.ts`), `guides/index.md:5` и `llms.txt:47` (путь `platform/domain/example.app.ts`). Вхождение `app-sources.ts:20` в расширенном `rg` — исключение наравне с `decisions.md:38` (форма из раздела B брифа). Оставлены верно: `guides/app.md:47` (раскладка каркаса, фаза 4), `decisions.md:496` (путь от корня домена).

**Вне границ — треку 3 (u7-school):** `platform/core/src/ui/ui-app.test.ts:4` и `ui-controller.test.ts:2` импортируют `dmg-core/testing/example/todo/contract` — при подъёме тега перейти на вход `dmg-core/testing/example` (D-101). Покрыто D-106 «Что сломано» (6). Дублей вне границ нет.

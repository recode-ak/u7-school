# Бриф среза: dmg-ui-naming / Ф4 — правило и проверка имён; учебный набор ядра

Базы: `dmg-ui` `b2dd1cb` (HEAD после Ф3, `0.4.0`, 5231 pass, browser 38, `check` 9,90 с), `dmg-core` `90f8f43`. Черновик — `dmg-tech-lead` (Sonnet, `high`). Максимумы номеров: `D-UI-111` (новый — `D-UI-112`), `DEBT-UI-57` (не меняется), `DEBT-3` в `dmg-core` (новый — `DEBT-4`), префикс правил `NM` (новый, правило `NM-01`). Фаза: код и тесты `dmg-ui` (проверка, переименования учебного набора ядра), документы `dmg-ui`, `debt.md` `dmg-core`, строка в `numbering.md` u7-school.

## Решения orchestrator

- Бриф принят без правок. Q1 — herald `q_gsglicyx6w`, по таймауту (180 с) — **A**: класс `UiFileNames` в `dmg-ui/testing`, диск не читает. Переиграть в B — дёшево (вход с обходом поверх того же класса).
- Red-тесты запущены до ответа на Q1: тесты бьют в API класса, одинаковый при A и B.

## Расхождения spec/плана с кодом

| # | Где | В spec/плане | Факт | Влияние |
|---|---|---|---|---|
| 1 | План, Ф4 и таблица решений: «расширение `SourceTree` / `CoreImportScanner.scanLayout`, без нового прохода» | проверка ложится в существующий сканер | `scanLayout` (`checks/core-import-scanner.ts:455`) — проверка одного свойства «файл пакета канала лежит в `src/` или `testing/`», только по пути и только для трёх каналов. `SourceTree` и весь `checks/` в состав входов не входят (`package.json` `exports` на `checks/` не ведёт), а проверка должна быть у потребителя. Класс для потребителя обязан лежать в `packages/` | отдельный класс (решение 1). «Без нового прохода» понимаем как «без нового способа чтения дерева»: репо-тест читает дерево тем же `SourceTree.read`, как остальные проверки (≈10 мс). `scanLayout` и его 5 тестов не трогаются |
| 2 | План: «класс в `dmg-ui/testing`» | класс в существующем входе | `dmg-ui/testing` попадает в сборку клиента примера: `examples/web/src/client/example-page.ts:1` импортирует `exampleCodes` оттуда, зона клиента разрешает вход (`checks/core-import-scanner.ts`, `browserAllowed`), `client-bundle.test.ts` проверяет метафайл сборки. Импорт `node:fs` во входе ломает эту цепочку | класс в `dmg-ui/testing`, но **чистый**: принимает `{ path, text }[]`, диск не читает (решение 1, вопрос Q1) |
| 3 | f2 «Входы для Ф4», f2 отчёт: «не подходят 7 тестов; 26 проходят однословной темой» | мягкая форма темы остаётся на усмотрение | форма `<тема>-<что>.test.ts` через «префикс соседних файлов» пропускает всё, что угодно. Строгая форма (решение 6) даёт **20 нарушений на всём репо**: 10 в `packages/core` (5 тестов кода набора, `json-boundary`, `door-hint`, `ui-observer`, `screen-refresh`, `ucs-dispatch`), 10 вне ядра — вход Ф5 (`chat-ui` 3, `web-ui` 6, `examples/web` 1). Цифры сняты скриптом по дереву `b2dd1cb` | в Ф4 к 5 учебным тестам добавляются ещё 5 переименований в ядре; список Ф5 — раздел «Входы для Ф5» |
| 4 | План: «`exports`» в задаче «Проверка и правило …» | правка `exports` | при варианте A (рекомендован) вход не добавляется: `exports`, `package-manifest.{test,web-ui,chat-ui}.test.ts`, smoke-скрипт и счёт «одиннадцать входов» не меняются. Меняется только точный список имён `dmg-ui/testing` (R3) | при варианте B список правок — в Q1 |
| 5 | План: «переименованные экспорты `dmg-ui/testing` — в «что сломано»» | Ф4 ломает экспорты | `.code.ts`-классы наружу не экспортируются: `packages/core/testing/index.ts` и `example/index.ts` отдают только `Def`, константы и `exampleCodes`. Ни одно имя экспорта не меняется | для Ф4 «что сломано» — пусто |
| 6 | f2 раздел 4, часть Ф4 | пути `.code.ts` — в `example-codes.ts`, двух гайдах, `decisions.md` | пропущено: 8 тестов ядра (16 строк `import`), `checks/core-import-scanner.test.ts:176` (строка пути в тесте механики зоны), `acceptance/channels-story.test.ts:41, 1385-1388` (регулярка `/\.(code\|screen\|story)\.ts$/` в `exampleOnly`), `:1532, :1550`, `debt.md:218` (`todo/*.code.ts`) | раздел 2 «Было → станет» |
| 7 | f2 раздел 4: `naming.md` §5 «`page-socket.test.ts` при `page-*.ts`» | пример допустимой формы | пример противоречит строгой форме (решение 6): `page-socket.test.ts` не пройдёт | правка `naming.md:111` в Ф4, переименования `web-ui` — Ф5 |
| 8 | f3 вопрос ревью (R1) | тест R1 читает `packages/**/*.rule.ts` | `checks/rule-catalog.test.ts:81-93`: «префиксы в id правил кода — ровно `RULE_PREFIXES`» фильтрует `endsWith('.rule.ts')`. Правило `NM` — не `GraphRule`, `.rule.ts` по `naming.md` §4 занят `GraphRule`, класс проверки в такой файл класть нельзя | решение 4: расширить фильтр до всех не-тестовых файлов `packages/` (ложных попаданий сейчас нет: все 43 `id = 'XX-NN'` лежат в `*.rule.ts`) |

## Границы

- **`dmg-ui`** (`~/dev/tools/dmg/dmg-ui`):
  - новые `packages/core/testing/ui-file-names.ts`, `ui-file-names.types.ts`, `ui-file-names.test.ts`; строка экспорта в `packages/core/testing/index.ts`; новый `checks/repo-file-names.test.ts`;
  - `git mv` учебного набора и тестов ядра, правка импортов (раздел 2);
  - `checks/rule-catalog.ts` (`RULE_PREFIXES`), `checks/rule-catalog.test.ts` (R1), `checks/package-manifest.testing.test.ts` (R3), `checks/core-import-scanner.test.ts:176`, `acceptance/channels-story.test.ts`, `acceptance/support/liar-assigned.*`;
  - документы: `docs/reference/naming.md`, `docs/reference/rules.md`, `docs/decisions.md`, `docs/guides/{story-screen-notification,frontend-tasks}.md`, `README.md`, `llms.txt`, `debt.md:218`.
- **`dmg-core`** (`~/dev/tools/dmg/dmg-core`): только `debt.md` — `DEBT-4` и шапка «Последний выданный ID». Коммит отдельный.
- **u7-school:** `conductor/architecture/numbering.md` (строка `NM-NN`), `summary.md` трека, `plan.md` — делает orchestrator.
- **Не трогать:** `scanLayout` и его тесты; снимки `*.snap`; `exports`, `package.json`, `tsconfig.json`, `biome.json`, `bunfig.toml`; всё, что относится к каналам и `examples/*` (`.app.ts`, `.telegram-view.ts`, `*-fixture.ts`, `.schema.ts`, `*.story.test.ts`, `task-notes.view.ts`) — Ф5; `browser/`; код u7-school (`ui/`, `runners/`).
- `TrackReferenceScanner`: в документах `dmg-ui` нельзя «бриф», `ФР-N`, `Ф4`, `u7-school`, `conductor/`. Пример для потребителя — с нейтральными путями (`ui/shop/src`).

## Решения брифа

Принято по образцу, переиграть можно до старта автора. Развилка с последствиями — только Q1.

1. **Форма проверки (С-3).** Класс `UiFileNames` в `packages/core/testing/ui-file-names.ts`, экспорт из `dmg-ui/testing` (`packages/core/testing/index.ts`). Чистый: `check(files)` принимает `{ path, text }[]` (структурный тип `UiNamesSource`, импортов из `checks/` нет), возвращает `{ file, line, text }[]` (структурно равен `Violation` из `checks/`). Диск, `node:*`, `Bun` не использует. Потребитель читает файлы сам и вызывает класс в своём тесте. Подтверждается С-3 плана с одним уточнением (расхождение 2): класс чистый. Образец: в u7-school такой же приём уже есть — сканеры (`scripts/ui-code-scanner.ts`, `scripts/package-entries.ts`) принимают `{ path, text }[]`, чтение и обход — в `scripts/arch-check.ts` (`Glob`).
2. **Реализация — новый класс, не расширение `scanLayout`/`SourceTree`** (расхождение 1). Как пакет проверяет сам себя:
   - единичные сценарии — `packages/core/testing/ui-file-names.test.ts`, файлы в памяти, раздел «Red-тесты»;
   - дерево репо — `checks/repo-file-names.test.ts`: читает `SourceTree.read(ROOT, dir)` по каталогам конфигурации, проверяет, что каждый каталог не пуст, и `expect(found).toEqual([])`. Он красный на текущем дереве (18 нарушений) и становится зелёным после переименований — настоящий red → green на пилоте;
   - конфигурация гейта Ф4 (рост по фазам, а не список исключений): `sets: ['packages/core/testing/example']`, `others: ['acceptance/support']`, `tests: ['packages/core/src', 'packages/core/testing', 'acceptance']`, `channels` не задан. Ф5 добавляет каналы, `examples/*`, `checks`, `browser`.
3. **API (сигнатуры):**
   ```ts
   export type UiNamesSource = { readonly path: string; readonly text: string };
   export type UiNamesViolation = { readonly file: string; readonly line: number; readonly text: string };
   export type UiNamesLayout = {
     /** Корни наборов UI: файлы вида набора лежат в `<корень>/<m>/`, `.set` — в корне. */
     readonly sets: readonly string[];
     /** Каталоги стороны канала: `.ui-app`, `.view`, `.views`, `.routes`, `.placements`, `.wire`, `.graph`, `.arch`. */
     readonly channels?: readonly string[];
     /** Прочий код UI без раскладки по папкам (приёмка): суффикс и имя проверяются, место — нет. */
     readonly others?: readonly string[];
     /** Каталоги, где проверяется только место тестов. */
     readonly tests?: readonly string[];
   };
   export class UiFileNames {
     readonly id = 'NM-01';
     constructor(layout: UiNamesLayout);
     check(files: readonly UiNamesSource[]): UiNamesViolation[];
   }
   ```
   Пути — от корня проекта, `/`; зона — префикс пути. Файл вне всех зон игнорируется. Зона без файлов — нарушение («зона пуста»): сканер не должен молча проверять пустое множество.
4. **Одно правило `NM-01`**, как `CODE-01` в `dmg-core`: пять проверок (раздел 1), текст нарушения начинается с `NM-01 <проверка>:`. Префикс `NM` — в `RULE_PREFIXES` (`checks/rule-catalog.ts:9`, комментарий `:4-8`). Строка `readonly id = 'NM-01'` — в классе. Совместимость с R1 (расхождение 8): фильтр `endsWith('.rule.ts')` в тесте `rule-catalog.test.ts:81-93` заменить на «все не-тестовые файлы `packages/`» (так же отбирает код тест `:178`). Тест остаётся тем же стражем: новый префикс обязан быть в `RULE_PREFIXES`. Заголовок теста `:178` — дописать `NM-NN`. Несколько ID (по проверке) не вводим; переиграть — дёшево.
5. **Вид — из текста, регулярным выражением без парсера** (как `ModuleSpecifiers`):
   - манифест (динамический `import()`) — отвергнуто: исполняет код потребителя, падает на ошибке импорта;
   - AST — отвергнуто: нужен `typescript` как зависимость потребителя;
   - регэксп по объявлению (выбран): слепое пятно — псевдоним (`const D = ScreenDef; D.define(...)`), в «Ограничения» `rules.md`. Перед разбором снять комментарии. Тесты на вид не разбираются; `*.fixture.ts` и `*.test-kit.ts` (TST-07) исключены из проверок вида и имени.
6. **Тест рядом: формы `naming.md` §5, тема ужесточается.** Тест (`*.test.ts`, не `.browser`) допустим, если выполняется одно из:
   - T1 `<файл>.test.ts` — в том же каталоге есть `<файл>.ts`;
   - T2 `<файл>.<грань>.test.ts` — есть `<файл>.ts` (стем без последнего сегмента);
   - T3 `<тема>-<что>.test.ts` — есть `<тема>.ts` или `<тема>.<вид>.ts`, где `<тема>` — собственный дефисный префикс имени теста; **префикс «любого соседа» не считается**; `.types.ts` и `.const.ts` файлом-головой не служат;
   - T4 `readme.test.ts` — без проверки на диске;
   - T5 сквозной — тест лежит прямо в каталоге с именем `testing`, `acceptance`, `browser` или `checks` (не в подкаталоге).
   Отдельно: `<x>.story.test.ts` допустим только как T1 (есть `<x>.story.ts`), даже внутри каталога из T5. Переиграть: вернуть «префикс соседа» одной строкой.
7. **Словарь открытый.** Неизвестный суффикс без объявления вида не флагируется. Флагируются: суффикс не того вида; суффикс из словаря без объявления; имя; место; два вида; неверный тест; пустая зона.
8. **`.rule.ts` и имя манифеста `name:` в проверку не берём.** `.rule.ts` — внутренность `dmg-ui`, ID сверяет `RuleCatalog`. `name:` регэксп путает с вложенными объектами. Переиграть: регэксп по `*.rule.ts` в репо-тесте; AST для `name:`.
9. **Пример для потребителя** — в `naming.md` §7:
   ```ts
   import { describe, expect, it } from 'bun:test';
   import { UiFileNames } from 'dmg-ui/testing';

   /** Все `.ts` каталога: путь от корня проекта и текст. */
   const read = async (dir: string) =>
     Promise.all(
       [...new Bun.Glob('**/*.ts').scanSync(dir)].map(async (file) => ({
         path: `${dir}/${file}`,
         text: await Bun.file(`${dir}/${file}`).text(),
       })),
     );

   describe('имена файлов UI (NM-01)', () => {
     it('набор UI и канал названы по naming.md', async () => {
       const names = new UiFileNames({ sets: ['ui/shop/src'], channels: ['runners/web/src/ui'] });
       const files = [...(await read('ui/shop/src')), ...(await read('runners/web/src/ui'))];
       expect(names.check(files)).toEqual([]);
     });
   });
   ```
10. **Исполнение у потребителя — тест (`bun test`), не `arch:check`.** Сказать в `rules.md`; вход Ф6 (роли: «`NM-01` — тест, не `arch:check`»).
11. **Структура классов.** Публичный класс один (`UiFileNames`); допустим внутренний файл `ui-file-names.kinds.ts` (таблица видов), наружу не экспортируется. В `index.ts` — только `UiFileNames` и типы.
12. **Пометки решений.** `D-UI-112` — новая запись. `D-UI-102` — «Уточнено D-UI-110: `liar-assigned.code.ts` → `liar-assigned.scode.ts`, класс `LiarAssignedScreenCode`». `D-UI-32` — «Уточнено D-UI-112: в `dmg-ui/testing` добавлена проверка имён файлов UI `UiFileNames`».
13. **Не пересматриваем глубже** (Ф3): `scanLayout` и его 5 тестов, `*Scanner` из `checks/`, `rule-catalog` вне R1.

## Шаги

| Шаг | Роль | Что делает |
|---|---|---|
| 0 | orchestrator | База: `bun run check` и `bun run browser` в `dmg-ui` зелёные (5231 / 38, 9,90 с) |
| 1 | orchestrator | Q1 — herald, 180 с; без ответа — A |
| 2 | `dmg-test-designer` (Sonnet, `high`) | Red-тесты (раздел «Red-тесты»): `packages/core/testing/ui-file-names.test.ts`, `checks/repo-file-names.test.ts`, строка `UiFileNames` в R3. Каждый — красный по нужной причине. **Читает** 10 тестов ядра из раздела 2 по TST-08 и отдаёт таблицу «оставить / удалить: что защищал → где покрыто» (не удаляет). Заглушку не пишет |
| 3 | автор (`general-purpose`, Opus) | (а) `UiFileNames` до зелёных юнит-тестов; (б) `RULE_PREFIXES` + R1-фильтр; (в) `git mv` учебного набора, классы, импорты; (г) 5 тестов → `.scode.test.ts`, 5 тестов ядра → формы по решению 6; (д) `repo-file-names` зелёный; (е) документы; (ж) `DEBT-4` в `dmg-core`; `bun run check`, `bun run browser` |
| 4 | orchestrator | Гейт: `check` ×3, медиана, допуск ±10 % от 9,90 с; `browser`; мутации; коммиты: `dmg-ui` → `dmg-core` → u7-school |
| 5 | `dmg-reviewer` (Opus, `high`) | Удаления и переименования — «поведение не теряется»; сообщения понятны; `NM-01` в `rules.md` ↔ код; `naming.md` §5/§7 ↔ код; границы; запрещённые слова в документах |
| 6 | автор | Правки по ревью |
| 7 | orchestrator | `numbering.md`, `summary.md`, `plan.md` |

## Было → станет

### 1. Что проверяет `NM-01` и откуда берётся вид

| # | Проверка | Условие нарушения | Откуда вид | Текст нарушения (шаблон) |
|---|---|---|---|---|
| а | Суффикс ↔ вид | объявление одного вида лежит в файле с суффиксом другого; суффикс из словаря без своего объявления | объявление в тексте без комментариев: `export const X = <База>.define(` для `UiSetDef`, `UiModuleDef`, `UiAppDef`, `StoryDef`, `ScreenDef`, `NotificationDef`; `export [abstract] class X extends ScreenCode\|NotificationCode`; для `.view/.views/.routes/.placements/.wire/.graph/.arch` базы нет — вид только по суффиксу | `NM-01 суффикс: объявлен ScreenDef (TaskListScreenDef), суффикс файла «.view», для ScreenDef — «.screen»`; `NM-01 суффикс: класс X наследует ScreenCode, суффикс «.code», для кода экрана — «.scode»`; `NM-01 суффикс: суффикс «.screen» требует объявления <Имя>ScreenDef (ScreenDef.define), в файле его нет` |
| б | Имя | суффикс верный, имя ≠ ожидаемому от `<имя>` файла | таблица ниже | `NM-01 имя: ожидается TaskListScreenDef (от «task-list»), объявлено TaskListScreen` |
| в | Место | вид набора вне `<набор>/<m>/` или глубже; `.set` не в корне набора; `.ui-module` не `<m>/<m>.ui-module.ts`; в папке `<m>` виды набора есть, а `<m>.ui-module.ts` нет; вид канала в наборе или наоборот | суффикс + путь против `sets` и `channels` | `NM-01 место: вид «screen» лежит вне папки UI-модуля — ожидается <набор>/<модуль>/task-list.screen.ts`; `NM-01 место: в папке «todo» есть экраны, но нет todo.ui-module.ts`; `NM-01 место: «.view» — сторона канала, файл лежит в наборе UI` |
| г | Тест рядом | тест не проходит T1–T5; `<x>.story.test.ts` без `<x>.story.ts` | список файлов каталога | `NM-01 тест: «task-list.scode.test.ts» без файла рядом: нужен task-list.scode.ts, <файл>.<грань>.test.ts или <тема>-<что>.test.ts при <тема>.ts (naming.md §5)` |
| д | Один вид на файл | объявления двух видов или два объявления одного вида | как в «а» | `NM-01 вид файла: объявлены ScreenDef (A) и NotificationDef (B) — один файл, один вид` |
| — | Пустая зона | в зоне нет ни одного файла | список файлов | `NM-01 зона: в «ui/shop/src» нет файлов — путь устарел?` |

Одна проблема файла — одна строка: при (а) проверка (б) для файла пропускается. Строка нарушения — по строке объявления, иначе 1.

| Суффикс | Сторона | Ожидаемое имя | Как находится объявление |
|---|---|---|---|
| `.set` | набор, корень | `<Имя>SetDef` (`example-ui` → `ExampleUiSetDef`) | `UiSetDef.define(` |
| `.ui-module` | набор, `<m>/<m>.ui-module.ts` | `<Имя>UiModuleDef` | `UiModuleDef.define(` |
| `.story` | набор, `<m>/` | `<Имя>StoryDef` | `StoryDef.define(` |
| `.screen` | набор, `<m>/` | `<Имя>ScreenDef` | `ScreenDef.define(` |
| `.notification` | набор, `<m>/` | `<Имя>NotificationDef` | `NotificationDef.define(` |
| `.scode` | набор, `<m>/` | `<Имя>ScreenCode` | `extends ScreenCode` |
| `.ncode` | набор, `<m>/` | `<Имя>NotificationCode` | `extends NotificationCode` |
| `.ui-app` | канал | `<Имя>UiAppDef` | `UiAppDef.define(` |
| `.view` | канал | `<Имя>View` | только по имени |
| `.views` | канал | `<имя>Views` | только по имени |
| `.routes`, `.placements`, `.wire` | канал | `<имя>Routes`, `<имя>Placements`, `<имя>Wire` | только по имени |
| `.graph`, `.arch` | канал | `<Имя>Graph`, `<Имя>Arch` | только по имени |

В Ф4 каналов в гейте репо нет, но юнит-тесты класса их покрывают: Ф5 включает каналы без доработки класса. Ограничения (в `rules.md`): псевдоним базы; `export { X }` из другого файла объявлением не считается.

### 2. Учебный набор ядра

| Что | Было | Станет | Заметка |
|---|---|---|---|
| Код экранов (5) | `todo/{assigned-tasks,main-menu,task-card,task-list}.code.ts`, `users/user-card.code.ts` | `.scode.ts` | классы уже `<Имя>ScreenCode` |
| Код уведомлений (2) | `todo/{task-assigned,task-completed}.code.ts` | `.ncode.ts` | классы уже `<Имя>NotificationCode` |
| Подмена кода в приёмке | `acceptance/support/liar-assigned.code.ts:19` `LiarAssignedCode` | `liar-assigned.scode.ts`, `LiarAssignedScreenCode` | потребитель — `channels-story.test.ts:41` |
| Загрузчики | `example-codes.ts:24, 30, 37, 44, 50, 57, 65` `import('./….code')` | `./….scode` и `./….ncode` | 7 строк |
| Тесты кода экрана (5) | `todo/{task-list,task-card,assigned-tasks,main-menu}.test.ts`, `users/user-card.test.ts` | `….scode.test.ts` | T1 |
| `runtime/json-boundary.test.ts` | `ScreenRuntime` через JSON | `runtime/screen-runtime.json.test.ts` | T2; решение автора после таблицы дизайнера |
| `runtime/door-hint.test.ts` | подсказка двери через `ScreenRuntime.open` | `runtime/screen-runtime.door-hint.test.ts` | T2 |
| `runtime/ui-observer.test.ts` | записи наблюдателя при работе `ScreenRuntime` | `runtime/screen-runtime.observer.test.ts` | T2 |
| `runtime/screen-refresh.test.ts` | перечитывание экземпляра по сигналу | `runtime/screen-runtime.refresh.test.ts` | T2 |
| `server/ucs-dispatch.test.ts` | `ApiAppDispatch` и `ModuleApiDispatch` | рекомендация: `api-app-dispatch.test.ts` и `module-api-dispatch.test.ts` (T1) | решение автора |
| Импорты `.code` в тестах ядра (16 строк) | `runtime/code-loaders.test.ts:13-19`, `screen-instance.test.ts:26-27`, `screen-preview.test.ts:16`, `screen-runtime.test.ts:29`, `screen-unit.test.ts:3`, `ui-observer.test.ts:16`, `screen/screen-logic.test.ts:12-13`, `server/ui-notifier.test.ts:24` | `.scode` / `.ncode` | механика |
| Тесты вне набора | `checks/core-import-scanner.test.ts:176` | `task-list.scode.ts` | смысл не меняется |
| Приёмка | `acceptance/channels-story.test.ts:41` импорт; `:1385-1388` регулярка `/\.(code\|screen\|story)\.ts$/`; `:1532` `LIAR`; `:1550` название | `.scode`; `/\.(scode\|ncode\|screen\|story\|notification)\.ts$/`; `LIAR = 'support/liar-assigned.scode.ts'`; название по новому имени | |

Тесты, которые пересматриваются целиком (TST-08):

| Тест | Что защищает | Решение |
|---|---|---|
| `acceptance/channels-story.test.ts` «в привязках каналов нет кода, экранов и сторис примера» (`:1418-1421`) | привязки каналов не содержат кода набора | остаётся в Ф4; **удаляется в Ф5** после включения каналов в гейт `NM-01` |
| `acceptance` «в приёмке нет определений …» и «единственная подмена … `liar-assigned.scode.ts`» | нет чужих `Def`, единственный наследник `ScreenCode` | остаются |
| 5 тестов кода набора и 5 тестов ядра | сценарии экранов и исполнителя | дизайнер читает целиком, ищет дубли с `screen-logic.test.ts`, `screen-runtime.test.ts`, `screen-instance.test.ts` |

### 3. Новое в `dmg-ui`

| Файл | Что |
|---|---|
| `packages/core/testing/ui-file-names.ts` | `UiFileNames`; `readonly id = 'NM-01'`; чистый |
| `packages/core/testing/ui-file-names.types.ts` | `UiNamesSource`, `UiNamesViolation`, `UiNamesLayout` |
| `packages/core/testing/ui-file-names.test.ts` | юнит-сценарии, файлы в памяти |
| `packages/core/testing/index.ts` | `export { UiFileNames, type UiNamesLayout, type UiNamesSource, type UiNamesViolation } from './ui-file-names';` |
| `checks/repo-file-names.test.ts` | гейт дерева репо (решение 2) |
| `checks/rule-catalog.ts:9` | `RULE_PREFIXES = ['UI','PG','CH','TG','NM']`, комментарий `:4-8` |
| `checks/rule-catalog.test.ts:81-93`, `:178` | фильтр R1 — все не-тестовые файлы `packages/`; заголовок `:178` + `NM-NN` |
| `checks/package-manifest.testing.test.ts:13-40` | в точный список — `'UiFileNames'` |

## Сохраняемое поведение

- Экспорты `dmg-ui/testing`: прежние как есть; добавляется `UiFileNames`. Пути файлов учебного набора — не публичный API (D-UI-1).
- Снимки (22) не меняются; тексты нарушений правил графа не меняются; `scanLayout` и его 5 тестов — как есть; `*.browser.test.ts` вне `bun test`.
- Число тестов — сигнал: 5231 + ≈25–30 юнит + 1–2 гейт − удалённое. Время `check` — не хуже 9,90 с (допуск ≈10,9 с).
- **Тесты состава:** `package-manifest.testing.test.ts` (R3, +1); `rule-catalog.test.ts` (R1, `NM-01` в коде и `rules.md` одним коммитом); `docs-links.test.ts`; `guide-tasks.test.ts` (`frontend-tasks.md:50, 85, 125`); ссылки `story-screen-notification.md:103, 105`. Остальные не реагируют. В u7-school тестов состава `dmg-ui/testing` нет.
- «Что сломано в `0.5.0`» от Ф4: ничего; добавлен `UiFileNames`.

## Внешние зависимости

- Новых `dependsOn`, чужих контрактов и npm-зависимостей нет. Код `dmg-core` не меняется.
- `DEBT-4` в `dmg-core` заводится; `DEBT-UI` не заводится. `debt.md:218` (`DEBT-UI-53`) — путь `todo/*.scode.ts`.

## Открытые вопросы

**Q1. Как потребитель вызывает проверку имён — где живёт класс и кто читает файлы.**
- **A (рек.):** класс в `dmg-ui/testing`, диск не читает; потребитель — тест на 10 строк. Новых входов нет. Переиграть в B — дёшево.
- **B:** вход `dmg-ui/testing/names` с чтением каталогов. Цена: 12-й вход — `exports`, README («одиннадцать входов» ×3), `llms.txt`, `scripts/consumer-smoke.sh`, `package-manifest.test.ts:12-26, :34`, зона импортов с `node:fs`, решение вида D-UI-34.
- **C:** вход `dmg-ui/arch` — задел без наполнения. Не рекомендую.

## Правила (ID `rules.md`)

- **`dmg-core`:** CODE-01, CODE-04, TST-05, TST-07, TST-08, TST-09, TST-10, MAN-10.
- **`dmg-ui`:** новое `NM-01`; решения D-UI-32 (пометка), D-UI-34, D-UI-69, D-UI-85, D-UI-102 (пометка), D-UI-110, D-UI-111, новое D-UI-112.

## Документы

`dmg-core` — только `debt.md`: `bun run docs:impact debt.md`, `bun run check` (`DebtChecker`).

| Документ | Что |
|---|---|
| `dmg-ui/docs/reference/naming.md` | «Назначение» (`:3`): убрать `.code.ts` из старых имён; §5 (`:105-120`): T3 — «`<тема>` — имя существующего `<тема>.ts` или `<тема>.<вид>.ts`; префикс соседних файлов не считается» (убрать пример `page-socket.test.ts`), сквозной — «прямо в каталоге `testing/`, `acceptance/`, `browser/`, `checks/`»; **новый §7 «Проверка»**: `NM-01`, таблица раздела 1, пример (решение 9), ограничения; прежний §7 → §8, ссылки найти поиском; в «Отличиях» — строка про проверку |
| `dmg-ui/docs/reference/rules.md` | шапка (`:3`) — «и имён файлов»; префиксы (`:5`) — `NM`, тест, не граф; раздел «Правила имён файлов» со строкой `NM-01`; «Проверки репо» — `repo-file-names` |
| `dmg-ui/docs/decisions.md` | **D-UI-112**; пометки у D-UI-102 (`:85`) и D-UI-32 (`:136`) |
| `dmg-ui/docs/guides/story-screen-notification.md` | `:103`, `:105` — `task-card.scode.ts`, `task-assigned.ncode.ts`; `:107` — `'./x.scode'`, `'./x.ncode'`; «Как тестировать» (`:155-160`) — `UiFileNames` и `NM-01` |
| `dmg-ui/docs/guides/frontend-tasks.md` | `:50, :85, :125` — пути `// из:` |
| `dmg-ui/README.md` | `:49` — «…, проверка имён файлов UI `UiFileNames`» |
| `dmg-ui/llms.txt` | `:23` — `NM-01` в «Каталог правил» |
| `dmg-ui/debt.md` | `:218` — `todo/*.scode.ts` |
| u7-school `conductor/architecture/numbering.md:26` | `NM-NN` — «имена файлов UI (тестовая проверка потребителя)» |
| u7-school `.agents-core/common.md:34`, `conductor/architecture/agent-roles.md:30` | не правятся в Ф4; вход Ф6 |

Черновики:

```
**D-UI-112. Правило имён файлов `NM-01` и проверка `UiFileNames` в `dmg-ui/testing`.** Продолжает D-UI-110, уточняет D-UI-32. *Что решено.* Новый префикс правил `NM` (имена и раскладка файлов UI, тестовая проверка, не граф); правило `NM-01` — суффикс файла ↔ вид манифеста ↔ имя `<Имя><Вид>` ↔ место в папке UI-модуля ↔ тест рядом, один вид на файл. Проверка — класс `UiFileNames` во входе `dmg-ui/testing`: чистый, принимает `{ path, text }[]` и конфигурацию каталогов (`sets`, `channels`, `others`, `tests`), диск не читает; потребитель вызывает его в своём тесте, пакет — в `checks/repo-file-names.test.ts`. Вид берётся из текста регулярным выражением (`<База>.define(`, `extends ScreenCode|NotificationCode`), словарь открытый, зона без файлов — нарушение. Форма теста: `<файл>.test.ts`, `<файл>.<грань>.test.ts`, `<тема>-<что>.test.ts` только при существующем `<тема>.ts` или `<тема>.<вид>.ts` (префикс соседних файлов тему не задаёт), `readme.test.ts`, сквозной — прямо в `testing/`, `acceptance/`, `browser/`, `checks/`; `<имя>.story.test.ts` — только тест `<имя>.story.ts`. Учебный набор ядра переведён на `.scode`/`.ncode`. *Почему:* суффикс и имя без проверки расходятся (в учебных файлах нашлось семь расхождений); потребитель получает ту же проверку, что и пакет; чистый класс не ломает сборку клиента примера, которая берёт `dmg-ui/testing`. *Отвергнуто:* расширение `CoreImportScanner.scanLayout` (другое назначение, в состав входов не входит); вид по манифесту или AST (исполнение кода потребителя, зависимость `typescript`); закрытый словарь суффиксов (в каталогах канала лежит и не-UI код); несколько ID по проверкам. *Переиграть:* вход с чтением каталогов (`dmg-ui/testing/names`) — класс тот же; ужесточить или ослабить форму темы — одно правило проверки.
```

```
| NM-01 | Имя файла UI — по `naming.md` | суффикс файла не равен виду объявления; имя объявления не `<Имя><Вид>` от `<имя>` файла; вид набора лежит вне папки UI-модуля (или вид канала — в наборе, и наоборот); тест не рядом со своим файлом или не по форме §5; в файле объявления двух видов; зона без файлов | `NM-01 <проверка>: <что не так> (ожидается …)` |
```

## `dmg-core`: запись `DEBT-4`

Шапку «Последний выданный ID: DEBT-3» → `DEBT-4` тем же коммитом.

```
### DEBT-4: проверка файлов не сверяет суффикс ↔ вид манифеста ↔ имя и место теста
- **Место:** `src/arch/file-checker.ts` — `FileChecker` проверяет пары «контракт ↔ реализация» (MAN-10), входы модуля (ARC-04), фейки (TST-07); суффикс файла, имя Def (`<Имя><Вид>Def`) и тест рядом со своим файлом не проверяются
- **Признак:** `^export class FileChecker\b`
- **Причина:** CODE-01 («структура и имена по naming.md») проверяют ревью и пары MAN-10; файл с неверным суффиксом или Def с именем не `<Имя><Вид>Def` проходят `arch:check`. Пакет `dmg-ui` проверяет это тестом (`UiFileNames` во входе `dmg-ui/testing`, правило `NM-01`, D-UI-112): суффикс ↔ вид по объявлению, имя, папка модуля, форма теста рядом, один вид на файл — и покрывает больше случаев
- **Триггер:** второй потребитель включает проверку имён из `dmg-ui` или трек `gen`/`sync` описывает виды в общем формате
- **Критерий снятия:** `ArchChecker` падает на подложенных нарушениях (неверный суффикс, имя Def ≠ `<Имя><Вид>Def`, тест вне каталога своего файла), зелёный на пакете; по тесту на каждый случай
```

Порядок коммитов: `dmg-ui` → `dmg-core` → u7-school.

## Red-тесты для `dmg-test-designer`

Файл: `packages/core/testing/ui-file-names.test.ts`; фикстуры — файлы в памяти (`file(path, text)`). Конфигурация по умолчанию: `sets: ['ui/shop/src']`, `channels: ['runners/web/src/ui']`, `others: ['acceptance/support']`, `tests: ['ui/shop/src']`. Красные по причине «`UiFileNames` не существует». Один сценарий — один `it`, проверяется **текст** нарушения (фрагмент и файл).

| # | Сценарий | Фикстура | Ожидание |
|---|---|---|---|
| Z1 | зелёный минимум | `ui/shop/src/shop-ui.set.ts` (`ShopUiSetDef = UiSetDef.define(`), `cart/cart.ui-module.ts` (`CartUiModuleDef`), `cart/cart-list.screen.ts` (`CartListScreenDef`), `cart/cart-list.scode.ts` (`class CartListScreenCode extends ScreenCode<`), `cart/cart-list.scode.test.ts`, `cart/buy.story.ts` (`BuyStoryDef`), `cart/bought.notification.ts` + `bought.ncode.ts`, `cart/cart-rows.ts`; канал `shop.ui-app.ts` (`ShopUiAppDef`), `cart-list.view.ts` (`CartListView`) | `[]` |
| S1 | неверный суффикс (Def) | `cart/cart-list.view.ts` с `CartListScreenDef = ScreenDef.define(` | `NM-01 суффикс`, «ScreenDef», «.view», «.screen» |
| S2 | неверный суффикс (код) | `cart/cart-list.code.ts` `extends ScreenCode`; `cart/bought.code.ts` `extends NotificationCode` | 2 нарушения: `.scode`, `.ncode` |
| S3 | суффикс без объявления | `cart/cart-list.screen.ts` без `ScreenDef.define` | `… требует объявления CartListScreenDef` |
| S4 | два вида в файле | `cart/mixed.screen.ts` с `ScreenDef.define` и `NotificationDef.define` | минимум одна строка `NM-01 вид файла` |
| S5 | `.app` | `runners/web/src/ui/shop.app.ts` с `ShopAppDef = UiAppDef.define(` | `NM-01 суффикс`, «.ui-app» |
| S6 | два объявления одного вида | `cart/cart-list.screen.ts` с двумя `ScreenDef.define` | `NM-01 вид файла … два объявления` |
| N1 | имя не `<Имя><Вид>Def` | `cart/cart-list.screen.ts` с `CartListScreen = ScreenDef.define(` | `NM-01 имя: ожидается CartListScreenDef (от «cart-list»), объявлено CartListScreen` |
| N2 | имя набора | `shop-ui.set.ts` с `ShopSetDef` | ожидается `ShopUiSetDef` |
| N3 | имя класса кода | `acceptance/support/liar-assigned.scode.ts` с `class LiarAssignedCode extends ScreenCode<` | ожидается `LiarAssignedScreenCode` |
| N4 | имя в канале | `cart-list.view.ts` с `CartView`; `shop.views.ts` с `ShopViews` | оба — `NM-01 имя` |
| P1 | не в папке UI-модуля | `ui/shop/src/cart-list.screen.ts` | `NM-01 место … вне папки UI-модуля` |
| P2 | глубже уровня | `ui/shop/src/cart/deep/cart-list.screen.ts` | то же |
| P3 | папка без модуля | `ui/shop/src/orders/order-list.screen.ts` без `orders.ui-module.ts` | `NM-01 место: в папке «orders» … нет orders.ui-module.ts` |
| P4 | `.set` не в корне; чужой `.ui-module` | `cart/shop-ui.set.ts`; `cart/orders.ui-module.ts` | по нарушению на файл |
| P5 | сторона | `ui/shop/src/cart/cart-list.view.ts`; `runners/web/src/ui/cart-list.screen.ts` | оба — `NM-01 место`, «сторона» |
| T1 | тест не рядом | `cart/cart-list.scode.test.ts` без `cart-list.scode.ts` в папке | `NM-01 тест: «cart-list.scode.test.ts» без файла рядом` |
| T2 | однословная тема | `cart/cart-list.test.ts`; рядом только `cart-list.screen.ts`, `cart-rows.ts` | нарушение; с `cart-list.ts` — зелёное |
| T3 | тема с головой | `cart/cart-list-help.test.ts` при `cart-list.screen.ts` — зелёное; при одном `cart-list.types.ts` — нарушение | |
| T4 | грань | `cart/cart-list.scode.refresh.test.ts` при `cart-list.scode.ts` — зелёное; без — нарушение | |
| T5 | `<x>.story.test.ts` | `pkg/testing/telegram-back.story.test.ts` без `telegram-back.story.ts` (tests `['pkg/testing']`) — нарушение; `telegram-story.test.ts` — зелёное | |
| T6 | сквозной только в корне каталога | `pkg/testing/whatever.test.ts` — зелёное; `pkg/testing/example/whatever.test.ts` — нарушение | |
| Q1 | зона пуста | `sets: ['ui/none/src']`, файлов нет | `NM-01 зона: в «ui/none/src» нет файлов` |
| Q2 | вне зон | `lib/anything.code.ts` с `extends ScreenCode` | `[]` |
| Q3 | комментарий | `cart-list.view.ts` (канал), в JSDoc «`ScreenDef.define(`» | `[]` |
| Q4 | `*.fixture.ts`, `*.test-kit.ts` | `cart/x.fixture.ts` с `ScreenDef.define` | `[]` |
| Q5 | открытый словарь | `runners/web/src/ui/shop-bot.community.ts` | `[]` |
| Q6 | строка нарушения | объявление на 7-й строке | `line === 7` |

Гейт репо — `checks/repo-file-names.test.ts`: конфигурация решения 2, `SourceTree.read(ROOT, dir)`, `files.length > 0` на каталог, `expect(format(found)).toEqual([])`. Красный на `b2dd1cb`: 8 `.code` + 5 тестов набора + 5 тестов ядра = 18 строк.

R3 — `checks/package-manifest.testing.test.ts`: `'UiFileNames'` в точный список.

Дизайнер также отдаёт: таблицу по 10 тестам ядра и проверку, что красные падают по нужной причине.

Мутации orchestrator после зелёного гейта:
1. `task-list.scode.ts` → `task-list.code.ts` → `NM-01 суффикс`.
2. `TaskCardScreenDef` → `TaskCardScreen` в `task-card.screen.ts` → `NM-01 имя`.
3. `todo/task-list.screen.ts` → корень набора → `NM-01 место`.
4. `todo/task-list.scode.test.ts` → `users/` → `NM-01 тест`.
5. `task-assigned.ncode.ts` → `.scode.ts` → `NM-01 суффикс`.
6. Убрать `'UiFileNames'` из `index.ts` → R3; убрать `NM` из `RULE_PREFIXES` → R1.

## Принцип «польза на тест» (TST-08)

- Затронуты: учебный набор (5 тестов кода), 5 тестов `runtime/server`, `acceptance` (2 теста состава + `:1418`), R1, R3, `core-import-scanner.test.ts:176`. Дизайнер читает целиком; удаление — строкой «что защищал → где покрыто» в отчёте и `summary.md`.
- В Ф5 удаляется `acceptance` `:1418-1421` (покрывает `NM-01` место/сторона).
- Новые юнит-тесты — без повторов: каждый случай защищает свою ветку.
- Дубль вне границ: нет.

## Входы для Ф5

- `checks/repo-file-names.test.ts`: `channels` (`packages/{chat-ui,tg-bot,web-ui}/testing/example`, `examples/web/src/view`), `others`, `tests` на всё дерево (`packages`, `examples`, `acceptance`, `checks`, `browser`).
- 10 тестов вне ядра, не проходящих строгую форму: `chat-ui/testing/messengers/messengers-boundary.test.ts`; `chat-ui/testing/example/{example-preview,example-graph}.test.ts`; `web-ui/src/{page-socket,page-refusals,page-assembly}.test.ts`; `web-ui/src/graph/{page-rules,page-url-rules}.test.ts`; `web-ui/testing/example/example-preview.test.ts`; `examples/web/src/server/client-domain.test.ts`. Плюс `*.story.test.ts` `tg-bot`.
- Удаление `acceptance` `:1418-1421`; зоны `ExampleZoneScanner`, `BrowserGlobalScanner` — по брифу Ф5.
- `naming.md`: убрать оговорку о старых именах; пример `UiFileNames` §7 — сверить с реальным набором.

## Критерии приёмки

1. `UiFileNames` экспортируется из `dmg-ui/testing`, чистый: `rg "node:|bun:|\bBun\b" packages/core/testing/ui-file-names*.ts` — пусто (кроме `bun:test` в тесте).
2. Каждый сценарий — красный до реализации, зелёный после; `repo-file-names` — красный до переименований, зелёный после; мутации краснят с понятным текстом.
3. `find packages/core/testing/example -name '*.code.ts'` пусто; `rg "\.code\b"` в `packages/core/testing`, `acceptance` — без имён файлов и импортов; `liar-assigned.scode.ts`, `LiarAssignedScreenCode`; 5 тестов — `.scode.test.ts`.
4. `RULE_PREFIXES` содержит `NM`; `NM-01` в `rules.md` и коде; R1 зелёный, фильтр расширен.
5. `naming.md` — §«Проверка» с примером; `track-references.test.ts`, `docs-links.test.ts` зелёные; D-UI-112, пометки у D-UI-102 и D-UI-32.
6. R3 содержит `UiFileNames`; других изменений экспортов нет; `package.json` не менялся.
7. `DEBT-4` в `dmg-core`, шапка `DEBT-4`, `check` и `docs:impact` зелёные, коммит отдельный; `numbering.md` — строка `NM-NN`.
8. `scanLayout` и его тесты не изменены; `*.snap` не изменены; `*.browser.test.ts` вне `bun test`.
9. `check` и `browser` `dmg-ui` зелёные; медиана трёх `check` ≤ ≈10,9 с; число тестов с разложением — в `summary.md`.
10. У каждого удалённого или слитого теста — строка причины; ревью Opus без `error`; сообщения читаются как инструкция.

## Отчёт `dmg-test-designer` (Sonnet, `high`)

Файлы (`dmg-ui`, не закоммичены): `packages/core/testing/ui-file-names.test.ts` (45 тестов: сценарии брифа + Z2 — суффиксы канала `.views/.routes/.placements/.wire/.graph/.arch`, `id === 'NM-01'`, «при неверном суффиксе имя не проверяется», `readme.test.ts`, `*.browser.test.ts` вне проверки, `<x>.story.test.ts` при `<x>.story.ts`, сквозной в `acceptance`); `checks/repo-file-names.test.ts` (2 теста, импорт из `dmg-ui/testing`); `checks/package-manifest.testing.test.ts` (R3). Red по нужной причине (проверено orchestrator): нет модуля `./ui-file-names`; нет экспорта `UiFileNames`; R3 — не хватает ровно `UiFileNames`. Прототип вне репо (scratchpad дизайнера) дал 45 зелёных и ровно 18 нарушений на дереве `b2dd1cb` — как в брифе.

Отступления дизайнера:
1. Сценарии идут на базе `BASE` (`shop-ui.set.ts`, `cart/cart.ui-module.ts`, `shop.ui-app.ts`, `acceptance/support/dialog-person.ts`) — иначе «пустая зона» шумит.
2. T1–T4 — в папке `lists/` (`lists.ui-module.ts`): головой T3 `<тема>.<вид>.ts` считается любой файл `<тема>.<что-то>.ts`, кроме `.types`/`.const` (иначе `cart.ui-module.ts` дал бы ложное зелёное `cart-list.test.ts` в `cart/`).
3. Q1 — `file` = путь зоны, `line 1`; P2 — число нарушений не фиксируется; P3 — только текст.
4. Фикстуры канала без базы: `.view`, `.graph`, `.arch` — `export class <Имя> {}`; `.views/.routes/.placements/.wire` — `export const <имя> = {};` — имя ищется и по `class`, и по `const`.

Таблица TST-08 по 10 тестам ядра: 9 файлов — оставить целиком (переименование и импорты); `todo/task-list.test.ts` — удалить 4 дубля (6 кейсов):
- «create.title — поле строки с подсказкой, примером и пределом длины» → `screen-logic.test.ts:354` (тот же `toStrictEqual`);
- `test.each` «номер %p — rejected с текстом схемы» (0, 100, 'abc') → тексты `screen-logic.test.ts:383-396`, путь «вход не по схеме → rejected» `screen-instance.test.ts:361`; дробный номер — оставить;
- «подсказка экрана — `InstanceView.hint` из Def» → `screen-preview.test.ts:384`, `:419`;
- «open.taskId — поле выбора, подсказки нет» → `screen-preview.test.ts:143`, `screen-logic.test.ts:327-333`.

Имена: `screen-refresh.test.ts` проверяет `ScreenInstance` → `screen-instance.refresh.test.ts`; `ui-observer.test.ts` — записи делает экземпляр → автор выбирает `screen-instance.observer.test.ts` или `screen-runtime.observer.test.ts` по содержимому; `ucs-dispatch.test.ts` → `api-app-dispatch.test.ts` + `module-api-dispatch.test.ts`.

## Решения orchestrator по отчёту дизайнера

- Отступления 1–4 приняты; толкование головы T3 (любой `<тема>.<что-то>.ts`, кроме `.types`/`.const`) — записать в `naming.md` §5 и D-UI-112.
- 4 дубля `task-list.test.ts` — удалить (строки — в `summary.md`).
- Имена тестов — по содержимому: `screen-instance.refresh`, наблюдатель — по классу, который делает записи; `ucs-dispatch` — разнести.

## Отчёт автора (`general-purpose`, Opus) — первый проход

Автор оборвался сбоем сети на финальном прогоне; отчёта нет, картину восстановили orchestrator и ревью по diff. Сделано по шагу 3 (а)–(ж): `UiFileNames` (`ui-file-names.ts`, `.types.ts`, `.const.ts` — вместо `.kinds.ts`, принято), `RULE_PREFIXES` + R1, перенос учебного набора, 5 тестов `.scode.test.ts`, тесты ядра: `screen-runtime.json`, `screen-runtime.door-hint`, `screen-instance.refresh`, `ui-observer` → `instance-records.test.ts` (голова — `instance-records.ts`, класс `InstanceRecords`), `ucs-dispatch` → `api-app-dispatch` (2) + `module-api-dispatch` (1); 4 дубля `task-list` удалены; документы; `DEBT-4`.

## Гейт orchestrator

- `dmg-ui`: `check` 5274 pass (5231 + 45 + 2 + 2 (`rule-catalog`, цикл по префиксам) − 6), `browser` 38 pass. `*.snap`, `package.json`, `scanLayout` не тронуты.
- `dmg-core`: `check` — первый прогон 1 fail (лог не сохранён), два повтора зелёные — нестабильный тест; `docs:impact debt.md` — документов нет.
- Мутации (все красные, после отката зелено): `.code` вместо `.scode` → `NM-01 суффикс`; `TaskCardScreenDef` → `TaskCardScreen` во всех импортах → `NM-01 имя`; новый `stray.screen.ts` в корне набора → `NM-01 место` (перенос существующего ломает импорты раньше проверки); тест в чужую папку → `NM-01 тест`; `.ncode` под `.scode` → `NM-01 суффикс`; `NM` из `RULE_PREFIXES` → R1.

## Ревью (`dmg-reviewer`, Opus, `high`)

0 `error`, 2 `warning`, 11 `nit`, 2 `question`. Решения orchestrator (все — автору, второй проход):
- warning: путь в `debt.md:19` (DEBT-UI-1) — исправить; пример потребителя без `tests` не проверял тесты — `sets` и `channels` включают проверку тестов сами, `tests` — дополнительные каталоги.
- nit: аннотация типа в объявлении — поддержать; остальные слепые пятна — в «Ограничения»; тексты грани, T3, «объявлений: N», «экспортов нет»; `.fixture`/`.test-kit` не голова; тест `withoutComments`; удалить тест `id` (держит R1) и «каждый каталог содержит файлы» (держит Q1); «по фазам» → «по каталогам»; `rules.md:104` — два объявления одного вида; класс 366 строк — вынести разбор текста и форму теста во внутренние файлы.
- question T3: `<m>.ui-module.ts` и `.set.ts` головой не служат (иначе любой `<m>-*.test.ts` проходит).
- question `task-list:229` (ActionView.hint) — дубль `screen-preview.test.ts:388`, удалить.

## Отчёт автора — второй проход (правки по ревью), `dmg-ui` `631325d`

Правки 1–10 внесены. `UiFileNames` (242 строки) — сводка, суффикс, имя, место; внутренние `UiDeclarations` (`ui-declarations.ts`, снятие комментариев разбором по символам, объявления, экспорты, строка) и `UiTestPlace` (`ui-test-place.ts`, `.const.ts` — `THROUGH_TEST_DIRS`, `NOT_TOPIC_HEAD`). Удалено: «идентификатор NM-01», «каждый каталог содержит файлы», `task-list` «jumpTo несёт подсказку действия»; добавлено 4 сценария (аннотация типа, `'**/*.ts'` в строке, `cart.ui-module.ts` не голова, `{ sets }` без `tests`). Отступления: S6 — фрагмент `'объявлений ScreenDef: 2'`; перенос `ScreenDef\n.define(` и `export default class` — слепые пятна в `rules.md` (поддержка — одной правкой регэкспа, не нужна сейчас); регулярные выражения `/…/` разбор комментариев не распознаёт.

Гейт orchestrator: `check` ×3 — 5275 pass, 10,09 / 10,10 / 10,18 с (медиана 10,10, база 9,90, +2 %); `browser` 38; мутации на диске после рефакторинга — суффикс, тест-сирота `todo-anything.test.ts` при `todo.ui-module.ts`, экран в корне — красные с понятным текстом. Повторное ревью не нужно: `error` не было, правки — по списку.

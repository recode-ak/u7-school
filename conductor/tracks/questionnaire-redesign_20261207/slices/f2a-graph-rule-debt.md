# Бриф среза: платформа / Ф2а «Отступление для правил графа» (Р-12, ответ A)

> Черновик — `dmg-tech-lead` (Sonnet `high`, 2026-12-07); приёмка — оркестратор (Opus), 2026-12-07: принят без доработки, рекомендации решений 1–10 приняты (вариант с учебным образцом SCR-01 — решение 8). Номера сверены: последние — D-119 `dmg-core`, D-UI-151 `dmg-ui`, C-DEBT-74.  Новые номера в тексте — «D-новое», «D-UI-новое», «C-DEBT-новый»: выдаются при записи в реестр (следующие свободные на 2026-12-07 — 120, 152, 75), до того ссылка на номер не проходит DOC-07. Правка платформы — [platform-edit.md](../../../architecture/platform-edit.md). Код читался на `dmg-core` v0.13.0 и `dmg-ui` v0.19.0 (оба на `main`, чисто, впереди `origin` на 2 и 4 docs-коммита). [Spec](../spec.md), Р-12.

## Расхождения spec и плана с кодом

1. **«Место — узел графа» не работает без правки `DebtChecker`.** `DebtChecker.checkCodeEntry` (`dmg-core/src/arch/debt-checker.ts:115`) требует у каждой записи `C-DEBT` «Место» (glob файлов) и «Признак» (в коде). Id узла вместо файлов даёт «Место не находит файлов». Решение 1 — отдельное поле «Узел».
2. **У нарушения графа нет не только файла, но и узла.** `GraphRule.check` возвращает `readonly string[]` (`dmg-core/src/graph/graph-rule.types.ts:7-11`); `ProviderRuleChecker.check()` оборачивает строку в `new Violation(rule.id, message)` (`provider-rule-checker.ts:47`). Нужен узел в нарушении — это `dmg-core`.
3. **«Свойство ID» для правил графа уже обеспечено:** ID правила уникален (`provider-rule-checker.ts:147`), с ID слоя или доступа не совпадает (`:158`).
4. **Тексты UI-37 содержат id модуля** (`auxiliary-module.rule.ts:24-26`) — он и пойдёт в `GraphFinding.node`.
5. **D-UI-120 и `rules.md` `dmg-ui`: «прочие правила фронта отступления не принимают»** (`dmg-ui/docs/decisions.md:155`) — новое решение уточняет: UI-37 принимает.

## Границы

Пишется (репо пакетов, коммиты там; SHA — в коммит u7-school):

- `~/dev/tools/dmg/dmg-core`:
  - код: `src/graph/graph-rule.types.ts`, `src/graph/index.ts`, `src/arch/{violation,provider-rule-checker,deviation-registry,deviation-registry.types,debt-checker,arch-checker}.ts` и тесты; учебный `src/testing/example/screen/screen-rule.ts` и `screen.test.ts` (решение 8);
  - документы: `docs/decisions.md`, `docs/reference/rules.md` (ARC-12, ARC-13), `docs/guides/graph-extension.md`, `docs/guides/project.md`, `docs/reference/layers.md:35`, `docs/concepts/layers.md`, `docs/reference/graph.md`, `docs/concepts/manifests.md`, `docs/reference/example.md`;
  - `package.json` (0.14.0).
- `~/dev/tools/dmg/dmg-ui`:
  - код: `packages/core/src/graph/rules/auxiliary-module.rule.ts` и тест; тесты сцены (`packages/core/testing/ui-arch.ts`), если не хватает входа для реестра;
  - документы: `docs/decisions.md` (D-UI-новое; «Уточнено» у D-UI-119, D-UI-120), `docs/reference/rules.md` (UI-37, «Что правило не покрывает»), `docs/concepts/frontend-layers.md` (:56, :94), `docs/guides/story-screen-notification-project.md:21`, `discussion.md` (DISC-UI-28, «Сейчас»);
  - `package.json`: 0.20.0, `peerDependencies.dmg-core ^0.14.0`, devDependency `#v0.14.0`, `bun.lock`.
- u7-school (ветка `questionnaire-redesign`), после выпуска: `#v0.14.0` и `#v0.20.0` во всех `package.json` (`git grep -l '"<пакет>": "git+ssh'`); `AGENTS.md:104` (`dmg-core@0.13.0` → `0.14.0`); `bun install`, `bun run dmg:sync`, `bun run agents:sync`; `conductor/debt/README.md` § 2 (поле «Узел»).

Не трогать: `data/**`, код модулей u7-school; другие правила графа `dmg-ui` и пакеты `chat-ui`, `tg-bot`, `web-ui` (их `check` — `string[]`); запись `C-DEBT` под UI-37 — Ф3 вместе с модулем; `CHANGELOG.md` проекта.

## Решения брифа

1. **Поле «Узел» (glob'ы id узлов графа), а не «Место».** Запись отступления от правила графа: «Правило» + «Узел»; от слоя (D-111) — «Правило» + «Место», как сейчас. Поля несовместны (ARC-12 от `DebtChecker`); у записи с «Узлом» «Место», «Признак», «Корень» не допускаются. Отвергнуто: «Место» с двумя смыслами (расхождение 1, неочевидно читателю); файл-источник узла (граф путей не знает); ребро как место (id зависит от имени сторис источника, нарушение — свойство модуля).
2. **Узел — тот, о котором говорит текст нарушения.** Для UI-37 — модуль `openSchoolUi/questionnaire` (`<набор>/<модуль>`, `UiIds.module`): устойчив, виден в `bun run graph` и в тексте. Glob'ы — `Bun.Glob`.
3. **Тип нарушения.** `GraphRule.check` → `readonly (string | GraphFinding)[]`, `GraphFinding = { message: string; node: string }`; необязательное `GraphRule.debt?: boolean`. Совместимо: прежние правила возвращают `string[]`. Строка у правила с `debt` — нарушение без узла, не снимается. `Violation` — необязательное `node`, фабрика `Violation.atNode(rule, message, node)`. Отвергнуто: всегда `GraphFinding[]` (ломает порт и ~40 правил); бросок на строке у `debt`-правила.
4. **Свойство ID.** `debt: true` разрешает отступление для своего ID везде или нигде. `ProviderRuleChecker` выдаёт `nodeDebtIds` рядом с `debtIds`; запись по «Месту» сверяется с `debtIds`, по «Узлу» — с `nodeDebtIds`; ID другого вида — ARC-12 «правило X по <Месту|Узлу> отступления не допускает», нарушение остаётся.
5. **Принадлежность узла приложению** (как «glob без файлов проекта», D-111): glob «Узла» относится к приложению, если первый сегмент совпал с корнем графа приложения (`Graph.roots()`, `graph.ts:227`). Чужой — молчит. Свой, узла нет — ARC-12 «узел не найден — сними узел или закрой запись». Свой, узел есть, нарушения нет — ARC-12 «отступление <ID> не нашло нарушения (<узел>) — сними узел или закрой запись» (сигнал «второй пользователь появился»). Узлы приложения даёт `ProviderRuleChecker` после `check()`; `ArchChecker.check()` передаёт их в `DeviationRegistry.apply`. Сигнатуру `apply` выбирает автор; `DeviationRegistry` остаётся чистым над памятью.
6. **Отступление — только у UI-37, механизм общий.** Остальные правила `dmg-ui` без `debt` (D-UI-120). У UI-37 узел — только в ветке «в него ведёт только <источник>»; ветка «не ведёт ни один модуль» — строка без узла, не снимается.
7. **Владение и порядок выпуска.** `dmg-core` 0.14.0: тип, `Violation.node`, `ProviderRuleChecker`, `DeviationRegistry`, `DebtChecker`, документы, D-новое. `dmg-ui` 0.20.0: `debt` и узел у UI-37, документы, D-UI-новое; `peerDependencies` `dmg-core ^0.14.0`. Порядок: `dmg-core` (check, e2e, коммит, версия, тег, push — с подтверждения Нурболата) → `dmg-ui` (devDependency на тег, `bun install`, check, smoke — тянет `dmg-core` по тегу, поэтому тег запушен до smoke; коммит, тег, push) → u7-school. Незапушенные docs-коммиты (`dmg-core`: две записи `discussion.md` из трека `mentoring-dmg-ui`; `dmg-ui`: DISC-UI-11, 15, 31…35) уйдут с push `main` — назвать в запросе подтверждения.
8. **Учебный образец — делать минимально:** `SCR-01` («экран без UC», `src/testing/example/screen/screen-rule.ts`) получает `debt` и узел — пример для `graph-extension.md` и сквозной тест на `ArchChecker.of` с реестром; проверить `docs/reference/example.md`, `covers:`.
9. **«Здравый смысл» — норма документации** (поручение Нурболата): допустимо, когда модуль по природе общий и второй пользователь известен; «Триггер» записи — второй пользователь; недопустимо как способ не решать, куда положить сторис; запись закрывается сама — ARC-12 «не нашло нарушения». Пример — анкета (Лайкерт, потребители `sendLikertInvite`). Где: `rules.md` (UI-37), `frontend-layers.md`, `story-screen-notification-project.md`, D-UI-новое.
10. **TST-08.** Тесты `dmg-core/src/arch/*` и UI-37 `dmg-ui` (R37-1…) остаются: поведение нарушений не меняется; удалений нет.

## Шаги

Конвейер `dmg-core/docs/process.md` § 4; модель — Opus (правка платформы), ревью — Opus `high`; TDD пакета.

1. **`dmg-test-designer` (red), `dmg-core`:**
   - `provider-rule-checker.test.ts`: `GraphFinding` → `Violation.node`, строка — без узла; правило с `debt` в `nodeDebtIds`, без — нет; ID с `debt` не пересекается с ID доступа (ARC-13); граф не собран — узлов нет.
   - `deviation-registry.test.ts`: узел с нарушением и записью снимается; запись без нарушения → ARC-12 «не нашло»; ID без `debt` → ARC-12, нарушение остаётся; ID слоя в записи с «Узлом» и ID правила в записи с «Местом» → ARC-12; узел не найден при своём корне → ARC-12; чужой корень — молчит; glob `<корень>/*` снимает несколько; «Правило» без ID; ARC-12 после нарушений.
   - `debt-checker.test.ts`: запись с «Узлом» без «Места» и «Признака» проходит; «Узел» без «Правила» → ARC-12; «Узел» с «Местом» → ARC-12; без «Узла» — прежнее; «Погашает/Триггер» обязательны.
   - сквозной: `ArchChecker.of` на учебном поставщике с реестром.
2. **Автор (Opus), `dmg-core`:** код по решениям 3–5 и 8; типы в `*.types.ts` (CODE-01), классы по зоне ответственности, JSDoc до 6 строк (CODE-04); `bun run check` (с `docs:covers`, `docs:jsdoc`) и `bun run e2e`; коммит в репо пакета.
3. **`dmg-test-designer` (red), `dmg-ui`:** UI-37 с одним источником и записью «Узел» + «Правило: UI-37» — снимается (сквозной тест на сцене; как реестр попадает в сцену — тест UI-32 в `ui-layers.test.ts`); второй источник → ARC-12 «не нашло»; ветка «не ведёт ни один» остаётся нарушением; состав: из `UiRules` `debt` объявляет только UI-37.
4. **Автор (Opus), `dmg-ui`:** `AuxiliaryModuleRule` — `debt = true`, узел в ветке единственного источника; devDependency/peer/версия; `bun install`; `bun run check`, `bun run smoke`; коммит.
5. **Ревью** (Opus `high`, `dmg-reviewer`): эталон — D-111 и D-UI-120, формат записи — D-UI-119.
6. **`documentarian`** (оба репо) — по таблице «Документы»; `verified:` по `docs/writing-docs.md` после зелёной сверки.
7. **Оркестратор:** выпуск (версии, теги, push — вопрос Нурболату без таймаута); подъём в u7-school (теги, `bun install`, `dmg:sync`, `agents:sync`, `AGENTS.md:104`, `conductor/debt/README.md`); `bun run check`; в коммите — теги и SHA пакетов.

## Было → станет

| Что | Было | Станет |
|---|---|---|
| `GraphRule` (`dmg-core/graph`) | `{ id; check(graph): readonly string[] }` | `{ id; debt?: boolean; check(graph): readonly (string \| GraphFinding)[] }`; `GraphFinding = { message; node }` |
| `Violation` | `rule`, `message`, `file?` | `+ node?`; `Violation.atNode(rule, message, node)` |
| `ProviderRuleChecker` | строка → `Violation` (`:47`); `debtIds` — доступы слоёв (`:24-30`) | узел из `GraphFinding` → `Violation.node`; `+ nodeDebtIds`; `+` узлы приложения |
| `DeviationRegistry` | `match` — «Место» и `Violation.file` (`:73-106`) | + ветка «Узел»: `Violation.node`, принадлежность по корням, ARC-12 |
| `DebtChecker.checkCodeEntry` (`:115`) | «Место» и «Признак» обязательны всем | запись с «Узлом»: «Узел», «Правило», «Погашает/Триггер»; «Место», «Признак», «Корень» — ARC-12 |
| `ArchChecker.check()` (`:103-112`) | `registry.apply(found, debtIds)` | + узлы приложения и `nodeDebtIds` |
| UI-37 (`auxiliary-module.rule.ts`) | `string[]`, отступления нет | `debt = true`; «ведёт только X» — `{ message, node }`; «не ведёт ни один» — строка |
| Реестр `C-DEBT` проекта | «Место», «Признак», «Корень», «Правило» (слои) | + «Узел» для правила графа; `conductor/debt/README.md` § 2 |
| Решения | D-111, D-UI-120 | D-новое `dmg-core`, D-UI-новое `dmg-ui` |

## Сохраняемое поведение

- Строки отчёта нарушений графа: `UI-37: модуль <id>: …` — прежние.
- Нарушения слоёв и ARC-12 по «Месту» (D-111): ветка, тексты, порядок.
- Правила `dmg-ui`, кроме UI-37, возвращают `string[]`; UI-35, UI-36 и другие не снимаются.
- Тесты состава и текстов (grep по `*.test.ts` обоих репо перед правкой): `dmg-core/src/arch/violation.test.ts`, `layer-checker.test.ts` (необязательное `node` не ломает `toEqual` — проверить), `arch-report.test.ts`, `project-scaffold.test.ts`, `src/testing/example/screen.test.ts`, `provider-rule-checker.test.ts`; `dmg-ui` — `ui-rules.test.ts`, `ui-layers.test.ts`.

## Внешние зависимости

- Новых `dependsOn` и npm-пакетов нет; живой потребитель — u7-school.
- `dmg-ui` → `dmg-core` через `peerDependencies`: выпуск строго `dmg-core` → `dmg-ui`.
- Изменение аддитивное; «Что сломано» — нет.

## Открытые вопросы

Стратегических нет: Р-12 решён (A), механизм — расширение D-111, обратная совместимость.

- Push `dmg-core`, `dmg-ui` и тегов — `herald ask` без таймаута; вместе уйдут docs(discussion)-коммиты.
- Принято сознательно: переименование модуля — запись с прежним id даст «узел не найден», нарушение по новому имени видно.
- Ветка трека параллельна `main`: если `main` поднимет теги, `package.json` конфликтуют механически — повторная замена `#vX.Y.Z`.

## Правила (ID)

- `dmg-core`: ARC-12, ARC-13, CODE-01, CODE-02, CODE-04, TST-06, TST-08, TST-09, DOC-06, DOC-07.
- `dmg-ui`: UI-37 (расширяется), UI-35, UI-36 (без отступления), UI-32 и D-UI-120 (образец «Правила»), GR-UI-01.

## Документы

`dmg-core` (`bun run docs:impact` на путях среза называет четыре документа):

| Документ | Что обновить |
|---|---|
| `docs/decisions.md` | D-новое (черновик ниже), рядом с D-111; у D-111 — «*Уточнено D-новое:* отступление и от правил графа — поле «Узел»» |
| `docs/reference/rules.md` | ARC-12: поле «Узел», «Правило» — ID доступа или правила графа с `debt`; ARC-13: `GraphRule.debt` |
| `docs/guides/graph-extension.md` | шаг 4: `GraphFinding`, `debt`, пример записи с «Узлом» (:57-68); чеклист (:86); ловушка (:102) |
| `docs/guides/project.md:75` | отступление от правила графа — запись с «Узлом» |
| `docs/reference/layers.md:35` | отступление бывает и от правила графа (D-новое) |
| `docs/concepts/layers.md` | «Сценарии роста» (:87): отступление по узлу → GR-01 → D-111, D-новое |
| `docs/concepts/manifests.md`, `docs/reference/graph.md` | сверить описание порта `GraphRule`; не затронуто — назвать причину |
| `docs/reference/example.md` | SCR-01 с `debt` |
| `llms.txt`, `debt.md` | не затронуто |

`dmg-ui` (`docs:impact` нет, DISC-UI-27; список — по `docs/writing-docs.md`):

| Документ | Что обновить |
|---|---|
| `docs/decisions.md` | D-UI-новое; «*Уточнено D-UI-новое:*» у D-UI-119 и D-UI-120 («только UI-32» → «UI-32 и UI-37») |
| `docs/reference/rules.md` | UI-37: снимается записью «Узел» + «Правило: UI-37»; «не ведёт ни один» — не снимается; :167 — когда допустимо |
| `docs/concepts/frontend-layers.md` | :56, :94 — отступление при здравом смысле, закрывается вторым пользователем |
| `docs/guides/story-screen-notification-project.md:21` | третий выход для вспомогательного модуля — запись отступления |
| `discussion.md` DISC-UI-28 | «Сейчас»: UI-37 принимает запись долга по узлу (D-UI-новое) |
| `llms.txt`, `debt.md` | не затронуто |

### Черновик D-новое (`dmg-core/docs/decisions.md`)

**### D-новое. Отступление от правила графа — записью долга по узлу графа (`GraphRule.debt`, `GraphFinding`, поле «Узел»).**

Версия `0.14.0`. Уточняет D-111, D-97.
- **Правило графа разрешает отступление явно:** `GraphRule.debt: true`; ID правила единственный в приложении (ARC-13) — отступление свойство ID: разрешено везде или нигде. Нарушение с узлом — `GraphFinding { message, node }`; строка без узла — обычное нарушение. `check` по-прежнему допускает `readonly string[]`.
- **Место нарушения графа — узел.** `Violation.node` — id узла; файла нет. Запись реестра долга кода (D-84): «Правило» (ID правила с `debt`) и «Узел» (glob'ы id узлов); «Место», «Признак», «Корень» не допускаются — одна запись, один вид отступления. Нарушение с этим ID и узлом из «Узла» снимается.
- **ARC-12:** ID без разрешения (правило без `debt`, ID слоя или доступа) — нарушение остаётся; «Правило» без ID; узел есть, нарушения нет — «сними узел или закрой запись»; корень свой, узла нет — «узел не найден». Glob с корнем не из графа приложения — узел другого приложения: не сверяется (как D-111).
- *Сценарии:* GR-01 — граница модулей поставщика держится машиной и при отступлении: исключение видно в реестре с узлом и причиной и уходит с записью, когда нарушение исчезает.
- *Цена:* поставщик возвращает `GraphFinding` и объявляет `debt`; проект пишет поле «Узел»; `ProviderRuleChecker` отдаёт узлы приложения проверке записей.
- *Отвергнуто:* «Место» с двумя смыслами — `DebtChecker` требует файлы и Признак. Файл-источник узла — граф его не знает. Ребро как место — id зависит от имён сторис. Отступление по любому правилу графа — разрешает поставщик, не проект. Список исключений в `arch:check` проекта — второй список рядом с реестром. Всегда `GraphFinding[]` — ломает порт без выгоды.

*Что сломано.* Нет: новые необязательные `GraphRule.debt`, `Violation.node`, форма `GraphFinding`, поле «Узел».

*Почему:* правило графа поставщика (UI-37 `dmg-ui`) вправе допускать отступление — модуль, вынесенный раньше второго пользователя, — но у нарушения графа нет файла, и D-111 его не снимал. Нурболат, 2026-12-07.

### Черновик D-UI-новое (`dmg-ui/docs/decisions.md`)

**### D-UI-новое. UI-37 допускает отступление записью долга по узлу модуля.**

Версия `0.20.0`. Опирается на D-новое `dmg-core`; уточняет D-UI-119, D-UI-120.
- UI-37 (`AuxiliaryModuleRule`) объявляет `debt` и возвращает узел модуля в нарушении «в него ведёт только <источник>». Запись реестра долга проекта: «Узел» (`<набор>/<модуль>`), «Правило» `UI-37`, «Триггер» — второй пользователь. «В него не ведёт ни один модуль» не снимается.
- Когда допустимо: модуль по природе общий, второй пользователь известен (анкета, потребитель Лайкерта); недопустимо — чтобы не решать, куда положить сторис. Появился второй пользователь — `arch:check` скажет «не нашло нарушения», запись закрывается.
- Прочие правила фронта отступлений не принимают (D-UI-120 — для UI-32).
- *Сценарии:* GR-UI-01 — модуль, ещё не общий, виден в реестре; уходит с записью при втором пользователе.
- *Цена:* проект передаёт реестр в `ArchApp.debt` (D-111) и ведёт запись с «Узлом».
- *Отвергнуто:* перенос экранов в модуль единственного пользователя и обратно — потеря истории и двойной перенос. Фильтр UI-37 в `arch:check` проекта — второй список рядом с реестром. Отступление от UI-35, UI-36 — они держат границу описания.

*Что сломано.* Нет.

*Почему:* трек `questionnaire-redesign` u7-school (модуль `questionnaire` до второго пользователя). Нурболат, 2026-12-07.

## u7-school после выпуска

- Подъём тегов и конфигов — шаг 7.
- **Запись долга — в Ф4, вместе со связью `courses` → `questionnaire`** (уточнено брифом Ф3, расхождение 1: без `leads` сторис анкеты корневая, UI-37 не срабатывает; было — «в Ф3, вместе с модулем») (`conductor/debt/code.md`, C-DEBT-новый; «Последний выданный ID» — в том же коммите). Шаблон:

  ```
  ### C-DEBT-новый: модуль UI `questionnaire` — единственный пользователь (UI-37)
  - **Узел:** `openSchoolUi/questionnaire` — вход только из `courses` (экраны анкеты отделены заранее)
  - **Правило:** `UI-37`
  - **Причина:** анкета — общий модуль по природе (Лайкерт, второй вход — потребители `sendLikertInvite` в других треках); перенос экранов в `courses` и обратно дважды ломает историю и файлы. Р-12, решение Нурболата; D-новое / D-UI-новое
  - **Триггер:** второй UI-модуль получает `leads` в `questionnaire`; `arch:check` сообщит «отступление UI-37 не нашло нарушения»
  ```

- Id узла — по тексту нарушения и `bun run graph`.
- Проверка: `ARCH_APPS = [DomainArch]` с `debt: { root, code: DEBT_MD, idPrefix: 'C-DEBT' }` уже подключён (`scripts/domain-arch.ts`); реестр читают `DeviationRegistry` и `DebtChecker` (`scripts/arch-check.ts`). Критерии Ф3: UI-37 исчезает; без записи возвращается; второй источник — ARC-12.
- `conductor/debt/README.md` § 2: поле «Узел» (формат, пример, несовместно с «Местом»/«Признаком»); «Правило — только у отступления от слоя» → «от слоя (Место) или от правила графа (Узел)».

## Критерии приёмки

1. `dmg-core`: `bun run check` и `bun run e2e` зелёные; red шага 1 написаны до кода и падали по существу; тесты нарушений слоёв (D-111) не изменены.
2. Нарушение графа с `debt`-правилом снимается записью «Узел» + «Правило»; лишняя запись — ARC-12 «не нашло»; ID без разрешения — нарушение остаётся и ARC-12; узел без записи — нарушение остаётся.
3. `dmg-ui`: `bun run check` и `bun run smoke` на `dmg-core` v0.14.0; UI-37 снимается записью, «не ведёт ни один» — нет; `debt` объявляет только UI-37.
4. `DebtChecker` пропускает запись только с «Узлом» без «Места» и «Признака»; «Узел» с «Местом» — ARC-12.
5. D-новое и D-UI-новое записаны; у D-111, D-UI-119, D-UI-120 — «Уточнено»; документы обновлены или названа причина «не затронуто»; `docs:check`, `docs:covers`, `docs:jsdoc` зелёные.
6. Выпуск: `dmg-core` 0.14.0, `dmg-ui` 0.20.0, теги `v0.14.0`, `v0.20.0`, push — с подтверждения Нурболата.
7. u7-school на `#v0.14.0` и `#v0.20.0` во всех `package.json`; `bun install`, `dmg:sync`, `agents:sync`; `bun run check` (с `arch:check`) зелёный; граф без нарушений; в коммите — теги и SHA пакетов; записи под UI-37 нет (Ф3); изменений в `data/`, `platform/`, `backend/`, `frontend/` нет.
8. В отчётах авторов — число тестов до и после по обоим пакетам и причины роста; «Дубль вне границ» — строкой.

## Отчёты

<!-- отчёты авторов и ревьюера — ниже по ходу фазы -->

### Red `dmg-core` — `dmg-test-designer` (Opus, 2026-12-07)

145 тыс. токенов, 39 вызовов, 6 мин. Статус — готово, эскалаций и дублей нет. Проверено оркестратором: `bun test` — 2851 pass, 24 fail (все новые; до — 2850/0). Тесты прогнаны автором red на черновой реализации в копии (2875/0) — собраны верно.

- Закреплённые сигнатуры (бриф отдавал автору): `ProviderRuleChecker.nodeDebtIds: ReadonlySet<string>`, `nodes(): { roots; ids }`; `AppNodes`, `NodeDebt = AppNodes & { debtIds }` в `deviation-registry.types.ts`; `DeviationRegistry.apply(violations, debtIds, nodes?)`; `Violation.atNode`.
- Тексты ARC-12: «правило X по Узлу/Месту отступления не допускает — нарушение остаётся»; «узел `g` не найден — сними узел или закрой запись»; «отступление X не нашло нарушения (`g`) — сними узел или закрой запись»; `DebtChecker` — «поле <Место|Признак|Корень> несовместно с полем Узел».
- Файлы: `src/arch/{arch.fixture (FindingRule),provider-rule-checker.test,deviation-registry.test,debt-checker.test,violation.test}.ts`, `src/testing/example/screen.test.ts` (сквозной SCR-01 с реестром во временном каталоге).
- Сомнение (принято «оставить»): без правил графа `nodes()` пуст — запись с «Узлом» молчит как чужая; UI-37 — правило, граф строится.

### Код `dmg-core` — автор (Opus, 2026-12-07)

121 тыс. токенов, 32 вызова, 5 мин. Статус — готово, эскалаций нет; утверждения red не менялись. Проверено оркестратором: `bun test` — 2875 pass (было 2850, +25), `tsc` чист. `check` пакета красный только на DOC-07 (D-новое в JSDoc без записи в `decisions.md`) — закрывает шаг документов; `e2e` с временной заглушкой D-новое — ok.

- `GraphFinding`, `GraphRule.debt`, `Violation.atNode`/`node`, `ProviderRuleChecker.nodeDebtIds`/`nodes()`, `DeviationRegistry.apply(…, nodes = NO_NODES)` с веткой `matchNodes`, `DebtChecker.checkNodeEntry`, `ArchChecker.check()` передаёт узлы; SCR-01 — `debt` и узел экрана.
- Сомнения (переданы в документы как ограничения): «узел не найден» выдаётся и при ID без разрешения (две строки); без правил поставщиков граф не строится — записи с «Узлом» молчат; `checkTempMarkers` берёт «Место» у всех записей (у записи с «Узлом» «Место» уже ARC-12); текст ARC-12 по «Месту» получил уточнение «по Месту» только для ID правила графа.
- Документы `dmg-core` — отдельным автором (Sonnet) по таблице брифа.

### Документы `dmg-core` — автор (Sonnet) и `documentarian` (Sonnet), 2026-12-07

Автор: 91 тыс. токенов, 21 вызов, 2 мин; D-новое между D-111 и D-112, «Уточнено D-новое» у D-111, ARC-12/ARC-13, `graph-extension.md` (пример записи `DEBT-2` на `example-ui/about`), `project.md`, `reference/layers.md`, `concepts/layers.md`, `reference/example.md`; ограничения — абзацем в D-новое. Проверено оркестратором: `bun run check` пакета зелёный (2875 pass, 64 документа).

`documentarian`: эскалаций нет, 7 мелких расхождений — `concepts/layers.md:56` и `reference/manifests.md:58` (не упомянуты правила графа), `graph-extension.md:108` («две строки ARC-12» — только если узла нет), D-97 без «Уточнено D-новое», «Что сломано» — `check` шире для читающего напрямую, версия `0.14.0` — сверить при выпуске, `concepts/layers.md:88` (имя поля — норма reference, по желанию). `verified:` — после коммита кода по `docs:covers`. Правки — в круг вместе с замечаниями ревью.

### Ревью `dmg-core` — `dmg-reviewer` (Opus `high`, 2026-12-07)

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| — | `src/graph/graph-rule.types.ts:18` | `check` → `readonly (string \| GraphFinding)[]` ломает читающих через порт (тесты chat-ui `entry-point.rule.test.ts:233,235`, `community-capabilities.rule.test.ts:246,269`; web-ui `page-graph-provider.url-rules.test.ts`) — TS2322; D-новое «Что сломано: Нет» | blocker | оркестратор, вариант A: форма порта остаётся (читающих в u7-school нет, 0.x), тесты `dmg-ui` — в его шаге, «Что сломано» D-новое переписано |
| — | `docs/decisions.md:152` | «Что сломано» неверно | major | правка |
| — | `docs/guides/graph-extension.md:108` | ловушка расходится с кодом | major | правка (и ограничение (1) D-новое) |
| TST-08 | `src/testing/example/screen.test.ts:890` | второй сквозной — повтор `deviation-registry.test.ts` | major | удалён |
| TST-09 | `src/arch/violation.test.ts:740` | `atNode` — тавтология | minor | удалён |
| — | `docs/decisions.md` D-97 | нет «Уточнено D-новое» | minor | правка |
| ARC-12 | `provider-rule-checker.ts:67` | ветка «правил нет — графа нет» без теста | minor | тест добавлен |
| — | `deviation-registry.ts:133-135` | glob «Узла» с опечаткой в корне или шаблоном молчит всегда | question | оставить; ограничение (2) в D-новое и ARC-12 |
| — | `reference/graph.md`, `concepts/manifests.md` | причина «не затронуто» | question | названа; `verified: 7875b6f` (+ `reference/testing.md`) |

Сомнение ревьюера (`nodes()` корректен только после `check()`) — не дефект, оставлено.

Итог `dmg-core`: `7875b6f` (код, тесты, документы), `fe3d797` (`verified`); `bun run check` — 2874 pass (было 2850, +24), `docs:covers` чист; `bun run e2e` — ok. Не запушено.

### Red `dmg-ui` — `dmg-test-designer` (Opus, 2026-12-07)

84 тыс. токенов, 27 вызовов, 3 мин. Статус — готово, эскалаций и дублей нет. Проверено оркестратором: `bun test` — 7795 pass, 4 fail (все новые; до — 7795/0), `tsc` чист. Red прогнан автором на черновой реализации (8/8), исходник возвращён.

- chat-ui (`entry-point.rule.test.ts`, `community-capabilities.rule.test.ts`): переменная — тип порта `readonly (string | GraphFinding)[]`, утверждения прежние; web-ui `page-graph-provider.url-rules.test.ts` — правка не нужна (конкретные классы правил, `string[]`).
- UI-37: `ui-rules.test.ts` — `debt` только у UI-37; `auxiliary-module.rule.test.ts` R37-4 (запись «Узел `miniUi/people`» + «Правило `UI-37`» снимает), R37-5 (второй источник — ARC-12 «не нашло»), R37-6 («не ведёт ни один» не снимается). R37-1…3 — прежние утверждения, сцены вынесены в функции.
- Реестр в сцену — `{ ...scene.arch(), debt: { root: app.project, code, idPrefix } }` во временном каталоге; `ui-arch.ts` не тронут. Механика реестра не повторяется (TST-08, покрыта в `dmg-core`).

### Код и документы `dmg-ui` — автор (Opus, 2026-12-07)

101 тыс. токенов, 40 вызовов, 3,5 мин. Статус — готово, эскалаций и дублей нет; утверждения red не менялись. Проверено оркестратором: `bun run check` пакета зелёный — 7799 pass (было 7795 + 4 red), `docs:check` 46 документов.

- `AuxiliaryModuleRule`: `debt = true`, «ведёт только X» — `{ message, node: node.id }`, «не ведёт ни один» — строка; JSDoc — D-UI-152.
- D-UI-152 после D-UI-120; «Уточнено D-UI-152» у D-UI-119, D-UI-120. Документы: `rules.md` (назначение, UI-37, «Что правило не покрывает» — норма здравого смысла), `frontend-layers.md` (:56, сценарий GR-UI-01), `story-screen-notification-project.md:21`, `discussion.md` DISC-UI-28. Не затронуто: `llms.txt` (нет UI-37 и версий), `debt.md` (DEBT-UI-37 — посторонняя запись).
- Версия 0.20.0: `package.json` и константы `UI_VERSION`, `CHAT_VERSION`, `TELEGRAM_VERSION`, `PAGE_VERSION` (по образцу `e47def9`). Вне брифа — `README.md` (команда установки, «Версия», «Что сломано»).
- `smoke` — на временной копии с тегом `v0.20.0` (ok, 13 входов); повторить на настоящем теге после push.

### Ревью `dmg-ui` — `dmg-reviewer` (Opus `high`) и `documentarian` (Sonnet), 2026-12-07

Блокеров и major нет.

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| — | `docs/decisions.md` D-UI-152 «Что сломано», `README.md:98` | не назван публичный `UiGraphProvider.rules()`: у UI-37 отдаёт `GraphFinding` — читающий `check` как `string[]` получит TS2322 (в u7-school таких нет) | minor | фраза со ссылкой на D-120 |
| CODE-04 | `auxiliary-module.rule.ts:10-11` | ID решения не в первом предложении JSDoc | minor | правка |
| TST-08/09 | `auxiliary-module.rule.test.ts` R37-5 | одиночно не падает ни от одной ошибки UI-37 — механика реестра в `dmg-core` | question | оставить: сквозной тест сигнала-триггера D-UI-152, требование шага 3 брифа |
| — | `docs/reference/rules.md:3` | вводная обобщает «нарушение с узлом» | minor | «снимаемое нарушение» |
| — | `docs/concepts/frontend-layers.md:47`, `:95` (`documentarian`) | абзац о вспомогательном модуле без отступления; норма — ссылкой на `rules.md` | minor | правка |

`documentarian`: прочее сходится; `verified:`/`covers:` в `dmg-ui` нет (DISC-UI-27). README и константы версий — в границах по образцу прошлых выпусков.

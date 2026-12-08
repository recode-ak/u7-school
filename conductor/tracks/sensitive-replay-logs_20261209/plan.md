# План: открытые данные — чувствительное и секретное, метка служебного поля

**Трек:** `sensitive-replay-logs_20261209` · [spec](./spec.md)
**Где:**
- Ф1–Ф3 — в `~/dev/tools/dmg/dmg-core` и `~/dev/tools/dmg/dmg-ui`, ветка `sensitive-replay-logs` в каждом; правка пакетов — по `process/platform-edit.md`.
- Ф4–Ф5 — u7-school, ветка `sensitive-replay-logs`, рабочая копия `../u7-school-sensitive` (`conductor/workflow.md` «Трек в отдельной ветке»), **только после слияния `multi-enrollment` в `main`**.
- Параллельно идёт трек п. 20а `multi-enrollment_20261208` (только u7-school, ветка `multi-enrollment`). До Ф4 в u7-school меняются только файлы этого трека в `conductor/`; основная копия и `main` для кода не трогаются.
- Push веток и тегов, слияние в `main` — с подтверждения Нурболата (без таймаута). `data/` не трогать.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1 `dmg-core`: повторы, лог, тексты валидации, `FieldDiff` | Стандарт — граница доверия, контракт `REQUEST_CONFLICT` | Sonnet, high | Sonnet, high | автор пакета Opus | Opus + `dmg-security-auditor` Sonnet |
| 2 `dmg-core`: `F.service`, принцип, релиз | Стандарт — API пакета, показ в графе и `docs/state` | Sonnet, high | Sonnet | автор пакета Opus; документы — `documentarian` Sonnet | Opus |
| 3 `dmg-ui`: новая причина, тексты, релиз | Стандарт — исход отказа в двух каналах | Sonnet | Sonnet | `dmg-ui-author` Sonnet; подъём версий, документы — flash | Opus |
| 4 u7-school: версии, метки, `F.service` | По образцу — механика, много мест | orchestrator (Sonnet при нужде) | Sonnet | Sonnet; комментарии и перестройка тестов — flash | Sonnet |
| 5 u7-school: чувствительный вопрос анкеты | Стандарт — новое доменное поведение | Sonnet, high | Sonnet | `dmg-domain-author` Opus | Opus + `dmg-security-auditor` Sonnet |

## Фаза 1: `dmg-core` — повторы, лог повтора, тексты валидации, `FieldDiff` [checkpoint: c00afef]

- [x] Task: Ветка `sensitive-replay-logs` в `dmg-core`; базовая линия — `bun run check` и `bun run e2e`, числа — в `summary.md` — dmg-core `43a23c5`
- [x] Task: Бриф — `dmg-tech-lead` (`slices/core-masks.md`)
    - [x] имя новой причины `REQUEST_CONFLICT` (рабочее `executed`), описание в `core-errors.ts`
    - [x] маркер «исполнено» через `complete` без смены порта `ReplayStore`: не совпадает с настоящим ответом, читается `InProcReplayStore` и `FileReplayStore` u7-school (`answer: v.unknown()`)
    - [x] признак «в выходе есть `F.secret`» — `SchemaMark('secret')`, кэш на процесс
    - [x] поля лога повтора (`requestId`, `reason`) — в `meta` логгера
    - [x] формат нейтрального текста по `issue.type`/`issue.expected`, экспорт для `dmg-ui`; схема и признак по пути в `issues()` (вход и выход), пустой путь
    - [x] `FieldDiff`: поэлементная маска массива с `variant` (через `SensitiveMask`)
    - [x] судьба тестов (`module-from-def.test.ts` — тексты лога повтора, `core-errors.test.ts`, `replay-store.test.ts`, `error-text.test.ts`, `record-mask.test.ts`, `field-diff.test.ts`); документы с `covers:` (`bun run docs:impact`)
- [x] Task: Red — `dmg-test-designer`: ответ с `F.secret` не хранится, повтор → `REQUEST_CONFLICT` с новой причиной, UC второй раз не исполняется; ответ с `F.sensitive` повторяется как раньше; `requestId` с `\n` не создаёт лишней строки лога; сбой записи итога — `error` (ERR-07); значение невалидного поля `F.secret` и `F.sensitive` не в payload `INPUT_VALIDATION`/`OUTPUT_VALIDATION`, логе, `ErrorText`, у поля без метки текст прежний, вложенные объект и массив, пустой путь; `FieldDiff` скрывает только помеченный элемент массива. Запустить и убедиться, что падают
- [x] Task: Green — автор пакета (Opus): `command-replay.ts`, `core-errors.ts`, `replay-store.ts` (док порта), `use-case-from-def.ts`, класс формата текста, `field-diff.ts`. `bun run check`, `bun run e2e` — dmg-core `dabd26d`
- [x] Task: Ревью — `dmg-reviewer`; `dmg-security-auditor`: что хранится в повторе, что уходит в лог и ошибки; правки — dmg-core `dabd26d`
- [x] Task: Conductor - User Manual Verification 'dmg-core: повторы, лог, тексты валидации' (Protocol in workflow.md)

**Приёмка Ф1:**
- тесты критериев 2, 3 (часть `dmg-core`), 4 и `dmg-core`-части 8 были красными до реализации и зелёные после;
- в `command-replay.ts` идентификатор запроса не вставляется в текст сообщений; `grep -n "message: issue.message" src/app/use-case/use-case-from-def.ts` пуст;
- у каждого переписанного или удалённого теста — строка «что защищал → где покрыто» в `summary.md`;
- `bun run check`, `bun run e2e` зелёные.

## Фаза 2: `dmg-core` — `F.service`, принцип открытых данных, релиз [checkpoint: 01da05f]

- [x] Task: Бриф — `dmg-tech-lead` (`slices/service.md`)
    - [x] API: `F.service(schema)`, ключ метки, `MarkKey`, отдельный `SchemaMark('service')`; метка не маскирует
    - [x] показ всех трёх меток (`service`, `sensitive`, `secret`): подраздел служебных полей и признак чувствительного/секретного в таблице свойств состояния (`src/graph/docs`: `schema-text.ts`, `props-text.ts`, `state-docs.ts`), признак поля в графе; `view()` не меняется
    - [x] номера решений по `process/numbering.md` (принцип открытых данных — уточняет D-86, D-116, D-117; `F.service`)
    - [x] из Ф1: DEBT-3 уже удалён (решение о нейтральных текстах — в `D-NN`); новый долг — `SensitiveMask.apply` и обход `FieldDiff` не видят метку в хвостовой схеме `pipe` (только `contains` исправлен, аудит Ф1); навигация — самопроверка `debt.md` (`src/arch/debt-checker.test.ts`) не видна в оглавлении
    - [x] документы: гайд полей (два уровня), `state.md` (критерий и правило служебного поля), `reference/oplog.md` (строка про повторы), описания причин `REQUEST_CONFLICT` (`transport`, `errors-result`, `uc-path`), `llms.txt`; DEBT-8 и DEBT-3 — удалить с пересмотром критерия; D-DEBT-11 u7-school — упоминание
- [x] Task: Red — `dmg-test-designer`: `F.service` не меняет разбор и тип; `SensitiveMask` и маска лога поле не трогают; служебное, чувствительное и секретное поля видны в `docs/state` (снимок) и в графе. Запустить и убедиться, что падают
- [x] Task: Green — автор пакета (Opus): `fields.ts`, `schema-nodes.ts`, `src/graph/docs/*`, экспорт в `src/index.ts`. `bun run check` — dmg-core `d4a1ebe`
- [x] Task: Документы — `documentarian`: решения, гайды, `debt.md`, `llms.txt`; `bun run docs:covers --strict`, `dmg-core docs --check` — dmg-core `d4a1ebe`, `fc8ff95` (автор — Sonnet, аудит — `documentarian`)
- [x] Task: Ревью — `dmg-reviewer`; правки — dmg-core `d4a1ebe`
- [x] Task: Релиз `dmg-core` `0.18.0` по `RELEASING.md`: тег локально; push ветки, `main` и тега — `herald ask` без таймаута — dmg-core `b2d6586`, `main` `c681372`, тег `v0.18.0` запушен (ответ Нурболата `q_zxkd2rxl5g`: A)
- [x] Task: Conductor - User Manual Verification 'dmg-core: F.service, принцип, релиз' (Protocol in workflow.md)

**Приёмка Ф2:**
- критерии 1 и 5 (часть пакета): решения записаны, раздел о двух уровнях — в гайде полей, ссылка — в `llms.txt`; правило служебного поля — в `state.md`;
- тест показа трёх меток в `docs/state` и графе зелёный, был красным;
- `grep -rn "DEBT-8\|DEBT-3\b" debt.md` пуст;
- `bun run check`, `bun run e2e`, `docs:covers --strict`, `docs --check` зелёные; тег `v0.18.0`.

## Фаза 3: `dmg-ui` — новая причина отказа, нейтральный текст, релиз [checkpoint: 568b770]

- [x] Task: Ветка `sensitive-replay-logs` в `dmg-ui`; `dmg-core` → `#v0.18.0`, peer `^0.18.0` (до push тега — временный `file:`, RELEASING п. 2); базовая линия `bun run check`, `bun run smoke` — dmg-ui `0e76622`
- [x] Task: Бриф — `dmg-tech-lead` (`slices/ui.md`): `Refusal.reason` и `RefusalText.reasonOf`; новая причина как `input` в `chat-ui` (`conversation-outcomes.ts`) и `web-ui` (`page-form-model.ts`); `SchemaCheck` — формат текста из `dmg-core` вместо `SECRET_ISSUE_TEXT`; `F.service` в `json-schema-view`, видимости полей и сводке формы — без реакции; документы (`channel-package.md`, решение `D-UI-`, DEBT-UI-2 удалить, DEBT-UI-31 — оставить только набор символов)
- [x] Task: Red — `dmg-test-designer`: беседа и страница при новой причине сбрасывают мастер и показывают вид; значение `F.secret` и `F.sensitive` не в замечании поля, у поля без метки текст схемы; `F.service` не влияет на форму. Запустить и убедиться, что падают — dmg-ui `41bb050` (25 red)
- [x] Task: Green — `dmg-ui-author`: `outcome.types.ts`, `refusal-text.ts`, два канала, `schema-check.ts`. `bun run check`, `bun run smoke` — dmg-ui `41bb050`
- [x] Task: Документы — `documentarian` (flash по образцу): решение, `channel-package.md`, `debt.md` — dmg-ui `77a1fc0` (автор — general-purpose Sonnet); правка `oplog.md` в `dmg-core` `main` — `e5d7ee1`, запушен (разрешение Нурболата в терминале)
- [x] Task: Ревью — `dmg-reviewer`; правки — dmg-ui `0501b0b`
- [x] Task: Релиз `dmg-ui` `0.25.0`: зависимость `#v0.18.0`, тег; push ветки, `main` и тега `v0.25.0` — **разрешён Нурболатом заранее** (терминал, 2026-12-09: «разрешаю пушить dmg-ui, потому что скоро пойду спать»), без `herald ask` — dmg-ui `f1ab751`, `main` `9b907a5`, тег `v0.25.0` запушен; smoke по тегу GitHub — ok
- [x] Task: Conductor - User Manual Verification 'dmg-ui: причина отказа, тексты, релиз' (Protocol in workflow.md)

**Приёмка Ф3:**
- тесты критериев 3 (замечание поля) и 6 зелёные, были красными;
- обработка новой причины есть в обоих каналах рядом с `input`;
- `grep -n "dmg-core" package.json` — `^0.18.0` и `#v0.18.0`, `file:` не осталось;
- `bun run check`, `bun run smoke` зелёные; тег `v0.25.0`.

## Ожидание слияния `multi-enrollment`

- [x] Task: Ф4 стартует, когда `git branch --merged main | grep multi-enrollment` в основной копии u7-school не пуст. Пока нет — `herald notify` «п. 23: пакеты готовы, жду слияния multi-enrollment», стоп. Ф1–Ф3 это не задерживает — слит `051e21f` (2026-12-09, сессия multi-enrollment; ветка удалена после слияния, `main` локально, без push)

## Фаза 4: u7-school — версии пакетов, метки, `F.service` [checkpoint: bc646ff]

- [x] Task: Рабочая копия — из основной копии `git worktree add ../u7-school-sensitive -b sensitive-replay-logs main`, в ней `bun install`; дальше вся работа трека в u7-school, включая отметки в `plan.md`, — только там. Базовая линия — `bun run check` и `CI=true bun test`, числа — в `summary.md` — 7085 pass / 0 fail
- [x] Task: Подъём версий по `process/platform-edit.md`: `dmg-core#v0.18.0`, `dmg-ui#v0.25.0` во всех `package.json`; `bun install`, `bun run dmg:sync`, `bun run agents:sync`, `bun run check` — `caf9150df` (`docs/state` пересобран: столбец «Метка»)
- [x] Task: Бриф — `dmg-tech-lead` (`slices/marks.md`): построчно по таблице ФР-6 — файл, метка, комментарий, тест; кандидаты `F.service` по критерию ФР-5 (`notices`, `remindersSent`, `warnedAt`, `continueInvitedAt`, `topic.announcedAt`, `topic.removeAt`, `topicRemovedAt`); судьба тестов `*.sensitive.test.ts`, `review.meaning.test.ts`, `u7-app.oplog.test.ts`
- [x] Task: Red — `dmg-test-designer`: снятые метки — `isSensitive` ложно, `enrollmentKey` — истинно; оплог: снятые значения открыты, `enrollmentKey` скрыт; `F.service` у выбранных полей. Запустить и убедиться, что падают — 44 red, `31387cf`
- [x] Task: Green — Sonnet: снять метки в `user`, `stream`, `peer-review`, `wish`, `questionnaire` (общая метка ответов — тоже), `platform/ui`; `F.service`; комментарии (flash). `bun run docs:gen`, `bun run check` — `31387cf` (`dmg-domain-author` Sonnet; документы проекта — оркестратор), 7100 pass
- [x] Task: Ревью — `dmg-reviewer`; правки — `31387cf` (error нет; 2 контрольных теста удалены, комментарии)
- [x] Task: Conductor - User Manual Verification 'u7-school: версии, метки, F.service' (Protocol in workflow.md)

**Приёмка Ф4:**
- `git grep -n "dmg-core.*#v0.17\|dmg-ui.*#v0.24"` пуст;
- `grep -rn "F\.sensitive" platform backend frontend runners --include=*.ts | grep -v "\.test\.ts"` — только `enrollmentKey`;
- `F.service` у `notices`, `remindersSent` и выбранных брифом полей; метки видны в `docs/state`;
- у каждого удалённого теста — строка «что защищал → где покрыто» в `summary.md`;
- `bun run docs:gen --check`, `docs:links`, `bun run check` зелёные.

## Фаза 5: u7-school — чувствительный вопрос анкеты (механизм) [checkpoint: a5d5671ee]

- [x] Task: Бриф — `dmg-tech-lead` (`slices/questionnaire.md`): `AnswerVo` как `variant('sensitive', …)` (метки — на полях ответа ветки `true`, ветка без флага — `optional(literal(false))`); флаг в схемах вопроса (обычный и likert) и копирование в `questionnaire.ar.ts` (ответ, переответ, уточнение); потребители `AnswerVo`; ограничение `picked` — в документ модуля
- [x] Task: Red — `dmg-test-designer`: ответ на вопрос с флагом скрыт в `changes` лога операций (вход открыт — `q_c8q6oo6gon`), без флага — открыт; запись без флага читается как открытая ветка; флаг копируется и не теряется при переответе и уточнении; ни один вопрос фикстур не помечен. Запустить и убедиться, что падают — 26 red, `d0a29dc`
- [x] Task: Green — `dmg-domain-author` (Opus): `question.ts`, `likert-question.ts`, `questionnaire.state.ts`, `questionnaire.ar.ts`, `questionnaire.types.ts`. `bun run check` — `d0a29dc`, 7137 pass (`questionnaire.types.ts` не понадобился)
- [x] Task: Данные — `dmg-data-keeper`: совместимость лежащих анкет и пулов вопросов (только чтение, `data/` не трогать); заключение — в `summary.md` — миграция не нужна, 88/88 записей копии прода
- [x] Task: Документы — `documentarian`: документ модуля анкеты (флаг, ограничение `picked`), решение `D-OS-` при необходимости; `bun run docs:gen`, `docs:links` — `7d3a24213`, `D-OS-16` (автор — general-purpose Sonnet)
- [x] Task: Ревью — `dmg-reviewer`; `dmg-security-auditor`: что логируется и что отражают каналы; правки — `981fe5c` (error нет; 20 тестов удалено; ограничения аудита — в `D-OS-16`)
- [x] Task: Conductor - User Manual Verification 'u7-school: чувствительный вопрос анкеты' (Protocol in workflow.md)

**Приёмка Ф5:**
- тест критерия 8 (u7-school) был красным, зелёный; `u7-app.oplog.test.ts` проверяет помеченный и непомеченный вопрос;
- заключение `dmg-data-keeper` — в `summary.md`;
- `bun run check` зелёный.

## Завершение трека

- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж по workflow — 7117 pass / 0 fail (база 7085)
- [x] Task: Хвосты приёмки → `summary-tails.md`; `roadmap/sensitive-replay-logs.md` удалить — `b7c2fc2c4`, `b8bb67169`, `862d69d5f`; `dmg-core` `e34ffca` (`main`, не запушен)
- [ ] Task: `summary.md` (с решениями без ответа из spec), `tracks.md` `[x]`, `queue.md` п. 23 — вычеркнуть; тропинки по workflow
- [ ] Task: Слияние ветки в `main` и выкатка — по решению Нурболата
- [ ] Task: Conductor - User Manual Verification 'Итог' (Protocol in workflow.md)

## Покрытие spec

| Приёмка spec | Фаза |
|---|---|
| 1 | Ф2 |
| 2, 4 | Ф1 (DEBT-8 удаляется в Ф2) |
| 3 | Ф1 (`dmg-core`), Ф3 (`dmg-ui`) |
| 5 | Ф2; разметка — Ф4 |
| 6 | Ф3 |
| 7 | Ф4 |
| 8 | Ф1 (`FieldDiff`), Ф5 |

## Риски

- **Контракт `REQUEST_CONFLICT`** расширяется значением: `dmg-ui` без подъёма `dmg-core` теряет причину. Порядок релизов `dmg-core` → `dmg-ui` → u7-school это закрывает; других потребителей в u7-school нет.
- **Маркер «исполнено»** в хранилище повторов не должен совпасть с настоящим ответом и должен читаться `FileReplayStore` — проверка в Ф1.
- **Снятые метки** откроют `telegramId`, имя, ник, отзывы и ответы анкет во внутренних логах (`data/oplog`) — принцип ФР-1, решено Нурболатом 2026-12-09; старые записи лога не перезаписываются.
- **Параллельный `multi-enrollment`** меняет `student.state`, `user.state`, `stream.state`: Ф4 стартует от свежего `main`, номера строк в брифе — после слияния.
- **Push** тегов — с подтверждения Нурболата; без него Ф3 идёт на `file:`, Ф4 стоит.
- **Данные** — миграции нет; сомнение у `dmg-data-keeper` — протокол опасной задачи. Записи `data/replay` живут сутки и с новым пакетом читаются как прежде.

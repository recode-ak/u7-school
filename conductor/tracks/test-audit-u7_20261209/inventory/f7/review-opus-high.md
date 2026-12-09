# Ревью Ф7 — `dmg-reviewer`, Opus high (2026-12-10)

Постановка — `prompt-review.md`; копия дерева на `b409934c8`. Итог: 1 blocker, 3 major, 9 minor; эскалаций нет. Текст — дословно из отчёта ревьюера (сокращены только разделы «Проверки» и «Не просмотрено»).

| ID | файл:строка | суть | severity | причина |
|---|---|---|---|---|
| §7.1, §7.13 (TST-08) | `scripts/legacy-ui-import-scanner.test.ts:38` (удалена строка «токен bridge через дефис», `./x-bridge-controller`) | Защита ушла, покрытия нет. Мутация `legacy-ui-import-scanner.ts:66` `.split('-').includes(BANNED_TOKEN)` → `.split('-')[0] === BANNED_TOKEN`: текущий набор 18 pass, на базовом тесте падает именно удалённая строка. Оставленные `bridge-world` и `bridge.codes` держат только токен в начале. Токен в середине имени — свой класс входа. | blocker | не применено: урок 1/10 брифа требует мутацию на каждое «где покрыто»; у Б-6 нет ловушки «позиция признака во входе — свой класс» |
| §7.12, §7.1 | `runners/assembly/src/u7-caller-resolver.school.test.ts` (удалён «uuid из списка менторов — isSchoolMentor() true…») | Удалённый тест держал проводку порта сборки: `U7App.callers` строится над ростером школы. Мутация `u7-app.ts:208` `new U7CallerResolver(dmg.api, new SchoolRoster([], []))`: `./runners/assembly` — 0 fail, базовый файл падает, в `./runners/u7-bot` 58 fail. Названный «роли школы — из переданного списка» проверяет ветку резолвера на заглушке, а не проводку в `U7App`. | major | не применено: бриф «порты сборки — юнит своего кода; повтор ветки в сборке — Б-4» не различает «ветку юнита» и «проводку порта в `U7App`» |
| §7.8, §7.1 | `runners/assembly/tests/u7-app.student.test.ts:166` (оставлен «completeStudent → … createStudentCampaign») вместо удалённого `u7-app.test.ts` «реакция исполняется (в логе операций); кампания по потоку создана» | Оставленный тест ребра проверяет только запись реакции в логе; удалённый проверял `peer-review/campaigns.json`. Мутация `u7-app.ts:137` `DATA_FILES['review-campaign']` → `DATA_FILES.review`: сборка 84 pass, базовый тест падает, в u7-bot ≥20 fail. | major | не применено: урок 1 — мутация не по проводке сборки (M15/M18 — снятие модуля и подписки, не порт репозитория) |
| §7.12 | `summary.md` § «Якоря» | Нет якорей на тесты `runners/u7-bot`, названные в «где покрыто» Ф7: M33 (7 E2E: «мастер «Новый поток» > номер потока…», «пересмотр выпускников», «тема потока в группе студентов»), M34 («E2E: школа > сквозной…»), M35 (BotWorld «экраны школы на Telegram > /start → «🏫 Школа»…»), M31 (BotWorld организаторов `TestU7App`). Единственные читатели констант школы после удаления Б-11; Ф8 аудитирует эти файлы. | major | не применено: шаблон «Новые якоря» без указания, что тесты следующей фазы, названные читателями, — тоже якоря |
| §7.1 | `summary.md` Ф7, `u7-app.student` «markAbandoned → reinstateStudent → completeStudent…» | Ребро `stream.student.reinstated → closeLeftCampaign` названными ER-тестами не держится: мутация `on: [StudentEvents.abandoned]` в `close-left-campaign.er.ts` — красный только `docs:gen --check`. Строка должна называть снимок. | minor | |
| §7.15 | `roadmap/debt/tests.md` (строка «Ф7») | `requestApproved → fulfillWish` записано дырой, а `reinstated → closeLeftCampaign` и `abandoned → createStudentCampaign` (тот же случай) — нет. Это не дыры, а объявление под снимком: формулировку выровнять. | minor | |
| §7.14 | `scripts/ui-app-test-scanner.test.ts:76` | Таблица «не проверяется» не расширена на новые корни: мутация `UI_TEST = /\.(ui-app\.test\|scode(\.test)?\|ncode(\.test)?)\.ts$/` (захватывает прод-файлы) выживает. | minor | |
| §7.14 | `scripts/ui-code-scanner.test.ts` | Граница «`frontend/app/src` — только запреты текста» не закреплена: мутация `CHANNEL_ZONE` + `frontend\/app\/src\/` выживает. | minor | |
| — | `roadmap/discussion.md:203` (DISC-OS-33, «Сейчас») | Устарело: «машинно — только `*.ui-app.test.ts`». | minor | |
| §7.1 | `summary.md` Ф7, `agents-sync.test.ts` «pi: инструменты как есть, модель pi» | Связь «среда → каталог → `renderEnv(env)`» — код `buildCopies` проекта; мутация `renderEnv('claude', …)` для всех сред: тесты зелёные, падает только шаг `agents:check` (после `agents:sync` ослепнет). | minor | |
| §7.13 | `summary.md` Ф7, `subagent-gate.test.ts` «пропуск — ответ и причина пропуска» | Частично: мутация «добавить ветку» в `withGate` (при «пропуск» вывод гейта не добавляется) выживает. Пропуск гейта — свой исход для субагента. | minor | |
| §7.12 | `summary.md` § «Якоря» | Не в якорях нижние тесты, названные в «где покрыто» Ф7: `complete-step.uc`, `enroll-student.uc`, `reinstate-student.uc`, `close-left-campaign.er`, `create-student-campaign.er`, `stream-group-recipients.dqs`, `student-fate.dqs`, `questionnaire.marks`, `peer-review.module`, `wish.module`, `u7-caller-resolver.test.ts` «роли школы — из переданного списка, оба входа». | minor | |
| — | `inventory/f7/decisions-assembly.md:28` | Строка M19 — 5 ячеек вместо 4. | minor | |

## Сборка поимённо (T-DEBT-15)

- **`u7-app.test.ts`:** после — три ребра → wish одним тестом, фасад wish → course, порты (`eventBus`, replay, слот тем, планировщик ×3, часы ×2); `enrolled` и `completed` — в student-файле. Мутации: `inviteWishers on → StreamEvents.completed` — падает «createStream, answer/abandon…»; `dependsOn` wish без course — падает фасадный тест; порт репозитория кампаний — сборка зелёная (major).
- **`u7-app.student.test.ts`:** по одному тесту на `enrolled` и `completed` плюс повтор `requestId`. Удалённые UC и Job сослались на `complete-step.uc`, `enroll-student.uc`, `student.rules`, `reinstate-student.uc`, `close-left-campaign.er`.
- **`u7-app.school.test.ts`:** 8 → 3. «Выход из группы» на базе проводку ростера в stream не держал — удаление верно. Резолвер — major.
- **`u7-app.oplog.test.ts`:** 12 → 2. Маску `enrollStudent.enrollmentKey` держат оставленный тест и снимок; метки прочих полей — колонка «чувствительное» снимка и `questionnaire.marks.test.ts` (мутация `stream-fields.ts:75` — красный `docs:gen --check`).
- **Вердикт `requestApproved → fulfillWish`: достаточно** — подписка по `on` — код пакета, совместимость нагрузки — `tsc`, публикацию держит `approve-enrollment-request.uc.test.ts:71`, снятие из `on` — красный `docs:gen --check`; связь stream → wish держит тест `enrolled`.

## Выборка

26 из 63 строк (сборка 14 из 38, скрипты 12 из 25), ≈ 41 %; мутацией — 9. Неверно: «кампания создана» (порт репозитория), «bridge через дефис». Частично: `markAbandoned → reinstate` (`on` closeLeft), `resolver.school` «uuid из списка», `agents-sync` «pi», `subagent-gate` «пропуск». Остальные — верно; ссылки на пакет (`role.test`, `main-oplog.test`, `record-mask`) — тот же код.

## Код проверок

`b7b70b8a9` и `8164e9f61` — верно (замечания — minor о границах корня и зоны, DISC-OS-33).

## Полнота

Удалённых `it` без строки — 0; числа таблицы «Модули» сходятся (`./runners/assembly` 84, `./scripts` 276, `./authoring` 14).

## Сомнения и кандидаты

- `dmg-core` `reference/testing.md` § 3 «Сборка приложения» — «по тесту на связь модулей» читается и как «на событие», и как «на пару модулей и ER»: дописать «второе событие в том же ER и подписка по `on` — объявление под снимком; тест сборки — один на пару модулей и ER».
- `tools/diff-mutants.ts` не порождает «подмену аргумента сборки» (пустой `SchoolRoster`, другой ключ `DATA_FILES`) и «`includes` → первый элемент» — на них в Ф7 ушли три защиты, включая `eventBus`.
- Кандидат в машинную проверку: «тест следующей фазы, названный в «где покрыто», без якоря» — `tools/links.ts`.

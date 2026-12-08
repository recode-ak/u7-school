# План: несколько курсов одновременно

**Трек:** `multi-enrollment_20261208` · [spec](./spec.md)
**Где:** u7-school, ветка `multi-enrollment`, отдельная рабочая копия `../u7-school-multi-enrollment` — по [workflow.md](../../workflow.md) «Трек в отдельной ветке»; основная копия и `main` не трогаются. Параллельно идёт трек п. 23 очереди `sensitive-replay-logs` — в `dmg-core` и `dmg-ui` (Нурболат, терминал, 2026-12-08). Поэтому здесь `dmg-core` и `dmg-ui` не правятся и их версии не поднимаются (остаются `v0.17.0` и `v0.24.0`). Ветка сливается в `main` первой, п. 23 поднимает версии пакетов в u7-school уже после неё. `data/` не трогать.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1 домен и DQS | Стандарт — новое доменное поведение: снятие правила, DQS с областью, уход из группы, автосмена занятия | Opus, high | Sonnet | Sonnet (Opus при втором красном круге) | Opus |
| 2 запись по потоку, удаление UC | Стандарт — меняется поведение экранов и состав UC, проверка ФР-4 | Sonnet, high | Sonnet | Sonnet; механика (e2e, удаления) — flash | Opus |
| 3 «Моя учёба», уведомления, данные, документы | Стандарт — меняется вид для человека; часть — закрепляющие тесты | Sonnet | Sonnet | Sonnet | Opus |

## Фаза 1: домен и DQS [checkpoint: 7b9f83d]

- [x] Task: Рабочая копия — из основной копии `git worktree add ../u7-school-multi-enrollment -b multi-enrollment main`, в ней `bun install`; дальше вся работа трека, включая отметки в `plan.md`, — только там `f84820c`
- [x] Task: Базовая линия — `bun run check` и `CI=true bun test`, числа — в `summary.md` `f84820c`
- [x] Task: Бриф среза — `dmg-tech-lead` (`slices/domain.md`) `0ef6200`
    - [ ] форма DQS ФР-2: как передать школу потока (записи вместе с потоками или карта «поток → школа»), имена методов
    - [ ] `accept-group-leave`: что отмечает `noteLeftGroup` при нескольких живых записях — по потребителю события `leftGroup`
    - [ ] нужен ли одобрению и возврату `findByUser` после снятия правила
    - [ ] ФР-8: место автосмены занятия (UC `startSession`, DCS над записями человека или событие и реакция, D-41); итог закрытого занятия, как у `endSession`; что отдаёт UC для строки на экране
    - [ ] пересмотр тестов модуля (TST-08): `student.rules.test`, тесты `enroll`/`approve`/`reinstate` домена и backend, `school-student.dqs.test`, `group-bases.dqs.test`, `stream.module.student.test`
- [x] Task: Red — `dmg-test-designer`: приёмка 1–4 spec (запись в другой модуль и во второй поток того же модуля; отказы своего потока; одобрение и возврат при живой записи в другом потоке; DQS `live`/`liveIn`/`isStudent`/`isStudentOf` на двух школах фикстур; группа — один член, уход из одного потока не исключает, из последнего исключает; ФР-8 — занятие в B закрывает открытое занятие в A). Запустить и убедиться, что падают — тесты коммитятся вместе с Green (workflow, п. 5)
- [x] Task: Green — `dmg-domain-author`, затем `dmg-api-author`: удалить `notStudyingElsewhere` из правил и трёх UC; развить `SchoolStudentDqs`, удалить `liveRecord()`; `accept-group-leave` по решению брифа; автосмена занятия (ФР-8); лишний `findByUser` в `fetch` убрать; исправить ссылки на D-40 в комментариях. `ALREADY_STUDYING` остаётся до Ф2. `bun run scripts/agent-gate.ts`, `bun run check` `50354b3`
- [x] Task: Ревью — `dmg-reviewer`; правки `b9729b8`
- [x] Task: Conductor - User Manual Verification 'Домен и DQS' (Protocol in workflow.md) `7b9f83d`

**Приёмка Ф1:**
- приёмки 1–4 и доменная часть приёмки 10 spec покрыты тестами, которые были красными до реализации;
- `grep -rn "notStudyingElsewhere\|liveRecord" platform backend frontend runners` пуст;
- у каждого удалённого теста есть строка «что защищал → где покрыто» в `summary.md`;
- `bun run check` зелёный.

## Фаза 2: запись по потоку, удаление «единственной записи» [checkpoint: d2f4ebb]

- [x] Task: Бриф среза — `dmg-tech-lead` (`slices/entry.md`) `7684d10`
    - [x] «было → стало» для `stream-card` и `stream-enroll` (по отчёту `dmg-ux`: поля, `reads`, примеры, вид)
    - [x] перевод трёх e2e бота с `getStudentByUser`; судьба `canReadActive`
    - [x] форма проверки ФР-4: тест над Def модулей (вход по `userId` без `streamId`/`schoolId`/`studentId`, выход не список → отказ); тест DQS
- [x] Task: Red — `dmg-test-designer`: карточка — «Записаться» видна при живой записи в другом потоке, запись зрителя из этого потока; экран записи — без отказа; `set-next-preference`, `get-stream-step`, `get-stream-lesson-steps` с двумя живыми записями; проверка ФР-4 (тест на тестовом UC с «единственной записью» падает). Запустить и убедиться, что падают `4903a7b`
- [x] Task: Green — `dmg-ui-author` (экраны, манифесты, вид, снимки `stream-card` и `stream-enroll`) и `dmg-api-author` (удаление `getActiveStudent`, `getStudentByUser`, `canReadActive`, `ALREADY_STUDYING`; e2e бота; проверка ФР-4). `bun run graph`, `bun run docs:gen`, `bun run check` `4903a7b`
- [x] Task: Ревью — `dmg-reviewer`; правки `2f1e40a`
- [x] Task: Conductor - User Manual Verification 'Запись по потоку, удаление единственной записи' (Protocol in workflow.md) — тестовый мир: персона с живой записью в потоке A открывает карточку и запись потока B `d2f4ebb`

**Приёмка Ф2:**
- `bunx dmg-core who-calls getActiveStudent` и `getStudentByUser` — узел не найден;
- `grep -rn "getActiveStudent\|getStudentByUser\|GetActiveStudentUcDef\|hasLiveEnrollment\|activeStreamId\|ALREADY_STUDYING" --exclude-dir=data-capsule platform backend frontend runners scripts` пуст (приёмка 6; капсула бота заморожена);
- проверка ФР-4 падает на тестовом UC с «единственной записью»;
- снимки карточки и записи пересобраны с просмотром разницы (часть приёмки 7);
- `bun run check` зелёный.

## Фаза 3: «Моя учёба», уведомления, данные, документы [checkpoint: 7464f9b29]

- [x] Task: Бриф среза — `dmg-tech-lead` (`slices/hub.md`): `choose` хаба при двух и более живых записях; `studyStalled` с названием потока (`reads: [GetStreamUcDef]`); строка «Занятие в потоке «…» завершено» на экране занятия (ФР-8); проверка текстов `student-removed` и других уведомлений о записи; `home-menu` и `/start`; хаб `mentoring` — только проверка `a30502235`
- [x] Task: Red — `dmg-test-designer`: хаб с двумя живыми записями открывает список, с одной — запись; предупреждение называет поток; бездействие двух записей независимо, снятие одной не трогает другую; `student-fate` и `getMyCampaigns` у человека с двумя записями (приёмка 5). Запустить и убедиться, что падают (закрепляющие тесты, зелёные сразу, — отметить в брифе как характеризацию) `6af3b52`
- [x] Task: Green — `dmg-ui-author` (хаб, уведомление, строка автосмены занятия, снимки приёмок 7 и 10); правки backend — только если тесты красные. `bun run check` `6af3b52`
- [x] Task: Данные — `dmg-data-keeper`: совместимость `students.json` и `schoolId` потоков в `streams.json` равен школе сборки (только чтение, `data/` не трогать); заключение — в `summary.md` (приёмка 8) `200f42e76`
- [x] Task: Документы — `documentarian`: новое решение `D-OS-15` (`process/numbering.md`, проверить, что свободен) в `docs/decisions.md`; `stream.md` § 2, `school.md` (основания); D-DEBT-16 — закрыть пункт про `ALREADY_STUDYING`; требования «по школе» в `roadmap/schools-system.md` — сверить (записаны при создании трека); `README.md:47` — убрать удалённый `getActiveStudent` (ревью Ф2, п. 12); `bun run docs:gen`, `docs --check`, `docs:links` (приёмка 9) `6af3b52`, `6812d1a1e`
- [x] Task: Ревью — `dmg-reviewer`; правки `6812d1a1e`
- [x] Task: Conductor - User Manual Verification '«Моя учёба», уведомления, данные, документы' (Protocol in workflow.md) — тестовый мир: персона с двумя живыми записями открывает «Мою учёбу», главное меню, `/start` `7464f9b29`

**Приёмка Ф3:**
- снимки хаба (две живые записи → список) и предупреждения с названием потока (остаток приёмки 7);
- тесты приёмки 5 зелёные;
- заключение `dmg-data-keeper` есть в `summary.md`;
- `D-OS-15` записан, `grep -n "одна\b.*живая\|Живая запись у человека одна\|нет живой записи" platform/domain/docs` пуст;
- `bun run docs:gen --check`, `docs:links` и `bun run check` зелёные.

## Завершение трека [checkpoint: 75c50d8]

- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж по workflow `403e05b`
- [x] Task: Хвосты приёмки → `summary-tails.md`; заготовку `roadmap/multi-enrollment.md` удалить `18ff951`
- [x] Task: `summary.md` (с решениями без ответа), `tracks.md` `[x]`, `queue.md` п. 20а — вычеркнуть; тропинки по workflow `581bddf`, `18ff951`
- [x] Task: Conductor - User Manual Verification 'Итог' (Protocol in workflow.md) `75c50d8`

## Покрытие spec

| Приёмка spec | Фаза |
|---|---|
| 1, 2, 3, 4 | Ф1 |
| 10 | Ф1 (домен), Ф3 (строка на экране, снимок) |
| 6 | Ф2 (`liveRecord`, `notStudyingElsewhere` — Ф1) |
| 7 | Ф2 (карточка, запись), Ф3 (хаб, предупреждение) |
| 5, 8, 9 | Ф3 |

## Риски

- **Поведение «Моей учёбы» меняется** для людей с несколькими живыми записями. Раньше таких не было, на живых данных никого не задевает.
- **Снимки и e2e бота** пересобираются — просмотр разницы обязателен.
- **Гонки** «одобрение или возврат ↔ запись в другой поток» (п. 20) исчезают вместе с правилом.
- **Данные** — миграция не ожидается; сомнение у `dmg-data-keeper` — протокол опасной задачи.
- **Две школы** есть только в фикстурах тестов DQS: фильтр по школе на живых данных не проверить, и в этом треке он не используется.

# Срез `mentor-only-decisions` — заявку решает и выбывшего возвращает только ментор потока

**Назначение:** постановка среза Ф7: убрать администратора из решения заявки в идущий поток и из возврата выбывшего. Режим — «Стандарт».

## Откуда

Аудит уведомлений ментора (Ф7, критерий 8): когда заявку решает или выбывшего возвращает админ, ментор потока об этом не узнаёт. Решение Нурболата (herald `q_14y49usfv6`, 2026-12-08): «исключить админа с этой операции — ему это не нужно». Остальные права «ментор или админ» (`canComplete`, `canMarkAbandoned`, `canManage` потока, чтение заявок) не меняются.

## Было → станет

| Было | Станет |
|---|---|
| `StudentPolicy.rules.canDecideRequest` — `mentorOrAdmin` | только ментор потока (`isStreamMentor`); админ — отказ Policy |
| `StudentPolicy.rules.canReinstate` — `mentorOrAdmin` | только ментор потока |
| `getStream.canReinstate` = `canManage && isRunning()` | ментор потока (`stream.isMentoredBy(caller)`) `&& isRunning()` |
| Блок заявок на «Студентах потока» читается при `canManage` — админ видит «Принять»/«Отклонить», которые ему откажут | новый признак выхода `getStream` `canDecideRequests` (ментор потока; D-72 — признак, а не роль в UI); блок заявок и его действия — по нему |
| Тексты «ментор потока или администратор» о заявке и возврате | «ментор потока» |

## Границы

- **Домен** (`dmg-domain-author`; одной строкой backend — тот же автор, исключение границы ради одной строки): `platform/domain/src/stream/student/student.policy.ts` (правила, JSDoc, `description`), `platform/domain/src/stream/stream/uc/get-stream.uc.ts` (поле `canDecideRequests`, описание `canReinstate`), описания событий `requestApproved`/`requestDeclined`/`reinstated` (`student.events.ts`), описания UC `approveEnrollmentRequest`/`declineEnrollmentRequest`/`reinstateStudent`, `student.state.ts` (если текст о праве), `platform/domain/docs/stream.md` (§ 2 «Возврат», заявка); `backend/stream/src/stream/uc/get-stream.uc.ts` — расчёт двух признаков.
- **UI** (`dmg-ui-author`): `frontend/streams/logic/src/view-stream-students/stream-students.scode.ts` — заявки читаются и показываются при `canDecideRequests`; `platform/ui/src/streams/view-stream-students/stream-students.screen.ts` — поле данных и описания; test-kit'ы фронт-модулей, где собирается выход `getStream` (`streams-world`, `learning-world`, `peer-review-campaigns`, `mentoring-world`, `courses-invites`) — новое поле; снимки — только если меняются.
- `listEnrollmentRequests` (Policy `canManage`) — без правки: чтение админу остаётся.
- `dmg-core`, `dmg-ui`, `docs/state/` — не трогать (`docs/state/` — только `bun run docs:gen`).

## Критерии приёмки

1. Policy: ментор потока — разрешено; админ (не ментор) — отказ `canDecideRequest` и `canReinstate`; админ, он же ментор потока, — разрешено.
2. UC `approveEnrollmentRequest`, `declineEnrollmentRequest`, `reinstateStudent`: вызов админом — отказ Policy (заменить прежние тесты «админ может» — не дублировать).
3. `getStream`: `canDecideRequests` и `canReinstate` — `true` только у ментора потока (`canReinstate` ещё и при `active`); у админа — `false`, `canManage` — прежний `true`.
4. «Студенты потока»: у админа нет блока заявок и кнопки «↩️ Вернуть в поток»; у ментора — как было.
5. `bun run check` зелёный; `docs:gen` пересобран.

## Правила

DOM-политики: Policy вызывается всегда, по виду caller не пропускается; D-72 (`dmg-ui`) — признак права в выходе UC, UI роль не вычисляет; TST-08 (дубли — удалить, не копировать), TST-09.

## Отчёты

### Red — `dmg-test-designer` (Sonnet)

17 тестов красные: Policy `canDecideRequest`/`canReinstate` (админ-не-ментор — отказ, админ-ментор — да), UC approve/decline/reinstate (админ-не-ментор — `ACCESS_DENIED` в `it.each` отказов), `get-stream.flags.uc.test.ts` (9: `canDecideRequests`, `canReinstate` — только ментор), «Студенты потока» (админ: заявки не читаются, блока нет). `worldOf` экрана — параметр `canDecideRequests`, хелпер `mentorWorld`; `streamOf` test-kit'а — `canDecideRequests: false`. Удалены (TST-08): «админ одобряет/отклоняет/возвращает», Policy «админ — allowed» (отменённое поведение → отказ в `it.each`); `getStream` «ментор, админ — true» разделён; «управляющий, поток не идёт» перенесён в блок ментора. Решение оркестратора: `canDecideRequests` у ментора при любом статусе потока — заявки бывают только в идущем, статус проверяют правила UC.

### Green домена — `dmg-domain-author` (Sonnet)

`StudentPolicy`: `canDecideRequest`, `canReinstate` — `mentorOnly` (`isStreamMentor`); `mentorOrAdmin` остался у `canComplete`, `canMarkAbandoned`. `GetStreamUcDef` — поле `canDecideRequests`; backend `get-stream.uc.ts` — `isMentor = subject !== undefined && stream.isMentoredBy(subject.uuid)`, `canDecideRequests = isMentor`, `canReinstate = isMentor && isRunning()`. Тексты событий (`requestCreated`, `requestApproved`, `requestDeclined`, `reinstated`), `student.state.ts`, JSDoc трёх UC, `stream.md` — «ментор потока». Red зелёный без подгонки; `listEnrollmentRequests` не менялся.

### Green UI — `dmg-ui-author` (Sonnet)

«Студенты потока» читают и показывают заявки по `canDecideRequests`; описание `canReinstate` в `stream-students.screen.ts` — «ментор потока и поток идёт» (`canManage` — без правки: управление потоком). `canDecideRequests: false` — в четырёх test-kit'ах; `streams-world.test-kit.ts` — `canReinstate` после запуска по `canDecideRequests` (ментор в мире выражен этим признаком). e2e-тест 18 (`streams-enroll.e2e.test.ts`) переписан: админ и ментор другого потока не видят «Вернуть в поток». Эскалация: red-тест «блок заявок и листание рядом с кнопкой…» собирал мир ментора без `canDecideRequests` — ошибка Red, поправлен автором с разрешения оркестратора. Снимки не менялись.

### Аудит безопасности — `dmg-security-auditor` (Sonnet)

Critical/major нет; обхода Policy нет (переходы Ar — только из трёх UC; действие уведомления — тот же UC, получатель — ментор). Признак и допуск — один предикат `isMentoredBy`. Minor: (1) `canDecideRequests` без статуса потока — UC отказывает по `streamOpen`, решение Red; (2) «ментор» считается двумя выражениями (`getStream` и Policy) — защита тестами обеих сторон. Не-регресс: `listEnrollmentRequests` читает и админ (`canManage`) — данных не прибавилось.

### Ревью — `dmg-reviewer` (Sonnet)

0 error. Критерии 1–4 выполнены; e2e 18 — замена отменённого поведения, не подгонка; «или администратор» осталось только у итога и снятия; дублей вне границ нет. Minor: (1) комментарий `streams-world.test-kit.ts:61-62` обещает больше, чем проверяет мир — автору на правку; (2) строка об уровне урока в `stream.md` — не из среза: хвост Ф1 оркестратора, идёт тем же коммитом. Вопрос `canDecideRequests` после запуска в мире не пересчитывается — от статуса не зависит, верно.

**Решения оркестратора по minor аудита:** признак без статуса потока — оставить (UC отказывает правилами); «ментор» двумя выражениями — оставить: тесты обеих сторон (`get-stream.flags`, `student.policy`) держат инвариант, расчёт через `StudentPolicy` в `getStream` потребовал бы контекст записи студента.

# Ревью Ф6 — `dmg-reviewer`, Opus high

Постановка — `prompt-review.md`; diff `1c96d75..1ce27ab`; worktree отдельный; 25 мин, 192 вызова, ≈ 318k токенов. Впервые со столбцом «причина» (`dmg-core` `9cbfa57`).

## Находки

| ID | файл:строка | суть | severity | причина |
|---|---|---|---|---|
| §7.5, урок 16 | `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts:619`; summary.md:1234 | Код экрана сам делит `state === 'left'` (`stream-students.scode.ts:130`). Из таблицы reinstate удалены `awaiting_outcome`, `passed`, `not_mastered`, `unfinished`, «зачисленный до старта»: мутанты `\|\| state === <x>` живы на HEAD, база роняет | blocker | машина: операнд оператора «литерал союза» захватывал префикс вызова (`Visible.when(state`) — мутант битый |
| §7.5, урок 16 | `…/view-stream-students/stream-compare.scode.test.ts:143`; summary.md:1240 | `noteOf` делит `standing` (`stream-compare.scode.ts:143,145`); строки «заметки нет» `passed`/`not_mastered`/`unfinished`/`left` удалены: 8 мутантов живы, база роняет | blocker | машина: союзы `v.picklist([...])` оператор не собирал |
| §7.5, урок 13 | `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`; summary.md:1206 | `canChooseNext` = `category === 'completed'` (`stream-card.scode.ts:197`); строка `declined` удалена, `requested` мутант `\|\| 'declined'` не ловит | blocker | машина (picklist) |
| урок 16 | `frontend/learning/logic/src/my-study/study-hub.scode.test.ts:671`; summary.md:1420 | `ended()` делит `state` (`study-hub.scode.ts:269–271`); «учится, поток завершён: streamEnded false» удалён как «та же ветка, что у ушёл» — неверно, мутант `state !== 'advanced' && state !== 'studying'` (и два соседних) роняла только она | blocker | машина (picklist) |
| урок 16 | `frontend/learning/logic/src/shared/study-progress.scode.test.ts:413`; summary.md:1486 | `result` при `state !== 'left'` (`study-progress.scode.ts:72`); из `SETS` удалены строки ментора `notAdvanced`, `unfinished`: мутанты живы, база роняет | blocker | машина (picklist) |
| §7.1, урок 7 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-request.scode.test.ts`; summary.md:1288 | Удалён «сначала подтверждение (…), UC не вызван» как «объявление в манифесте». Снятие `confirm` у «Принять» (`enrollment-request.screen.ts:49`) не ловят `./frontend`, `./runners/u7-bot` (с e2e), `docs:gen --check`, `arch:check`; `confirm` в снимок не попадает | blocker | не применено: урок 7 велит убрать литерал, а не тест |
| TST-08, §7.13 | `backend/stream/src/stream/uc/get-stream.flags.uc.test.ts:211–216` | Строки админа и организатора × `enrollment`/`active`/`completed` (6) лишние: `\|\| isAdmin`/`isSchoolOrganizer` на 76, 77 роняет только `archived` (и `completed` на 77); подмены вопроса Ar держат строки ментора | major | не применено: бриф задачи 4 говорил «строки "право есть, статус закрыт → false" достаточно» |
| §7.1, §7.12 | summary.md:1288 (соседние), 1297, 1334–1341, 1644 | `confirm` у `group-request`, `alumni-review`, `group-outsiders`, `remove-candidate`, анкеты (3 действия) держат только тесты Ф8 (`open-school-bot-*.test.ts`, e2e «пересмотр выпускников») — проверено снятием; причина «Def / объявление» неверна; в «Якорях» из них только `wish-questionnaire.e2e` | major | нет правила: что `confirm` не в снимке, нигде не сказано |
| §7.10 / `dmg-ui` `testing.md` § 2 | `node_modules/dmg-ui/docs/reference/testing.md:18` | «Переход без параметров — цель держит `tsc`» неверно: `done` возвращает `Transition`; подмена `info` → `SchoolCommunityScreenDef.at({})` проходит `tsc`, `docs:gen --check`, `arch:check`, `./frontend`; ловит только `open-school-bot-school` (Ф8), «Создать поток» — e2e «Новый поток» | вне границ | — |
| §7.15 | summary.md:39–40 | Таблица «Модули» после `71ebefa`: streams 460 → 464, learning 308 → 313 | minor | |
| §7.1 | summary.md:1317 | «где покрыто» — «запись abandoned (ушёл) — данных нет», такого `it` нет (стал `test.each` «запись %s …»); «отклонённая заявка» фактически возвращена | minor | |
| — | `get-stream.flags.uc.test.ts:228` | Имя `'%s вправе править, статус %s: …'` — второй `%s` берёт объект `caller` | minor | |
| §7.2 | `stream-enroll.scode.test.ts:558` | Тест оставить: `F.secret` → `F.sensitive` ловит только он; проверки «без `limits`/`example`» читают Def — снять | minor | |
| §7.1 | summary.md:1501, 1518, 1874 | Ссылки на `screen-instance.test.ts` (`node_modules/dmg-ui/packages/core/src/runtime/screen-instance.test.ts:710`) верны, но без имени `it`; якорь на тест чужого репо — писать «фреймворк, § 5.1» с именем `it`, без якоря | minor | |
| §7.15 | `roadmap/debt/tests.md` T-DEBT-27, Ф6 | Нет дыр (живы и на базе): `stream-enroll.scode.ts:67` (снятие `declined` из `blockReason`), `campaign-window.ts:33` (`isClosed`), `campaign-window.ts:27` (`isAbsent` глотает чужой код), `questionnaire.scode.ts:134` (`prev` на уточнении первого вопроса), `student-outcome-standing.ts` (`requested`/`declined`), `study-hub.scode.ts:257` (заявка как живая), `step-card.ts:87` (отказ → `ok({})`) | minor | |

## Б-1 поимённо

Мутации «добавить ветку» — `./frontend` + превью (и бот, где важно).

- **streams:** `stream-card` — решения из флагов UC: `requests ← canDecideRequests || canManage`, `edit || canManage`, `myStreams || canEditDescription`, чтение слова `|| canManage` — падают; строка 197 сама делит категорию → blocker. `stream-edit` — `editStart`, `editKey`, `clearKey` падают; `editDescription || canEditEnrollment` эквивалентен (`isEnrollmentKeyEditable ⊂ isDescriptionEditable`). `stream-students` — `canReinstate || canManage` падает, `result (canManage || canReinstate)` эквивалентен; статусы reinstate → blocker. `stream-enroll` — `case 'declined'` и `join … || declined` падают. `enrollment-request(s)`, `group-request`, `alumni-review` — проброс, ссылки на UC верны.
- **learning:** `study-hub` — `declined → left` роняет `study-record-states.test.ts`; `ended` + `left`, + `active` падают; `ended` + `studying` и `study-progress` `result` → blocker.
- **mentoring:** `mentor-streams` — `StreamPolicy.rules.canCreate` напрямую, ссылка на Policy верна; `OutcomeAvailability` падает; `StudentOutcomeStanding` + `requested`/`declined` живы и на базе.
- **peer-review:** `review-input` — `write || noRecipient`, `closed || missing`, `guide || closed` падают.
- **questionnaire:** `write || hasPrevious`, `skip || answer`, `abandon || invited`, `keep || picked.length` падают; `prev || clarifying` жив и на базе.
- **courses:** `TargetWish` `canCancel || canConfirm`, `canResume || canCancel`, `stream-invite` `|| requiresEnrollmentKey` падают.

## Выборка, сомнения, полнота

- Выборка: ≈ 52 строки поимённо из ≈ 380 (14 %) + ≈ 20 строк статусных таблиц сплошным прогоном «литерал союза» по `v.picklist` (907 мутантов) — ≈ 19 %; неверно 6, частично 7 (confirm ×5, двери ×2), остальное верно, > 15 мутацией.
- Сомнения: Б-22 — удаление по правилу пакета, правило неверно (место — `dmg-ui`: `done` по `to`); `confirm` — одна проводка на действие с `confirm` в `scode` (как `student-outcome`), кандидат — `confirm` в снимке `dmg-ui`; `review-input` `catches` — оставить (снятие ловит `docs:gen --check`); `get-stream.flags` — удалить 6 строк; `F.secret` — оставить; `screen-instance` — «фреймворк, § 5.1», не якорь; «Только активные» — верно; ERR-07 — по Б-9 верно, «глотание отказа» — машинная проверка.
- ФР-6: `grep` пуст, помощники в `frontend/app/src/testing.ts`, поведение то же.
- Полнота: подтверждённых удалений без строки 0 (выборочно 12 из 278 несовпавших имён).
- Не просмотрено: ≈ 80 % строк learning и streams-b; `ncode` без ветвления; п. 3 выборочно.
- Кандидаты в машинную проверку: `diff-mutants.ts` — союзы `v.picklist`, операнд без префикса вызова (сделано, повторный прогон Ф4–Ф6); `confirm` в снимке `dmg-ui`; цель `done` по `to` — тип `dmg-ui`; «глотание отказа» (`if (!x.ok) return ok(…)`) — линт.

## Повторное ревью правок `9a18ad375` (Opus high, 5 мин, 108k)

Blocker и major первого отчёта закрыты: 33 мутации — reinstate (6 состояний), `noteOf` (10), `canChooseNext`, `ended()`, `confirm` (4 действия; все 20 `confirm:` манифестов держит хотя бы один тест), двери (6 экранов, 5 модулей), `get-stream.flags` (4). Новые строки не лишние: каждую роняет мутант, литералов Def и текстов подтверждения нет, таблица дверей — одна на экран.

| ID | файл:строка | суть | severity | причина |
|---|---|---|---|---|
| урок 16 | `frontend/learning/logic/src/shared/study-progress.scode.test.ts:413` (`SETS`); summary.md:1486 | `result` при `state !== 'left'`: мутанты `&& state !== 'advanced'`, `&& state !== 'programDone'` живы на HEAD, на базе их роняют строки «ментор advanced», «ментор programDone»; вернули только `notAdvanced`, `unfinished` | blocker | ревью: первый отчёт назвал 2 мутанта из 4, бриф повторил; повторный прогон оператора по `v.picklist` поймал бы |
| §7.1 | summary.md:1334, 1340 | пометка «возвращено» на строке с несколькими удалёнными тестами — возвращён только `confirm` | minor (поправлено) | |

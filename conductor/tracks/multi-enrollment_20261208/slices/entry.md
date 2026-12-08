# Бриф среза: stream + streams UI/entry — запись по потоку, удаление «единственной записи» (Ф2)

**Назначение:** постановка Ф2 трека `multi-enrollment_20261208`: экраны `stream-card` и `stream-enroll` берут запись зрителя из записи **этого** потока, UC `getActiveStudent` и `getStudentByUser` с Policy `canReadActive` и ошибка `ALREADY_STUDYING` удаляются, проверка ФР-4 не даёт их вернуть. Читают `dmg-test-designer`, `dmg-ui-author`, `dmg-api-author`, `dmg-reviewer`.

Входы: [spec](../spec.md) (ФР-4; приёмки 6, 7 — карточка и запись; «Решения оркестратора» п. 3, 4), [plan](../plan.md) Ф2, заготовка `roadmap/multi-enrollment.md` § 3–4 (удалена в конце трека, есть в git), [бриф Ф1](./domain.md) и итог Ф1 ([summary](../summary.md)). Узлы — `docs/state/openSchoolUi/streams/` (`streamCard`, `streamEnroll`) и `docs/state/open-school/stream/` (`getActiveStudent`, `getStudentByUser`); путь к коду — по строке «Код:». Состояние кода — `7b9f83d` + `14b88c3` (конец Ф1).

## Расхождения spec с кодом

1. **`stream-enrolled` уже не читает `getActiveStudent`.** Заготовка (§ 4, строка `getActiveStudent`) называет его потребителем; в коде экран берёт запись из `getStudentInStream` (`frontend/streams/logic/src/enroll-in-stream/stream-enrolled.scode.ts:66-69`). Граф подтверждает: `getActiveStudent` читают только `streamCard` и `streamEnroll` (`bunx dmg-core who-calls getActiveStudent`). От `stream-enrolled` остаются тест-упоминания (`stream-enrolled.scode.test.ts:20,70`) — убрать.
2. **`getStudentByUser` — без вызывающих в графе.** `who-calls`: «Вызывающих нет». Потребители — только три e2e бота (`runners/u7-bot/tests/e2e/`), то есть удаление не трогает экраны.
3. **Карточка уже читает запись этого потока.** `stream-card.scode.ts:172-174` вызывает `getStudentInStream`, но результат (`own`) идёт только в `canChooseNext`. Поля `activeStudentId` и `activeStreamId` собираются из `getActiveStudent` (`:171,183-190`). Меняется источник `activeStudentId`, а не добавляется чтение.
4. **Приёмка 6 (grep по `runners`) заденет замороженную капсулу.** `runners/u7-bot/tests/fixtures/data-capsule/db/oplog/2026-11-25.jsonl:4,23` содержит `"op":"getActiveStudent"` — история лога релиза 0.5.0; README капсулы запрещает перегенерацию (`fixtures/data-capsule/README.md`, «Как получена капсула»), тест капсулы имя UC не проверяет (`data-capsule.test.ts`). Каталог исключить из grep (`--exclude-dir=data-capsule`), строки не править. В приёмке Ф2 плана это надо дописать.
5. **Приёмка 6 заденет документ домена.** `platform/domain/docs/stream.md:85` называет `getActiveStudent`, `getStudentByUser` (про `view()` без часов) — он под `platform/`, попадает в grep. Правка одной фразы — в Ф2; §2 (`:21`, «Живая запись у человека одна») — Ф3, как в плане.
6. **«Подсказка про кодовое слово видна всегда» (spec ФР-4) — уточнение.** В виде условие `data.acceptsEntry && !data.hasLiveEnrollment && data.canApply` (`stream-enroll.view.ts:51-55`). Убирается только `!data.hasLiveEnrollment`. Остальные условия остаются: при закрытом входе (`acceptsEntry`) или невозможной записи (`canApply: false` — ждёт заявка, выбыл, прошёл) просить слово нельзя — это ошибка пути человека, а не «живая запись». Решение 4 ниже.
7. **Сообщение об ошибке `ALREADY_STUDYING`** в коде `STUDENT_ALREADY_STUDYING` нигде, кроме `docs/state/open-school/stream/errors.md:26` (генерируется), не встречается: тесты сравнивают `StudentErrors.ALREADY_STUDYING.label` (`stream-enroll.scode.test.ts:272,453,457,471`), а не код.

## Границы

**Правим:**
- домен `platform/domain/src/stream/`: `student/uc/get-active-student.uc.ts`, `student/uc/get-student-by-user.uc.ts` (удалить), `contract.ts:125-126`, `stream.module.ts:66-67,136,140`, `student/student.policy.ts` (правило `canReadActive`, `isActiveSelf`, тип `ActiveStudentCtx`, JSDoc `:70-73`), `student/student.errors.ts` (`ALREADY_STUDYING`, `:52-56`), тесты `student.policy.test.ts`, `stream.module.student.test.ts`, `school-student.dqs.test.ts` (тест DQS ФР-4), новый тест проверки ФР-4;
- прикладной слой `backend/stream/src/`: `student/uc/get-active-student.uc{,.test}.ts`, `get-student-by-user.uc{,.test}.ts` (удалить), `stream.module.ts:69-70,172,176`; тесты `get-stream-step.uc.test.ts`, `get-stream-lesson-steps.uc.test.ts`, `set-next-preference.uc.test.ts` (две живые записи);
- описание UI `platform/ui/src/streams/`: `view-stream/stream-card.screen.ts`, `enroll-in-stream/stream-enroll.screen.ts`, `shared/stream-data.ts:146`, `shared/enroll-data.ts`;
- код и представления `frontend/streams/`: `logic/src/view-stream/stream-card.scode.ts`, `logic/src/enroll-in-stream/stream-enroll.scode.ts`, `chat/src/enroll-in-stream/stream-enroll.view.ts` и тесты этих файлов, `logic/src/streams-world.test-kit.ts`, `logic/src/enroll-in-stream/stream-enrolled.scode.test.ts`, `logic/src/decide-enrollment-request/enrollment-request.scode.test.ts` (комментарий);
- `frontend/learning/logic/src/`: `learning-world.test-kit.ts` (ответ на `GetActiveStudentUcDef`), `shared/stream-program.scode.test.ts:143-147`, `my-study/study-hub.scode.test.ts:1469` — только убрать упоминания удаляемого UC;
- снимки `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`; три e2e `runners/u7-bot/tests/e2e/{streams-enroll,streams-group,study-outcome}.e2e.test.ts`;
- `platform/domain/docs/stream.md:85` (одна фраза);
- сгенерированное: `bun run graph`, `bun run docs:gen` (`docs/state/`; без этого в `check` красный `docs:gen --check`).

**Не трогать:** `dmg-core`, `dmg-ui`, `data/`, `data-capsule` (решение 8); хаб `learning`, `home-menu`, уведомления, строка автосмены занятия (Ф3); `stream.md` §2 и `school.md`, `docs/decisions.md`, `roadmap/debt/product.md` D-DEBT-16 (Ф3); `GroupBasesDqs` и школьный фильтр (трек модуля школ); `StudentErrors.STUDYING_THIS_STREAM` и правила записи (Ф1).

## Решения брифа

1. **Источник записи зрителя на карточке — `own` (`getStudentInStream`).** `activeStudentId = own.ok && own.value.student?.inProgress ? own.value.student.uuid : undefined`. `inProgress` записи равен `isInProgress()` (зачислен или учится), как `find(isInProgress)` в удаляемом UC; запись потока выбирает `OwnStudentDqs.inStream` (новейшая по `enrolledAt`). Поле `activeStreamId` и чтение `GetActiveStudentUcDef` удаляются; `activeStudentId` не переименовывать (его описание и так «живой записи студента в этом потоке»), `drop`, `groupInviteUrl` и `canChooseNext` не меняются.
2. **«Записаться» на карточке:** `Visible.when(!data.canManage && data.acceptsEntry && data.activeStudentId === undefined)`. Скрыта только при живой записи **в этом** потоке; у заявки, выбывшего и выпускника этого потока она, как и раньше, видна — причину покажет экран записи (`blockReason`). Это единственное изменение поведения карточки (spec ФР-4).
3. **`stream-enroll`:** удалить поле `hasLiveEnrollment` из `StreamEnrollFields` (`enroll-data.ts:75-78`), из данных кода (`stream-enroll.scode.ts:174`), из `OPEN` и примеров экрана; чтение `GetActiveStudentUcDef` и ссылку на него в `reads` и в `description` экрана; ветку `if (data.hasLiveEnrollment) …` в `busyNote` (`:60`). Порядок причин теперь: вход закрыт → запись этого потока. JSDoc `busyNote` и класса переписать. Описание поля `blockReason` (`enroll-data.ts:97`) — без «живая запись в другом потоке». Новых текстов нет; `StudentErrors.ALREADY_STUDYING.label` больше нигде не читается.
4. **Подсказка про слово:** в `stream-enroll.view.ts` из условия убрать только `!data.hasLiveEnrollment` (расхождение 6). Новый тест вида не нужен: условие стало короче, существующие тесты вида «слово спрашивается» и «подать нельзя — слова нет» уже его держат (правим только `hasLiveEnrollment` в их данных).
5. **Примеры и снимки.** Примеры `streamCard.otherStream` и `streamEnroll.liveEnrollment` **оставить с теми же ключами**, но переписать данные и описание: после удаления полей их данные совпадают с `viewer` и `openJoin`, и в этом смысл — «живая запись в другом потоке на экран не влияет». Снимки с теми же именами перевернутся (на карточке появится «📝 Записаться», на экране записи вместо «Ты уже учишься в другом потоке» — «📝 Записаться» без отказа): это и есть видимый в diff результат приёмки 7. Вариант Б — удалить оба примера и две строки списка `open-school-bot.preview.test.ts:221,250` (дубли данных); не рекомендуется, потому что приёмка 7 названа снимками. В `viewer` и `openJoin` описание дополнить «…в том числе когда человек учится в другом потоке». Из примеров `enrolled` и `enrolledHere` убрать `activeStreamId` и `hasLiveEnrollment`. Если `dmg-ui`/`check` отвергнет пример с данными, совпадающими с соседним, — перейти на вариант Б и сообщить оркестратору.
6. **Мир тестов `StreamsWorld`:** удалить ответ на `GetActiveStudentUcDef` (`streams-world.test-kit.ts:587-596`) и импорт; `withActive(userId, id)` и карту `active` оставить — по ним мир отдаёт запись зрителя в `getStudentInStream` (`:721`), нужны `answerEnrollment`/`drop`. Две живые записи у одного зрителя описываются через `withRecord(streamId, 'active')` в двух потоках (карта `records` по потокам, `:286`). Аналогично в `LearningWorld` удалить ответ `:762-775` и импорт (экраны программы живую запись не читают).
7. **Policy `canReadActive` удалить целиком.** Потребители — только два удаляемых UC (`student.policy.ts:82`, `get-active-student.uc.ts:21`, `get-student-by-user.uc.ts:20`; `grep` по `platform backend frontend runners` других нет). Вместе с ней: `isActiveSelf` (`:58-63`), тип `ActiveStudentCtx` (`:18`) — других ссылок нет; `isAdmin` остаётся (его читают `mentorOrAdmin`). Описание Policy и JSDoc (`:70-73`) — без «читает живую запись». Описание Def Policy (`description`) менять не надо (про чтение там нет).
8. **Капсула данных не правится** (расхождение 4). В приёмке — `grep … --exclude-dir=data-capsule`.
9. **e2e бота — на `getStudentInStream` (запись по потоку), а не на список.** Каждое утверждение e2e — про конкретный поток, который известен; запрос «запись в этом потоке» совпадает с тем, чем теперь пользуется экран, и усиливает проверку (отсутствие записи проверяется в том потоке, куда человек пытался записаться). `listOwnStudents` для этого не годится: возвращает `{student, stream}[]` и потребовал бы переписать ~20 `toMatchObject`/`toBeUndefined`. Подробности — «Было → станет», таблица e2e.
10. **Форма проверки ФР-4 — тест над Def модуля `stream`, не через `AppDef`.** Агрегат `student` живёт только в `stream`; `StreamModuleDef.useCases` (массив Def с `.type`, `.aggregate`, `.input`, `.output`) достаточно. `OpenSchoolAppDef` ничего не добавляет, а тест в корне `platform/domain/src` пришлось бы тянуть во внутренности модуля (`StudentArDef` не в `contract`). Файл — рядом с агрегатом, по образцу `stream.module.student.test.ts`. Критерий и белый список — раздел «Проверка ФР-4».
11. **`stream.md:85` правится в Ф2** (одна фраза про `view()` без часов: `getStudentInStream`, `getActiveStudent`, `getStudentByUser` → `getStudentInStream`; чтения `listOwnStudents`, `getStudentProgress` остаются), чтобы grep приёмки был пуст; весь §2 — Ф3.

## Проверка ФР-4

Формат Def (проверено `bun run` по `OpenSchoolAppDef`): схемы — valibot; `uc.input`/`uc.output` — `v.object`/`v.pipe`/`v.optional`/`v.array`; у валибот-узла доступны `type`, `entries`, `pipe[0]`, `wrapped`. Утилиты разбора `dmg-core` (`schema-nodes.ts`) входом пакета не отдаются — разбор свой, ~10 строк: `base(node)` снимает `pipe[0]` и обёртки `optional/nullable/…`, затем смотрят `type` и `Object.keys(entries)`. `toJsonSchema` (`dmg-core`) не годится: это режим `input`, выходные схемы с `transform` он бросает.

**Критерий нарушения** — UC, у которого одновременно: `type === 'query'`; `aggregate` — `StudentArDef`; в ключах входа есть `userId`; в ключах входа нет `streamId`, `schoolId`, `studentId`; выход — не массив верхнего уровня.

- **Прогон по реальному коду (до удаления):** ровно два нарушения — `getStudentByUser`, `getActiveStudent`; из 10 запросов агрегата `student` остальные восемь проходят. Тот же критерий без привязки к агрегату (68 запросов приложения) даёт те же два имени — ложных срабатываний нет ни так ни так; привязка к `student` нужна, чтобы будущее «профиль пользователя по `userId`» из другого агрегата не считалось нарушением.
- **Ограничение, записать в шапке теста:** (а) только запросы — команды по `userId` возвращают `{}` (`acceptGroupLeave`, `requestGroupJoin`); (б) список, завёрнутый в объект (`{ students: […] }`), критерий считает единственной записью: у `StudentView` есть поля-массивы (`steps`, `outcome.signs`), поэтому «есть поле-массив» признаком списка быть не может; (в) UC без `userId` во входе, но с субъектом из `caller` (как `getStudentInStream`) критерий не видит — для них нужен `streamId`/`studentId`, а чтение «всех» (`listOwnStudents`) возвращает массив. Белый список — пустой массив-константа в тесте (`ALLOWED`) с указанием «добавлять только с решением в `decisions.md`».
- **Устройство теста.** Класс `SingleRecordReadScan` (локально в файле теста: ООП проекта, без свободных функций) с методом `violations(useCases): string[]` над массивом Def. Тесты: (1) тестовый UC из `UseCaseDef.define` (`aggregate: StudentArDef`, `type: 'query'`, вход `{ userId }`, выход `StudentView`) → `violations` = его имя; (2) тот же с `streamId` во входе → пусто; (3) тот же с выходом `v.array(StudentView)` → пусто; (4) `StreamModuleDef.useCases` → пусто. Тест 4 красный до удаления (два имени в сообщении) — это и есть красная проба на реальном коде, тесты 1–3 красные до написания класса.
- **Файл:** `platform/domain/src/stream/student/single-record-reads.test.ts`. Если `arch:check` или имя файла не пройдут (`NM-01`/`CODE-01`), перенести класс в `student/single-record-reads.scan.ts` и сообщить; решать на месте, без вопроса.
- **DQS.** В `school-student.dqs.test.ts` новый describe «нет метода, отдающего одну запись»: для всех собственных методов прототипа `SchoolStudentDqs` (кроме `constructor`) вызвать метод на фикстуре с двумя живыми записями и школой `SCHOOL_A`; результат — массив или `boolean`. Метод, вернувший запись или `undefined` (прежний `liveRecord()`), роняет тест. Красной проба получается временным добавлением `liveRecord()` — автор тестов описывает её в отчёте (в коде не остаётся). Это не перечень имён: новый метод со списком или булевым ответом тест пропускает.

## Шаги

1. **`dmg-test-designer`** (Sonnet) — red, до кода. Список ниже («Критерии приёмки»); запустить, убедиться, что красные по существу, не из-за опечатки. Характеризация — зелёные сразу, отметить в отчёте: три теста «две живые записи» из п. 6 плана (`set-next-preference`, `get-stream-step`, `get-stream-lesson-steps`) и тесты 1–3 DQS-проверки сверх красной пробы.
2. **Механика, flash:** перевод трёх e2e бота (таблица «e2e бота»). Делается сразу после красных тестов, до удаления UC — зелёные в обоих состояниях (`getStudentInStream` уже есть).
3. **`dmg-ui-author`** (Sonnet): экраны и тесты — решения 1–6: `stream-card.screen.ts`, `stream-card.scode.ts`, `stream-data.ts`, `stream-enroll.screen.ts`, `stream-enroll.scode.ts`, `enroll-data.ts`, `stream-enroll.view.ts`, мир тестов, примеры и снимки (`bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts -u`, затем **просмотр `git diff` снимков**: ожидаются ровно перевороты `streamCard otherStream` и `streamEnroll liveEnrollment` и ничего больше; любой другой снимок — стоп).
4. **`dmg-api-author`** (Sonnet; механика, flash — пп. «удаление файлов и проводки»): удалить два UC (домен и прикладной слой, `contract.ts`, оба `stream.module.ts`), Policy-правило, `ALREADY_STUDYING`, их тесты; `stream.module.student.test.ts` — убрать два имени из `STUDENT_UC`; проверка ФР-4 (класс); правка `stream.md:85`. После шага 3: пока экраны читают UC, удалять нельзя — граф упадёт. Затем `bun run graph`, `bun run docs:gen`, `bun run scripts/agent-gate.ts`, `bun run check`.
5. Строки удалённых тестов («что защищал → где покрыто») оркестратор переносит в `summary.md`, «Удалённые тесты».

Механика (flash): шаг 2 целиком; в шаге 4 — удаление файлов и строк проводки, правка `STUDENT_UC`, `stream.md:85`. Не flash: экраны, снимки, класс проверки ФР-4.

## Было → станет

### Домен и прикладной слой

| Def / файл | Было | Станет |
|---|---|---|
| `GetActiveStudentUcDef` (`platform/domain/src/stream/student/uc/get-active-student.uc.ts`) и `GetActiveStudentUc` (`backend/stream/src/student/uc/get-active-student.uc.ts`) | запрос `{ userId }` → `{ student?, stream? }`, первая живая запись | удалены; экраны — `GetStudentInStreamUcDef` |
| `GetStudentByUserUcDef` (`…/get-student-by-user.uc.ts`) и `GetStudentByUserUc` | запрос `{ userId }` → `StudentView` (живая, иначе с исходом) | удалены; вызывающие — три e2e бота |
| `StudentPolicy.rules.canReadActive`, `isActiveSelf`, `ActiveStudentCtx` | «сам или админ» для чтения по `userId` | удалены; `isSelf`, `canComplete`, `canMarkAbandoned`, `canDecideRequest`, `canReinstate` без изменений |
| `StudentErrors.ALREADY_STUDYING` (`student.errors.ts:52-56`) | «Ты уже учишься в другом потоке» | удалена |
| `contract.ts:125-126`, `stream.module.ts:66-67,136,140` (домен); `backend/stream/src/stream.module.ts:69-70,172,176` | экспорт, импорт, список UC и реализаций | убрать строки; граф: `getActiveStudent`, `getStudentByUser`, `canReadActive` исчезают (`who-calls` — «нет узла») |
| `stream.md:85` | `view()` без часов: `getStudentInStream`, `getActiveStudent`, `getStudentByUser` | `view()` без часов: `getStudentInStream` |

### Экраны (`platform/ui`, `frontend/streams`)

| Что | Было | Станет |
|---|---|---|
| `StreamCardScreenDef.reads` (`stream-card.screen.ts:85-96`) | `…, GetActiveStudentUcDef, …` | без `GetActiveStudentUcDef`; JSDoc `:69` — «запись зрителя в этом потоке — из `GetStudentInStreamUcDef`» |
| `StreamCardFields` (`stream-data.ts:146`) | `activeStreamId`, `activeStudentId` | только `activeStudentId` |
| `stream-card.scode.ts` | `active = read(GetActiveStudentUcDef)`; `activeStreamId`; `activeStudentId` из `active.student.streamId === params.streamId`; `enroll`: `activeStreamId === undefined` | `activeStudentId` из `own`; `enroll`: `activeStudentId === undefined` (решения 1, 2); импорт и JSDoc (`:50`) без `GetActiveStudentUcDef`; защита `subject === undefined` остаётся (как в `stream-enrolled.scode.ts:65`) |
| примеры карточки | `enrolled` (`activeStreamId: STREAM`), `otherStream` (`activeStreamId: OTHER_STREAM`, «Записаться» отключена) | `enrolled` без `activeStreamId`; `otherStream` — данные как у `viewer`, описание «учится в другом потоке — на карточку не влияет, «Записаться» доступна»; `viewer` — описание дополнено (решение 5) |
| `StreamEnrollScreenDef.reads`, `description` (`:70-90`) | `GetActiveStudentUcDef`, «живая запись в другом потоке из `GetActiveStudentUcDef`» | без них |
| `StreamEnrollFields` (`enroll-data.ts:75-78,97`) | `hasLiveEnrollment`; `blockReason` описан с «живая запись в другом потоке» | поля нет; описание `blockReason` без этой причины |
| `stream-enroll.scode.ts` | `hasLiveEnrollment: live !== undefined`; `busyNote` отдаёт `ALREADY_STUDYING.label`; чтение `GetActiveStudentUcDef` | поля и ветки нет; чтения нет; импорты `GetActiveStudentUcDef`, `StudentErrors` (если остаётся нужен — `ENROLLMENT_CLOSED` и др.) по факту |
| `stream-enroll.view.ts:51-55` | `acceptsEntry && !hasLiveEnrollment && canApply` | `acceptsEntry && canApply` |
| примеры записи (`OPEN`, `enrolledHere`, `liveEnrollment`) | `hasLiveEnrollment` в данных; `liveEnrollment`: `blockReason: ALREADY_STUDYING.label` | поля нет; `liveEnrollment` = данные `OPEN` с новым описанием «учится в другом потоке — записаться можно» |
| снимки `open-school-bot.preview.test.ts.snap` | `streamCard otherStream` — без «Записаться»; `streamEnroll liveEnrollment` — «Ты уже учишься в другом потоке», `[К потоку] [🚫 📝 Записаться]` | `otherStream` — с «📝 Записаться»; `liveEnrollment` — без отказа, `[📝 Записаться] [К потоку]`; остальные снимки без изменений |

### e2e бота (`runners/u7-bot/tests/e2e/`)

| Файл | Было | Станет |
|---|---|---|
| `streams-enroll.e2e.test.ts` (хелпер `studentOf`, `:104-114`; 20 вызовов) | `GetStudentByUserUcDef.command({ userId })`, живая иначе с исходом | `studentIn(world, tg, streamId)`: `GetStudentInStreamUcDef.command({ streamId })` от имени `actor`, результат — `.student`; потоки: `PLAIN_STREAM` (тесты 1, 4), `KEYED_STREAM` (2, 3, 3а, 3б, 7, 8), `ACTIVE_STREAM` (новая константа `e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1`: тесты 5, 11, 12, 13, 15–17; сейчас литерал `:568,729`), в тесте 6 (приглашение) `streamId` берётся из ответа `CreateStreamUcDef` (сейчас ответ отбрасывается, `:278-290`). Утверждения `toBeUndefined`/`toMatchObject` прежние |
| `streams-group.e2e.test.ts` (`recordOf`, `:541-552`, один вызов `:555`) | `GetStudentByUserUcDef` по `userId` | `GetStudentInStreamUcDef` с `STREAM_ID` (`:59`); хелпер возвращает `.student`, тест `:555` проверяет, что запись есть (`status` active) |
| `study-outcome.e2e.test.ts` (`:296-325`) | после `EnrollStudentUcDef` — `GetStudentByUserUcDef`, `record.uuid` | `studentId` берётся из ответа `enrollStudent` (исход `enrolled` несёт `studentId`, `enroll-student.uc.ts:20-22`; нужно сузить вариант по `outcome`); отдельного чтения нет. Если сужение громоздко — `GetStudentInStreamUcDef` по `stream.streamId` |

### Тесты (мир и характеризация) — см. «Критерии приёмки» и «Пересмотр тестов»

## Сохраняемое поведение

- **Карточка:** набор и порядок действий (`program`, `details`, `students`, `reviews`, `requests`, `chooseNext`, `enroll`, `drop`, управление, `edit`, `myStreams`, `mainMenu`); `enroll` по-прежнему скрыта у менторов (`canManage`), при закрытом входе (`!acceptsEntry`) и при живой записи в этом потоке; `drop` и `groupInviteUrl` — только за живой записью этого потока; `canChooseNext` — по завершённой записи этого потока; тексты, подписи, `catches` не меняются.
- **Запись:** причины и их тексты — `ENROLLMENT_CLOSED` (вход закрыт), `REQUEST_PENDING`, `LEFT_THIS_STREAM`, `FINISHED_THIS_STREAM` (запись этого потока), отклонённая заявка не блокирует, `enrolledHere` скрывает оба способа записи; «Ввести слово» и «Записаться» по-прежнему отключаются с причиной и блокировкой неверных слов (`lockedUntil`); состояния `wrong_key`, остатка попыток, блокировки; ментор потока может нажать «Записаться» (отказ даёт домен, `MENTOR_CANNOT_ENROLL`).
- **UX-проверка пути человека (отдельного отчёта `dmg-ux` нет):** (а) приглашение по ссылке → карточка → запись теперь проходит и у учащегося другого потока — без нового текста, как в spec; (б) у человека с заявкой, выбывшего и выпускника этого потока «Записаться» на карточке видна и ведёт на экран с причиной (так уже было, `enroll` скрывался только при живой записи где-то) — не меняем; (в) после записи в **второй** поток экран «Вы записаны» ведёт кнопкой «🎓 Моя учёба» в хаб, который до Ф3 откроет первую живую запись, а не список; на `main` этого состояния не будет (ветка сливается целиком), но ручная проверка Ф2 на тестовом мире должна ограничиться карточкой и записью (план так и ставит). UX-проблем, меняющих постановку, нет.
- **Состав и закрепляющие тесты** (grep по `*.test.ts`): `platform/domain/src/stream/stream.module.student.test.ts:26,30` (`getStudentByUser`, `getActiveStudent` в `STUDENT_UC`) — убрать оба; `:178-203` — список D-45 не меняется. `platform/domain/src/stream/student/student.policy.test.ts:30,177-200` (`canReadActive`) — удалить describe. `student.errors.test.ts` — `ALREADY_STUDYING` не перечисляет, не задет. Тесты состава UC вне модуля и числа UC (`runners/assembly/tests`, `scripts/*.test.ts`) имён удаляемых UC не содержат. Если примеры остаются (решение 5), список примеров `open-school-bot.preview.test.ts:221,250` не меняется.

## Пересмотр тестов модуля (TST-08)

Затронутые файлы пересмотрены целиком. Список — для таблицы «Удалённые тесты» в `summary.md` и для `dmg-test-designer`.

| Тест | Судьба | Что защищал → где покрыто / почему не нужен |
|---|---|---|
| `get-active-student.uc.test.ts` (3: первая живая, терминальные пропускаются; записей нет — пусто; чужой `userId` — `ACCESS_DENIED`) | удалить файл | выбор «первой живой записи» и право по `userId` → UC удалён (ФР-4). «Запись вызывающего, не чужая» — `get-student-in-stream.uc.test.ts:81`; выбор записи среди нескольких — `own-student.dqs.test.ts:51-74` |
| `get-student-by-user.uc.test.ts` (6: живая раньше терминальной; первая терминальная; отклонённая не вытесняет; записей нет — `NOT_FOUND`; админ читает чужую; чужой — `ACCESS_DENIED`) | удалить файл | «живая, иначе первая с исходом по человеку» → поведение отменено ФР-4; проверка «отклонённая не вытесняет терминальную» — `own-student.dqs.test.ts:74-80` и `isMember`/`isTerminal` в тестах Ar |
| `student.policy.test.ts` describe `canReadActive` (5: свой, админ чужую, другой/ментор — denied, гость) | удалить | право правила, которого нет (потребителей нет) |
| `stream-card.scode.test.ts:122-124` (`callsOf(kit, 'getActiveStudent')` = `[{userId}]`) | переписать | какие чтения делает карточка → точный набор имён вызванных UC (`new Set(kit.ucs.names())`), без `getActiveStudent`; красный сейчас, зелёный после |
| `stream-card.scode.test.ts:235-253` «студент этого потока… id записи в данных» | переписать | в `toMatchObject` убрать `activeStreamId`; `activeStudentId` — из `getStudentInStream` |
| `:257-264` «студент другого потока: «Записаться» скрыта» | переписать в обратное | «Записаться» видна и доступна при живой записи в другом потоке; `drop` скрыта; `activeStudentId` нет (приёмка 7) |
| `:267-274` «ответ без потока (поле stream пусто, запись есть)» | удалить | защищал сборку `activeStreamId` из ответа `getActiveStudent` без `stream`; поля и такого ответа больше нет |
| `:596-606` «без живой записи, у ментора и при записи в другом потоке — `drop` скрыта» | оставить | `drop` — только за своей живой записью этого потока |
| `:826-870` (`groupInviteUrl`), `:955-975`, `:1100-1112` (`withActive`) | оставить | мир по-прежнему отдаёт запись через `getStudentInStream` |
| `stream-enroll.scode.test.ts:94,135,159` (`hasLiveEnrollment: false` в `toStrictEqual`) | переписать | убрать поле из ожидаемых данных; красные сейчас (поле ещё в данных) |
| `:108-120` «чтения состояния: … `getActiveStudent` — один раз» | переписать | точный набор имён вызванных UC без `getActiveStudent`; `getStudentInStream` по потоку |
| `:199-209` «живая запись в другом потоке — `hasLiveEnrollment` true» | переписать | живая запись в другом потоке: поля нет, `enrolledHere` false, записи этого потока нет, `blockReason` нет |
| `:266-274` «живая запись в другом потоке — `ALREADY_STUDYING`» | удалить | отказ отменён ФР-1 → заменён предыдущей строкой |
| `:289-298` «закрытый поток важнее живой записи — `ENROLLMENT_CLOSED`» и `:595-607` (то же, по доступности) | удалить | порядок двух причин; второй причины нет; `ENROLLMENT_CLOSED` — `it.each` по `completed/archived` (`:~278`) |
| `:300-309` и `:580-593` «запись этого потока важнее живой записи — `LEFT_THIS_STREAM`» (две: `blockReason` и доступность) | слить в один | один тест «выбыл из этого потока при живой записи в другом — `LEFT_THIS_STREAM`» (доказывает независимость от живой записи); порядок как таковой не нужен |
| `:327-338` «запись потока %s — `enrolledHere`… не из `getActiveStudent`» | переписать | убрать `toHaveLength(1)` и упоминание из названия; суть — состояние из записи потока |
| `:439-459` «живая запись в другом потоке — действие записи отключено» | переписать | обратное: оба действия доступны (`enterKey` со словом, `join` без) |
| `:461-472` «живая запись в другом потоке и идущий этот: заявка заблокирована» | переписать | идущий поток + живая запись в другом: `join` доступна, вход заявкой |
| `stream-enroll.view.test.ts:29,99,114,198,209` | оставить, переписать данные | убрать `hasLiveEnrollment` из базы и патчей; строки `['живая запись в другом потоке', …]` в двух `test.each` удалить (поля нет) |
| `stream-enrolled.scode.test.ts:20,70` | переписать | убрать упоминание и `callsOf(kit, 'getActiveStudent') = []` (пусто по построению после удаления UC); «запись в другом потоке — данных нет» (`:140`) остаётся |
| `stream-program.scode.test.ts:143-147` | удалить тест | единственный смысл — «`getActiveStudent` не зовётся»; чтение `getStudentInStream` по потоку уже проверяет тест выше (`:135-138`) |
| `study-hub.scode.test.ts:1446-1470` | оставить, убрать строку `:1469`; в названии (`:1446`) — «и `getStudentProgress`…» без `getActiveStudent` | набор имён вызванных UC (`:1455-1457`) уже исключает его |
| `enrollment-request.scode.test.ts:26` | убрать `ALREADY_STUDYING` из комментария | недостижимая причина |
| `stream.module.student.test.ts` `STUDENT_UC` | убрать два имени | состав модуля |
| тесты e2e бота | переписать вызовы (таблица выше) | поведение прежнее |

## Внешние зависимости

- Чужих Def и фасадов не добавляется, `dependsOn` прежний (`['user', 'course']`). Экраны читают те же UC `stream`, минус удаляемый; `GetStreamUcDef`, `GetStudentInStreamUcDef`, `GetEnrollmentAttemptsUcDef` — без изменений контракта.
- Права: `GetStudentInStreamUcDef` — `allowAll`, `callers: ['user']`; запись вызывающего берётся из `caller`, поэтому чужую по `userId` спросить нельзя (инвариант удалённой Policy сохраняется конструкцией).
- Единственные вызывающие удаляемых UC — два экрана и три e2e; из `scripts/` и раннеров вне тестов вызовов нет (`grep` по `platform backend frontend runners scripts`).
- Данные: формат `students.json` не меняется; чтений по `data/` нет.

## Открытые вопросы

Стратегических нет: не меняются сущности, связи модулей и пользовательский смысл сверх spec.

Тактические — решены в брифе (оркестратор может переиграть одной правкой):
- **Примеры `otherStream` и `liveEnrollment`: оставить с новыми данными** (рекомендация, решение 5) · удалить как дубли данных (вариант Б).
- **Подсказка про слово «видна всегда»** = без условия живой записи; при закрытом входе и невозможной записи не показывается (решение 4).
- **Проверка ФР-4:** критерий — запросы агрегата `student` с `userId` без `streamId/schoolId/studentId`, выход не массив; команды и «список в объекте» не покрыты (раздел «Проверка ФР-4»). Шире (все запросы приложения) даёт тот же результат сегодня, но ловит легальное «профиль по `userId`» в будущем — не рекомендуется.
- **Место теста:** `platform/domain/src/stream/student/single-record-reads.test.ts` (не `AppDef`, не `scripts/` и не сканер `arch:check`).
- **Приёмка плана Ф2:** `grep` получает `--exclude-dir=data-capsule` (расхождение 4); `stream.md:85` — в Ф2.
- **`study-outcome`:** `studentId` из ответа `enrollStudent`, без чтения.

## Риски

- **Снимки.** Меняются два снимка преднамеренно; любой третий — стоп. Просмотр `git diff` обязателен.
- **Порядок удаления.** UC можно удалять только после перевода обоих экранов: `reads` на отсутствующий UC роняет сборку графа (`bun run graph`) и `docs:gen`.
- **Пример с данными, совпадающими с соседним** может не пройти проверку `dmg-ui` — запасной вариант Б (решение 5).
- **Мир тестов:** карта `active` хранит одну живую запись на человека; сценарии «две живые» строятся через `withRecord` в двух потоках, не через `withActive` дважды (второй вызов перезапишет первый).
- **Переходное состояние Ф2→Ф3:** «Моя учёба» открывает первую живую запись (Ф3 исправляет); на `main` не попадёт.
- **Откат.** Удаление UC — удаление файлов, откат — `git revert` коммита фазы; данных миграция не требует.

## Правила (ID)

- `dmg-core` (`node_modules/dmg-core/docs/reference/rules.md`): DOM-18 (экран решает по полям готового ответа, не пересчитывает), MAN-01 (`label`/`description` у переписанных Def и примеров), MAN-07/MAN-09 (связи по ссылкам, свойства не дублируются — при удалении Policy не оставить строк), ERR-02 (после удаления `ALREADY_STUDYING` нигде не объявлена и не читается), ERR-04, TST-02 (Policy: у оставшихся правил тесты allowed/denied прежние), TST-03, TST-05 (правки в границах), TST-06 (`check` зелёный), TST-08 (пересмотр, таблица выше), TST-09 (проверка ФР-4 — код проекта, не фреймворк), CODE-04 (комментарии только по делу: шапка проверки ФР-4 с ограничениями — единственный новый).
- `dmg-ui` (`node_modules/dmg-ui/docs/reference/rules.md`): UI-11 (UC для человека вызывается экраном — удаляемый `getActiveStudent` `visible: true`, после удаления не висит), UI-12, UI-13/UI-14 (тексты и `description` полей заполнены), UI-20 (примеры проходят схемы `data` — поле `hasLiveEnrollment` из примеров убрать), UI-06.
- проект (`process/rules.md`): ARC-04 (тест Def — в модуле; чужие модули — только `contract`), ARC-14…16, TST-06.

## Документы

Срез `dmg-core` не правит, раздел пакета не применяется. Документы проекта:
- `platform/domain/docs/stream.md:85` — Ф2 (см. решение 11); `stream.md` §2 (`:21`), `school.md`, `docs/decisions.md` (`D-OS-NN`), D-DEBT-16 (`roadmap/debt/product.md:48`: пункт про `ALREADY_STUDYING` у ментора) — Ф3.
- `docs/state/` — перегенерировать (`bun run graph`, `bun run docs:gen`): исчезнут страницы `getActiveStudent.md`, `getStudentByUser.md`, ошибка `ALREADY_STUDYING` в `errors.md`, поля в `streamCard.md`, `streamEnroll.md`, примеры в `streams/index.md`; вручную не править.
- `roadmap/multi-enrollment.md` — удаляется в конце трека, не в Ф2.

## Критерии приёмки

У каждого поведения один уровень. Тесты пишет `dmg-test-designer` до кода.

**Экран записи зрителя — карточка** (`stream-card.scode.test.ts`, уровень: код экрана над миром тестов):
- K1. Живая запись только в другом потоке (`withRecord(OTHER, 'active')`): `enroll` в действиях и доступна, `drop` нет, `activeStudentId` в данных нет; данных `activeStreamId` нет. Красный сейчас.
- K2. Две живые записи (`withRecord(STREAM, 'active')`, `withRecord(OTHER, 'active')`): `activeStudentId` — запись этого потока, `drop` доступна, `enroll` нет, при ссылке школы `groupInviteUrl` в данных. Красный сейчас (`activeStudentId` берётся из первой живой).
- K3. Живая запись в другом потоке и запись этого потока без живой (`abandoned`, `advanced`, `requested`): `activeStudentId` нет, `enroll` видна (поведение «видна, причину покажет экран записи»); `canChooseNext` прежний. Красный сейчас для варианта с живой записью в другом потоке.
- K4. Набор имён вызванных UC при открытии — точный список без `getActiveStudent` (в тесте имени нет: проверяется равенство набора).

**Экран записи — `stream-enroll`** (`stream-enroll.scode.test.ts`, `stream-enroll.view.test.ts`):
- E1. Живая запись в другом потоке (`withRecord(OTHER, 'active')`): данных `hasLiveEnrollment` нет, `blockReason` нет, `join` (без слова) и `enterKey` (со словом) доступны; идущий поток — то же, вход заявкой. Красный сейчас.
- E2. Выбыл из этого потока при живой записи в другом — `LEFT_THIS_STREAM` (один тест вместо двух; решение 3).
- E3. Набор имён вызванных UC — без `getActiveStudent`.
- E4. Вид: «слово спрашивается» не зависит от поля `hasLiveEnrollment` (его нет); остальные условия сохранены — тесты `:99-135` вида правятся, новых нет.

**Снимки (приёмка 7, карточка и запись):** `streamCard otherStream` с «📝 Записаться»; `streamEnroll liveEnrollment` без отказа; остальные без изменений; `git diff` снимков просмотрен.

**ФР-4 (приёмка 6, проверка):**
- F1–F3. Тестовый UC с «единственной записью» → нарушение; тот же со `streamId` во входе → нет; тот же с массивом на выходе → нет.
- F4. `StreamModuleDef.useCases` — нарушений нет. Красный до удаления (в сообщении `getStudentByUser`, `getActiveStudent`).
- F5. DQS: ни один метод `SchoolStudentDqs` не возвращает одну запись (массив или `boolean`); красная проба — временный `liveRecord()`, в коде не остаётся.

**Две живые записи у чтений по потоку (характеризация, зелёные сразу — отметить в отчёте):**
- S1. `set-next-preference.uc.test.ts`: у вызывающего завершённая запись в `STREAM` и живая в `OTHER_STREAM` (поток `OTHER_STREAM` засеян) → выбор пишется в запись `STREAM`, запись `OTHER_STREAM` не тронута, событие одно; порядок записей репозитория не важен.
- S2. `get-stream-step.uc.test.ts`: у вызывающего живые записи в `STREAM` (шаг `STEP_1` выдан) и в `OTHER_STREAM` (`STEP_2` выполнен) → `STEP_1` виден, `STEP_2` в `STREAM` — `ACCESS_DENIED` (замок по записи потока, а не по любой живой), в обоих порядках записей.
- S3. `get-stream-lesson-steps.uc.test.ts`: живые записи в `STREAM` и `OTHER_STREAM` → шаги потока `STREAM` отдаются; живая запись только в `OTHER_STREAM` → `ACCESS_DENIED`, курс не спрашивается (расширяет `:127`).

**Удаления (приёмка 6, остаток):**
- `bunx dmg-core who-calls getActiveStudent` и `getStudentByUser` — «нет узла»; `who-calls canReadActive` — «нет узла».
- `grep -rnE "getActiveStudent|getStudentByUser|GetActiveStudentUcDef|GetStudentByUserUcDef|canReadActive|hasLiveEnrollment|activeStreamId|ALREADY_STUDYING" platform backend frontend runners scripts --exclude-dir=data-capsule --exclude-dir=node_modules` пуст (`runners/u7-bot/tests/fixtures/data-capsule` — замороженная история, расхождение 4).
- `bun run graph`, `bun run docs:gen`, `bun run check` зелёные. Рост числа тестов объясняется F1–F5, K1–K3, E1, S1–S3; падение — строками таблицы TST-08.

## Режим

«Стандарт» оставить: меняется поведение экранов (кнопка «Записаться»), состав UC, добавляется проверка ФР-4. Независимые тесты до кода — часть проверки брифа. Неизвестных, которые снимает только запуск, нет (критерий ФР-4 и перечень удалений прогнаны по `OpenSchoolAppDef` и графу при составлении брифа), поэтому спайк не нужен. Ревью — `dmg-reviewer`, Opus.

## Решения оркестратора по брифу (2026-12-09)

Все тактические решения раздела «Открытые вопросы» приняты как в брифе: примеры `otherStream` и `liveEnrollment` остаются с новыми данными; подсказка про слово — без условия живой записи; тест ФР-4 — `platform/domain/src/stream/student/single-record-reads.test.ts` над `StreamModuleDef.useCases` с критерием по агрегату `student`; `stream.md:85` правится в Ф2; `study-outcome` берёт `studentId` из ответа `enrollStudent`. Приёмка Ф2 в плане: `grep` с `--exclude-dir=data-capsule` (замороженная капсула бота). Ручная проверка Ф2 — только карточка и экран записи («Моя учёба» со списком — Ф3).

## Отчёт `dmg-test-designer` (Red, 2026-12-09)

Прогон затронутых файлов: 234 pass / 16 fail, все 16 красных — по существу; `tsc` чист.
- **Red:** `stream-card.scode.test.ts` — 7 (K1, K2, K3 ×3, K4, «студент этого потока» без `activeStreamId`); `stream-enroll.scode.test.ts` — 7 (три `toStrictEqual` без `hasLiveEnrollment`, E1 ×2, E3, «живая запись в другом потоке»); `single-record-reads.test.ts` — F4 (в сообщении `getStudentByUser`, `getActiveStudent`); `stream.module.student.test.ts` — «состав» без двух UC.
- **Характеризация (зелёные сразу):** S1 (`set-next-preference`, 2), S2 (`get-stream-step`, оба порядка), S3 (`get-stream-lesson-steps`, 2); F1–F3 и белый список; F5 (`school-student.dqs.test.ts`; красная проба временным `liveRecord()` упала «метод liveRecord отдал не список и не boolean», откатана).
- **Правка данных вида:** `stream-enroll.view.test.ts` — убран `hasLiveEnrollment` и две строки `test.each` (E4).
- **Удалены:** `stream-card.scode.test.ts` — «ответ без потока»; `stream-enroll.scode.test.ts` — 5 (`ALREADY_STUDYING` в `blockReason`, два «закрытый важнее живой», дубль порядка `LEFT_THIS_STREAM`, «закрытый поток важнее живой записи — причина как у карточки»).
- **Оставлено авторам:** файлы тестов двух UC; describe `canReadActive` в `student.policy.test.ts`; ответы `GetActiveStudentUcDef` в `streams-world.test-kit.ts:587` и `learning-world.test-kit.ts:762`; упоминания в `stream-enrolled.scode.test.ts:20,70`, `stream-program.scode.test.ts:143-147` (удалить тест), `study-hub.scode.test.ts:1446,1469`, `enrollment-request.scode.test.ts:26`; e2e бота и снимки.
- **Отклонение:** K1–K3 строятся через `withActive(VIEWER, OTHER)` — старый ответ мира `getActiveStudent` читает только карту `active`, иначе K1 был бы зелёным. В мире у `student()` всегда `uuid = STUDENT_RECORD`, поэтому K2 различает записи двух потоков только наличием записи, не по id — замечание ревьюеру.

## Отчёт исполнителя e2e (flash, `me-F2-e2e`, 2026-12-09)

`$0.053`, 39 ходов, hit 97%. Три e2e бота переведены: `streams-enroll` — `studentIn(world, tg, streamId)` на `GetStudentInStreamUcDef`, константа `ACTIVE_STREAM`, в тесте 6 `streamId` из ответа `CreateStreamUcDef`; `streams-group` — `recordOf` по `STREAM_ID`; `study-outcome` — `studentId` из ответа `enrollStudent` с сужением по `outcome`. 73 pass. **Отклонение:** в тестах 10 и 13 запись потока теперь есть (заявка, отклонённая заявка), `toBeUndefined()` невозможен — исполнитель поставил `inProgress: false`, оркестратор усилил до точного `status: 'requested'` / `'declined'`.

## Отчёт `dmg-ui-author` (экраны, 2026-12-09)

Решения 1–6 выполнены. Снимки — ровно два переворота: `streamCard otherStream` (появилась «📝 Записаться»), `streamEnroll liveEnrollment` (нет «Ты уже учишься в другом потоке», кнопки «[📝 Записаться] [К потоку]»). Удалён тест `stream-program.scode.test.ts` «getActiveStudent не зовётся»; проверки `callsOf(getActiveStudent) = []` в `stream-enrolled` и `study-hub` убраны с UC. Оркестратор удалил три строки `'<поле>' in data` (`hasLiveEnrollment`, `activeStreamId` ×2) в red-тестах: поле удалено из типа, держит `tsc`; иначе grep приёмки не пуст.

## Отчёт исполнителя удаления (flash, `me-F2-api`, 2026-12-09)

`$0.047`, 47 ходов, hit 98%. Удалены два UC (домен, backend, тесты), Policy `canReadActive` с `isActiveSelf` и `ActiveStudentCtx`, `ALREADY_STUDYING`; `stream.md:85`; `graph` (639 узлов), `docs:gen` (страницы двух UC удалены). `single-record-reads.test.ts` позеленел без правок. **Отклонение:** из комментария `stream-enroll.scode.test.ts:28` убран маркер «(ФР-4)» — `arch:check` (C-DEBT-62). **Сомнение исполнителя** (признак ФР-N ловит комментарии тестов и UI) — не в рамках трека. Проверка оркестратора: grep приёмки пуст, `bun run check` зелёный — 7059 pass / 0 fail, 377 снимков.

## Отчёт `dmg-reviewer` (ревью `7684d10..4903a7b`, 2026-12-09)

Блокеров нет; вердикт — принять после правок. Замечания:
1. (важно, CODE-04) «ФР-4» в коде: `single-record-reads.test.ts:7,89,133`, `school-student.dqs.test.ts:97` — C-DEBT-62 их не ловит (файлы в «Месте» долга).
2. (важно, рекомендация) критерий проверки ФР-4 пропускает caller-форму «моя запись» (вход `{}`, выход `{ student?: StudentView }`). Новый критерий: запрос; во входе нет `streamId`/`schoolId`/`studentId`; выход — `StudentView` или объект с полем, чей `base(...) === base(StudentView)`. По всему `OpenSchoolAppDef` 0 срабатываний, ловит воссозданные оба UC и `getMyStudent({})`; снимает ограничение (б), привязка к `StudentArDef` не нужна.
3. (мелочь, MAN-01) `stream-enroll.screen.ts:127` — описание `openJoin` не дополнено.
4. (мелочь) `stream-enroll.scode.ts:32` — JSDoc «Живая запись в другом потоке на экран не влияет» — след отменённого поведения.
5. (мелочь) `streams-world.test-kit.ts:381` — «учится в другом» в JSDoc `withReinstateRefusal`.
6. (мелочь) `busyNote` — хвост `if (own !== undefined) return own; return undefined;`.
7. (мелочь) строки JSDoc длиннее 80: `stream-card.scode.ts:49`, `stream-card.screen.ts:68`, `stream-enroll.screen.ts:68`.
8. (мелочь) `streams-enroll.e2e.test.ts:106-115` — `studentIn` глушит ошибки в `undefined`; `getStudentInStream` без ошибок → `expectOk(...).student`.
9. (мелочь/вопрос, TST-08) K1 (`stream-card.scode.test.ts:261`) и `stream-enroll.scode.test.ts:199,420,435` по построению совпадают с «записи нет» — оставить по одному на экран (сценарий приёмки 7).
10. (мелочь) `summary.md` — счёт удалённых тестов расходится с diff.
11. (вне границ) JSDoc `get-student-in-stream.uc.ts` (домен `:5-9`, backend `:16-19`) — устаревший перечень потребителей.
12. (вне границ) `README.md:47` упоминает `getActiveStudent` — в Ф3.

Ответы: удаления полные, `docs/state/` согласован, e2e не ослаблены (10 и 13 строже), K2 с одним `uuid` достаточен (держат точный вход чтений и K3), потерянного поведения нет.

## Решения оркестратора по ревью (2026-12-09)

Пп. 1–9 и 11 — правка одним проходом (flash); п. 2 принят — критерий по `StudentView` сильнее и проходит всё приложение без белого списка; п. 9 — оставить по одному тесту на экран; п. 10 — правит оркестратор; п. 12 — в задачу «Документы» Ф3.

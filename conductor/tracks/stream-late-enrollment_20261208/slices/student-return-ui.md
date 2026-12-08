# Бриф среза: student-return-ui (Фаза 6 — возврат: экраны и уведомления)

**Назначение:** постановка среза UI Ф6 трека `stream-late-enrollment_20261208`. Ментор потока или админ возвращает выбывшего студента кнопкой «↩️ Вернуть в поток» на «Студентах потока», с подтверждением. Студент узнаёт о возврате уведомлением со своим прогрессом и ссылкой в группу. Читают `dmg-test-designer`, `dmg-ui-author`, `dmg-api-author` (только решение 1), `dmg-reviewer`.

Spec: ФР-4, ФР-6, критерии 6 и 7 по возврату. Режим «По образцу», образец — Ф5 ([бриф](./stream-request-ui.md)). Домен и backend — Ф4 ([бриф](./student-return.md)): UC `reinstateStudent`, событие `reinstated`, правило `streamRunning`, DCS `StudentReinstatementDcs`. Образцы: `enrollmentApproved` (уведомление студенту), блок заявок и действие `openRequest` на `streamStudents`, `removeCandidate` (действие с `uc`, `confirm` и `catches`).

Пути — от `/home/nur/dev/kalki/u7-school-late-enrollment`.

## Границы

- **Описание UI `platform/ui/src/streams/`:**
  - `view-stream-students/stream-students.screen.ts` — действие `reinstate`, поле данных `canReinstate`, `catches`, примеры. Файл общий с Ф5 (блок заявок, `requests` в `data`, `openRequest`), правка последовательная: блок заявок не менять.
  - новое `reinstate-student/student-reinstated.notification.ts` (папку автор сверяет по графу; запасной вариант — рядом с `view-stream-students/`).
  - `streams.ui-module.ts` (список `notifications`), `platform/ui/src/index.ts`.
- **Код и представления `frontend/streams/`:**
  - `logic/src/view-stream-students/stream-students.scode.ts` — `actions.reinstate`, `availability.reinstate`, `caught`, данные `canReinstate`.
  - новый `logic/src/reinstate-student/student-reinstated.ncode.ts`.
  - `logic/src/streams-codes.ts` — `CodeLoader.notification` (после `EnrollmentApprovedNotificationDef`, :301).
  - новый `chat/src/reinstate-student/student-reinstated.view.ts`, `chat/src/streams-chat.views.ts` (UI-06).
  - `streams-world.test-kit.ts` (литерал `getStream`, ответ `reinstateStudent`, прогресс для уведомления), `streams-students-world.test-kit.ts`.
  - `chat/src/view-stream-students/stream-students.view.ts` правки не требует: действия рисует каркас. Автор проверяет размещение кнопки под карточкой.
- **Домен и backend — единственная правка вне UI (решение 1):** `platform/domain/src/stream/stream/uc/get-stream.uc.ts` (выход, :54) и `backend/stream/src/stream/uc/get-stream.uc.ts` (:75). Однострочные правки литерала выхода `getStream` в test-kit'ах: `frontend/{learning/logic/src/learning-world,courses/logic/src/courses-invites,mentoring/logic/src/mentoring-world,peer-review/logic/src/peer-review-campaigns}.test-kit.ts`. Список — grep `acceptsEntry` по `*.test-kit.ts`, он тот же, что был в Ф5.
- **Оболочка:** `runners/u7-bot/src/ui/open-school-bot.ui-app.ts` (:~119) — одно уведомление в `notifications`; `open-school-bot.preview.test.ts` — примеры и снимки (списки явные: уведомления ~:457, `streamStudents` :513–527).
- **Домен: включить `visible: true`** у `reinstateStudent` (`platform/domain/src/stream/student/uc/reinstate-student.uc.ts:26`). Комментарий «Скрыт от UI до экрана Ф6» снять. В `platform/domain/src/stream/stream.module.student.test.ts` нет теста `visible` для этого UC: Ф4 его не закреплял (TST-09), страж — `arch:check` (UI-11). Добавить `it` рядом с :141–157 по образцу «решение по заявке» (`type: 'command'`, `callers: ['user']`, `visible: true`). Закрепляется именно переход на `true`, как в Ф5.
- **Не трогать:**
  - `dmg-core`, `dmg-ui`, `data/`.
  - Домен возврата (Ф4), в том числе `StreamAr.isRunning()` (`stream.ar.ts:370`), уже готовый.
  - `getActiveStudent`, `getStudentByUser`, `SchoolStudentDqs`, `GroupBasesDqs`.
  - Блок заявок и экран заявки Ф5, `streamEnroll`/`streamEnrolled` (решение 5).
  - `docs/state/**` — только `bun run docs:gen`.

## Решения брифа

1. **Признак «поток идёт» — в `getStream`: `canReinstate`.**
   - Сейчас в выходе только `isEnrolling` и `acceptsEntry` (набор или идёт, `get-stream.uc.ts:54–55`), «идёт» отдельно не выводится. Правило домена `streamRunning` — это `status === 'active'`, а не `acceptsEntry`.
   - Вывод «идёт» из `acceptsEntry && !isEnrolling` в UI — пересчёт домена (D-72). Он совпал бы по значению, но связал бы UI с устройством статусов.
   - Новое обязательное поле выхода `canReinstate: F.boolean('Управляет потоком и он идёт — выбывшего можно вернуть')`. Реализация: `canManage && stream.isRunning()`, образец `canComplete` (`get-stream.uc.ts:~66`). Ar не правится.
   - То же решение, что решение оркестратора 1 в Ф5 (обязательное поле, строка в test-kit'ах). `v.optional` и чтение `status` в UI отклонены по тем же причинам.
   - Одно поле заменяет и право, и допустимость: в экране `canManage` для кнопки не нужен.
2. **Признак «выбывший» — `data.student.state === 'left'`, нового признака в DQS/UC списка не нужно.**
   - `state` строит `StudyRecordStates.of` по статусу `StudentView` (`abandoned → left`, `frontend/app/src/study-record-states.ts`). `outcome.category = 'abandoned'` — тот же факт: `left` и «выбывший» совпадают 1:1. `requested`/`declined` — свои состояния, под кнопку не попадают.
   - Экран уже опирается на `left`: `result` скрыт при `left` (`stream-students.scode.ts:~146`), `hideLeft` смотрит на него же.
   - Новых полей в `getStreamProgress`, `getStudentProgress` и `StreamProgressRow` нет; шаг `dmg-api-author` — только `canReinstate`.
3. **Кнопка «↩️ Вернуть в поток» — действие `reinstate` экрана `streamStudents`.**
   - Видимость: `Visible.when(data.student?.state === 'left' && data.canReinstate)`.
   - Описание действия: `uc: ReinstateStudentUcDef`, `to: [StreamStudentsScreenDef]`, `hint`.
   - `confirm`: «Вернуть студента в поток?» с описанием «Студент получит сообщение и продолжит с прежним прогрессом» (сверить с `docs/ux.md` § 9).
   - Код: `command: ({ params, data }) => ({ streamId: params.streamId, studentId: this.shown(data).studentId })` — показанный студент берётся из данных, а не из ввода, как у `progress`/`result`.
   - Переход `done` — карточка того же студента (`StreamStudentsScreenDef.at({ streamId, studentId, ...showLeft })`): запись перечитывается, он уже «учится», блок и сводка обновлены.
   - Для ментора выбывшие скрыты, пока нет `showLeft`; кнопку он видит, открыв «🚪 Показать выбывших» или карточку по адресу. Поведение экрана не меняется.
   - Блок заявок (`requests`, `openRequest`) не меняется: кнопки заявок и возврата независимы.
4. **Отказы возврата — тексты правил, новых текстов нет (п. 7 входа 20а).**
   - `screen.catches: [StudentErrors.NOT_ABANDONED, StudentErrors.NOT_FOUND]` (UI-15: оба объявлены у UC) и `caught` → тот же адрес. Гонка двух решающих или студент уже вернулся — экран перечитывается, без тоста.
   - Не перехватываются, человек видит `label` ошибки домена: `RETURN_CLOSED` («Вернуть студента можно, пока поток идёт»), `ALREADY_STUDYING`, отказ Policy.
   - Кнопка скрыта при `!canReinstate`, поэтому `RETURN_CLOSED` достижим только по гонке (поток завершили между чтением и нажатием).
   - `ALREADY_STUDYING` на экране не предсказать (живая запись в другом потоке) — штатный отказ; текст — решение оркестратора 2.
5. **Уведомление студенту `studentReinstated`, по образцу `enrollmentApproved`.**

   | Уведомление | Событие | Получатель | Данные | Ссылка |
   |---|---|---|---|---|
   | `studentReinstated` | `StudentEvents.reinstated` (payload `{ studentId, userId, streamId }`) | `from: 'payload'`, `['userId']` | `{ streamTitle, progress?: { completed, total } }` | `StreamEnrolledScreenDef.at({ streamId })` |

   - Данные читаются от имени студента (`reads: [GetStreamUcDef, GetStudentProgressUcDef]`): название потока по `streamId`, прогресс по `studentId` из payload. `getStudentProgress` открыт `allowAll` (`get-student-progress.uc.ts:28`), чтение от имени получателя допустимо.
   - `StreamStudentCard` (общая часть уведомлений ментору о студенте) не используется и не расширяется: имя студента в этом тексте не нужно. Код — свой `ncode` по образцу `enrollment-approved.ncode.ts`: `GetStreamUcDef`, затем прогресс.
   - Ссылка — `streamEnrolled`: там «👥 Войти в группу» (`GetGroupInvite` по `GroupBasesDqs`, основание `studying` у `active`) и «🎓 Моя учёба». `studentExclusion` исключает студента из группы по `abandoned` (`open-school-student-group.community.ts:66–75`); после возврата основание `studying` снова есть, ссылка школы отдаётся, вход — через заявку, которую бот одобряет сам. Отдельной ветки нет (п. 5 входа 20а). Закрепляет тест сборки Ф4 (`runners/assembly/tests/u7-app.student.test.ts`), в UI не дублируется.
   - `streamEnrolled` для `active` (Ф5) уже показывает «Поток идёт с …» и «Войти в группу»; для возвращённого не меняется.
   - Прогресс: из `progress.module { completed, total }` (`ProgressVo`, `get-student-progress.uc.ts`, `student.types.ts:71`). Своей арифметики нет (DOM-18, D-72).
   - Чтение прогресса отказало или `progress` отсутствует — уведомление доставляется без строки о прогрессе (поле опционально): возврат важнее счётчика. Отказ чтения потока — отказ загрузки (как у `enrollmentApproved`).
   - Текст (по `ux.md` § 4 и § 9): «↩️ Ментор вернул тебя в поток «X». Прогресс сохранён: пройдено N из M шагов. Группа и учёба — по кнопке.» Без `progress` вторая фраза опускается.
   - Название потока экранируется MarkdownV2 (как у `enrollmentApproved`): примеры `markdown` и `long`.
   - Действий у уведомления нет; ER и доставщик не нужны (`UiNotifier` связывает событие, получателя и текст по Def).
6. **Что не делается.**
   - Уведомление ментору о возврате не добавляется: возврат делает он сам; возврат админом — аудит Ф7.
   - Отдельного экрана возврата нет (spec «За рамками»).
   - Возврат из хаба «Моя учёба» и мост `study-record-states` не трогаются.
7. **Файлы и генератор.** Заготовки — `bun run gen` без `--write`, имена — NM-01 (`scripts/ui-file-names.test.ts`). Реестры: `streams.ui-module.ts`, `platform/ui/src/index.ts`, `streams-codes.ts`, `streams-chat.views.ts` (UI-06), `open-school-bot.ui-app.ts`. `visible: true` без подключённого экрана роняет граф по UI-11: UC, кнопка и реестры — одним коммитом.
8. **Примеры и снимки (критерий 7).**
   - `streamStudents`: `left` — кнопка есть (`canReinstate: true`); новый `leftClosed` — поток не идёт (`canReinstate: false`, кнопки нет). Остальные примеры — поле `canReinstate` (обязательное). Список :513–527 — добавить `leftClosed`.
   - `studentReinstated`: «возвращён» с прогрессом, «без прогресса», `long`, `markdown`. В список снимков уведомлений (~:457) — явно.
   - Подтверждение (`confirm`) в снимок экрана не попадает — его закрепляет тест действия (`kind: 'confirm'`).

## Решения оркестратора (по вопросам черновика, 2026-12-08)

1. **Прогресс в уведомлении — A:** «Прогресс сохранён: пройдено N из M шагов» из `module.completed/total`, число от домена. «Ты на шаге completed+1» — арифметика UI (D-72), ложна при зачтённых шагах впереди; позиция «проект/урок/шаг» через `stepId` — лишний запрос. Формулировка ФР-6 в spec поправлена.
2. **`ALREADY_STUDYING` для ментора — A:** текст правила («Вы уже проходите обучение в другом потоке») адресован студенту, но новых текстов не пишем (п. 7 входа 20а); экран не перехватывает. Хвост — в `summary-tails.md` (Ф7): п. 20а это правило переписывает.
3. **Заголовок `streamEnrolled` для возвращённого — A:** «🎉 Запись на поток прошла!» оставляем (экран Ф5, видят и одобренные заявки); контекст даёт текст уведомления. Хвост — в `summary-tails.md`.
4. **`canReinstate` в `getStream` — принято** (решение брифа 1), как `acceptsEntry` в Ф5.

## Шаги

- **`dmg-test-designer` (Red, Sonnet):** написать, запустить, убедиться, что падают.
  - `getStream` (домен UC и backend, флаговая матрица `backend/stream/src/stream/uc/get-stream.flags.uc.test.ts`): `canReinstate` — `true` у ментора и админа в `active`; `false` у студента и гостя; `false` у управляющего в `enrollment`, `completed`, `archived`.
  - `stream-students.scode.test`:
    - у выбывшего (`left`) при `canReinstate` — «Вернуть в поток» видна;
    - у учащегося, у `advanced`/`notAdvanced`/`unfinished`, при `canReinstate: false` и у не-ментора — скрыта;
    - действие `reinstate`: `command` с `streamId` из адреса и `studentId` показанного студента (не из ввода); `kind: 'confirm'` и текст подтверждения; переход после выполнения — карточка того же студента (с `showLeft`, когда он в адресе); `NOT_ABANDONED`/`NOT_FOUND` — перечитывание; `RETURN_CLOSED`/`ALREADY_STUDYING` не перехвачены (по коду ошибки, не тексту — п. 6 входа 20а);
    - блок заявок и листание не затронуты.
  - `student-reinstated.ncode.test`: данные `{ streamTitle, progress }`; отказ прогресса — данные без `progress`; нет потока — отказ загрузки; получатель — `userId` из payload; ссылка — `streamEnrolled` с `streamId` из payload.
  - `student-reinstated.view.test`: текст с «N из M» из данных (число — из `progress`, не из вычисления); без `progress` — без фразы о прогрессе; название с MarkdownV2 и длинное — экранировано, в пределах сообщения.
  - Перечни: `stream.module.student.test.ts` — `reinstateStudent` `visible: true`; `open-school-bot.preview.test.ts` — новые примеры и снимки. Тесты состава Def в `*.ncode.test.ts` не пишутся (TST-09, решение ревью Ф5).
  - E2E (`runners/u7-bot/tests/e2e/streams-enroll.e2e.test.ts`, продолжение блока заявки, или соседний файл — по готовым помощникам Ф5): ментор в «Студентах потока» («Показать выбывших») видит выбывшего и «↩️ Вернуть в поток»; нажатие с подтверждением возвращает запись (учится); студент получил «Ментор вернул тебя…», по ссылке видит «Поток идёт» и «Войти в группу». E2E не выходит молча (`return` без проверки — замечание ревью Ф5).
  - **Судьба тестов (TST-08):** `stream-students.scode.test.ts` и `streams-world.test-kit.ts` пересматриваются целиком. Тест «`result` скрыт у выбывшего» остаётся (другое действие). Логика «выбывший → кнопка» проверяется в одном месте — доступность действия. Каждое удаление — строкой «что защищал → где покрыто» в отчёте (оркестратор переносит в `summary.md`).
- **`dmg-api-author` (Sonnet):** `canReinstate` в выходе `getStream` (домен Def + `backend/stream/src/stream/uc/get-stream.uc.ts`), `visible: true` у `reinstateStudent`, комментарий снять. Backend UC `reinstateStudent` уже есть (Ф4).
- **`dmg-ui-author` (Green, Sonnet):** описание, код и представления по решениям 3–8; реестры по решению 7; строка `canReinstate` в test-kit'ах других модулей; `bun run docs:gen`; гейт; `bun run check`.
- **`dmg-reviewer` (Sonnet):** UI-правила (раздел «Правила»), формулировки по `ux.md` § 4 и § 9, тексты отказов, совпадение с примерами, судьба тестов. Diff трогает допуск UC (`visible`) — вместе с ревью `dmg-security-auditor`.

## Было → станет

| Путь | Было | Станет |
|---|---|---|
| Ментор, «Студенты потока», выбывший | кнопки возврата нет; возврат — ручная правка `students.json` | «↩️ Вернуть в поток» с подтверждением; запись `active` с прежним прогрессом |
| Ментор, поток не идёт или не его | — | кнопки нет |
| Ментор, гонка / студент уже вернулся | — | экран перечитывается |
| Ментор, поток завершён во время нажатия | — | текст `RETURN_CLOSED` |
| Студент, возврат | молчание | «↩️ Ментор вернул тебя в поток «…». Прогресс сохранён: пройдено N из M шагов.» + ссылка на «Вы записаны» с группой и «Моя учёба» |
| `getStream` | `isEnrolling`, `acceptsEntry` | + `canReinstate` |
| `reinstateStudent` | `visible: false` | `visible: true`, экран вызывает |

## Сохраняемое поведение

- Блок заявок на «Студентах потока» (потолок 3, `openRequest`), листание, сводка, `summary.total`, `result`/`history`/`compare`/`showLeft`/`hideLeft` — без изменений.
- `streamEnrolled` для `active`/`enrolled`/`requested`, `streamEnroll`, приглашение на поток — без изменений.
- Отказы Policy и правил домена (`RETURN_CLOSED`, `ALREADY_STUDYING`, `NOT_ABANDONED`) — тексты не меняются, новых текстов «уже учишься» нет.
- `getActiveStudent`, `getStudentByUser` — `git diff` пуст.
- **Тесты, закрепляющие состав:**
  - `platform/domain/src/stream/stream.module.student.test.ts` — перечень UC (`:25` `reinstateStudent`) остаётся, добавляется проверка `visible`;
  - `backend/stream/src/stream/uc/get-stream.flags.uc.test.ts` — флаговая матрица;
  - `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts` — действия и доступность (`openRequest`, `prev`/`next`, `result` …);
  - test-kit'ы `learning`, `courses`, `mentoring`, `peer-review`, `streams` — литерал `getStream` (проверять `tsc`);
  - `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` и снимки — один новый пример экрана и четыре примера уведомления; изменение снимка примера `left` ожидаемо (кнопка), остальные примеры `streamStudents` не меняются.
  - Состав событий и уведомлений в `open-school-bot.ui-app.ts` — проверить `arch:check`.

## Внешние зависимости

- Чтения домена: `getStream` (+ `canReinstate`), `getStudentProgress` (`allowAll`, `visible: true`), `getGroupInvite`, `getStreamProgress`, `getUsersByIds`.
- События: `StudentEvents.reinstated` (Ф4; потребитель в UI — одно уведомление этого среза).
- Команды: `ReinstateStudentUcDef` (`callers: ['user']`) — вызывает экран.
- Новых `dependsOn` нет; чужие модули (`wish`, `peer-review`) не затрагиваются.

## Сверка с «Вход от п. 20а»

| П. | Место в Ф6 | Как соблюдено |
|---|---|---|
| 1 | не вызывает правила | `reinstateStudent` с `notStudyingElsewhere` — Ф4; экран только вызывает UC |
| 2 | не касается | признаков «занят» не вводится |
| 3 | кнопка, уведомление | запись по `studentId` показанного студента и из payload (`reinstated.studentId`); `getActiveStudent`/`getStudentByUser` не используются; `canReinstate` — по потоку |
| 4 | не касается | ФР-7 — правило потока Ф3/Ф4 |
| 5 | уведомление, `streamEnrolled` | группа — через `GroupBasesDqs` (`studying`), отдельной ветки нет; `studentExclusion` не отменяется |
| 6 | тесты `reinstate` | `ALREADY_STUDYING` — по коду, не по тексту |
| 7 | отказы возврата | `label` ошибок домена, нового текста «уже учишься» нет |
| 8 | `streamEnrolled` | без изменений: состояние из `getStudentInStream` (Ф5) |
| 9 | не касается | наследие не расширяется |

## Правила (ID)

- `dmg-ui`: UI-01 (`callers`), UI-02/03/05/07/24 (достижимость и связь; кнопка — действие уже достижимого экрана), UI-06 (реестры), UI-11 (`visible: true` — вместе с экраном), UI-12, UI-13/14 (тексты и `description`), UI-15 (`catches` объявлены у UC), UI-19, UI-20 (примеры проходят схемы), UI-36 (ссылка из `streams` в свой `streamEnrolled`), слои UI-28…34.
- Проект: D-72 (признак «идёт» — от домена), DOM-18 (прогресс — домена), ERR-07, NM-01, TST-08/09, CODE-04, D-OS-7; TDD; `bun run check`.

## Документы

- `docs/state/**` — только `bun run docs:gen`.
- `docs/ux.md` — не меняется; формулировки сверяются с § 4 и § 9.
- `platform/domain/docs/stream.md` § 2 — не меняется: `canReinstate` описан в `description` UC `getStream`.
- `docs/architecture/ui-module.md` — правка не требуется.
- `docs:impact` в u7-school нет (хвост Ф4); `dmg-core` срез не правит.

## Критерии приёмки

1. `bun run check` зелёный; `arch:check` (UI-11) зелёный; удалённые и слитые тесты — в `summary.md` строками «что защищал → где покрыто».
2. «↩️ Вернуть в поток» видна у выбывшего, только у управляющего потоком и только при идущем потоке; скрыта у учащегося, завершившего, в наборе, `completed`/`archived` и у не-ментора (критерий 6 spec).
3. Нажатие показывает подтверждение; после подтверждения запись `active` с прежним прогрессом, карточка перечитана, уведомление отправлено.
4. Отказы: гонка (`NOT_ABANDONED`, `NOT_FOUND`) — перечитывание; `RETURN_CLOSED`, `ALREADY_STUDYING`, отказ Policy — тексты правил (тестируются по коду ошибки).
5. Студент получает «↩️ Ментор вернул тебя в поток…» с «пройдено N из M шагов» и ссылкой на «Вы записаны» с «Войти в группу» и «Моя учёба». Без прогресса — уведомление приходит, фраза о нём опущена.
6. `visible: true` у `reinstateStudent` закреплено тестом; граф зелёный.
7. `getActiveStudent`, `getStudentByUser` не изменены; у возвращённого основание группы — `studying`, не отдельная ветка.
8. Снимки (критерий 7 spec): «Студенты потока» с кнопкой возврата (`left`) и без неё (`leftClosed`), четыре примера уведомления; E2E «выбывший → вернуть → студент получил сообщение и группу» зелёный.

## Расхождения spec ↔ код

- **ФР-6 «ты на шаге N из M»:** шага «N из M» в данных нет — есть `progress.module.completed/total`. Решение оркестратора 1: «пройдено N из M шагов»; ФР-6 поправлена.
- **ФР-4 «поток идёт» как условие кнопки:** `getStream` не отдаёт признака «идёт» — решение 1 (`canReinstate`).
- **ФР-6 «ссылка в группу»:** URL-кнопки у уведомления нет (`NotificationPresenter` отдаёт текст) — ссылка на `streamEnrolled`, как у `enrollmentApproved` (та же схема, что в Ф5).
- **ФР-4 «на „Студентах потока“ у выбывшего»:** выбывшие скрыты без `showLeft` — кнопка видна, когда открыта карточка выбывшего.
- **Критерий 7 «кнопка возврата с подтверждением на снимке»:** `confirm` в снимок экрана не попадает; кнопка — на снимке, подтверждение — в тесте действия.

## Передача в Ф7

- Аудит уведомлений ментора: возврат админом ментора потока не уведомляет; решение заявки админом — то же (Ф5).
- Хвосты: текст `ALREADY_STUDYING` для ментора, заголовок `streamEnrolled` для возвращённого (решения оркестратора 2, 3).
- Сомнение брифа: при росте уведомлений студенту (`enrollmentApproved`, `studentReinstated`) — общая «часть для студента» (чтение `GetStreamUcDef`) по образцу `StreamStudentCard`; выгода — меньше дублей, цена — ещё класс.

## Отчёты

### Бриф — `dmg-tech-lead` (Sonnet)

Готово; файлов не менял. Четыре вопроса оркестратору (прогресс в уведомлении, текст `ALREADY_STUDYING`, заголовок `streamEnrolled`, `canReinstate`) — решены выше. Навигация: событие `reinstated` → `platform/domain/src/stream/student/student.events.ts:119`; прогресс → `get-student-progress.uc.ts`; `isRunning()` → `stream.ar.ts:370`.

### Red — `dmg-test-designer` (Sonnet)

Red по файлам: `get-stream.flags.uc.test.ts` 10 из 35 (`canReinstate`: ментор/админ в `active` — `true`; студент, гость, чужой ментор, организатор; `enrollment`/`completed`/`archived` — `false`; расхождение с `acceptsEntry` в наборе); `stream.module.student.test.ts` 1 (`visible: true`); `stream-students.scode.test.ts` 12 из 87 (доступность `left`+`canReinstate`, `confirm` и тексты, `command` со `studentId` показанного, переход с/без `showLeft`, `NOT_ABANDONED`/`NOT_FOUND` — `stayed` с перечитыванием, `RETURN_CLOSED`/`ALREADY_STUDYING`/`ACCESS_DENIED` — `refused` по коду, соседство с заявками и листанием); новые `student-reinstated.ncode.test.ts` (5) и `student-reinstated.view.test.ts` (3) — нет модуля; `open-school-bot.preview.test.ts` — нет экспорта `StudentReinstatedNotificationDef` (примеры `reinstated`, `noProgress`, `long`, `markdown`, `leftClosed`); E2E `streams-enroll.e2e.test.ts` 14–18 (кнопка у выбывшего, подтверждение «Нет»/«Да», уведомление и ссылка с группой, админ на чужом потоке). Оркестратор: `bun test` по трём пакетам — 785 pass / 25 fail + 2 «нет модуля».

Судьба тестов: 75 прежних `stream-students.scode.test.ts` — оставлены (дублей нет); `worldOf` — третий параметр `canReinstate`; `streams-world.test-kit.ts` — `canReinstate` в `streamOf`/`Moves`/`answerCommand`, ответ и отказы `reinstateStudent`. Удалённых тестов нет. Строку `canReinstate` в test-kit'ы `learning`, `courses`, `mentoring`, `peer-review` добавляет автор. Экранирование и длина — только снимками (экранирует каркас).

### Green — `dmg-api-author` (Sonnet)

`canReinstate` в выходе `getStream` (домен Def; backend — `canManage && stream.isRunning()`), строка `canReinstate: false` в test-kit'ах `learning`, `courses`, `mentoring`, `peer-review`; `visible: true` у `reinstateStudent`, комментарий снят. 42 pass / 0 fail по двум файлам, `tsc` — только ожидаемые ошибки UI.

### Green UI — `dmg-ui-author` (Sonnet)

Действие `reinstate` на `streamStudents` («↩️ Вернуть в поток», `confirm` «Вернуть студента в поток?» / «Студент получит сообщение и продолжит с прежним прогрессом», `catches` `NOT_ABANDONED`/`NOT_FOUND`, `done` и `caught` — карточка того же студента); уведомление `studentReinstated` (Def, ncode, view, реестры); снимки: `left` — только вставка кнопки, новые `leftClosed` и 4 примера уведомления; `docs:gen`. Файлы — руками по образцу, без `bun run gen`.

**Эскалация:** два red-теста ждали `moved` на адрес, равный текущему; `dmg-ui` (`action-run.ts:176–181`) даёт `stay` — оркестратор проверил код и вернул правку `dmg-test-designer`: в двух тестах `stayed` с перечитыванием, добавлен тест «адрес без студента → `moved` на карточку». Оркестратор: гейт зелёный, `bun run check` — 6953 pass / 0 fail, 372 снимка; коммит 1e06292.

### Безопасность — `dmg-security-auditor` (Sonnet)

0 error, 0 major. Подмена `streamId`/`studentId` закрыта в UC (`belongsToStream` → `NOT_FOUND`, Policy `mentorOrAdmin` по загруженному потоку); уведомление отдаёт только название потока и счётчики, получатель — `userId` записи из payload; `visible: true` допуск не меняет. Minor: отказ `getStream` при загрузке уведомления (поток удалён) — уведомление теряется без повтора; как у `enrollmentApproved`, без правки.

### Ревью — `dmg-reviewer` (Sonnet)

0 error, 0 major; 6 minor и вопрос. Взяты (e1ffdb6): TST-08 — три теста «нет кнопки при `canReinstate: false`» сведены в один (D-72 в названии), view-тест — только числа из данных и «без прогресса нет фразы» (полный текст — снимки), ncode-тест — два table-теста; CODE-04 — JSDoc экрана и test-kit; `done`/`caught` — общий член `shownCard`. Не взяты (оркестратор): точка в `confirm.description` — текст по брифу; «Ментор вернул тебя» при возврате админом — как «Ментор снял тебя» (`ux.md` § 9); дубль `count` в `student-reinstated.notification.ts` и `stream-students.screen.ts` — в Ф7. Дубль вне границ — нет. Оркестратор: `bun run check` — 6951 pass / 0 fail, 372 снимка; `docs:gen` без diff.

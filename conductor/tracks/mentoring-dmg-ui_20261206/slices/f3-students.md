# Бриф среза: mentoring-dmg-ui / Ф3 «Список студентов в `streams`, «🏁» и снятие ментором» (Р-6, Р-10, Р-15, Р-17, Р-19, ФР-4, ФР-6)

Черновик `dmg-tech-lead` (Sonnet `high`), 2026-12-06, написан до реализации Ф1 и Ф2; приёмка — Opus (оркестратор) с поправками:
- **Д-6 перенесён сюда из Ф1** (правило домена + текст + e2e — один срез; Р12 брифа Ф1);
- C-DEBT-53 закрывается после Ф5 (расхождение 4).

Опора: [Ф1](./f1-domain.md) (`getStreamProgress`, `standing`), [Ф2](./f2-progress.md) (сторис `viewStudentProgress`, экран `studyProgress`, адрес `{ studentId }`, label «📊 Прогресс студента»), [прескан](./prescan-f3-f5.md), `docs/ux.md` § 9 (D-OS-10). Ф3 стартует после Ф1 и Ф2 в коде.

## Расхождения с планом и разведкой

1. **Страница и фильтр — `params` адреса, а не `state`.** Образцы: `reviewHub`, `scopeReviews` (`page` в `params`, `prev`/`next`), `streamCatalog` (`v.optional(v.boolean())` — флаг фильтра, `stream-catalog.screen.ts:30-43`); `dmg-ui` «Список, страница, фильтр» — параметры в адресе (D-UI-76). `/link` и перезагрузка открывают ту же страницу. `ListPlace` не годится.
2. **`studentId` в `data` «🏁» не нужен** — ссылка из `payload` (образец `candidate-notice.ncode.ts:50-58`).
3. **Выход `students` карточки потока получает `to` уже в Ф3**; `myStreams` — Ф4/Ф5.
4. **C-DEBT-53 в Ф3 не закрывается:** `lagById` в `controllers/shared/student-rows.ts` живёт до Ф5. Закрытие — после Ф5 (строки плана Ф3/Ф6 поправлены оркестратором).

## Сверка с кодом после Ф1/Ф2 (оркестратор, Opus, 2026-12-06)

1. **`GetStreamProgressUcDef`** (`platform/domain/src/stream/stream/uc/get-stream-progress.uc.ts`, VO — `stream-progress.types.ts`): `standing` — ровно 8 значений решения 7 (`critical`, `awaiting_outcome`, `lagging`, `on_track`, `passed`, `not_mastered`, `unfinished`, `left`); `summary` — `total`, `studying` (включая ждущих), `left`, `passed`, `notMastered`, `unfinished`, `awaitingOutcome` — хватает решению 9 без правки домена. `visible: false` — ставим `true` (0г).
2. **Строка `lag`** после Ф2 несёт `lagReason?: 'pause' | 'pace'` и `hasActivity`. Список их не использует: маркер — только по `standing`, легенда ⚠️ одна («пауза или темп ниже, чем у группы»). Выбор строк статуса Ф2 (`StudyStatus` в `frontend/learning/logic/src/shared/study-status.ts`, тексты — `StudyStatusLines`) — код модуля `learning`, `streams` его не импортирует; `StandingMarks` — свой класс в `frontend/streams/logic/src/shared/`.
3. **Карточка студента** — `StudyProgressScreenDef` (`platform/ui/src/learning/shared/study-progress.screen.ts`), адрес `{ studentId }`, сторис `ViewStudentProgressStoryDef` (`learning/view-student-progress/`). Совпадает с решениями 2, 6, 13.
4. **`programFinished`** несёт `studentId` — решение 13 без правки домена.
5. **Д-7 (`outcomeChanged`) в Ф1 сделан:** payload `studentId`, `userId`, `streamId`, `moduleId`, `outcome`, `previousOutcome`; в `emits` `CompleteStudentUcDef`. Уведомление (решение 0в) **не было в «Шагах», «Границах» и критериях** — добавлено ниже. Получатель — как у `studyOutcome` (студент по `userId`); слова итогов — те же, что у `studyOutcome` (один источник в виде, не копия).
6. **Р-16 пересмотрен Р-21** (подтверждение и постановки, и смены итога) — касается Ф4, не Ф3.
7. **CODE-04 / ARC-12:** в коде и тестах нет ссылок на бриф, фазы и решения трека («Р-15», «Ф3», «брифа», «D-OS-10») — в Ф2 `arch:check` их ловил. Описания — по смыслу.

## Границы

- **Трогаем:**
  - **Д-6, домен:** `platform/domain/src/stream/abandonment-recipients.dqs.ts` (+ тест), описание `ListAbandonmentRecipientsUcDef` (`platform/domain/src/stream/stream/uc/list-abandonment-recipients.uc.ts`), `platform/domain/docs/stream.md` (кто получает уведомление о снятии);
  - `platform/ui/src/streams/` — новая сторис и экран списка, `streams.ui-module.ts`, `view-stream/{stream-card.screen,view-stream.story}.ts`, `manage-stream/{program-finished,student-removed}.notification.ts`, `choose-next/` — новое уведомление «итог изменён» рядом со `study-outcome.notification.ts` (Д-7), `platform/ui/src/index.ts`;
  - `frontend/streams/{logic,chat}/src/` — код и вид списка, коды и виды трёх уведомлений (`programFinished`, `studentRemoved`, «итог изменён»), `stream-card.scode.ts`, реестры `streams-codes.ts`, `streams-chat.views.ts`, тесты;
  - `runners/u7-bot/src/ui/open-school-bot.ui-app.ts` (список сторис), `src/ui/*.test.ts` (снимки, дерево);
  - `runners/u7-bot/src/bridge/bridge.const.ts` — только запись выхода `students` карточки; `legacy-exits.test.ts`;
  - e2e `streams-catalog`, `mentor-management`, `study-outcome`, `streams-inactivity`.
- **Не трогаем:** прочий домен и `backend/*` (Ф1); `learning` (Ф2); `mentoring` (Ф4); `controllers/mentor/**`, `student-rows.ts`, `stream-bridge-controller.ts` с `monitorPath`, `mentor-stream-codes.ts` (Ф5); `dmg-core`/`dmg-ui`, `data/`.
- **Данные не меняются.** Новых связей модулей нет.

## Решения брифа

| # | Решение | Почему / как переиграть |
|---|---|---|
| 0 | **Д-6:** `AbandonmentRecipientsDqs.recipients` — при `who: 'mentor'` и `cause: 'by_mentor'` → `[{ userId }]`, как при `inactivity`; в `abandonment-recipients.dqs.test.ts` случай `['mentor','by_mentor']` уходит из `it.each` «сообщать некому» в отдельный тест «адресат — студент»; `description` UC правится. | Р-15 spec |
| 0а | **Д-6, порядок внутри Ф3:** домен (red → green) → `studentRemoved` (ncode, view, примеры) → e2e. Шапка-док `AbandonmentRecipientsDqs` («снят по решению ментора — никому») переписывается; `list-abandonment-recipients.uc.test.ts` — + случай `by_mentor` (сейчас в нём три теста, «пусто» не закрепляет). Исполнитель домена — Sonnet (правка по образцу соседней ветки). | Зависимость данных |
| 0б | **Между Ф3 и Ф4:** «🔴 забросил» старого монитора (`by_mentor`) уже даёт студенту новый текст; «⛔» (`monitor.ts:533`, `inactivity`) — прежний «за бездействие», хотя решил ментор. В Ф4 хаб снимает всегда `by_mentor` — разночтение уходит с удалением монитора (Ф5). | Известное, не задача |
| 0в | **Д-7, уведомление «итог изменён» (Р-21 spec):** на событие смены итога из Ф1 — уведомление студенту рядом с `studyOutcome` (`platform/ui/src/streams/choose-next/study-outcome.notification.ts`): «🎓 Итог по модулю «…» изменён: {новый итог}» со ссылкой, как у `studyOutcome`; тексты — по D-OS-10. Отдельный Def на новое событие (у `studyOutcome` событие `completed`). Red, примеры, снимки, e2e (`study-outcome.e2e.test.ts`: смена итога → студенту одно новое сообщение). | Р-21 |
| 0г | **`GetStreamProgressUcDef.visible: true`** — экран-потребитель появляется здесь (UI-11; в Ф1 — `false`). | UI-11 |
| 1 | **Новая сторис `viewStreamStudents`** (`start` — экран `streamStudents`, `callers: ['user']`), `platform/ui/src/streams/view-students/`. | Экран — `start`: на него ведёт хаб Ф4 из чужого модуля (UI-03/UI-36). Образец — `viewProgram`, `readScopeReviews` |
| 2 | **Связи:** `viewStream.leads` += `viewStreamStudents` (UI-24); `viewStreamStudents.leads` = `[ViewStudentProgressStoryDef, ViewStreamStoryDef]`. | UI-03, UI-24, UI-35 |
| 3 | **Карточка потока:** действие `students` получает `to: [StreamStudentsScreenDef]`; выход `students` и исход `students` сторис `viewStream` удаляются; запись в `LEGACY_EXIT_CODES` (`bridge.const.ts:178-187`) — тоже. | `bridge.const.test.ts` — совпадение выходов и моста |
| 4 | **Адрес:** `{ streamId, page?, showLeft? }` (`v.strictObject`; канонический — без `page`, `showLeft`). Номер за концом — последняя, фактическая — в `data.page` (как `reviewHub`). Размер страницы — константа 20 класса кода. Смена фильтра сбрасывает страницу. | D-UI-76 |
| 5 | **Чтения:** `GetStreamUcDef` (название), `GetStreamProgressUcDef` (ровно один раз), `GetUsersByIdsUcDef` (один вызов по пользователям страницы). `GetStreamMembers`, `GetStudentProgress` в `reads` нет. | ФР-4, критерий 4 |
| 6 | **Строка** — действие `open` (`row: { list: 'students', key: 'studentId', label: 'label' }`, `input { studentId }`, `to: [StudyProgressScreenDef]`, UI-38). Подпись «{маркер} {имя} — N%» собирает класс кода: имя усекается так, чтобы подпись уложилась в `ROW_LABEL_LIMIT` (44) и процент не потерялся. Имени нет — «Студент». | Образец `streamCatalog` |
| 7 | **Маркер и легенда — класс `StandingMarks`** в `frontend/streams/logic/src/shared/` (образец `StreamStatusMarks`): `standing` → 🛑 ⏳ ⚠️ 🏃 ✅ 🟡 ❌ 🚫; легенда — `data.legend` только по символам показанной страницы. Порядок — из ответа UC, экран не сортирует. | Р-6, DOM-18 |
| 8 | **Легенда — мягкие тексты (D-OS-10):** 🛑 долгая пауза · ⏳ программа пройдена, ждёт итога · ⚠️ пауза или темп ниже, чем у группы · 🏃 учится в темпе · ✅ модуль пройден · 🟡 пройден, но не освоен · ❌ модуль не пройден · 🚫 выбыл. Слов «отстаёт», «критическое», «кандидат на снятие» нет — тест. | Р-17, `ux.md` § 9. «выбыл» против «ушёл» (`stream.md` § 5) — сверка в Ф6 |
| 9 | **Шапка:** «👥 Студенты — «{название}»»; «Студентов N, учатся M, выбыли P»; строка итогов — только ненулевые: «⏳ ждут итога», «✅ модуль пройден», «🟡 пройден, но не освоен», «❌ не пройден». По всему потоку, не по странице и фильтру. Страниц больше одной — «Страница k из n». | Р-6, критерий 4 |
| 10 | **Фильтр «выбывшие»:** скрывается только 🚫; окончившие (✅ 🟡 ❌) и ждущие итога видны всегда. По умолчанию выбывшие скрыты; «🚪 Показать выбывших» / «🙈 Скрыть выбывших» — только при `summary.left > 0`. | Старый список скрывал и окончивших — потеря видимости итогов |
| 11 | **Состояния:** потока нет — отказ текстом (`NOT_FOUND`); `total = 0` — «Студентов пока нет»; все выбыли и скрыты — «Все студенты выбыли» с «🚪 Показать выбывших». Кнопок ⛔ / ✅ / 🔄 нет. | Р-6 |
| 12 | **Навигация:** `prev`/`next` скрыты на краях; «⬅️ К потоку» → `streamCard`. «↩️ Главное меню» нет (у старого списка не было; выход потребовал бы моста). | Дёшево добавить позже |
| 13 | **«🏁»:** ссылка → `StudyProgressScreenDef.at({ studentId: payload.studentId })` (`links: () => [StudyProgressScreenDef]`, UI-36). `data` и текст не меняются. Описание, шапка-док и `view` («ведёт на карточку потока») правятся. | Р-10, Р-19 |
| 14 | **Уведомление о снятии различает причину** по `payload.cause`: в `data` — `byMentor` (`v.boolean()` с описанием). `true`: «🚫 Ментор снял тебя с учёбы в потоке «{название}». Если это ошибка — напиши ментору.» `false` — прежний текст «за бездействие». Один Def, две ветки в виде; `label`, `description`, шапка-док, примеры (`byMentor: false` у `removed`, `otherStream` + новый `byMentor`). | Р-15. Второй Def на то же событие дублирует получателей |
| 15 | **Кнопка «📋 Поток» из Р-15 — ссылка на карточку потока** с подписью из label экрана `streamCard` («Карточка потока»), как у остальных уведомлений модуля. | Тактика (оркестратор принял) |
| 16 | **Старые коды** (`view-stream-mentor:students`, `mentor:monitor:students:<id>`) до Ф5 ведут в старый монитор. | Мост — Ф5 |

## Шаги

1. **`dmg-test-designer` (Sonnet `high`), red:**
   - Д-6: `abandonment-recipients.dqs.test.ts` (решение 0), `list-abandonment-recipients.uc.test.ts` (+ `by_mentor`);
   - `stream-students.scode.test.ts`: порядок и маркеры по `standing` (8); подпись строки (усечение, процент цел, «Студент»); шапка и итоги только ненулевые; фильтр (выбывшие скрыты/видны, окончившие всегда, кнопки только при `left > 0`); страницы (20, край, за концом, сброс при смене фильтра); три состояния; отказ потока; **число чтений на N = 2, 5, 25: `getStreamProgress` = 1, `getStreamMembers`/`getStudentProgress` = 0, `getUsersByIds` ≤ 1 по пользователям страницы**; `open` → `studyProgress { studentId }`; «⬅️ К потоку» → `streamCard`; легенда без «отстаёт», «критическое отставание», «кандидат на снятие»;
   - мир теста: `streams-students-world.test-kit.ts` рядом с `streams-world.test-kit.ts`;
   - `StandingMarks` и класс подписи — свои тесты;
   - `program-finished.ncode.test.ts`: ссылка `studyProgress { studentId }`;
   - `student-removed.ncode.test.ts`: `by_mentor` → `byMentor: true`, `inactivity` → `false`; чтение одно (`getStream`); вид — два текста;
   - уведомление «итог изменён» (Д-7): получатель — студент записи, одно сообщение на смену; повтор того же итога — ничего; первая постановка — только прежнее `studyOutcome`; текст с новым итогом (слова итогов — общие с `studyOutcome`); ссылка — как у `studyOutcome`; чтения;
   - `stream-card.scode.test.ts`: «Студенты» → `movedTo('streamStudents', { streamId })`;
   - снимки `open-school-bot.preview.test.ts`: примеры списка и `byMentor`; дерево `open-school-bot.ui-app.test.ts`;
   - e2e по таблице TST-08.
2. **Д-6 домен** — по готовому тесту, одна строка правила и описание: автор UI-шага (Sonnet) или оркестратор поручает `dmg-domain-author` вместе с шагом 3, если правка шире.
3. **`dmg-ui-author` (Sonnet):** заготовки — `bun run gen` (dry-run → `--write`); описание списка и сторис, `StandingMarks`, код списка, вид, реестры (`streams-codes.ts`, `streams-chat.views.ts`, `streams.ui-module.ts`, `index.ts`, `open-school-bot.ui-app.ts`), карточка и `viewStream`, запись моста, текст по `byMentor`. **flash** — примеры и снимки, ссылка и описание «🏁» (механика).
4. **`dmg-data-keeper`:** (а) старые «🏁» в чатах — ссылка на карточку остаётся рабочей; своей очереди уведомлений нет — подтвердить по коду; (б) снимки `data/conversations` на `streamCard`: действие `students` стало переходом — снимок восстанавливается, нажатие даёт новый список; (в) `data/links` — адреса прежних экранов не меняются. Живые данные не читать.
5. **Ревью (Opus):** UI-правила, читаемость графа, e2e-последствия.

## Читаемость графа

1. **Входы:** карточка потока → «👥 Студенты»; хаб Ф4 — через `leads` к `start`; `/link`; старые коды — монитор до Ф5. «🏁» → `studyProgress` — `start` `viewStudentProgress`.
2. **Общий экран:** `studyProgress` в `viewStudentProgress` и `myStudy` (Ф2); из `streams` в `learning` — только `leads` на `start`.
3. **Граф не покажет:** фильтр и страницу (`params`), видимость переключателей и листания, порядок (домен), публичность (`allowAll`). Где читать: описание экрана, примеры (`studying`, `awaiting`, `paged`, `leftHidden`, `leftShown`, `allLeft`, `empty`, `noNames`, `longest`).
4. **Прирост:** +1 сторис, +1 экран; исход `students` у `viewStream` и выход карточки удалены; числа узлов и рёбер — в отчёт автора.

## Было → станет

| Что | Было | Станет |
|---|---|---|
| «👥 Студенты» на карточке | выход в старый монитор | экран беседы `streamStudents`, адрес в `/link` |
| Шапка | «Всего: N, из них M активных, P выбывших» (окончившие — в «выбывших») + «Метрики группы» | «Студентов N, учатся M, выбыли P» + итоги, только ненулевые; ⏳ в итогах |
| Строка | кнопка + строка с прогресс-баром; ⛔ ✅ 🔄 ментору | одна кнопка «{маркер} {имя} — N%»; действия — в карточке студента |
| Порядок | 🛑 → ⚠️ → 🏃 → завершённые | 🛑 → ⏳ → ⚠️ → 🏃 → завершённые; по убыванию прогресса; из домена |
| Окончившие | скрыты по умолчанию | видны всегда; скрываются только выбывшие |
| Легенда | две, в том числе «🛑 критическое отставание, кандидат на снятие с учёбы» | одна, по символам страницы, мягкие тексты |
| Страницы | нет | по 20, «◀️ Пред.» «След. ▶️», `page` в адресе |
| Чтений на показ | ≈ 2N+1 | 3, не зависит от N |
| Имя без профиля | начало идентификатора | «Студент» |
| «🏁» ментору | ссылка на карточку потока | ссылка на «📊 Прогресс студента» |
| Ментор снял студента | студент не узнаёт | «🚫 Ментор снял тебя с учёбы в потоке «…». Если это ошибка — напиши ментору.» + «Карточка потока» |

## Сохраняемое поведение

- Список публичен: гость и студент видят те же строки (Р-4).
- Отказы домена — текстом; потока нет — отказ, не пустой список.
- За бездействие — прежний текст, ссылка на карточку, одно сообщение (`streams-inactivity.e2e:188`). Самовыход: ментору «Студент покинул учёбу», студенту ничего (`:209`).
- «🏁» — ментору потока, одно сообщение, повтор шага не шлёт второе, поток без ментора — тишина.

### Судьба тестов (TST-08)

| Тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `abandonment-recipients.dqs.test.ts` случай `mentor`+`by_mentor` «пусто» | переписать | отменён Р-15 → отдельный тест «адресат — студент» |
| `legacy-exits.test.ts:108-121` «карточка → students → монитор» | удалить | отменён переходом → `stream-card.scode.test` (адрес `streamStudents`), `bridge.const.test.ts` |
| `stream-card.scode.test.ts:360-374` | переписать | `movedTo('streamStudents', { streamId })` |
| `program-finished.ncode.test.ts` «ссылка» | переписать | `studyProgress { studentId }` |
| `student-removed.ncode.test.ts` | + `byMentor` | прежние без изменений |
| `open-school-bot.ui-app.test.ts:47-` дерево | правка | новая цепочка |
| `streams-catalog.e2e.test.ts:71-80` | переписать | гость видит новый список |
| `mentor-management.e2e.test.ts:86-120` | переписать | «👥 Студенты» → новый список → «⬅️ К потоку»; файл уйдёт в Ф5 |
| `study-outcome.e2e.test.ts:69,137,146-150` | переписать | `CARD_LINK` → «📊 Прогресс студента» |
| `streams-inactivity.e2e.test.ts:232` | переписать | студенту одно «Ментор снял тебя…» со ссылкой; ментору ничего |
| `mentor-monitor.e2e`, `admin.e2e`, `monitor.test.ts`, `stream-bridge-controller.test.ts:279` | не трогаем | до Ф5 |

## Внешние зависимости

- Домен (читаем): `GetStreamProgressUcDef`, `GetStreamUcDef`, `GetUsersByIdsUcDef`; получатели — `ListStreamMentorsUcDef`, `ListAbandonmentRecipientsUcDef` (Д-6 — здесь).
- Из Ф2: `StudyProgressScreenDef`, `ViewStudentProgressStoryDef`.
- Ф4 подключит экран через `leads`; Ф5 перепишет коды моста на новый список.

## Правила (ID)

UI-01…UI-07, UI-11, UI-13, UI-14, UI-16, UI-19, UI-20, UI-24, UI-25, UI-28…UI-36, UI-38, NM-01, CH-01, ERR-07, TST-08, DOM-16, DOM-18, D-72; проект — класс вместо хелпера, типы в `*.types.ts`, без `!`-полей и `MdText`.

## Документы

- `platform/domain/docs/stream.md` — адресаты уведомления о снятии (Д-6).
- Ф6: `controller-to-dmg-ui.md`, `release-check.md` (гость, студент, ментор открывают список; фильтр, страницы, «🏁», «Ментор снял тебя»), C-DEBT-53 — после Ф5.

## Критерии приёмки

1. `check`, `arch:check`, `dmg:check`, `graph` зелёные; узлы и рёбра до/после.
2. Число чтений при N = 2, 5, 25: `getStreamProgress` = 1, `getStreamMembers`/`getStudentProgress` = 0, `getUsersByIds` ≤ 1.
3. Порядок и маркеры по 8 значениям; шапка и итоги только ненулевые, ⏳ в шапке; легенда без оценочных слов.
4. Фильтр, листание, состояния — тесты.
5. Строка и «🏁» → `studyProgress { studentId }`; «👥 Студенты» → `streamStudents`; `grep "exits.students"` по `platform`, `frontend`, `runners` пуст.
6. Подпись строки ≤ 44 знаков с процентом (40-значное имя).
7. Снятие ментором: студенту одно сообщение по Р-15, ментору ничего; за бездействие — прежнее.
7а. Смена итога: студенту одно «итог изменён» с новым итогом; повтор и первая постановка его не дают (e2e `study-outcome`).
8. Примеры и снимки; `ExampleLimits` зелёный.
9. Тесты базовой линии зелёные либо по таблице TST-08.
10. `dmg-data-keeper` — вердикт (а)–(в); ревью без «блокирует».

## Red — отчёт `dmg-test-designer` (Sonnet `high`, ≈265k, 13 мин)

40 red по существу (4165 pass в `frontend/streams`, домене `stream`, `backend/stream`, `runners/u7-bot`); по импорту — 6 новых файлов юнитов (экран, вид, `StandingMarks`, `StudentRowLabel`, ncode и вид «итог изменён»). Зелёная сторона проверена только у `StandingMarks` и `StudentRowLabel` (заглушки вне репо) — опечатки в ожиданиях остальных возможны, автор эскалирует.

Файлы: `abandonment-recipients.dqs.test.ts`, `list-abandonment-recipients.uc.test.ts`; `frontend/streams/logic` — `view-students/stream-students.scode.test.ts` (33), `streams-students-world.test-kit.ts`, `shared/{standing-marks,student-row-label}.test.ts`, `manage-stream/{program-finished,student-removed}.ncode.test.ts`, `choose-next/study-outcome-changed.ncode.test.ts`, `view-stream/stream-card.scode.test.ts`; `frontend/streams/chat` — `view-students/stream-students.view.test.ts`, `manage-stream/{student-removed,program-finished}.view.test.ts`, `choose-next/study-outcome-changed.view.test.ts`; `runners/u7-bot` — `legacy-exits.test.ts`, `open-school-bot.{preview,ui-app}.test.ts`, e2e `streams-catalog`, `mentor-management`, `study-outcome`, `streams-inactivity`.

TST-08 — по таблице брифа; удалён «карточка → students → монитор» (`legacy-exits`), прочие переписаны. Дубли сняты: значки и слова легенды — только `StandingMarks`, подпись — только `StudentRowLabel`, экран — проводка; схема адреса — `ui-app.test.ts` (у `fe-streams` нет `valibot`, ARC-14).

Допущения автору (меняются с правкой тестов):
1. Имена: экран `streamStudents` (`view-students/`), сторис `viewStreamStudents` (в конец `viewStream.leads`), `StreamStudentsScreenCode`, `StreamStudentsView`; уведомление `studyOutcomeChanged` (`choose-next/`).
2. Адрес `{ streamId, page?, showLeft? }`, страница с нуля; канонический — без `page`/`showLeft`.
3. `data` экрана: `streamTitle`, `summary` (как у UC), `students: { studentId, label }[]`, `legend`, `page` (фактическая), `pages`; пустые состояния — из `summary.total` и пустых `students`.
4. Действия: `open`, `prev`, `next`, `showLeft`, `hideLeft`, `toStream`; при `total = 0` — только `toStream`.
5. `StandingMarks.mark(standing)`, `.legend(standings[])` (порядок таблицы, « · », пусто → `''`); `StudentRowLabel.of(mark, name?, percent)` — усечение «…» внутри имени.
6. `studyOutcomeChanged`: `data = { streamTitle, outcome }`, одно чтение `getStream`, ссылка `StreamNextScreenDef`.
7. `studentRemoved`: `data = { streamTitle, byMentor }`.
8. Примеры: список — `studying`, `awaiting`, `paged`, `leftHidden`, `leftShown`, `allLeft`, `empty`, `noNames`, `longest`; «итог изменён» — `advanced`, `notAdvanced`, `unfinished`, `long`, `markdown`; `studentRemoved` — `byMentor`.

Сомнение агента: плавающая `[listStreams] JSON Parse error` в одном прогоне `mentor-management.e2e` (гонка чтения/записи `stream.json-repo.ts`), повтор чистый — следить.

## Отчёт автора (`dmg-ui-author` Sonnet, ≈177k, 9 мин)

Отклонение от плана: уведомления, примеры и снимки — тем же Sonnet, не flash (один исполнитель в дереве, один круг; запись — «Пилот ролей» `summary.md`).

- Д-6: `AbandonmentRecipientsDqs` (`mentor` + `by_mentor` → студент), шапка-док, `description` UC, `docs/stream.md` § 6; `GetStreamProgressUcDef.visible: true`.
- `platform/ui/src/streams/view-stream-students/` — экран `streamStudents` (9 примеров) и сторис `viewStreamStudents` (`leads` — прогресс студента, поток); `choose-next/study-outcome-changed.notification.ts` (5 примеров); карточка — `students` → `to`, выход и исход удалены; «🏁» → `StudyProgressScreenDef`; `studentRemoved` — `byMentor`.
- `frontend/streams/logic` — `StandingMarks`, `StudentRowLabel`, `StreamStudentsScreenCode`, `StudyOutcomeChangedNotificationCode`; `chat` — виды, класс `OutcomeWords` (общие слова итогов, через него пересобран `studyOutcome`, тексты прежние).
- Оболочка: `open-school-bot.ui-app.ts`, запись `students` в `bridge.const.ts` удалена; снимки +104 строки, удалений нет.
- Правки red: папки `view-students/` → `view-stream-students/` (NM-01, имя сторис); `stream.module.student.test.ts` — `visible: true` (решение 0г).
- Решения без постановки: `open` скрыто без строк; итоги шапки одной строкой через « · »; `prev`/`next` от фактической страницы.
- Граф: 518 / 866 → 527 / 881.

## `dmg-data-keeper` (Sonnet, ≈51k)

Миграции нет. (а) старые «🏁» ведут на `streamCard { streamId }` — экран и адрес прежние; своей очереди уведомлений нет (`chat-queues`, `bot-dispatcher` — в памяти). (б) снимок `streamCard` восстанавливается: выходов в снимке нет, действие `students` осталось; отпечаток сменился (новая цель) → первое нажатие — «Экран обновился», второе — новый список. (в) `data/links` — прежние адреса валидны, `streamStudents` пишется только новым. (г) `data` уведомлений (`byMentor`, «итог изменён») не хранится. Резервная копия — только штатная перед выкаткой. Предложенный тест «старый снимок `streamCard`» не добавлен (решение оркестратора, как в Ф2: путь покрыт тестами `dmg-ui`).

## Ревью (`dmg-reviewer` Opus, ≈157k, 5 мин)

error — 0. Права, чтения (ровно 3), DOM-18, Д-6, текст «за бездействие», критерий 5 — без замечаний; `check` 6573 pass, граф 527 / 881.

warning (TST-08/09), возвращены автору: тесты схемы адреса, состава `studyOutcomeChanged` и `start`/`leads` в `ui-app.test.ts` (повтор `arch:check` и дерева — вторую фазу подряд); 40-значное имя в тесте экрана (правило — `StudentRowLabel`).

question → решения оркестратора:
- UC-тест `by_mentor` — удалить (правило — DQS, сквозь — e2e);
- «🎓 Итог по модулю «{поток}» изменён» выдаёт поток за модуль → «Итог по модулю в потоке «…» изменён»;
- сбой `getUsersByIds` закрывал публичный список — как в Ф2: строки без имени, «Студент» (ERR-07).

info → решение оркестратора: легенда строкой из `fe-logic` нарушает нейтральность к каналу (D-100) → код отдаёт `{ mark, standing }[]`, слова — в виде `chat` (как строки статуса Ф2).

minor — тем же шагом: дубли тестов вида/ncode/e2e каталога; прямые импорты Def вместо поиска по имени в тестах `runners`; мёртвый `rowOf`; тип итога — из домена; `Summary` — из `DataOf`; «отстающий» в описании примера; длинные JSDoc; «Ф6 трека» в шапке e2e.

Кандидаты в машинную проверку (хвосты): TST-09 — тесты схемы `params` и состава приложения в `ui-app.test.ts`; CODE-04 — «Ф<n> трека» в шапках e2e.

## Правка по ревью (`dmg-ui-author` Sonnet, ≈27k сверх, 8 мин)

Пункты сделаны: удалены 3 теста `ui-app.test.ts` (схема, состав, start/leads), «40-значное имя» (scode), UC `by_mentor`, «три исхода — три текста» (вид), `test.each` ncode слит с «чтение одно», шаги «Назад»/«К потоку» e2e каталога; текст «Итог по модулю в потоке «…» изменён»; сбой `getUsersByIds` → «Студент» (+1 тест); легенда — `{ mark, standing }[]` (`standing-marks.types.ts`), слова — класс `StandingLegend` в `chat`, тесты слов и запрета — в тесте вида; прямые импорты Def в тестах `runners`; тип итога — `NotificationDataOf<…>['outcome']` (домен в `chat` — ARC-14). Удалённые тесты — таблица TST-08 в `summary.md`.

Гейт, `check` (6566 pass; было 6573 до правки), `arch:check`, `dmg:check` — зелёные; граф 527 / 881. Повторное ревью не запускалось: error не было, правки сверены оркестратором (grep оценочных слов в коде пуст).

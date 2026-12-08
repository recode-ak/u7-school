# Бриф среза: u7-school/marks (Ф4 трека `sensitive-replay-logs_20261209`)

Черновик — `dmg-tech-lead` (Sonnet); решения оркестратора — раздел «Решения оркестратора». Рабочая копия — `/home/nur/dev/kalki/u7-school-sensitive` (ветка `sensitive-replay-logs`). Все `файл:строка` — из неё, после слияния multi-enrollment и подъёма пакетов (`caf9150`). Пути модулей домена — от `platform/domain/src/`.

## Решения оркестратора

1. Документы проекта (раздел «Документы») — правятся в Green (flash), `docs:links` — в приёмке.
2. `StreamState.enrollmentKeyChangedAt` — **`F.service`** (под критерий подходит, поле того же агрегата).
3. Экран ввода отзыва — код не менять, только комментарий.
4. `*.sensitive.test.ts` → `*.marks.test.ts` — да.
5. `topic.removeAt`, `topicRemovedAt` — не служебные (рекомендация брифа).

## Границы

Меняются:
- `platform/domain/src`: модули `user`, `stream` (state, `stream-fields`, UC), `peer-review/review`, `wish`, `questionnaire`; `stream/student/student.state.ts` (только `F.service`).
- `platform/ui/src`: `peer-review`, `questionnaire`, `streams/shared/stream-data.ts` (только комментарии у `enrollmentKey`, если нужны).
- Тесты затронутых модулей и `runners/assembly/tests/u7-app.oplog.test.ts`.
- Генерируемое `docs/state` через `bun run docs:gen`. Правки документов проекта — раздел «Документы».

Не трогать: `data/`, `node_modules`, форму данных (миграции нет), `enrollmentKey` и его экран ввода (`stream-enroll.screen.ts:26` уже `F.secret`), `u7-app.oplog.test.ts` в части флага вопроса (Ф5), `AnswerVo` и `question.ts` (Ф5), чужие модули.

## Решения брифа (по образцу)

1. **Снятие метки — удаление обёртки `F.sensitive(...)`, а не замена.** Тип и разбор не меняются. Внутренний `v.pipe`, `v.optional`, `v.description` остаются.
2. **Метки приходят по наследованию.** Входы `registerGuest.telegramId/name` (`register-guest.uc.ts:26-27`) и `listUsers.telegramId` (`list-users.uc.ts:38`) берут поле из `UserState.entries` — метка уйдёт сама после правки `user.state.ts`.
3. **`F.service` у поля верхнего уровня — снаружи `v.optional`:** `F.service(v.optional(…))`; внутри объекта (`topic.announcedAt`, `remindersSent`) — `v.optional(F.service(…))`. Проба на `dmg-core` 0.18.0: `SchemaMark('service').marked(wrapper)` истинно только для внешней обёртки; `toJsonSchema` в обеих формах даёт `service: true` на узле поля (в объекте, в элементе массива, после `v.check`).
4. **Проверка меток в тестах — по JSON Schema** (`toJsonSchema(...)` — то, что читают граф и `docs/state`). `SchemaMark('service').marked` — только для поля верхнего уровня; `contains`/`at` на `service` ненадёжны (JSDoc `schema-mark.ts:17`).
5. **Показ в `docs/state`** (колонка «Метка», подраздел «Служебные поля…», «внутри: служебное») — работа пакета; в проекте — `docs:gen`.
6. **Тесты меток:** `<m>.sensitive.test.ts` → `<m>.marks.test.ts` (снятые метки, `enrollmentKey`, `F.service`). Ссылок на старые имена вне `conductor/` нет.
7. **Комментарии** — по таблице В; формулировка — факт без истории.

## Было → станет

### А. Метки `F.sensitive` по таблице ФР-6

Сверка: `grep -rn "F\.sensitive" platform backend frontend runners --include=*.ts | grep -v "\.test\.ts"` — 37 строк, каждая в таблице; расхождений с ФР-6 нет. `F.secret` в проде — только `stream-enroll.screen.ts:26` (оставить).

| № | Группа ФР-6 | Файл:строка | Поле | Было → станет | Тест |
|---|---|---|---|---|---|
| 1 | Кодовое слово | `stream/stream/stream.state.ts:79` | `enrollmentKey` | **оставить** | `stream.marks.test.ts` |
| 2 | то же | `stream/shared/stream-fields.ts:69`, `:75` | вход `createStream`/`editStream` | **оставить** | то же |
| 3 | то же | `stream/student/uc/enroll-student.uc.ts:69` | вход `enrollStudent.enrollmentKey` | **оставить** | то же |
| 4 | то же | `stream/stream/uc/get-stream-enrollment-key.uc.ts:29` | выход | **оставить** | то же |
| 5 | то же | `platform/ui/src/streams/shared/stream-data.ts:137` | `enrollmentKey` данных экрана | **оставить** | оплог-тест (скрыто) |
| 6 | Тема потока | `stream/stream/stream.state.ts:98` | `topic` (`handle`, `removeAt`, `announcedAt`) | снять обёртку; `announcedAt` — `F.service` (Б) | `stream.marks.test.ts`: `topic` открыт |
| 7 | то же | `stream/stream/uc/list-stream-topic-places.uc.ts:28` | выход `topic` | `F.sensitive(F.string(…))` → `F.string('Ссылка на тему потока')` | там же |
| 8 | `telegramId` | `user/user/user.state.ts:45` | `telegramId` | снять; остаётся `v.pipe(F.int, v.minValue)` | `user.marks.test.ts` |
| 9 | то же | `user/user/user.errors.ts:18` (`NOT_FOUND`), `:27` (`TELEGRAM_ID_TAKEN`) | `telegramId` | снять в обоих | то же |
| 10 | то же | `user/user/uc/get-telegram-addresses.uc.ts:34` | выход `addresses[].telegramId` | снять | то же |
| 11 | то же | `wish/wish/wish.events.ts:9` | `invited.addressee.telegramId` | снять обёртку (описание остаётся) | `wish.marks.test.ts` |
| 12 | то же (фильтр) | `user/user/uc/list-users.uc.ts:38` | вход | без правки: наследует | `user.marks.test.ts` |
| 13 | Имя и ник | `user/user/user.state.ts:44` | `name` | снять | `user.marks.test.ts` |
| 14 | то же | `user/user/user.state.ts:56` | `nick` | `v.optional(F.sensitive(trimmed(…)))` → `v.optional(trimmed(…))` | то же |
| 15 | то же | `user/user/uc/register-guest.uc.ts:28` | вход `nick` | снять | то же |
| 16 | то же | `user/user/uc/list-users.uc.ts:36` | вход `name` | снять | то же |
| 17 | то же | `register-guest.uc.ts:26-27` | вход `telegramId/name` | без правки: наследует | то же |
| 18 | Текст отзыва | `peer-review/review/review.state.ts:56` | `text` | снять | `review.marks.test.ts` |
| 19 | то же | `peer-review/review/review.types.ts:29` | `ReviewSnapshotSchema.text` | снять | то же |
| 20 | то же | `peer-review/review/uc/get-my-review.uc.ts:25` | выход `text` | снять | то же |
| 21 | то же | `platform/ui/src/peer-review/write-reviews/review-input.screen.ts:48` | `currentText` | снять | оплог-тест |
| 22 | то же | `platform/ui/src/peer-review/shared/review-card.ts:71` | `text` карточки | снять | `grep` (приёмка) |
| 23 | Ответы анкеты | `questionnaire/questionnaire/questionnaire.state.ts:38` | `answers` (общая метка) | снять; Ф5 вернёт поэлементно | `questionnaire.marks.test.ts` |
| 24 | то же | `questionnaire/questionnaire/questionnaire.types.ts:52` | `question.answer` (`getRespondentView`) | снять | то же |
| 25 | то же | `questionnaire/questionnaire/uc/answer.uc.ts:26` | вход `answer` | снять (ФР-7: вход без метки) | то же |
| 26 | то же | `platform/ui/src/questionnaire/fill-questionnaire/questionnaire.screen.ts:56` | `picked` | снять | оплог-тест; ограничение `picked` — ФР-7 |
| 27 | то же | `platform/ui/src/questionnaire/shared/questionnaire-data.ts:36` | `chosen` | `v.pipe(F.sensitive(v.array(v.string())), v.description(…))` → без обёртки | `grep` |
| 28 | `ownerInfo` | `questionnaire/questionnaire/questionnaire.state.ts:41` | `ownerInfo` | снять | `questionnaire.marks.test.ts` |
| 29 | то же | `questionnaire/questionnaire/questionnaire.events.ts:7` | общий `ownerInfo` событий | снять | то же — все события |
| 30 | то же | `questionnaire/questionnaire/uc/start-questionnaire.uc.ts:20`; `uc/send-likert-invite.uc.ts:23` | входы | снять | то же |

Наследуют без правок: `getUser`, `getUserByTelegramId`, `getUsersByIds`, `listUsers.output`, выходы `getQuestionnaire*`, `listMyReviews`, `listScopeReviews` — перестроятся через `docs:gen`.

### Б. `F.service` (ФР-5)

Критерий (`dmg-core` `docs/guides/state.md` §2): служебное поле — значение человек не видит, предмет оно не описывает, нужно приложению для расписания или отсева повторов; поле, от которого идёт видимое человеку доменное правило, — не служебное; хранится как «последнее по виду».

| Поле | Файл:строка | Решение | Основание |
|---|---|---|---|
| `StudentState.notices` | `stream/student/student.state.ts:195` | **`F.service`** | по одному маркеру на вид (`student.ar.ts:1118-1119`), отсев повторов; наружу не отдаётся (`v.omit` `student.ar.ts:218,574`, `stateView` `:1178`). `F.service(v.optional(v.pipe(v.array(StudentNoticeVo), …)))` |
| `StudySessionVo.remindersSent` | `stream/student/student.state.ts:98` | **`F.service`** | номер последнего напоминания для отсева повтора (`study-session-log.ts:249-256`); вложено: `v.optional(F.service(v.pipe(number…)))` |
| `QuestionnaireState.warnedAt` | `questionnaire/questionnaire/questionnaire.state.ts:49` | **`F.service`** | расписание обхода (`questionnaire.ar.ts:265`, `:487`), сброс при ответе; снаружи `v.optional` |
| `QuestionnaireState.continueInvitedAt` | `questionnaire.state.ts:55` | **`F.service`** | аналогично (`questionnaire.ar.ts:267`, `:495`) |
| `StreamState.topic.announcedAt` | `stream/stream/stream.state.ts:107` | **`F.service`** | отсев повторного напоминания (`stream.ar.ts:548`, `:634`); `v.optional(F.service(F.timestamp(…)))` |
| `StreamState.enrollmentKeyChangedAt` | `stream/stream/stream.state.ts:126` | **`F.service`** (решение оркестратора 2) | граница отсчёта неудач записи, наружу не отдаётся |
| `StreamState.topic.removeAt` | `stream.state.ts:106` | не служебное | видно человеку: `get-stream.uc.ts:85-86` (дата удаления темы) |
| `StreamState.topicRemovedAt` | `stream.state.ts:121` | не служебное | от него правило `graduate` (`stream.ar.ts:518-519`) |

Ожидаемое в `docs/state`: `notices` — подраздел «Служебные поля…» в `student.md`; `studySessions` — «внутри: служебное»; `warnedAt`, `continueInvitedAt` — подраздел в `questionnaire.md`; `topic` — «внутри: служебное»; `enrollmentKeyChangedAt` — подраздел в `stream.md`. «чувствительное» — только у `enrollmentKey`.

### В. Комментарии

| Файл:строка | Сейчас | Станет |
|---|---|---|
| `stream/stream/stream.state.ts:92-96` | «Тема жива, пока ключ есть: `F.sensitive` — в handle id группы, лог и oplog без него» | «тема жива, пока ключ есть»; `handle` — id группы, открыт во внутренних логах (принцип открытых данных, D-124 `dmg-core`) |
| `stream/shared/stream-fields.ts:36-38` | «Поле секретное — в журналах и ответах его не видно (`F.sensitive`)» | «в логе операций скрыто (`F.sensitive`); читает только вправе править (`getStreamEnrollmentKey`)» |
| `peer-review/review/review.state.ts:9-12` | «Метки `F.sensitive` нет: маску oplog ставит поле state, а форма без метки показывает…» | «Метки нет: форма показывает тексты замечаний; текст отзыва открыт во внутренних логах (D-124)» |
| `platform/ui/src/peer-review/write-reviews/review-input.screen.ts:106-110` | «`F.sensitive` прячет тексты замечаний формы… Маска oplog — на входе UC `createReview`» | причина собственного `input` — подпись и смысл текста из `ReviewTextSchema`; про маску убрать. Код не менять |
| `platform/ui/src/questionnaire/fill-questionnaire/questionnaire.screen.ts:136` | «Своя схема входа без `F.sensitive`: маска oplog — на входе UC `answer`» | убрать вторую половину: ответ открыт во внутренних логах (ФР-1), поэлементная маска — Ф5 |
| `questionnaire/questionnaire/questionnaire.events.ts:19-21` | — | проверить, нет ли утверждения о скрытии |
| `roadmap/debt/code.md:136` | «…включая `telegramId` и имя (`F.sensitive`)» | убрать «(`F.sensitive`)» |

### Г. Судьба тестов

Затронутые модули пересматриваются целиком (TST-08). Других тестов, закрепляющих снятые метки (`sensitive|isSensitive|SensitiveMask|redacted|\*\*\*`), нет.

| Файл | Решение | Что защищал → где покрыто |
|---|---|---|
| `user/user/user.sensitive.test.ts` | → `user.marks.test.ts`, инвертировать | метка у `name`, `telegramId`, `nick`, входов `registerGuest`/`listUsers`, `getTelegramAddresses`, `TELEGRAM_ID_TAKEN`, `NOT_FOUND` → тот же `test.each`, `isSensitive` ложно; + вход `listUsers.telegramId` |
| `user/user/user.state.test.ts:64-66` | удалить | «`timeZone` не помечено» — контроль на фоне меток → `user.marks.test.ts` |
| `stream/stream/stream.sensitive.test.ts` | → `stream.marks.test.ts`, частично инвертировать | 5 строк `enrollmentKey` — истинно; `topic` — ложно; + `listStreamTopicPlaces.output.topic`; + `F.service` (Б) |
| `stream/stream/stream.meaning.test.ts:64-84` | оставить | `sensitive` у `enrollmentKey` |
| `peer-review/review/review.sensitive.test.ts` | → `review.marks.test.ts`, инвертировать | 4 места — ложно; «`ReviewTextSchema` не помечена» — оставить |
| `peer-review/review/review.meaning.test.ts` | переписать | подпись и подсказка непустые, `sensitive` нет, примера нет |
| `questionnaire/questionnaire/questionnaire.sensitive.test.ts` | → `questionnaire.marks.test.ts`, инвертировать | `answers`, `ownerInfo`, входы, `answer`, `getRespondentView.question.answer`, события — ложно; тест «помечено поле, а не вложенный VO» (`answers.answerText`) удалить → в Ф5 поэлементный |
| `wish/wish/wish.sensitive.test.ts` | → `wish.marks.test.ts`, инвертировать | `invited.telegramId` ложно |
| `runners/assembly/tests/u7-app.oplog.test.ts` | переписать частично | `test.each` `:399-409` разделить: **скрыто** — `enrollmentKey` (`:319`), `editedKey` (`:337`), `createdKey` (`:349`); **открыто** — имя, ник, `telegramId`, текст отзыва, `ownerInfo`, `answerCode`, уточнение — в записях своей операции (`"op":"…"`). Тест `:413-419` → «ответ открыт в записях `answer`». `describe`, `SECRET`, комментарии `:53`, `:326`, `:413` — `HIDDEN`/`OPEN`. Ф5 перепишет блок ответов |
| `frontend/streams/logic/.../stream-enroll.scode.test.ts:628-641` | оставить | `F.secret` экрана ввода |

Новое: `stream/student/student.marks.test.ts` — `F.service` у `notices` и `remindersSent`.

## Сохраняемое поведение

- Разбор, ошибки, события, формы, форма данных — без изменений; миграции нет.
- Текст проблемы валидации (ФР-3): у полей без метки — текст valibot; у `enrollmentKey` — нейтральный. Тестов с жёстким нейтральным текстом у снятых полей нет.
- Открыто во внутренних логах после фазы: `name`, `nick`, `telegramId`, текст отзыва, ответы анкеты, `ownerInfo`, `topic.handle` (ФР-1/ФР-6, Нурболат 2026-12-09).

## Red-сценарии (`dmg-test-designer`)

1. `user/user/user.marks.test.ts`: `isSensitive` ложно для `UserState` (`name`, `telegramId`, `nick`), `registerGuest.input` (`telegramId`, `name`, `nick`), `listUsers.input` (`name`, `telegramId`), `getTelegramAddresses.output` (`addresses.telegramId`), `TELEGRAM_ID_TAKEN.payload`; `containsSensitive(NOT_FOUND.payload)` ложно.
2. `stream/stream/stream.marks.test.ts`: ложно — `StreamState.topic`, `listStreamTopicPlaces.output.topic`; истинно — `enrollmentKey` (state, `enrollStudent`, `createStream`, `editStream`, `getStreamEnrollmentKey`). `toJsonSchema(StreamState)`: `topic.properties.announcedAt.service === true`, `enrollmentKeyChangedAt.service === true`; у `topic.removeAt`, `topicRemovedAt` — нет.
3. `peer-review/review/review.marks.test.ts`: ложно — `ReviewState.text`, `createReview.input.text`, `getMyReview.output.text`, `ReviewSnapshotSchema.text`; `containsSensitive(ReviewTextSchema)` ложно. `review.meaning.test.ts`: `sensitive` нет.
4. `wish/wish/wish.marks.test.ts`: `invited.payload` `telegramId` ложно.
5. `questionnaire/questionnaire/questionnaire.marks.test.ts`: ложно — `answers`, `ownerInfo`, входы `startQuestionnaire`/`sendLikertInvite`, `answer.input.answer`, `getRespondentView.output.question.answer`, `ownerInfo` событий. `toJsonSchema(QuestionnaireState)`: `warnedAt.service`, `continueInvitedAt.service` — `true`.
6. `stream/student/student.marks.test.ts`: `toJsonSchema(StudentState)`: `notices.service === true`, `studySessions.items.properties.remindersSent.service === true`.
7. `runners/assembly/tests/u7-app.oplog.test.ts`: открыто — имя, ник, `telegramId`, текст отзыва, `ownerInfo`, `answerCode`, уточнение в записях своих операций; скрыто — `enrollmentKey`, `editedKey`, `createdKey` нигде; `enrollmentKey` — `'[redacted]'`.

## Правила (ID)

u7-school `process/rules.md`: ARC-06, ARC-10, TST-06, TST-09. `dmg-core`: DOM-11, DOM-12, CODE-04, TST-05, TST-08, TST-10, DOC-01/DOC-02.

## Документы (Green, flash)

- `bun run docs:gen`; затем `docs:gen --check`, `docs:links`.
- Править:
  - `docs/architecture/layout.md:25` — «Персональные поля — `F.sensitive`… Новое поле с ПД — сразу `F.sensitive`» → принцип открытых данных: `F.sensitive` — только у кодового слова, `F.service` — служебное; ссылка на `node_modules/dmg-core/docs/reference/oplog.md`.
  - `docs/architecture/ui-module.md:55` — убрать про маску лога на входе UC `createReview`.
  - `docs/ops/backup.md:41,58` — перечень скрытого в логе — только кодовое слово.
  - `roadmap/debt/code.md:136` (C-DEBT-79) — убрать «(`F.sensitive`)».
- Не трогать: `docs/ux.md:67`, `docs/tech-stack.md`, `docs/decisions.md:261-269`.

## Критерии приёмки Ф4

1. `git grep -n "dmg-core.*#v0.17\|dmg-ui.*#v0.24"` пуст (`caf9150`).
2. `grep -rn "F\.sensitive" platform backend frontend runners --include=*.ts | grep -v "\.test\.ts"` — только `enrollmentKey` (`stream.state.ts`, `stream-fields.ts` ×2, `enroll-student.uc.ts`, `get-stream-enrollment-key.uc.ts`, `stream-data.ts`) и комментарии о нём.
3. Red-тесты были красными по меткам, стали зелёными.
4. `F.service` у `notices`, `remindersSent`, `warnedAt`, `continueInvitedAt`, `topic.announcedAt`, `enrollmentKeyChangedAt`; у `topic.removeAt`, `topicRemovedAt` — нет; видно в `docs/state`.
5. У каждого удалённого или инвертированного теста — строка в `summary.md`.
6. Число тестов — около 7085; расхождение больше нескольких — объяснить.
7. `bun run docs:gen --check`, `docs:links`, `bun run check` зелёные.

## Навигация (от `dmg-tech-lead`)

- Как `F.service` ведёт себя внутри `v.optional`/VO — в документации пакета не описано; ответ — исходники `schema-mark.ts` и проба (`marked` истинно только для внешней обёртки; `toJsonSchema` ставит `service` на узел в обеих формах). Гайд `state.md` §2 и `oplog.md` дают критерий, но не форму записи.

## Отчёты

- **Red** (`dmg-test-designer` Sonnet): 44 красных по существу (user 11, stream 4, student 2, review 4, review.meaning 1, questionnaire 14, wish 1, oplog 7); `QuestionnaireState` в JSON Schema — `oneOf` по статусам, `service` проверяется во всех ветках с полем.
- **Green** (`dmg-domain-author` Sonnet): правки по таблицам А–В без отклонений и эскалаций; `check` 7102 pass. Документы проекта — оркестратор.
- **Ревью** (`dmg-reviewer` Sonnet): error нет. Принято: удалить контроль `topic.handle` и `startedAt` (TST-08), уточнить комментарии `questionnaire.screen.ts`, `stream.state.ts`, перенос в `backup.md`. Оставлено: `timeZone` в `user.marks` (решение брифа), счёт записей `answer` (Ф5 перепишет). Вопрос «перевод `reviewInput` на `fields`» — хвост трека. Итог `check` — 7100 pass, `31387cf`.


## Хвост: `reviewInput` на `fields` (завершение трека)

**Откуда:** ревью Ф4 — метки `F.sensitive` на входе `createReview` больше нет, причина своего `input` у действия `write` (тексты замечаний скрывались меткой, своя схема без метки при `fields` — бросок, D-UI-151 (4)) ушла.

**Границы:** `platform/ui/src/peer-review/write-reviews/review-input.screen.ts` (действие `write`), его тесты и снимки; при нужде — `frontend/peer-review/**` и снимки экрана. Домен (`create-review.uc.ts`, `review.state.ts`) не трогать.

**Станет:** действие `write` — `fields: ['text']` вместо своего `input`; подпись, подсказка и тексты замечаний — из поля UC (`ReviewState.entries.text` → `ReviewTextSchema`); комментарий про своё `input` удалён. Поведение для человека прежнее: подпись «Отзыв», ограничения длины и их тексты; изменение `description` поля (теперь `Текст отзыва (N–M символов)`) — допустимо, снимки обновить осознанно.

**Если `fields` не подходит** (бросок `ScreenDef`, потеря подписи или текста замечания) — не обходить: оставить как есть, вернуть эскалацию с причиной.

**Приёмка:** `bun run check` зелёный; `grep -n "input: v.object" platform/ui/src/peer-review/write-reviews/review-input.screen.ts` пуст.

**Правила:** D-UI-151 (`node_modules/dmg-ui`), TST-08/TST-09 — тесты не дублировать.

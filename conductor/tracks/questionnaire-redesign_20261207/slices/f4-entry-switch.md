# Бриф среза: questionnaire / Ф4 «Переключение входа и вычистка старого контракта» (ФР-1, ФР-2, ФР-4, ФР-6, Р-2, Р-3, Р-5, Р-6, Р-9)

> Черновик — `dmg-tech-lead` (Sonnet, 2026-12-07); приёмка — оркестратор (Opus), правки приёмки — раздел «Приёмка» в конце, они главнее текста выше. Режим фазы — «Стандарт». Рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire`, ветка `questionnaire-redesign` (`main` с релизом 0.13.0 влит, `54b46b7`). Пакеты — `dmg-core` v0.14.0, `dmg-ui` v0.20.0. [Spec](../spec.md), [план](../plan.md), [бриф Ф2](./f2-questionnaire-domain.md), [бриф Ф3](./f3-questionnaire-ui.md), [бриф Ф2а](./f2a-graph-rule-debt.md). Номер долга под UI-37 — следующий по `conductor/debt/code.md`, выдаётся при записи в реестр (DOC-07): в документах до записи — `C-DEBT-новый`. База тестов — 6997 pass (конец Ф3).

## Расхождения spec и плана с кодом

1. **Grep-критерий плана (задача «Реализация») несовместим с Р-9.**
   - Тест «ключ `draftAnswers` старой записи отброшен» обязан содержать это слово: `questionnaire.state.test.ts` (домен) и `questionnaire.json-repo.test.ts` (backend).
   - Критерий: `grep` по `platform/domain/src/questionnaire backend/questionnaire/src` пуст, **кроме этих двух файлов**; по `cancelWarning` — пуст везде, кроме тех же тестов Р-9. Автор Р-9-тестов собирает ключ литералом в одном месте файла.
2. **«Хочу» на карточке сейчас ведёт на экран желания, а не на анкету.**
   - `courseCard.want`: `to: [CourseWishScreenDef]` (`platform/ui/src/courses/browse-courses/course-card.screen.ts:136-142`); `done` — `CourseWishScreenDef.at` (`frontend/courses/logic/src/browse-courses/course-card.scode.ts:71-83`).
   - `courseWish.want` перехода не имеет: `done` — тот же экран (`frontend/courses/logic/src/wish-course/course-wish.scode.ts:27-29`).
   - Анкета открывалась отдельным сообщением по `started` (старый `FillStory`). Курс без пула (`outcome: instant`, `questionnaireId` нет) остаётся на экране желания, поэтому `done` ветвится по `output.questionnaireId` (`ActionStep.done(ctx, output)` — `node_modules/dmg-ui/packages/core/src/screen/screen-code.types.ts:128`).
3. **«Чтение с `ownerInfo` `wish`» — это фильтр `courseId`.** `getQuestionnairesByUser` фильтрует по `status`, `kind`, `courseId` (`platform/domain/.../uc/get-questionnaires-by-user.uc.ts`, `backend/questionnaire/src/infra/questionnaire.json-repo.ts:43-50`); отдельного признака «wish» нет, `ownerInfo` wish — `{ courseId }` (`platform/domain/src/wish/wish/wish-questionnaire-owner.ts`).
4. **После снятия выхода у `wishCourse` не остаётся исходов.** Единственный исход — `questionnaire` (`platform/ui/src/courses/wish-course/wish-course.story.ts:16-21`). Правила «сторис без исходов» в `dmg-ui` нет, прецедент `outcomes: {}` — `openMenu` (`platform/ui/src/home/open-menu/open-menu.story.ts`). Решение 7.
5. **`cancelWarning` — не только поле `RespondentView`.** Он в схемах пулов (`platform/domain/src/questionnaire/questionnaire/question.ts:111`, `likert/likert-question.ts:97`), в `course.json` ×2 (строки 5, 297) и в копии `questionPool` каждой записи данных. Решение 5.
6. **Тест-закреплённый текст `pending` устарел.** `frontend/courses/chat/src/wish-course/course-wish.view.ts:15` — «анкета пришла отдельным сообщением»: после Ф4 это ложь. Меняется **существующий** снимок `courseWish pending` (`open-school-bot.preview.test.ts.snap:116`) — единственное отступление от «только добавления в `.snap`», ревьюер сверяет дифф.
7. **`runners/u7-bot/src/controllers/` целиком мёртв после Ф4.** Кроме `questionnaire/` там `shared/{buttons,routes}.ts` и два `*.test-kit.ts`; их читали только старые сторис анкеты и запись `LEGACY_EXIT_CODES` (импорты: `bridge.const.ts:22`, `e2e/wish-questionnaire.e2e.test.ts:21`). Решение 9.
8. **Тесты вне перечня плана, которые падают:**
   - `tests/e2e/{entry-bridge,courses-bridge,ui-errors}.e2e.test.ts`;
   - `runners/assembly/tests/u7-app.test.ts:510-530` и `u7-app.oplog.test.ts:270,345,386-394` (`HandleActionUcDef`);
   - `runners/u7-bot/src/create-ui-app.test.ts:214-232` (порядок контроллеров);
   - `bridge/{update-routes,legacy-exits}.test.ts`; в домене — `ar.test.ts:92-130`, `ar.likert.test.ts`, `ar.idle.test.ts:163-195`, `sensitive`, `state`, `ar.view`, `ar.answer`.
9. **Устаревший комментарий Ф3:** `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts:15-17` («меню двери в анкету пока не имеет», «Мост не подключён») — править (CODE-04).
10. **Записи долга с «Местом» в удаляемом коде:** C-DEBT-45 (`code.md:30`, три файла `controllers/questionnaire/stories`), C-DEBT-60 («анкета — 2 файла»), C-DEBT-62 (вторая строка «Места», `controllers/questionnaire/**`), C-DEBT-58 («Причина» описывает живую анкету и `UpdateRoutes`). `arch:check` скажет, какие «Места» не находят файлов — править по его выводу.

## Границы

Пишется:
- Домен: `platform/domain/src/questionnaire/**` (Ar, state, types, errors, схемы пулов, UC, contract/index/module, тесты); `platform/domain/src/wish/wish/pools/course.json` (только тексты).
- Backend: `backend/questionnaire/src/**`.
- UI-описание и код: `platform/ui/src/courses/{wish-course,browse-courses}/**`; `frontend/courses/{logic,chat}/**` (код, представления, тест-киты наборов).
- Раннер: `runners/u7-bot/src/{create-ui-app,bridge/{bridge.const,update-routes,legacy-exits.test,update-routes.test},infra/legacy-bot-routes}.ts`, `src/ui/open-school-bot-questionnaire.test.ts`, `src/ui/open-school-bot.preview.test.ts` и `.snap`; `runners/u7-bot/tests/e2e/{wish-questionnaire,entry-bridge,courses-bridge,ui-errors}.e2e.test.ts`; удаление — шаг 6.
- `runners/assembly/tests/u7-app{,.oplog}.test.ts`; `scripts/call-uc.ts` (две строки примеров).
- Документы (пишет оркестратор): `conductor/debt/code.md`, `conductor/architecture/frontend.md:31-32`.

Не трогать:
- `data/**` (в том числе `data/bot`, `data/conversations`); `legacy-ui/**`, `bridge/` кроме перечисленного (мост снимает Ф5), `core/ui-app.ts` (общая справка старого механизма — мёртвый текст, Ф5), `U7BotUiApp`, `BotTransport`.
- `platform/domain/src/wish/**` кроме `pools/course.json` (ER, `WishQuestionnaireOwner` не меняются).
- События и их payload, ER `confirm-wish`/`abandon-wish`, Job, `QuestionnairePolicy`, `QuestionnaireJsonRepo` (кроме тестов), Лайкерт (`createLikert`, `start`, `decline`, UC `sendLikertInvite`/`startByInvite`/`declineInvite`).
- Экран `questionnaire` и его уведомления (Ф3): правятся только комментарии и примеры при расхождении; пакеты `dmg-core`/`dmg-ui`.

Новых `dependsOn` нет: UI-модули связываются `leads`/`to`, домен читает свои UC.

## Решения брифа

1. **«Хочу» → анкета по id (Р-5).**
   - `courseCard.want` и `courseWish.want`: `done` = `output.questionnaireId` есть → `QuestionnaireScreenDef.at({ questionnaireId, intro: true })`, иначе `CourseWishScreenDef.at({ courseId })`. `caught` (`ALREADY_EXISTS`) — экран желания, как сейчас.
   - `to` обоих действий — оба экрана: `[QuestionnaireScreenDef, CourseWishScreenDef]` (UI-03/UI-24); у `courseWish.want` — плюс он сам.
   - Сторис: `browseCourses.leads = [WishCourseStoryDef, FillQuestionnaireStoryDef]`, `wishCourse.leads = [FillQuestionnaireStoryDef]`. Импорт сторис анкеты — `../../questionnaire/fill-questionnaire/fill-questionnaire.story` (прецедент: `explore-school.story.ts:2`).
   - Возврат: исходы анкеты ведут `back` на экран, откуда пришли (карточка или желание); у `completed`/`reconsidered` экран-источник перечитывает данные (реакции `confirm-wish`/`abandon-wish` асинхронны — тесты ждут).
2. **«Продолжить анкету» → «Вопрос».**
   - `courseWish`: `reads` + `GetQuestionnairesByUserUcDef`; в `load` при `canResume` — вызов с `{ userId: subject.uuid, courseId, status: 'in_progress' }`, первая запись → `data.questionnaireId` (необязательное `F.uuid('анкеты')`, ответов в данных нет — ERR-07).
   - Действие `questionnaire`: `to: [QuestionnaireScreenDef]`, `done` = `QuestionnaireScreenDef.at({ questionnaireId: data.questionnaireId })` (без `intro` — сразу вопрос), доступно при `canResume` **и** наличии id, иначе скрыто. Отказ чтения анкет не закрывает экран — действие скрыто (как отказ `listOwnStudents` скрывает «Моя учёба», `home-menu.scode.ts:73-76`).
   - Выход `questionnaire` и исход `questionnaire` сторис `wishCourse` удаляются; `TargetWishData` (`frontend/courses/logic/src/shared/target-wish.types.ts`) — `Omit` по `title` и `questionnaireId` (общая форма с экраном модуля).
3. **`visible: true` у `getQuestionnairesByUser`** — и только у него (UI-11/UI-12, фаза экрана-потребителя). Читает `courseWish`.
4. **Снятие старого механизма анкеты.**
   - `Routes.questionnaire`, `QUESTIONNAIRE_PATH` в `UpdateRoutes` (`update-routes.ts:28,84`; параметр `path` у `commandOwner` уходит — зарезервированные `/help /cancel /back /link` всегда беседе), `LEGACY_EXIT_CODES` — пустая карта (удаляется Ф5), `exit-code-by-id.ts` (единственный потребитель — запись `courseWish.questionnaire`), `QuestionnaireController` из `create-ui-app.ts:5,58,67`, подписки `FillStory`/`InviteStory` (с каталогом).
   - **Записи `CONVERSATION_EXITS` Ф3** (`completed`, `reconsidered`, `abandoned`, `skipped`) **остаются**: исполняет беседа, не мост; `bridge.const.test.ts` зелёный без правок.
5. **Пулы (Р-6, ФР-6).**
   - `cancelWarning` — удалить из `RespondentView`/`RespondentViewSchema`, схем пулов (`question.ts:111`, `likert-question.ts:97`) и `course.json`. Он повторяет заметку исхода «Начать заново можно в карточке курса» (Ф3, решение 9). Старые записи читаются: `v.object` отбрасывает лишний ключ, как `draftAnswers`.
   - `inviteText` ×2 без слов про `/cancel` и «главное меню»: «Заполни анкету, чтобы мы поняли твои ожидания от курса.» / «Анкета короткая: 3 вопроса.» (автор вправе уточнить слова, смысл прежний). `completionText` не менять.
6. **H7-1 — меню не меняется** (Нурболат, `q_ygi7w7sgg4` — C: незавершённую анкету находят напоминания 3/6/9 ч с кнопкой на текущий вопрос, Ф3; «Продолжить анкету» на экране желания — решение 2). Меню и `home` не трогаются.
7. **`wishCourse` — `outcomes: {}`** (прецедент `openMenu`). Если `arch:check`/`tsc` отвергнет — вариант Б: исход `mainMenu` с выходом «В главное меню» и кнопкой (по образцу `module-wish.screen.ts:52-57`), запись в `CONVERSATION_EXITS`; тогда эскалация оркестратору (новая кнопка для человека).
8. **UI-37: запись долга — в этой фазе, вместе со связью.**
   - Порядок: добавить `leads`/`to` → `bun run arch:check` → ожидается нарушение UI-37 «в модуль `openSchoolUi/questionnaire` ведёт только `courses`» (дословный вывод — в отчёт; id узла брать из текста нарушения и `bun run graph`).
   - Запись `C-DEBT-новый` в `conductor/debt/code.md` по шаблону Ф2а («u7-school после выпуска»): «Узел» `openSchoolUi/questionnaire`, «Правило» `UI-37`, «Причина» — анкета общая по природе (Лайкерт, потребители `sendLikertInvite`), Р-12; «Триггер» — второй UI-модуль получает `leads` в `questionnaire`. «Последний выданный ID» — в том же коммите. Запись пишет оркестратор (субагенты `conductor/` не трогают) — по выводу автора.
   - Проверка критериев (автор, не коммитится): с записью UI-37 исчезает; без записи возвращается; лишняя запись → ARC-12 «не нашло».
9. **Мёртвый код — удалять сразу.** `runners/u7-bot/src/controllers/` целиком — после grep: `grep -rnE "controllers/(shared|questionnaire)" runners scripts` пуст. Старые руководства `conductor/architecture/ui/{bot-controller,bot-test,bot-ui-story}.md` ссылаются на удаляемые файлы как на «живой образец» — уходят со старым механизмом (Ф5/Ф7); в Ф4 правятся только `frontend.md:31-32` и «Причина» C-DEBT-58.
10. **`WishQuestionnaireOwner` — не через контракт `wish`.** Остаётся `OwnerCourse` в `frontend/questionnaire/logic`: ключ `courseId` в `ownerInfo` — известный ключ самого модуля анкет (`questionnaire.state.ts`, описание `ownerInfo`); экспорт wish-класса дал бы UI анкеты зависимость от `wish`, которой нет. Правок нет; CODE-04: комментарий `OwnerCourse` ссылается на описание `ownerInfo` в state, не на Ф3.
11. **Тесты e2e — на беседе.** `wish-questionnaire.e2e.test.ts` переписывается на `UiChatWorld` (боевая сборка `OpenSchoolBot` без моста, мир `core-education`, курс `dddddddd-dddd-4ddd-8ddd-dddddddddddd` с пулом из 3 вопросов); `questionnaire-ux` и `questionnaire-events` удаляются (старый механизм).
12. **Модели.** red — `dmg-test-designer` (Sonnet); домен — `dmg-domain-author` (Sonnet), backend — `dmg-api-author` (Sonnet); UI — `dmg-ui-author` (Sonnet); раннер — автор без роли (Sonnet); механическое удаление и правка по списку — flash (`scripts/pi-role.ts`); данные — `dmg-data-keeper` (Sonnet, по схеме и фикстурам); ревью — `dmg-reviewer` (Opus). После каждого автора — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии.

## Шаги

1. **`dmg-test-designer`** — red и пересмотр тестов затронутых зон (раздел «Судьба тестов»), до реализации.
   - **e2e на беседе** (`wish-questionnaire.e2e.test.ts`, `UiChatWorld`): сценарии 1–7 ниже. Красные падают по существу (старое поведение, нет `to`/`done`), не опечаткой; `tsc` красный допустим до шага 5.
   - Юнит: `course-wish.scode.test.ts` («Хочу» → `done` по `questionnaireId`/без; `questionnaire` — id из чтения, скрыто без анкеты и при отказе чтения), `course-card.scode.test.ts` (то же для `want`), `course-wish.screen`/`story` через примеры, Р-9 (`state.test`, `json-repo.test`), `get-questionnaires-by-user` — `visible`.
   - Сценарии e2e (тексты ожиданий берутся из пула и экранов Ф3, не дублируют их тесты):
     1. «Хочу» на карточке курса с анкетой → ровно **одно** новое сообщение — «Приглашение» с `inviteText` пула (без `/cancel`), кнопки «▶️ Начать анкету», «🙅 Я передумал»; желание `pending`; после паузы других сообщений («Для вас подготовлена анкета») нет.
     2. То же с экрана желания (`courseWish`, курс без активного желания).
     3. «Хочу» на курсе без пула → желание `expressed`, экран желания, анкеты нет.
     4. «Я передумал» → подтверждение → заметка исхода «🙅 Анкета закрыта», карточка курса; анкета `abandoned` (`by_user`), желание `abandoned` (ждать реакции); «Хочу» снова доступно и даёт новое «Приглашение».
     5. Три вида вопроса (одиночный — одно нажатие, множественный — отметки + «След.», текст — сообщением) и завершение: итог «✅ Анкета завершена», желание `confirmed`, «🎓 К курсу» → карточка, «Моё желание».
     6. Продолжение из `pending`: «Хочу» → «Назад» → карточка → «Моё желание» → «▶️ Продолжить анкету» → «Вопрос N из M» (не «Приглашение»), принятые ответы на месте; при завершённой/прерванной анкете кнопки нет.
     7. `/start` посреди анкеты → меню; возврат («Курсы» → «Моё желание» → «Продолжить» или кнопка напоминания) → текущий вопрос; неотправленные отметки множественного пропали, принятые ответы целы; нажатие старой кнопки прошлого вопроса ответ второй раз не пишет (критерий 3).
2. **`dmg-domain-author`** — домен по «Было → станет»: удаление старого контракта, `cancelWarning`, `visible`, схема state. Критерий: тесты домена зелёные, `tsc` домена чист.
3. **`dmg-api-author`** — backend: удалить UC `handleAction`/`getCurrent`, регистрацию, фикстуры `draftAnswers`. Критерий: тесты `backend/questionnaire` и `backend/wish` зелёные.
4. **`dmg-ui-author`** — описание и код `courses`, представления, тест-киты наборов, примеры и снимки (изменённый — один: `courseWish pending`; примеры `courseWish` под новый текст `description`); вывод `arch:check` до и после записи долга (решения 1, 2, 8).
5. **Автор раннера (Sonnet)** — `create-ui-app.ts`, `update-routes.ts` (+ его тесты по таблице судьбы), `bridge.const.ts` (пустая карта, лишние импорты), `legacy-bot-routes.ts:39`, `scripts/call-uc.ts` (`get-current` → `get-respondent-view` в двух примерах), комментарий `open-school-bot-questionnaire.test.ts`, миграция `u7-app{,.oplog}.test.ts` на `AnswerUcDef` (вход `questionCode` — код первого вопроса пула сборки).
6. **flash — механическое удаление** (после зелёного шага 5, по списку; `git rm`):
   - домен: `questionnaire/questionnaire-screen.ts`, `questionnaire-screen.test.ts`, `uc/handle-action.uc.ts`, `uc/get-current.uc.ts`;
   - backend: `uc/{handle-action,get-current}.uc.ts` и их `.test.ts`;
   - раннер: каталог `runners/u7-bot/src/controllers/` целиком (с `questionnaire/ui-spec.md`, `shared/*`), `runners/u7-bot/src/bridge/exit-code-by-id.ts`, `runners/u7-bot/tests/e2e/{questionnaire-ux,questionnaire-events}.e2e.test.ts`.
   - Критерий: grep-критерии «Критерии приёмки» пп. 2–4 пусты; `bun run check` зелёный.
7. **`dmg-data-keeper`** (Sonnet) — вердикт по схеме и синтетическим записям: схема state без `draftAnswers` читает записи Ф2-формата, первая запись переписывает все записи без ключа; `cancelWarning` в `questionPool` старых записей отброшен; прод-данные не читаются (расклад 2026-12-07 — в spec). Правок данных нет.
8. **Ревью (Opus)** и гейт: `bun run check` целиком, `bun run graph` — числа до и после в отчёт (до: 597 узлов, 998 рёбер).

## Было → станет

### Домен (`platform/domain/src/questionnaire`)

| Файл:строка | Станет |
|---|---|
| `questionnaire/questionnaire.ar.ts:277-280` `screen()`, `:379-422` `handleAction`, `:508-531` `toggleDraftAnswer`, `:533-596` `submit`, `:598-611` `resetIdleFlags` (только `handleAction` его вызывал), `:686-688` `screenBuilder` | удалить; вместе с типами `ActionError`, `QuestionnaireAction`, константами `CHOICE_EXPECTED`/`EMPTY_ANSWER_CODE`, импортами `questionnaire-screen`, `QuestionnaireActionResponse`, `splitAnswerCodes`; JSDoc класса (`:165-168`) — без «черновиков» и `QuestionnaireScreen` |
| `…ar.ts:202,227` | убрать `draftAnswers: {}` из `createStandard`/`createLikert` |
| `…ar.ts:294-296` | `respondentView()` без `cancelWarning` |
| `questionnaire.state.ts:38-45` | убрать поле `draftAnswers` (Р-9: лишний ключ записи отбрасывается при разборе и не пишется) |
| `questionnaire.types.ts:1-222` | удалить `InviteResponse`, `WaitNextResponse`, `NewQuestionResponse`, `CompletedResponse`, `StaleAnswerResponse`, `StaleReason`, `QuestionnaireActionResponse` и их схемы; в `RespondentViewSchema` убрать `cancelWarning`; остаются `Respondent*` |
| `questionnaire.errors.ts:30-39` | удалить `CHOICE_EXPECTED`, `EMPTY_ANSWER_CODE` |
| `question.ts:111`, `likert/likert-question.ts:97` | убрать `cancelWarning` из схем пулов |
| `uc/get-questionnaires-by-user.uc.ts` | `visible: true` |
| `uc/handle-action.uc.ts`, `uc/get-current.uc.ts`, `questionnaire-screen.ts` | удалить (шаг 6) |
| `contract.ts:3,27-35,45,49`, `index.ts:11`, `questionnaire.module.ts:8,12,17,29,33` | убрать экспорты старых типов (`CompletedResponse`…`WaitNextResponse`), `GetCurrentUcDef`, `HandleActionUcDef`, `questionnaire-screen`; «11 UC» → «9 UC» |
| `questionnaire.fixture.ts:235` | без `draftAnswers` |
| `platform/domain/src/wish/wish/pools/course.json:3,5,295,297` | `inviteText` по решению 5, `cancelWarning` удалён |

Остаётся в домене: `answer`, `respondentView`, `abandon`, `start`, `decline`, `sweepIdle`, `needsSweep`, `getQuestionnaire`, `getQuestionnairesByUser`, `startQuestionnaire`, `sendLikertInvite`, `startByInvite`, `declineInvite`, `getRespondentView`.

### Backend (`backend/questionnaire/src`)

| Файл | Станет |
|---|---|
| `questionnaire.module.ts:10,14,34,38` | без `HandleActionUc`, `GetCurrentUc` |
| `questionnaire/uc/questionnaire-uc.fixture.ts:110,131` | без `draftAnswers` |
| `uc/{handle-action,get-current}.uc{,.test}.ts` | удалить (шаг 6) |

### UI-описание и код

| Файл | Станет |
|---|---|
| `platform/ui/src/courses/browse-courses/course-card.screen.ts:136-142` | `want.to` — `[QuestionnaireScreenDef, CourseWishScreenDef]`; `description` без «открывает экран желания» |
| `frontend/courses/logic/src/browse-courses/course-card.scode.ts:71-83` | `want.done` по решению 1 |
| `platform/ui/src/courses/browse-courses/browse-courses.story.ts:35` | `leads` + `FillQuestionnaireStoryDef` |
| `platform/ui/src/courses/wish-course/course-wish.screen.ts` | `reads` + `GetQuestionnairesByUserUcDef`; `data.questionnaireId?`; `want.to`; `questionnaire.to`; `exits` удалены; `description` примера `pending` без «отдельным сообщением» |
| `platform/ui/src/courses/wish-course/wish-course.story.ts` | `outcomes: {}`, `leads: [FillQuestionnaireStoryDef]` |
| `frontend/courses/logic/src/wish-course/course-wish.scode.ts:27-53` | `want.done` по решению 1; `questionnaire.done` — по `data.questionnaireId`; `load` читает анкеты; `availability.questionnaire` |
| `frontend/courses/chat/src/wish-course/course-wish.view.ts:15` | `pending`: «📝 Анкета по курсу «…» ждёт ответов. Продолжи её — и желание закрепится.» (автор уточняет) |
| `frontend/courses/logic/src/{courses-test-set,courses-wishes}.test-kit.ts` | в набор — `QuestionnaireUiModuleDef` с пустым реестром (`foreign`, копия по T-DEBT-26), `serveQuestionnaires` в киты желаний |
| `conductor/debt/code.md` | запись `C-DEBT-новый` + «Последний выданный ID» (оркестратор) |

### Раннер (`runners/u7-bot`)

| Файл:строка | Станет |
|---|---|
| `src/bridge/bridge.const.ts:109-127` | `LEGACY_EXIT_CODES = new Map()`; убрать импорты `CourseWishScreenDef`, `Routes`, `ExitCodeById`; JSDoc без «единственный выход — анкета» |
| `src/bridge/update-routes.ts:26-28,62-86` | без `QUESTIONNAIRE_PATH`; зарезервированные имена всегда беседе; `commandOwner(text)` |
| `src/create-ui-app.ts:5,58,67` | без `QuestionnaireController` (порядок: school, stream, course, learning, mentor, peer-review) |
| `src/controllers/**` | удалён целиком (решение 9) |
| `src/bridge/exit-code-by-id.ts` | удалён |
| `src/infra/legacy-bot-routes.ts:39` | комментарий без «живой анкеты» |
| `scripts/call-uc.ts:20,103` | пример `get-respondent-view` |

## Судьба тестов (TST-08)

Каждая строка «что защищал → где покрыто» проверяется автором **до** удаления: нет покрытия — тест переписывается, а не удаляется.

### Домен и backend

| Файл | Судьба | Что защищал → где покрыто |
|---|---|---|
| `questionnaire.ar.answers.test.ts` (21, весь) | удалить | `handleAction`: одиночный выбор, текст, завершение, multiple с черновиком, stale-ответы, `CHOICE_EXPECTED`/`EMPTY_ANSWER_CODE`, повреждённая запись → `.ar.answer.test.ts` (принятые, завершение, `NOT_IN_PROGRESS`, `QUESTION_NOT_CURRENT`, `INVALID_ANSWER`, повреждённая запись), `.ar.view.test.ts` (прогресс); черновик и stale — отменённое поведение |
| `questionnaire.ar.test.ts:92-130` (`screen`, 3) | удалить | приглашение/вопрос/итог → `.ar.view.test.ts` (`invited`, `in_progress`, `completed`, `abandoned`); остальное в файле остаётся |
| `questionnaire.ar.idle.test.ts:163-195` | удалить тест `handleAction` и `after`-тест на нём; `start` сбрасывает флаги — остаётся | сброс флагов принятым ответом → блок «сброс флагов принятым answer» (`:197+`) |
| `questionnaire.ar.likert.test.ts` (хелпер `run`, блоки «завершение», «вопросы по шкале») | удалить; блок `answer` остаётся | баллы, веса, `ownerInfo` → блок `answer` того же файла (`:108+`); шкала 1–5 → `.ar.view.test.ts` «Лайкерт» |
| `questionnaire-screen.test.ts` | удалить | `getNextButtonText` — вместе с кодом |
| `questionnaire.sensitive.test.ts` | править | убрать `draftAnswers`, `handleAction: вход value`, два места `QuestionnaireActionResponseSchema`; остальное (`answers`, `ownerInfo`, вход `answer`, события) остаётся |
| `questionnaire.state.test.ts:72-84` | переписать | Р-9: запись обоих видов с `draftAnswers` (и `cancelWarning` в пуле) читается, ключей в результате нет |
| `questionnaire.ar.answer.test.ts:389-418` («`draftAnswers` не читается/не пишется», 3) | удалить | поля нет; Р-9 — `state.test` и `json-repo.test` |
| `questionnaire.ar.view.test.ts` (`cancelWarning` в ожиданиях; «запись с `draftAnswers`: вид совпадает», 2) | править/удалить | `cancelWarning` убрать из `toStrictEqual`; два теста черновика → Р-9 в `state.test` |
| `question.test.ts`, `…ar.test.ts`, backend-фикстуры и `get-respondent-view.uc.test.ts` | править | строки `cancelWarning` и `draftAnswers: {}` убрать |
| `questionnaire.module.test.ts` (домен) | править | `UC`: без `handleAction`, `getCurrent`; «9 UC» |
| `backend/…/handle-action.uc.test.ts` (3), `get-current.uc.test.ts` (2) | удалить | → `answer.uc.test.ts`, `get-respondent-view.uc.test.ts` |
| `backend/…/questionnaire.module.test.ts:80-115` | переписать | сквозной smoke: `GetCurrent`/`HandleAction` → `GetRespondentView`/`Answer` |
| `backend/…/questionnaire.json-repo.test.ts:292-356` | переписать | Р-9 в файле: запись с `draftAnswers` читается; после `answer` на одной записи в **файле** нет `draftAnswers` ни у одной записи; «answer поверх записи с черновиком» слить |

### Раннер и сборка

| Файл | Судьба | Что защищал → где покрыто |
|---|---|---|
| `controllers/questionnaire/stories/*.test.ts` (67: `fill.dialog`, `fill.story.dmg`, `fill.story.events`, `inventory`, `invite.story.dmg`, `render.error-screen`) | удалить с каталогом | заполнение, «Далее», отказы UC, уведомления, Лайкерт-приглашение, инвентарь кнопок старого механизма → `questionnaire.scode.test.ts`, `*.ncode.test.ts`, `open-school-bot-questionnaire.test.ts` (Ф3); экран ошибки старой стори — `legacy-ui/bot/bot-ui-story.test.ts` до Ф5 |
| `tests/e2e/questionnaire-ux.e2e.test.ts` (21) | удалить | `started` без курса — уведомления нет (Р-3); «Продолжить» без анкеты и при сбое чтения — e2e 6 и scode `courseWish`; Лайкерт start/why/decline — мир Ф3 (Лайкерт) и `questionnaire.scode`; прошлая кнопка/«Далее» без выбора/текст на выборе — мир Ф3 и `next`/`write` в scode; `/cancel` и подтверждения — мир Ф3 |
| `tests/e2e/questionnaire-events.e2e.test.ts` (8) | удалить | события → сообщения: `*.ncode.test.ts` и мир Ф3; Job 3/6/9 ч и сброс активностью — `sweep-abandoned-questionnaires.job.test.ts`, `.ar.idle.test.ts`, `tests/helpers/test-app.test.ts:61` |
| `tests/e2e/wish-questionnaire.e2e.test.ts` (5) | переписать | «Хочу» → «Приглашение» → вопросы → завершение, `/cancel`, продолжение — на беседе (e2e 1–7); подсказка `/cancel` в первом вопросе — отменена (Р-6) |
| `tests/e2e/entry-bridge.e2e.test.ts` | править | удалить `withLiveQuestionnaire` и блоки «`/start` при живой анкете» (4), «при живой анкете — старый» (3), «прерывание анкеты → Главное меню» — поведение живой старой анкеты отменено; «`/start` посреди анкеты» — e2e 7; «`/cancel` анкеты без ответа-экрана» (старая сессия `questionnaire/fill` без контроллера) — оставить, если зелёный по существу: защищает человека со старой сессией (Р-4, Ф5) |
| `tests/e2e/courses-bridge.e2e.test.ts:240-300` («выходы беседы в старый механизм с данными», 2) | удалить | выход `questionnaire` и «Хочу» → приглашение старой анкеты — e2e 1, 2, 6; `COURSE_WITH_QUESTIONNAIRE`/Марина `pending` в `WISHES_WORLD` — убрать, если не используются |
| `tests/e2e/ui-errors.e2e.test.ts` | править | P8-33/34/35 (отказ UC через маршруты анкеты) удалить → `bot-ui-story.test.ts:367,429` до Ф5; P8-24, P8-32, P8-36 остаются; из набора контроллеров убрать анкету, лишние хелперы (`createStandard`, `oneQuestionPool`) |
| `bridge/legacy-exits.test.ts` | править | удалить «желание курса → questionnaire: передача» и «выход с данными не по схеме» (поведение удалено вместе с `ExitCodeById`); остальные 3 остаются |
| `bridge/update-routes.test.ts` | править | убрать диалоги `QUESTIONNAIRE`/`QUESTIONNAIRE_INPUT`, тесты «при живой анкете — старому» и «анкета жива — только путь `questionnaire/*`»; остальные — «при любом диалоге беседе» |
| `bridge/bridge.const.test.ts` | без правок | выходы приложения = мост ∪ беседа: пустая карта и четыре записи Ф3 |
| `create-ui-app.test.ts:214-232` | править | порядок контроллеров без `questionnaire` |
| `runners/assembly/tests/u7-app.test.ts:510-530`, `u7-app.oplog.test.ts` | править | `HandleActionUcDef` → `AnswerUcDef`; имя `questionnaire.answer`; проверка «в записи `answer` нет ответа» — без `delete previousQuestion` (выход `{}`) |
| `open-school-bot-questionnaire.test.ts` | править | только шапка-комментарий |

### Фронт `courses`

| Файл | Судьба |
|---|---|
| `course-wish.scode.test.ts` («Продолжить анкету», pending) | переписать под решение 2 |
| `course-card.scode.test.ts` (`want`) | дополнить: `done` по `questionnaireId`/без |
| `open-school-bot.preview.test.ts` + `.snap` | один изменённый снимок (`courseWish pending`) и добавленные |

Тесты состава модуля: `platform/domain/src/questionnaire/questionnaire.module.test.ts`, `backend/questionnaire/src/questionnaire.module.test.ts`, `bridge.const.test.ts`; **не затронуты:** `platform/domain/src/open-school.app.test.ts`, `platform/domain/src/wish/wish.module.test.ts`, `backend/wish/src/wish.module.test.ts`, `scripts/open-school.graph.test.ts`, `questionnaire.events.test.ts` (UC и события `wish`/приложения не меняются).

Ожидаемое число тестов: снижение примерно на 100–180 от 6997 (удаляется ≈150 тестов старой анкеты, прибавляется ≈40–50 новых); точное — в отчёте test-designer.

## Сохраняемое поведение

- Ф3 `open-school-bot-questionnaire.test.ts` и тесты `frontend/questionnaire/**` зелёные без правок (кроме шапки); `bridge.const.test.ts` без правок.
- Домен: события и payload, ER `confirm-wish`/`abandon-wish`, Job (3/6/9 ч, `kinds: ['standard']`), Лайкерт (`invited`, баллы, `startByInvite`, `declineInvite`), отказы `NOT_IN_PROGRESS`/`QUESTION_NOT_CURRENT`/`INVALID_ANSWER`.
- Старые записи `data/questionnaires` читаются (Р-9); живые данные не тронуты.
- Желание: курс без пула — `instant`, экран желания; «Отменить желание» и `refresh` на `WishEvents.confirmed` — как сейчас.
- `/cancel` на «Вопросе» оставляет на нём, `/help` — справка экрана (Ф3); `/start` посреди анкеты — меню.
- Видимое поведение (для `summary.md`, «было → стало»): «Хочу» — одно сообщение вместо «желание + отдельное сообщение»; тексты `inviteText` без `/cancel`; подпись `pending` на экране желания.

## Внешние зависимости

- Def чужих модулей: `CreateCourseWishUcDef` (`wish`, выход `questionnaireId` — Ф2), `GetQuestionnairesByUserUcDef` (`questionnaire`, `visible` — этот срез), `QuestionnaireScreenDef`, `FillQuestionnaireStoryDef` (Ф3).
- Inbound: `courseCard.want`, `courseWish.want`/`questionnaire`; ссылки уведомлений Ф3 остаются.
- Адаптеры: оболочка бота (`create-ui-app`, `update-routes`); новых портов и npm-зависимостей нет.

## Открытые вопросы

**Нурболату — H7-1** (`q_ygi7w7sgg4`): A — строка и кнопка «▶️ Продолжить анкету» в меню (рекомендован); B — только строка; C — меню не трогать. **Ответ — C** (2026-12-07): напоминаний с кнопкой достаточно.

**Оркестратору** (решено в «Приёмке»):
1. Правка grep-критерия плана (расхождение 1).
2. Каталог `controllers/` (решение 9) удаляется в Ф4, а не в Ф5.
3. `wishCourse` без исходов (решение 7); при отказе пакета — вариант Б.
4. Общий справочник старого механизма (`core/ui-app.ts:129,133`: «заполнение анкеты … /cancel») после Ф4 недостижим; снимает Ф5. Руководства `conductor/architecture/ui/bot-*.md` — Ф5/Ф7.
5. Старые сообщения с кнопками `questionnaire:fill:*`/`questionnaire:invite:*` и старые сессии `questionnaire/*` в `data/bot` после Ф4 уйдут «неизвестному» старому коду до заглушки Ф5 (Р-4). Ветка до Ф7 не выкатывается; на 2026-12-07 в проде анкет в работе 0.
6. `getQuestionnairesByUser` отдаёт полный `QuestionnaireView` (с `answers`, пулом) ради одного id; легче — отдельный query «открытая анкета».

## Правила (ID)

- `dmg-ui`: UI-01, UI-03, UI-04, UI-05, UI-07, UI-11, UI-12, UI-13, UI-19, UI-24, UI-25, UI-35, UI-36, UI-37 (запись долга), CH-01 (снимки), NM-01, UI-28…UI-34 (слои), D-UI-152 (отступление по узлу).
- `dmg-core`: ARC-12 (долг должен находить нарушение), ARC-04, ARC-14, ERR-07 (ответы не в `data`, `params`, логах), DOM-17 (`view()`), CODE-01/02/04 (комментарии без «Ф2/Ф3», «П-N», «Р-N»), TST-01…TST-05, TST-08, TST-09, DOC-07 (ID долга — только с записью), MAN-02 (описания полей).
- Проект: D-OS-7, D-OS-8, D-41, `conductor/architecture/frontend.md` §§ 1, 4, 5, 6; запреты `UiCodeScanner`; Р-12 spec.

## Документы

Пакеты `dmg-core`/`dmg-ui` не правятся. Проектные (оркестратор):
- `conductor/debt/code.md` — новая запись (решение 8), «Последний выданный ID», «Места» C-DEBT-45, C-DEBT-60, C-DEBT-62 — по выводу `arch:check`; «Причина» C-DEBT-58 — без живой анкеты и `QUESTIONNAIRE_PATH`; закрытие записей — Ф7.
- `conductor/architecture/frontend.md:31-32` — мост: старых контроллеров нет, правило «живой анкеты» снято.
- Не затронуто: `conductor/release-check.md`, `controllers-transition.md`, `docs/backup.md`, `tech-stack.md`, README раннера, `CHANGELOG.md` — Ф7 и выпуск.

## Критерии приёмки

1. `bun run check` зелёный (с `arch:check`, `dmg:check`, `docs:check`, `gen:e2e`, всеми тестами); граф без нарушений; числа `bun run graph` до (597/998) и после — в отчёт; число тестов сравнено с 6997, снижение объяснено таблицей «Судьба тестов».
2. Старый контракт ушёл: `grep -rnE "handleAction|getCurrent|HandleAction|GetCurrent|toggleDraftAnswer|NEXT_BUTTON_PREFIX|CHOICE_EXPECTED|EMPTY_ANSWER_CODE|wait_next|stale_answer|nextButton|QuestionnaireActionResponse|\bQuestionnaireScreen\b" platform backend frontend runners scripts --include=*.ts` пуст; `draftAnswers` и `cancelWarning` — только в `questionnaire.state.test.ts` и `questionnaire.json-repo.test.ts`.
3. Старый механизм анкеты снят: `grep -rnE "QUESTIONNAIRE_PATH|Routes\.questionnaire|questionnaire:(fill|invite)|QuestionnaireController|controllers/(shared|questionnaire)" runners scripts` пуст; каталога `runners/u7-bot/src/controllers` нет; `LEGACY_EXIT_CODES` — пустая карта; `grep -rn "get-current" scripts` пуст.
4. Вход: `courseCard.want` и `courseWish.want` ведут на «Приглашение» по id (e2e 1, 2); без пула — на экран желания (e2e 3); `courseWish.questionnaire` ведёт на «Вопрос» по чтению `getQuestionnairesByUser`, скрыто без анкеты и при отказе чтения; `visible: true` — у `getQuestionnairesByUser` и у прежних пяти, больше ни у кого.
5. Р-9 и Р-6: запись обоих видов с `draftAnswers` и `cancelWarning` читается (тест), после записи в файле ключей нет ни у одной записи; `inviteText` без `/cancel`.
6. e2e на беседе — сценарии 1–7 зелёные; «Я передумал» закрывает анкету и желание, «Хочу» снова доступно; повтор нажатия на закрытый вопрос ответ не пишет (критерии 1, 2, 3 spec).
7. Одно сообщение после «Хочу»: в e2e 1 после паузы других сообщений нет; подписчиков событий анкеты вне уведомлений Ф3 нет.
8. UI-37: нарушение показано дословно, затем запись долга его снимает; без записи возвращается; лишняя запись — ARC-12; граф чист.
9. Меню (`home`) не изменено: `git diff --stat` не затрагивает `platform/ui/src/home`, `frontend/home` (H7-1 — ответ C).
10. Снимки: изменён один (`courseWish pending`), остальное — только добавления; `open-school-bot-views.test.ts` (CH-01) зелёный.
11. `git diff --stat` не затрагивает `data/`, `legacy-ui`, `core/ui-app.ts`, `platform/domain/src/wish` (кроме `pools/course.json`), пакеты.
12. Ревью Opus: замечаний «блокирует» нет.

## Риски

- **UI-37 при `leads` из `courses`** — проверяется первым `arch:check` после связи; если правило не сработает, запись даст ARC-12 «не нашло»: тогда запись не пишется, вывод — в отчёт.
- **Асинхронные реакции** `confirm-wish`/`abandon-wish`: экран после исхода `back` может показать прежнее состояние желания; тесты ждут статус (`waitUntil`), не `Bun.sleep`. В мирах `UiChatWorld` ждать по счёту строк от исходного числа, не `> 0`.
- **Объём чтения:** экран желания читает полные записи анкет ради одного id; в `data` экранов ответов нет (ERR-07); 88 записей — приемлемо.
- **Старые сессии и кнопки** — до заглушки Ф5 нажатие старой кнопки анкеты идёт «неизвестной команде»; ветка не выкатывается.
- **Тесты на старом контракте** шире перечня плана (расхождение 8): красные до шага 5; удалять только после проверки покрытия.
- **Снимок `courseWish pending`** — единственное изменение прежнего снимка; новые снимки — только без `CI=true`.
- **Сборка `foreign` (T-DEBT-26)** — набор `courses` получает чужой модуль анкеты: девятая копия помощника; счётчик — хвост Ф7.

## Приёмка (оркестратор, Opus, 2026-12-07)

Бриф принят с правками; они главнее текста выше.

1. **Расхождения 1–10** — приняты. Grep-критерий плана правится: `draftAnswers`/`cancelWarning` допустимы только в двух тестах Р-9.
2. **H7-1 — меню не меняется** (Нурболат, `q_ygi7w7sgg4` — C, уточнение: «когда есть анкета, приходят уведомления с кнопкой — так и оставить»). Решение 6 и сценарий e2e 8 сняты; `home` вне границ. Чтение `getQuestionnairesByUser` экраном желания — с `kind: 'standard'` (Лайкерт не связан с желанием).
3. **`controllers/` — в Ф4 целиком** (решение 9): мёртвый код без читателей.
4. **`wishCourse` — `outcomes: {}`**; вариант Б — только эскалацией.
5. **`WishQuestionnaireOwner`** — остаётся `OwnerCourse` (решение 10).
6. **Лёгкий query «открытая анкета»** (вопрос оркестратору 6) — не берём: 88 записей, ответы в `data` экранов не попадают. Пункт аудитору Ф5 (`dmg-security-auditor`): чтение полных записей экраном желания.
7. **Запись долга UI-37 и правки `conductor/`** — пишет оркестратор по выводу `arch:check` автора UI (субагенты `conductor/` не трогают).
8. **Порядок шагов:** red (1) → домен и backend (2, 3; параллельно — другие пакеты) → UI (4) → раннер (5) → удаление flash (6) → `dmg-data-keeper` (7) → ревью (8). Шаги 2–6 могут идти одним коммитом реализации; red и реализация — одним коммитом при зелёном `check` (workflow, п. 5).

## Отчёты

### Бриф — `dmg-tech-lead` (Sonnet, 2026-12-07)

334 тыс. токенов, 74 вызова, 11 мин. Принят с правками приёмки.

- **Сомнение:** (1) grep `draftAnswers` мешает тестам Р-9 → исключение двух файлов — принято; (2) `getQuestionnairesByUser` отдаёт полную запись ради id → лёгкий query — не берём (приёмка 6); (3) `wishCourse` без исходов читается неловко → исход «В главное меню» запасной — принято; (4) `WishQuestionnaireOwner` не через контракт — принято.
- **Навигация:** правило UI-37 и корневые сторис — `node_modules/dmg-ui/docs/reference/rules.md:167`; `ActionStep.done(ctx, output)` — `packages/core/src/screen/screen-code.types.ts:128`; правила «сторис без исходов» в `dmg-ui` нет.

### Red — `dmg-test-designer` (Sonnet, 2026-12-07)

261 тыс. токенов, 99 вызовов, 12 мин. Полный `bun test`: 6923 pass, 26 fail (6949; база 6997) — все красные новые или переписанные, по существу; `tsc`, `biome`, `arch:check` чисты.

- **Красные:** e2e `wish-questionnaire` (сценарии 1–7, 9 тестов; сценарий 3 зелёный), `course-card.scode` (1), `course-wish.scode` (7), Р-9 в `state.test` (2) и `json-repo.test` (2), состав и `visible` модуля (2), `update-routes` (2), `legacy-exits` (1), `create-ui-app` (1).
- **Удалено (TST-08):** `questionnaire.ar.answers.test.ts` целиком; блоки старого контракта в `ar`, `ar.idle`, `ar.likert`, `ar.answer`, `ar.view`; `entry-bridge` (живая старая анкета), `courses-bridge` (выходы в старый механизм, describe «якорь hold» — вне брифа: старая сессия анкеты без контроллера), `ui-errors` P8-33/34/35, `legacy-exits` ×2, `update-routes` (диалоги анкеты). Строки «что защищал → где покрыто» — в `summary.md` при коммите.
- **Отклонения:** сценарий 1 — переход правит то же сообщение, поэтому «одно сообщение» = «число строк чата не выросло, текст — «Приглашение»»; сценарий 2 — экран желания без желания достигается отменой прежнего желания (в `UiChatWorld` нет ссылок). Смежно: `cancelWarning` убран из `questionnaire-world.test-kit.ts` и `questionnaire.scode.test.ts`, код кнопки в `entry-bridge` — `school:hub:open`.
- **Сомнение:** удалённый describe «hold» в `courses-bridge` — принято оркестратором: проверка «сессия `questionnaire/fill` уходит беседе» есть в `update-routes` и `entry-bridge`.
- **Навигация:** нет.

### Домен и backend — `dmg-domain-author` (Sonnet, 2026-12-07)

66 тыс. токенов, 13 вызовов, 4 мин. Старый контракт удалён (Ar, state, types, errors, схемы пулов, UC `handleAction`/`getCurrent` домена и backend, `questionnaire-screen.ts`), `cancelWarning` и фраза про `/cancel` из пулов, `visible: true` у `getQuestionnairesByUser`. `bun test platform/domain backend/questionnaire backend/wish` — 1919 pass; `tsc` чист. `QuestionnaireJsonRepo` не менялся — Р-9 зеленеет от схемы state. Отклонение: `json-repo.test.ts:248` — вызов удалённого `handleAction` заменён на `answer` (те же проверки) — принято.

### UI `courses` — `dmg-ui-author` (Sonnet, 2026-12-07)

75 тыс. токенов, 12 вызовов, 4 мин (+ правка фикстуры). «Хочу» на карточке и экране желания → «Приглашение» по id; «Продолжить анкету» — чтение `getQuestionnairesByUser` (`kind: 'standard'`, `in_progress`); `wishCourse` — `outcomes: {}`, `leads` на анкету; изменён один снимок (`courseWish pending`). UI-37 дословно: «модуль openSchoolUi/questionnaire: вспомогательный, в него ведёт только openSchoolUi/courses — сторис у единственного пользователя» — снят записью C-DEBT-75 (оркестратор), без записи возвращается. Граф: 593 узла, 997 рёбер (было 597/998: ушли старые UC и выход). Сомнение: защитный бросок в `questionnaire.done` при пустом id (действие скрыто) — принято.

### Раннер и удаление — `migrator` (Sonnet, 2026-12-07)

48 тыс. токенов, 7 вызовов, 5 мин. `create-ui-app` без `QuestionnaireController`, `UpdateRoutes` без `QUESTIONNAIRE_PATH` (зарезервированные команды — всегда беседе), `LEGACY_EXIT_CODES` пуст, `call-uc` — `get-respondent-view`; `git rm` 28 файлов (`controllers/` целиком, `exit-code-by-id.ts`, e2e `questionnaire-ux`, `questionnaire-events`). Эскалация: `entry-bridge` «/cancel анкеты без ответа-экрана» красный — `/cancel` теперь идёт беседе, у беседы без экрана ответа нет; решение оркестратора — тест удалить (брошенная сессия старой анкеты — снятие старого механизма, Ф5). Совпадение grep в `scripts/ui-code-scanner.test.ts:80` — строковая фикстура сканера, не импорт.

### Оркестратор

- Запись C-DEBT-75 (`code.md`), «Места» C-DEBT-45/60/62 и «Причины» C-DEBT-41/58 — по выводу `arch:check`; `frontend.md` § 4; `biome.json` — снято исключение `controllers/**`.
- e2e «итог анкеты»: при входе с карточки курса на итоге автокнопка беседы «Назад» рядом с «🎓 К курсу» (путь не пуст) — принято, тест правится; хвост Ф7 — `discussion.md` `dmg-ui` (автокнопка «Назад» на итоге с исходом `back` дублирует исход).

### Данные — `dmg-data-keeper` (Sonnet, 2026-12-07)

69 тыс. токенов, 20 вызовов, 1 мин. Старые записи обоих видов читаются без потери ответов, первая запись переписывает файл без ключей (закреплено Р-9). Миграция не нужна; **бэкап до выкатки обязателен** — код до Ф4 не читает записи, переписанные новым (`draftAnswers` обязателен в старой схеме). Старые снимки `courseWish` и сессии `questionnaire/*` деградируют без падений («Неизвестная команда», подсказка ввода) — хвосты Ф5 в `summary.md`.

### Ревью — `dmg-reviewer` (Opus, 2026-12-07)

198 тыс. токенов, 47 вызовов, 4 мин. Блокеров нет. Major: дубль e2e «старая кнопка прошлого вопроса» с миром анкеты — удалён. Minor: пошаговые проверки сценария 5, слияние тестов Р-9 в `json-repo`, лишняя проверка входа в `course-card.scode`, шапки `entry-bridge`/`update-routes`, JSDoc сторис анкеты, `want.description` экрана желания (MAN-02), длинная строка тест-кита, «Причина» C-DEBT-58 (`StandUiApp`) — исправлены одним кругом. Вне границ: `controller-to-dmg-ui.md` (исправлено оркестратором), комментарии мёртвого пути моста и тест-хелперов — Ф5. Сомнения (карточка не перечитывается по событиям желания; текст `pending` при скрытой кнопке) — хвост Ф7. e2e `wish-questionnaire` прогнан 5 раз — стабилен.

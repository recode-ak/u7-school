# Техразведка: анкета заново

> Вход spec. Роль `dmg-tech-lead` (Sonnet, 2026-12-07), код — ветка `main-menu-dmg-ui` (`dc9faf5`, после Ф5 меню). После слияния ветки в `main` — сверить пути и числа (раздел «Сверка» [plan.md](./plan.md), Ф0).

> **Р-2 переиграно Нурболатом (2026-12-07):** Лайкерт не снимается, а переносится как есть — строки ниже об удалении Лайкерта неактуальны, см. [spec.md](./spec.md).

## 0. Главные находки

1. **Анкета `standard` создаётся сразу `in_progress`** (`QuestionnaireAr.createStandard`, `questionnaire.ar.ts:169-190`, событие `started`). `invited` даёт только `createLikert`, его зовёт только UC `sendLikertInvite`, в проде не вызываемый. `InviteStory` (S01) живёт только для Лайкерта; заготовка ошибочно считала «Приглашение» живым экраном.
2. **«Два сообщения после Хочу»** — экран желания `CourseWishScreenDef` плюс проактив события `started` (`fill.story.ts:64-90`, «▶️ Заполнить анкету» → `Routes.questionnaire.resume(courseId)`). Экран желания в `pending` уже несёт «▶️ Продолжить анкету» (`course-wish.scode.ts:48`). «Я передумал» без правки `wish`: UC `abandon` (`by_user`) → `abandoned` → ER `abandon-wish` (`pending` → `abandoned`).
3. **Миграции данных не нужно:** `QuestionnaireJsonRepo.rows()` — `v.parse` по `v.object` (`questionnaire.json-repo.ts:84`), лишние ключи отбрасываются, запись перезаписывается при первой записи агрегата. Прод (2026-12-07): 88 записей `standard`, 83 `completed`, 5 `abandoned`, в работе 0, `draftAnswers` пусты.
4. **Кто снимает `legacy-ui`:** заготовка и spec меню — трек анкеты (C-DEBT-58); `queue.md` п. 17 — тоже называет удаление `legacy-ui` (D-OS-5). Решено в spec (Р-1).

## 1. Карта кода

**Домен** `platform/domain/src/questionnaire/` (13 тестовых файлов, ~1790 строк тестов):
- Ar `questionnaire.ar.ts` (603): `start`, `decline`, `abandon`, `complete`; `handleAction(at, {type: callback|text, value})` отвечает видом для фронта (`wait_next`, `stale_answer`, `new_question`, `completed`, `invite`, `nextButton`, `NEXT_BUTTON_PREFIX = 'next:'`); `sweepIdle` — 3/6/9 ч.
- `questionnaire-engine.ts` (212, порядок и условия, `buildValidationSchema`), `questionnaire-screen.ts` (187), `questionnaire.types.ts` (208), `question.ts` (122), `likert/likert-question.ts` (106), `questionnaire.state.ts` (112), `.policy.ts`, `.events.ts`, `.errors.ts`.
- Контракт: 9 UC — `startQuestionnaire`, `sendLikertInvite`, `startByInvite`, `declineInvite`, `handleAction`, `abandon`, `getQuestionnaire`, `getCurrent`, `getQuestionnairesByUser`; Job `sweepAbandonedQuestionnaires`; события `started`, `invited`, `completed`, `abandoned` (timeout/by_user/declined), `abandonWarning`, `continueInvite`; ошибки NOT_FOUND, NOT_INVITED, NOT_IN_PROGRESS, NOT_ACTIVE, CHOICE_EXPECTED, EMPTY_ANSWER_CODE.
- State: `variant('kind', [standard, likert])`; поля `respondentId`, `status`, `currentQuestionCode`, `draftAnswers`, `answers`, `ownerInfo`, `warnedAt`, `continueInvitedAt`, `completedAt`, `abandonReason`, `questionPool`.

**Реализация** `backend/questionnaire/src/` (13 тестовых файлов, ~1150 строк): UC, Job (`kinds: ['standard']`), `questionnaire.json-repo.ts` (`questionnaires/questionnaires.json`, `data-layout.ts:32`), фикстура `questionnaire-uc.fixture.ts`.

**UI** `runners/u7-bot/src/controllers/questionnaire/`: `controller.ts`, `stories/{fill,invite}.story.ts` (445 + 234), `render.ts` (285), `questionnaire-story.ts`, `ui-spec.md` (304). Тесты — 6 файлов ~1830 строк + kit 289. e2e: `questionnaire-ux` 883, `questionnaire-events` 611, `wish-questionnaire` 391.

**Мост** `runners/u7-bot/src/bridge/`: `LEGACY_EXIT_CODES` (`bridge.const.ts:109-125`) — один выход `courseWish.questionnaire` → `Routes.questionnaire.resume(courseId)`; `legacy-exits.ts` пишет `Handoffs.toLegacy`; `UpdateRoutes`: `QUESTIONNAIRE_PATH = 'questionnaire/'` — при живой анкете `/help`, `/cancel` старому; нажатия с `:` в `data` — старому. Мост-контроллеры `school`, `stream`, `course`, `peer-review`, `learning`, `mentor` (956 строк) — приёмники старых кнопок (Р-6 меню).

**`legacy-ui`** `runners/u7-bot/src/legacy-ui/` — 4981 строка с тестами. Потребители кроме анкеты: `core/{ui-app,u7-bot-controller,u7-bot-ui-story,dispatch-uc,u7-bot-app-meta}.ts`, 6 мост-контроллеров, `bridge/{active-stream-lookup,bridge.codes}.ts`, `infra/{bot-transport,json-bot-session-repo}.ts`, `context.ts`, `main.ts`, `create-ui-app.ts`, `shared/app-codes.ts`, помощники `tests/helpers/{screen,bridge-world,test-bot-transport,waiting-input.story}.ts`, `scripts/ui-code-scanner*.ts`, `scripts/ui-app-test-scanner.test.ts`. Подписки на события — только две сторис анкеты. `BotTransport` (`infra/bot-transport.ts`, 1043) — склейка grammy со старым UI.

**Связь с `wish`:** `createCourseWish` (`calls: [GetCourseEnrollmentUcDef, StartQuestionnaireUcDef]`) при пуле — желание `pending`, `ownerInfo` — `WishQuestionnaireOwner.forCourse(courseId).info()`. ER `confirm-wish` ← `completed`, `abandon-wish` ← `abandoned`; чужие анкеты по `ownerInfo` игнорируются. `wish` не хранит `questionnaireId`; экран желания входит в анкету по `courseId` (`getQuestionnairesByUser({courseId})`). `peer-review` анкету не использует. Лайкерт вне модуля не вызывается.

## 2. Что снимается и что закрывается

| Запись | Что говорит | Закрывается |
|---|---|---|
| C-DEBT-58 | мост, `bot-transport` (`dialogOf`, `open`), `OpenSchoolBot.enter`, обязательные опции `create-ui-app`, сборка моста в `main.ts`, `legacy-ui/**` | целиком при Р-1; DEBT-UI-45 (порт `exits`) — в репо `dmg-ui` |
| C-DEBT-41 | `BotRequestContext`, `UiEventContext` (`AsyncLocalStorage`) в `legacy-ui` | да; проверить `core/dispatch-uc.ts` (`requestTrace`) |
| C-DEBT-45 | проактив с кнопками `invite`: `legacy-ui/bot/*`, `infra/bot-transport*`, сторис анкеты | да |
| C-DEBT-70 | `short-ids.json` растёт: `json-bot-session-repo.ts` | да; файлы `data/bot/*` — Р-8 |
| T-DEBT-17 | тест `dialogOf` читает приватное `sessions` | да |
| T-DEBT-19 | `transition-bridge.community.test.ts` дублирует R4 и `streams-group.e2e`; копия в `telegram-guests.community` | да |
| C-DEBT-60 | CODE-02 не включён на `runners/**` | Место сужается |
| T-DEBT-15 | аудит e2e раннера — триггер «погашение C-DEBT-58» | становится актуален |

## 3. Домен — судьба

| Сейчас | Судьба |
|---|---|
| `handleAction` (+ `type`, `value`, `NEXT_BUTTON_PREFIX`, `toggleDraftAnswer`, `StaleAnswerResponse`, `WaitNext`, `StaleReason`, `nextButton`) | → `answer`; проверка кода вопроса и ответов — `engine.buildValidationSchema`; `CHOICE_EXPECTED` + `EMPTY_ANSWER_CODE` → одна ошибка ответа |
| `startQuestionnaire` | остаётся (стык с `wish`) |
| `abandon` | остаётся («Прервать», «Я передумал») |
| `getQuestionnaire`, `getQuestionnairesByUser` | остаются; `getCurrent` → чтение экрана через `view()` |
| `getCurrent` + `questionnaire-screen.ts` | удаляются; «что дальше» — метод Ar |
| Лайкерт: `sendLikertInvite`, `startByInvite`, `declineInvite`, `invited`, `Ar.start`, `Ar.decline`, `createLikert`, `likert/*`, `LikertQuestionnaireState`, `kind` | удаляются (Р-2) |
| Job `sweepAbandonedQuestionnaires` | смысл тот же; фильтр `kinds` теряет смысл; уведомления — `NotificationDef` модуля UI |
| событие `started` | остаётся фактом; уведомление снимается |

Тесты состава модуля (упадут при правке): `platform/domain/src/questionnaire/questionnaire.module.test.ts`, `backend/questionnaire/src/questionnaire.module.test.ts`, `platform/domain/src/open-school.app.test.ts`, `platform/domain/src/wish/wish.module.test.ts`, `backend/wish/src/wish.module.test.ts`, `runners/assembly/tests/u7-app{,.oplog}.test.ts`, `scripts/open-school.graph.test.ts`, `questionnaire.events.test.ts`.

Удаление Лайкерта (TST-08): `questionnaire.ar.likert.test.ts`, `send-likert-invite.uc.test.ts` ×2, части `questionnaire.events.test.ts`, `questionnaire.sensitive.test.ts`, фикстур — защищали вид анкеты без владельца и без записей.

## 4. Данные

- `data/questionnaires/questionnaires.json` — без скрипта (находка 3); тест на чтение старой записи с `draftAnswers` и `kind`.
- `data/conversations/` — снимков с анкетой нет; формат `courseWish` не меняется.
- `data/bot/sessions.json`, `short-ids.json` — формат старого механизма, после снятия не читаются (Р-8).
- Старые кнопки (`questionnaire:fill:*`, `school:*`, `app:*`, коды с `:`) — после снятия моста идут в беседу (Р-4).

## 5. UI на `dmg-ui`

Модуль `platform/ui/src/questionnaire`, `frontend/questionnaire/{logic,chat}`. Пакет: `choices`, `fieldLayout('row')`, `fieldLong`, мастер с «Продолжить ввод» (D-UI-136…139); уведомление — `NotificationDef` с `links`, образец `study-stalled.notification.ts`.

Пробелы — на спайк:
1. **Динамическая схема:** поля `ScreenDef` статичны, вопросы — данные пула (вид, `multiple`, пределы); один набор действий на вид вопроса или динамическое поле. Мастер на всю анкету невозможен: маршрут в домене (`engine.getNextQuestion`).
2. **Вопрос = мастер из одного шага:** `WizardReplies.single` (`wizard-replies.ts`) — нет ли шага «Итог → ✅ Отправить», однонажатийный одиночный выбор.
3. **Экран, сразу открывающий ввод** (`dmg-ux`): без шага «✍️ Ответить» на каждом вопросе.
4. **Устаревшая кнопка:** версия экрана / `VERSION_CONFLICT` вместо `stale_answer` — ответ на закрытый вопрос не пишется второй раз.
5. **Переход «желание → анкета»** — Р-5.

## 6. Расхождения заготовки с кодом

1. Приглашения у `standard` нет (находка 1).
2. С Лайкертом уходят `invited`, `start`, `decline`, `startByInvite`, `declineInvite` — остаётся 3–4 UC.
3. Анкета — последний потребитель старого механизма только среди контроллеров: остаются `U7BotUiApp` (`core/ui-app.ts`), 6 мост-контроллеров, события групп «чужих» чатов, перестройка `main.ts` и диспетчера.
4. `QuestionnaireScreen` держит `NEXT_BUTTON_PREFIX` и формат кнопки.
5. Отменить `pending` нельзя (`wish.ar.ts:69`), обход — `abandon`.
6. Пока `wish` не хранит `questionnaireId`, вход по курсу остаётся (Р-5).
7. Числа: тесты UI 1834 строки + код сторис и `render` 1023, e2e 1885; домен — 1790 строк тестов, бэкенд — 1149.
8. В списке долга не было C-DEBT-45 и T-DEBT-15.
9. Ф7 меню только переписывает C-DEBT-58 и `questionnaire-redesign.md` — сверить после слияния.
10. `inviteText` пулов (`platform/domain/src/wish/wish/pools/course.json`) говорит «/cancel для возврата в главное меню» — устареет (Р-6 spec).

## 7. Риски

- Снятие моста затрагивает все апдейты: `ChatQueues`, события групп сообщества и студентов, регистрация гостя, `/start@бот`, dev-подмена (`/persona`), `hold` — их тесты сейчас на мосте; ручная проверка на стенде (release-check).
- Выкатка: остановка бота, `bun run backup`, подтверждение Нурболата; анкет в работе 0.
- Пробелы `dmg-ui` (§ 5) могут потребовать правки пакета (`platform-edit.md`).
- `wish-questionnaire.e2e.test.ts` (391) частично дублирует `questionnaire-events.e2e` и `course-wish.scode.test.ts`.

# Бриф среза: questionnaire / Ф3 «Модуль UI `questionnaire`» (ФР-3, Р-2, Р-6, Р-7, Р-10, Р-11, Р-12; H7-2)

> Черновик — `dmg-tech-lead` (Sonnet, 2026-12-07); приёмка — оркестратор (Opus). Режим фазы — «Стандарт». Рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire`, ветка `questionnaire-redesign`. Пакеты — `dmg-core` v0.14.0, `dmg-ui` v0.20.0. [Spec](../spec.md), [план](../plan.md), [вывод спайка Ф1](./f1-question-form-spike.md#вывод-спайка), [бриф Ф2](./f2-questionnaire-domain.md), [бриф Ф2а](./f2a-graph-rule-debt.md). Номер долга — следующий по `conductor/debt/code.md` (последний выданный — 74), выдаётся в Ф4 вместе с записью (DOC-07).

## Расхождения spec и плана с кодом

1. **UI-37 в Ф3 не возникает** (`plan.md:71`, `f2a-graph-rule-debt.md:160-171` ставят запись в Ф3).
   - `UiSections` (`node_modules/dmg-ui/packages/core/src/graph/ui-sections.ts:23-37,53-62`) считает корнем сторис без входящих `leads`. Модуль с корневой сторис — раздел (`section()` истинно), и `AuxiliaryModuleRule` (`auxiliary-module.rule.ts:25-27`) его пропускает.
   - Прецедент — `answerInvite` (`platform/ui/src/courses/answer-invite/answer-invite.story.ts`): корневая сторис, вход только по ссылке уведомления.
   - Нарушение «ведёт только `courses`» появится, когда `courseCard.want` и `courseWish.want` получат `to` на экран анкеты, а `browseCourses` и `wishCourse` — `leads` на сторис анкеты. Это переключение входа, то есть Ф4: без `to` связь не подтверждена переходом (UI-24), а с `to` меняется поведение «Хочу».
   - Следствие: запись `C-DEBT-новый` («Узел» `openSchoolUi/questionnaire`, «Правило» `UI-37`) — в Ф4 вместе со связью. Критерии записи (исчезает с записью, без неё возвращается, второй источник — ARC-12) проверяются в Ф4. Если первый `arch:check` Ф3 всё же покажет UI-37, запись пишется в Ф3 (решение 3).
2. **«Шкала в ряд»** (Р-2, ФР-3, путь п. 8 spec) неисполнима. Кнопки строки списка (`row`) в ряд не собираются (`chat-ui/src/view/view-rows.ts:8-11`). Подписи шкалы длинные: «Нейтрально / затрудняюсь ответить» (`platform/domain/src/questionnaire/questionnaire/likert/likert-question.ts:11-17`). Решение 6 — `pick` колонкой. Spec и ux поправить.
3. **`cancelWarning` не предупреждение перед отменой.** Текст пула — «Анкета прервана. Ты можешь начать заново в карточке курса.» (`platform/domain/src/wish/wish/pools/course.json`, оба пула) — сообщение после прерывания. Подтверждение — статичный `confirm` Def, динамического текста у него нет. В spec (путь п. 3: «+ `cancelWarning`») и `ux.md` § 2 неточность. Экран Ф3 `cancelWarning` не использует; Ф4 (Р-6, тексты пулов) решает: удалить поле из `RespondentView` или оставить.
4. **«Приглашение» стандартной анкеты — не статус домена.** `createCourseWish` создаёт анкету сразу `in_progress`. Спайк (А2) оставил состояние неопределённым; решение 3 — параметр экрана `intro`. Статус `invited` — только у Лайкерта.
5. **Дубль доставки уведомлений между Ф3 и Ф4.** Старые `FillStory` (`runners/u7-bot/src/controllers/questionnaire/stories/fill.story.ts:48-61`) и `InviteStory` (`invite.story.ts:46`) подписаны на те же события. После подключения четырёх уведомлений к `OpenSchoolBotUiAppDef` человек в боте получил бы оба сообщения. Ветка трека не выкатывается до Ф4 (spec, «Что держит трек»); старые e2e идут через `createTestBotTransport` без `OpenSchoolBot` и дубля не видят. Принято, фиксируется в рисках.
6. **Мост в зоне Ф3.** `bridge.const.test.ts:27-47` требует, чтобы выходы исходов сторис приложения лежали ровно в `LEGACY_EXIT_CODES` ∪ `CONVERSATION_EXITS` (`bridge.const.ts:137-153`). Четыре выхода нового экрана — в `CONVERSATION_EXITS` (исполняет беседа, `after` по умолчанию `back`).
7. **`CodeLoaders.unused`** (DISC-UI-15, `discussion.md:131-136`) в `dmg-ui` 0.20.0 нет (grep по `packages/core/src` пуст). Копий `foreign` в тест-китах семь (`frontend/{school,streams,learning,peer-review,home,mentoring,courses}/logic/src/*-test-set.test-kit.ts`), модуль даст восьмую.
8. **Текст `rules.md` `dmg-ui` (UI-38)** — «действие строки — основное (`primary`)», код же (`row-action.rule.ts:54-56`) требует обратного: строка не может быть основным действием. Опечатка в документе пакета; бриф следует коду.
9. **`inviteText` пулов** (`course.json`): «В любой момент можно нажать /cancel для возврата в главное меню» — противоречит Р-6 (`/cancel` отменяет ввод, остаётся на «Вопросе»). Тексты переписывает Ф4. Примеры и снимки Ф3 несут нейтральный `inviteText`, живой текст пула не показывается.

## Границы

Пишется:
- `platform/ui/src/questionnaire/**` (новый); `platform/ui/src/open-school-ui.set.ts`; `platform/ui/src/index.ts` (экспорты — генератор по маркеру `// gen:exports`, остальное руками).
- `frontend/questionnaire/logic/**`, `frontend/questionnaire/chat/**` (новые пакеты `@u7-scl/fe-questionnaire`, `@u7-scl/fe-questionnaire-chat`).
- `runners/u7-bot/src/ui/{open-school-bot.ui-app,open-school-bot-codes,open-school-bot-views}.ts`; `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` (+ `__snapshots__/open-school-bot.preview.test.ts.snap`, только добавления); новый `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts`.
- `runners/u7-bot/src/bridge/bridge.const.ts` — **только** записи `CONVERSATION_EXITS` для четырёх выходов нового экрана.
- `runners/u7-bot/package.json`, `bun.lock` (генератор и `bun install`).
- `platform/domain/src/questionnaire/questionnaire/uc/{get-respondent-view,answer,abandon,start-by-invite,decline-invite}.uc.ts` — только `visible: true` (решение Ф2 № 6, UI-11/UI-12).

Не трогать:
- `frontend/courses/**`, `platform/ui/src/courses/**`: ни `leads`, ни `to`, ни `want` — переключение входа Ф4.
- `LEGACY_EXIT_CODES`, `Routes.questionnaire`, `QUESTIONNAIRE_PATH`, `runners/u7-bot/src/controllers/questionnaire/**`, `legacy-ui/**`, остальной мост.
- Домен и backend анкеты кроме `visible`; события, ER, Job, пулы `pools/*.json` (тексты — Ф4).
- `data/**` (кроме чтения `data/fixtures`), `packages` пакетов, `conductor/debt/**`.
- `getQuestionnairesByUser` — `visible` ставит Ф4.

Новых `dependsOn` нет (UI-модуль читает UC `questionnaire` и `course`; связи доменных модулей не меняются).

## Решения брифа

1. **Имена и место (D-OS-7, Р-12).**
   - UI-модуль `questionnaire` (`QuestionnaireUiModuleDef`) в наборе `openSchoolUi`, сторис `fillQuestionnaire` («Заполнение анкеты», `FillQuestionnaireStoryDef`, папка `fill-questionnaire`), экран `questionnaire` («Анкета», `QuestionnaireScreenDef`).
   - Уведомления (папка `fill-questionnaire`): `questionnaireContinue` (`continueInvite`), `questionnaireWarning` (`abandonWarning`), `questionnaireClosed` (`abandoned`, только `timeout`), `questionnaireInvited` (`invited`). Классы — `Questionnaire<…>NotificationDef`, `…NotificationCode`, `…View`.
   - Сторис: `callers: ['user']`, `goal` — «чтобы закрепить желание пройти курс» (spec ФР-3), `start` — `QuestionnaireScreenDef`, `leads` нет.
   - Генератор (`bun run gen`, D-OS-7): `ui-module questionnaire runners/u7-bot`, `story questionnaire fill-questionnaire questionnaire`, `notification questionnaire fill-questionnaire <имя>` ×4 — каждый сначала без `--write`.
2. **Форма — А2 (Р-11), один экран «Анкета».** Состояния выбираются данными, а не отдельными экранами:

   | Условие | Состояние |
   |---|---|
   | `status = invited` | приглашение Лайкерта: `inviteText` + `whyText` |
   | `status = in_progress` и `params.intro` | приглашение стандартной анкеты: `inviteText` |
   | `status = in_progress` | вопрос N из M |
   | `status = completed` | итог: `completionText` |
   | `status = abandoned` | «закрыта» |

   Вход по ссылке уведомления (`intro` нет) сразу на «Вопросе». Экран читает один UC — `getRespondentView`.
3. **«Приглашение» — параметр `intro`.**
   - Параметры (`v.strictObject`, UI-19): `questionnaireId` (`F.uuid('анкеты')`); `intro` — необязательный boolean; `picked` — необязательный массив кодов отмеченных вариантов множественного вопроса, ответ респондента, поэтому `F.sensitive` (ERR-07).
   - «Начать анкету» (`begin`) — переход на тот же экран без `intro`. Путь беседы не растёт (ловушка 6 спайка), состояния «живут» в адресе, отметки теряются при возврате.
   - Отвергнуто: `state`/`locals` (образец `alumni-review`). Отметки — `row`-кнопки с двумя нажатиями меньше, чем у `locals` + `choices`; Р-11 принят.
   - Риск `F.sensitive` в `params` и массив в параметре (PG-07 страничного канала; канала `web` у приложения нет) — в «Рисках». Запасной вариант — убрать метку, назвать в «Сомнении».
4. **Связь с `courses` в Ф3 — нет** (расхождение 1).
   - В Ф3 из модуля `courses` ведёт ссылка одного уведомления (`questionnaireClosed` → `courseWish`, UI-36: старт сторис чужого модуля — допустимо), UI-07 держат ссылки уведомлений.
   - Проверочный шаг автору: после подключения модуля `bun run arch:check` и `bun run graph`. Ожидаемо — ни UI-37, ни прочих нарушений графа. Если UI-37 появилась (корневая сторис признана иначе), в Ф3 пишется `C-DEBT-новый` по шаблону Ф2а (поле «Узел» — `conductor/debt/README.md` § 2), `code.md:7` правится в том же коммите; в отчёт — дословный вывод.
   - Для брифа Ф4: `leads` у `browseCourses` и `wishCourse`, `to` у `courseCard.want`, `courseWish.want`, «Продолжить анкету»; `C-DEBT-новый` по шаблону; критерии долга; нарушение UI-37 и его снятие записью — дословно.
5. **Ввод по виду вопроса (В1–В3 спайка, Н-2).** Действия — все объявлены статически, доступность решает код по `data.question.kind`:
   - одиночный — `pick` (`row` по `question.options`), одно нажатие, один вызов UC;
   - множественный — `mark` (`row` по `marks`, без UC: переход на тот же экран с новым `picked`; повторное нажатие снимает) и «След.» (`next`, UC `answer`, `disabled` до первой отметки); k + 1 нажатий, один вызов UC;
   - текст — `write` (основное, `primary`; UC `answer`; ввод сообщением сразу, кнопка «Ответить» спрятана представлением по образцу `frontend/peer-review/chat/src/write-reviews/review-input.view.ts` — `kit.options` без `write`).
   - Своя схема `input` у `write` без `F.sensitive`: маска oplog — на входе UC `answer` (образец и причина — `review-input.screen.ts`, D-UI-151 (4)).
6. **Шкала Лайкерта — `pick` колонкой, 1 нажатие.** Тот же код, что у одиночного выбора; `fieldLayout('row')`/мастер `picklist` не нужны. Отвергнуто: мастер `picklist` — два нажатия, а ряд из пяти длинных подписей в Telegram нечитаем. П-2 (ряд для `row`) остаётся в `discussion.md` пакета без срочности. Переиграть — дёшево; потребителей Лайкерта в проде нет.
7. **Обход П-5.** Уведомление `questionnaireClosed` на событии `abandoned` (приходит на любую причину):
   - код при `payload.reason !== 'timeout'` отказывает существующим кодом ошибки модуля (рекомендация — `QuestionnaireErrors.NOT_ACTIVE`; нового кода ошибки ради фильтра не заводим) → доставки нет;
   - цена: `warn` «отказ уведомления» и запись `refused` на каждое `by_user`/`declined`; наблюдателем не считается дефектом;
   - отвергнуто: новое событие домена «закрыта по таймауту» (меняет контракт Ф2, `FillStory`, ER); фильтр по `payload` в `NotificationDef` — правка пакета, остаётся в хвосте Ф7 (`discussion.md` пакета, П-5).
8. **Тексты уведомлений (на «ты», Р-10; кнопок «Прервать» нет).** Число оставшихся — `total − index + 1` из `getRespondentView` от имени получателя; курс — `GetCourseUcDef` по `courseId` из `ownerInfo`; отказ чтения курса не отменяет доставку (текст без курса). Разбор `ownerInfo` — класс `OwnerCourse` в `frontend/questionnaire/logic/src/shared/owner-course.ts`: `typeof === 'string'` и непусто, иначе `undefined`.

   | Уведомление | Текст (с курсом / без) | Ссылка |
   |---|---|---|
   | `questionnaireContinue` | `⏳ Ты начал анкету по курсу «{курс}» — осталось вопросов: {k}. Продолжим?` / `⏳ Ты начал анкету — осталось вопросов: {k}. Продолжим?` | `QuestionnaireScreenDef.at({ questionnaireId })` |
   | `questionnaireWarning` | `⚠️ Анкета по курсу «{курс}» скоро закроется: если не продолжить, желание не закрепится. Осталось вопросов: {k}.` / `⚠️ Анкета скоро закроется: если не продолжить, желание не закрепится. Осталось вопросов: {k}.` | тот же экран |
   | `questionnaireClosed` | `Анкета по курсу «{курс}» закрыта из-за долгого перерыва, желание не записано. Захочешь — нажми «Хочу» в карточке курса.` / `Анкета закрыта из-за долгого перерыва, желание не записано.` | `CourseWishScreenDef.at({ courseId })`; без курса ссылок нет |
   | `questionnaireInvited` | `📋 Тебя приглашают пройти короткую анкету.` | экран анкеты |

   - Анкета не в работе (гонка со завершением) — `load` отказывает `QuestionnaireErrors.NOT_IN_PROGRESS`, доставки нет.
   - `started` и `completed` уведомлений не имеют (Р-3; `wishConfirmed` уже есть).
   - Получатель — `recipients: { from: 'payload', fields: ['respondentId'] }`.
9. **Исходы и заметки беседы (DISC-UI-12: `label` + `description` — готовые фразы).** Выходы экрана → исходы сторис, у всех `after` по умолчанию `back`:

   | Выход (исход) | Действие | Заметка (`label` / `description`) |
   |---|---|---|
   | `completed` | `finish` «🎓 К курсу» (статус `completed`) | `✅ Анкета завершена` / `Спасибо за ответы.` |
   | `reconsidered` | `reconsider` «🙅 Я передумал» (UC `abandon`, `confirm`) | `🙅 Анкета закрыта` / `Захочешь — нажми «Хочу» в карточке курса снова.` |
   | `abandoned` | `abandon` «⏹ Прервать анкету» (UC `abandon`, `confirm`); `leave` «↩️ Закрыть» (статус `abandoned`, без UC) | `⏹ Анкета прервана` / `Начать заново можно в карточке курса.` |
   | `skipped` | `decline` «⏭️ Пропустить» (UC `declineInvite`, `confirm`) | `⏭️ Анкета пропущена` / `Приглашение закрыто.` |

   - Текст `confirm`: у `reconsider` — «Желание пройти курс не запишется. Передумать?»; у `abandon` — «Желание пройти курс не закрепится. Прервать анкету?»; у `decline` — «Анкета закроется. Пропустить?». Автор вправе уточнить слова, смысл прежний.
   - При входе по ссылке (путь пуст) исход ведёт в меню; из карточки курса (после Ф4) — на карточку, анкета остаётся `pending`.
   - «Назад» беседы на «Вопросе» ведёт на предыдущий экран (карточку/меню), а не на устаревший вопрос — Р-7 выполнен схемой А2, отдельной скрытой кнопки не нужно.
10. **Защита от повтора и устаревшего.** Ревизия экрана пакета отсекает старую кнопку и двойное нажатие (UC не вызывается); домен — `questionCode` (`data.question.code`, Ф2). Перехваты экрана (`catches`):
    - `QUESTION_NOT_CURRENT`, `NOT_IN_PROGRESS`, `NOT_ACTIVE`, `NOT_INVITED` → переход на тот же экран, актуальное состояние читается заново;
    - `INVALID_ANSWER` у `write` → ошибка у поля `text` (`field`, UI-39); у `pick`/`next` — как перечисленные;
    - в `pick`/`next` недопустимый ответ возможен только при дефекте — перечитывание.
11. **Подключение к приложению.** `FillQuestionnaireStoryDef` и четыре уведомления — в `OpenSchoolBotUiAppDef.stories`/`notifications`; `questionnaireCodes()` и `questionnaireChatViews` — в `OpenSchoolBotCodes.modules/ofSet` и `OpenSchoolBotViews.of/ofSet`; `QuestionnaireUiModuleDef` — в `OpenSchoolUiSetDef.modules`. Побочное: `scripts/bot-only-commands.ts:41` берёт события уведомлений приложения — `call-uc.ts` начнёт отказывать в `abandon`, `declineInvite`, `sendLikertInvite` (событие доходит до уведомления бота). Это верно: Telegram-половину делает бот; правка скрипта и AGENTS.md не нужна, `answer` (событие `completed`) не отказывает.
12. **`visible: true`** — у `getRespondentView`, `answer`, `abandon`, `startByInvite`, `declineInvite` (решение Ф2 № 6, UI-11/UI-12; потребители — экран и уведомления). Прочие UC без `visible`.
13. **H7-2: справка экрана.** В `dmg-ui` 0.20.0 `/help` на живом экране — `ScreenHelp.of(view)` (`core/src/runtime/screen-help.ts:19-60`): `hint` экрана + `hint` доступных действий; `description` и `goal` в справку не идут. Поэтому:
    - `hint` у экрана и у каждого действия пишется для человека и не повторяет `label`/`description` (п. 33 `discussion.md`);
    - вид «Вопрос» меняет набор доступных действий, значит и справку (скрытое действие в справке отсутствует);
    - `write` в справке остаётся (оно доступно, прячется только кнопка) — его `hint` «Просто отправь ответ сообщением» объясняет ввод.
    - Предложение текстов (автор уточняет): экран — «Отвечай на вопросы по одному — когда анкета закончится, желание закрепится»; `begin` — «Открыть первый вопрос»; `reconsider` — «Отказаться от анкеты: желание не запишется»; `accept` — «Принять приглашение и открыть первый вопрос»; `decline` — «Отказаться от приглашения»; `pick` — «Нажми на подходящий вариант — ответ запишется сразу»; `mark` — «Отметь подходящие варианты; повторное нажатие снимает отметку»; `next` — «Записать отмеченное и открыть следующий вопрос»; `write` — «Просто отправь ответ сообщением»; `abandon` — «Прервать анкету: желание не закрепится»; `finish`, `leave` — «Вернуться к курсу».
    - Проверка Ф3 — в мире `UiChatWorld` (без моста): `/help` на «Вопросе» даёт справку экрана; в полном приложении без моста — проверка Ф5.
14. **DISC-UI-15 — восьмая копия `foreign`** в `frontend/questionnaire/logic/src/questionnaire-test-set.test-kit.ts` (по `courses-test-set.test-kit.ts`). Набор — `QuestionnaireUiModuleDef` + `CoursesUiModuleDef` (цель ссылки) и чужие модули, которых потребует `UiSetDef.define`; если define запросит `StreamsUiModuleDef` — добавить минимально. Отвергнуто: общий помощник в `@u7-scl/fe-app/testing` — заменён пакетным `CodeLoaders.unused` по триггеру DISC-UI-15; счётчик копий дописать в хвост Ф7.
15. **Роли и модели Ф3 (по плану).**
    - `dmg-test-designer` — Sonnet `high` (red).
    - Каркас генератора, подключение, `visible`, примеры и снимки — flash (механика, без суждений).
    - Экраны, коды, представления, уведомления — `dmg-ui-author` Sonnet.
    - Ревью — `dmg-reviewer` Opus `high`.
    - После каждого автора — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии.

## Шаги

1. **flash — каркас и подключение** (до red: тесты импортируют имена; промежуточный `arch:check` красный на `TODO` — допустим, коммит после шага 3).
   - `bun run gen ui-module questionnaire runners/u7-bot --write`, затем `story`, четыре `notification` (раздел решения 1), `bun install`.
   - Руками, по заметкам генератора: `QuestionnaireUiModuleDef` в `platform/ui/src/open-school-ui.set.ts`; `FillQuestionnaireStoryDef` и четыре уведомления в `runners/u7-bot/src/ui/open-school-bot.ui-app.ts`; `questionnaireCodes()` и `questionnaireChatViews` в `open-school-bot-codes.ts`, `open-school-bot-views.ts` (обе пары `of`/`ofSet`).
   - `frontend/questionnaire/logic/package.json` — добавить `@u7-scl/domain` и `dmg-core` (ловушка 3 спайка, ARC-14), остальное по образцу `frontend/courses/logic/package.json`; `chat/package.json` — по образцу `frontend/courses/chat/package.json`. Скрипты `lint`, `tslint`, `format`, `check` — как у соседей.
   - `visible: true` в пяти UC (раздел «Границы»); четыре записи `CONVERSATION_EXITS` для выходов `completed`, `reconsidered`, `abandoned`, `skipped` экрана `QuestionnaireScreenDef` в `bridge.const.ts`.
   - Критерий: `bun install` проходит, `tsc` пакетов собирается, `bun test runners/u7-bot/src/bridge scripts/ui-file-names.test.ts` зелёные (NM-01 на именах).
2. **`dmg-test-designer`** — red по контракту этого брифа (имена, действия, тексты — разделы «Решения» и «Было → станет»). Файлы и «Судьба тестов» — ниже. Red падают по существу (заглушки, нет схем), не опечаткой; `tsc` red-файлов допустимо красный до шага 3. Домен и пакеты не править.
3. **`dmg-ui-author`** — по порядку: описание → код → канал, затем `agent-gate`:
   - `platform/ui/src/questionnaire/**`: экран с `params`/`data`/`actions`/`catches`/`exits`/`examples` (раздел «Было → станет»), сторис, модуль, четыре уведомления, общие схемы данных в `shared/questionnaire-data.ts`; экспорты в `platform/ui/src/index.ts`.
   - `frontend/questionnaire/logic/src/**`: `QuestionnaireScreenCode`, четыре `*NotificationCode`, `OwnerCourse`, `PickedMarks` (переключение отметки, подписи строк `marks`, как `MARK` в `frontend/streams/logic/src/review-alumni/alumni-review.scode.ts:24`).
   - `frontend/questionnaire/chat/src/**`: `QuestionnaireView`, четыре представления уведомлений; `write` спрятан, остальное — по тексту и ссылкам.
   - Классы с API и зоной ответственности; свободные функции — с обоснованием (проектное правило). Запреты кода (`UiCodeScanner`): `MdText`, `init(resolve)`, поля `!:`, `AsyncLocalStorage`.
   - При пробеле пакета — эскалация по `platform-edit.md`, не обход.
4. **flash — примеры и снимки.** В `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` — строки экрана и уведомлений по спискам из раздела «Было → станет» (только добавлять к существующим массивам `cases`), снимки генерирует `bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` **без** `CI=true` (в CI новый снимок — отказ). Критерий: в `.snap` только новые записи (`git diff` не удаляет и не меняет прежние), `open-school-bot-views.test.ts` (CH-01) зелёный.
5. **Оркестратор** — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии, `bun run check` (числа графа до и после — в отчёт); если `arch:check` показал UI-37 — решение 4.
6. **Ревью** — Opus `high`: форма экрана и защита от повтора, тексты (на «ты», без «Прервать» в напоминаниях), хинты справки, мост (`CONVERSATION_EXITS` — только четыре записи), примеры и CH-01, MAN/UI-правила на новых Def, ERR-07 (ответы не в `data`, `payload`, логах).

## Было → станет

### Описание — `platform/ui/src/questionnaire/`

| Файл | Станет |
|---|---|
| `questionnaire.ui-module.ts` | `QuestionnaireUiModuleDef`: экран, сторис, 4 уведомления; описание — «анкета респондента: приглашение, вопросы, итог, напоминания» |
| `fill-questionnaire/fill-questionnaire.story.ts` | `FillQuestionnaireStoryDef` (решение 1), исходы `completed`, `reconsidered`, `abandoned`, `skipped` (решение 9), `leads` нет |
| `fill-questionnaire/questionnaire.screen.ts` | `QuestionnaireScreenDef` |
| `fill-questionnaire/questionnaire-{continue,warning,closed,invited}.notification.ts` | 4 уведомления (решение 8) |
| `shared/questionnaire-data.ts` | схемы `QuestionData` (код, вид, текст, варианты `{code, label}`, `index`, `total`) и строки `marks`; схема `data` экрана строится из полей `RespondentView` (`kind`, `status`, `inviteText?`, `whyText?`, `completionText?`, `question?`) + `marks?`; `cancelWarning` не берётся |
| `shared/questionnaire-examples.ts` | вымышленные id, названия курса, вопросы для примеров |

**Экран `questionnaire`:**
- `reads: [GetRespondentViewUcDef]`; `params`/`data` — решения 2–3; `primary: 'write'`.
- Действия (подпись · UC · доступно · `command` · `done` · `caught`):

| Действие | Подпись · UC | Доступно | `command` | `done` | `caught` |
|---|---|---|---|---|---|
| `begin` | ▶️ Начать анкету · без UC | `in_progress` и `intro` | — | тот же экран без `intro` | — |
| `reconsider` | 🙅 Я передумал · `abandon`, `confirm` | `in_progress` и `intro` | `{ questionnaireId }` | выход `reconsidered` | `NOT_ACTIVE` → экран |
| `accept` | ▶️ Начать · `startByInvite` | `invited` | `{ questionnaireId }` | тот же экран | `NOT_INVITED` → экран |
| `decline` | ⏭️ Пропустить · `declineInvite`, `confirm` | `invited` | `{ questionnaireId }` | выход `skipped` | `NOT_INVITED` → экран |
| `pick` | `row` по `question.options` (ключ и вход — `code`) · `answer` | `in_progress`, не `intro`, `single` | `{ questionnaireId, questionCode: data.question.code, answer: input.code }` | тот же экран | см. решение 10 |
| `mark` | `row` по `marks` (ключ и вход — `code`) · без UC | `multiple` | — | тот же экран с переключённым `picked` | — |
| `next` | След. ▶️ · `answer` | `multiple`; `disabled` при пустом `picked` | `{ …, answer: params.picked }` | тот же экран без `picked` | как у `pick` |
| `write` | ✍️ Ответить (основное) · `answer` | `text` | `{ …, answer: input.text }` | тот же экран | как у `pick` + `INVALID_ANSWER` у поля `text` |
| `abandon` | ⏹ Прервать анкету · `abandon`, `confirm` | `in_progress`, не `intro` | `{ questionnaireId }` | выход `abandoned` | `NOT_ACTIVE` → экран |
| `finish` | 🎓 К курсу · без UC | `completed` | — | выход `completed` | — |
| `leave` | ↩️ Закрыть · без UC | `abandoned` | — | выход `abandoned` | — |

- Выходы — решение 9.
- Примеры (`examples`, имена фиксированы для снимков): `intro`, `single`, `multiple`, `multipleMarked` (в `params.picked` два кода), `text`, `scale` (Лайкерт, 5 вариантов), `likertInvite` (`inviteText` + `whyText`), `completed`, `abandoned`, `longQuestion` (длинный вопрос и восемь длинных вариантов — CH-01).
- Примеры уведомлений: `questionnaireContinue` — `course`, `noCourse`, `last` (осталось 1); `questionnaireWarning` — `course`, `noCourse`; `questionnaireClosed` — `course`; `questionnaireInvited` — `sample`.

### Код — `frontend/questionnaire/logic/src/`

| Файл | Станет |
|---|---|
| `index.ts`, `questionnaire-codes.ts` | вход пакета и реестр `questionnaireCodes()` (экран + 4 уведомления) |
| `fill-questionnaire/questionnaire.scode.ts` | `QuestionnaireScreenCode` (`load`: чтение `getRespondentView`, сборка `marks`; `actions`, `availability`) |
| `fill-questionnaire/questionnaire-{continue,warning,closed,invited}.ncode.ts` | коды уведомлений: данные из `payload` и чтений от имени получателя, `links(data, payload)`; `closed` — фильтр причины (решение 7) |
| `shared/owner-course.ts` | `OwnerCourse` — разбор `ownerInfo` в `courseId?` |
| `shared/picked-marks.ts` | `PickedMarks` — переключение отметки (порядок вариантов, снятие, неизвестный код игнорируется) и подписи строк |
| `questionnaire-test-set.test-kit.ts`, `questionnaire-world.test-kit.ts` | набор тестов (решение 14) и фикстуры видов `RespondentView` (`single`, `multiple`, `text`, `invited`, `completed`, `abandoned`, `scale`) |

### Канал — `frontend/questionnaire/chat/src/`

| Файл | Станет |
|---|---|
| `index.ts`, `questionnaire-chat.views.ts` | `questionnaireChatViews` |
| `fill-questionnaire/questionnaire.view.ts` | `QuestionnaireView`: тексты состояний (ниже), `write` не показывается как кнопка |
| `fill-questionnaire/questionnaire-{continue,warning,closed,invited}.view.ts` | тексты решения 8; кнопки-ссылки из `links` (подпись — `label` экрана-цели) |

Тексты экрана «Анкета» (предложение, автор уточняет; формулировки закрепляет red):

| Состояние | Текст |
|---|---|
| приглашение | `📋 Анкета` / `{inviteText}` (Лайкерт — ещё `{whyText}` отдельным абзацем); без `inviteText` — запасная фраза `Ответь на несколько вопросов.` |
| вопрос | `Вопрос {i} из {m}` / `{text}`; множественный — ещё `Отметь подходящие варианты и нажми «След.».`; текст — `Напиши ответ сообщением.` |
| итог | `✅ Анкета завершена` / `{completionText}`; без него — одна первая строка |
| закрыта | `⏹ Анкета закрыта.` |

### Оболочка раннера

| Файл | Станет |
|---|---|
| `runners/u7-bot/src/ui/open-school-bot.ui-app.ts` | + сторис и 4 уведомления |
| `…/open-school-bot-codes.ts`, `…/open-school-bot-views.ts` | + `questionnaireCodes()`, `questionnaireChatViews` |
| `runners/u7-bot/src/bridge/bridge.const.ts` | `CONVERSATION_EXITS` + экран анкеты: `completed`, `reconsidered`, `abandoned`, `skipped` |
| `runners/u7-bot/package.json` | + два пакета `workspace:*` (генератор) |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts`, `.snap` | + строки экрана и уведомлений |

### Домен

`platform/domain/src/questionnaire/questionnaire/uc/*`: пять `visible: true` (раздел «Границы»); больше ничего.

## Судьба тестов (TST-08; модуль новый, существующие тесты не удаляются)

Старые тесты затронутого — не модуль, а соседние зоны; пересмотр по файлам:

| Файл | Судьба | Что защищал → где покрыто |
|---|---|---|
| `runners/u7-bot/src/bridge/bridge.const.test.ts` (3 теста) | остаётся без правок; зелёный после записей `CONVERSATION_EXITS` | «выходы приложения = мост ∪ беседа» — новый экран вошёл в оба списка по правилу |
| `runners/u7-bot/src/bridge/legacy-exits.test.ts` | без правок | выходы старого механизма не меняются |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap` | + строки; прежние снимки не меняются | примеры нового модуля — CH-01 и текст в беседе |
| `runners/u7-bot/src/ui/open-school-bot-views.test.ts` | без правок; сам собирает примеры нового модуля | лимиты Telegram |
| `scripts/ui-file-names.test.ts`, `scripts/arch-check.test.ts`, `scripts/open-school.graph.test.ts` | без правок | NM-01, UI-05 пустого приложения, версия графа — состав не закреплён |
| тесты старой анкеты и e2e (`runners/u7-bot/src/controllers/questionnaire`, `tests/e2e/{questionnaire-ux,questionnaire-events,wish-questionnaire}.e2e.test.ts`) | без правок до Ф4 | прежнее поведение |

Тесты, закрепляющие состав модуля (grep по всем `*.test.ts`): `bridge.const.test.ts`; `scripts/ui-app-test-scanner.test.ts` — строки-примеры сканера, к живому приложению не обращается; прочих (`.modules`, `.notifications`, счёт сторис) нет.

Новые тесты (по полезности, без повторов домена и пакета; TST-08/09):

| Файл | Что защищает | Размер |
|---|---|---|
| `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire.scode.test.ts` | состояния по `getRespondentView` (приглашение, вопрос трёх видов, итог, закрыта, Лайкерт), доступность действий по состояниям, `command` каждого действия (вызов `answer` с `questionCode` из `data`), `done`-переходы (без `intro`, без `picked`), переключение отметок, `next` отключено до первой, перехваты (экран перечитывается; `INVALID_ANSWER` у `text`), повторное нажатие `pick` не вызывает UC второй раз (ревизия) | ~30 |
| `…/shared/picked-marks.test.ts`, `…/shared/owner-course.test.ts` | порядок и снятие отметки; `ownerInfo` без строки `courseId` | ~8 |
| `…/questionnaire-{continue,warning,closed,invited}.ncode.test.ts` | данные (число оставшихся, курс), отказ чтения курса не отменяет доставку, анкета не в работе → отказ, `closed`: только `timeout`, ссылки с `questionnaireId` / `courseId` | ~14 |
| `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts` | то, чего снимок не различает: `write` не предлагается кнопкой, но остаётся доступным; порядок кнопок множественного вопроса; «Назад» не дублируется | ~5 |
| `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts` (`UiChatWorld`) | уведомление `continueInvite` доставлено со ссылкой и без «Прервать» → ссылка открывает «Вопрос»; одиночный — одно нажатие и правка того же сообщения; множественный (отметка, снятие, «След.»); текст сообщением; последний ответ → итог и «К курсу» → заметка исхода и меню; повтор нажатия на прошлый вопрос не пишет второй ответ (критерий 3 spec на беседе); `/cancel` оставляет на «Вопросе»; `/help` — справка экрана (H7-2); Лайкерт: `invited` → «Начать» → шкала → итог, и «Пропустить» → заметка | ~12 |
| снимки в `open-school-bot.preview.test.ts` | примеры экрана (10) и уведомлений (7) | +17 |

Ожидаемый рост числа тестов — около +85…100 от базовой линии Ф2а (6897, `plan.md:71`); каждый новый — новое поведение. Прежний тест не удаляется.

## Сохраняемое поведение

- **Старая анкета живёт без правок до Ф4:** `bun test runners/u7-bot/src/controllers/questionnaire runners/u7-bot/tests/e2e/questionnaire-ux.e2e.test.ts runners/u7-bot/tests/e2e/questionnaire-events.e2e.test.ts runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts` зелёные. Новые уведомления с теми же событиями — дубль в боте на ветке (расхождение 5).
- **«Хочу»** (`courseCard.want`, `courseWish.want`), «Продолжить анкету», `LEGACY_EXIT_CODES` с выходом `courseWish.questionnaire`, `Routes.questionnaire`, `QUESTIONNAIRE_PATH` — не меняются.
- **Домен и события:** контракт Ф2, payload событий, ER `confirm-wish`/`abandon-wish`, Job 3/6/9 ч — без правок; меняется только `visible`.
- **`call-uc.ts`:** после подключения уведомлений отказывает в `abandon`, `declineInvite`, `sendLikertInvite` (решение 11) — ожидаемо; чтения и `answer` разрешены.
- **Мост:** `CONVERSATION_EXITS` — только четыре новые записи; прочее — Ф5.
- Тесты состава — раздел «Судьба тестов».

## Внешние зависимости

- **Def чужих модулей:** UC `questionnaire` (`getRespondentView`, `answer`, `abandon`, `startByInvite`, `declineInvite`; события `continueInvite`, `abandonWarning`, `abandoned`, `invited`), `GetCourseUcDef` (`course`), `CourseWishScreenDef` (цель ссылки `questionnaireClosed`; UI-36 — старт сторис `wishCourse`).
- **Inbound:** в Ф3 нет; ссылки на экран анкеты — только из уведомлений. `leads`/`to` из `courses` — Ф4.
- **Адаптеры:** оболочка бота (раздел «Было → станет»); канал `chat`; новых каналов, портов и npm-зависимостей нет.
- **Пакеты `dmg-ui`/`dmg-core`:** без правок; пробелы П-2, П-5, П-6, П-7 — в `discussion.md` пакета хвостом Ф7.

## Открытые вопросы

Стратегических (Нурболату) нет: решения Р-2, Р-11, Р-12 приняты, отклонения — тактика.

Вне границ Ф3 — вызывающему (`orchestrator`):
- **Правка плана и `f2a`:** запись `C-DEBT-новый` (UI-37) переносится из Ф3 в Ф4 (расхождение 1); критерий приёмки Ф3 «граф без нарушений» — без записи.
- **`WishQuestionnaireOwner`** (`platform/domain/src/wish/wish/wish-questionnaire-owner.ts`) экспортирован из `@u7-scl/domain/wish`, но не из `contract`; UI разбирает `ownerInfo` своим `OwnerCourse` (дубль формы `{ courseId }`). Экспорт через контракт — отдельная правка домена, вне Ф3; решить в Ф4/Ф7.
- **Хвост Ф7 для пакета:** П-2, П-5, П-6, П-7; DISC-UI-15 — восьмая копия `foreign`; опечатка в тексте UI-38 `rules.md`.

## Правила (ID)

- `dmg-ui`: UI-01, UI-04, UI-05, UI-06, UI-07, UI-11, UI-12, UI-13, UI-14, UI-15, UI-16, UI-18, UI-19, UI-20, UI-23, UI-26, UI-27, UI-35, UI-36, UI-37 (в Ф3 не срабатывает), UI-38, UI-39, UI-41/42 (не применимы), UI-28…UI-34 (слои), CH-01, NM-01; решения D-UI-129 (`row`), D-UI-151, D-UI-152.
- `dmg-core`: ARC-14 (зависимости пакетов), ERR-07 (ответы в `params`, логах, `data`), CODE-01/02/04, TST-01…TST-05, TST-08, TST-09, DOC-07 (без ссылок на несуществующие ID).
- Проект: D-OS-7, D-OS-8, D-41 (экран не вызывает чужой модуль-побочку: `answer` и `abandon` — свои UC анкеты), `conductor/architecture/frontend.md` §§ 1, 4, 5, 6; запреты `UiCodeScanner`.

## Документы

Пакеты не правятся: `bun run docs:impact` не применим, документы `dmg-core`/`dmg-ui` — «не затронуто, срез правит только проект». Проектные:
- `conductor/debt/code.md`, `conductor/debt/README.md` — не затронуты в Ф3 (запись UI-37 — Ф4, расхождение 1); если проверочный шаг решения 4 покажет UI-37, запись и «Последний выданный ID» — в Ф3.
- `conductor/architecture/frontend.md` § 4 (мост: «из старых контроллеров остался один — анкета») — остаётся верным до Ф4.
- Концепция модуля `platform/ui/docs/questionnaire.md` — не создаётся (в индексе только `school`, у остальных модулей концепций нет).
- `CHANGELOG.md` — оркестратор при выпуске.

## Критерии приёмки

1. `bun run check` зелёный (с `arch:check`, `dmg:check`, `docs:check`, `gen:e2e`); граф без нарушений, UI-37 не срабатывает (или погашена записью — решение 4, дословный вывод в отчёте); числа узлов и рёбер `bun run graph` до и после — в отчёт.
2. Модуль собран генератором: `grep -rn "TODO" platform/ui/src/questionnaire frontend/questionnaire` пуст; `frontend/questionnaire/logic/package.json` объявляет `@u7-scl/domain` и `dmg-core` (ARC-14).
3. `grep -rn "visible: true" platform/domain/src/questionnaire` — ровно пять UC (`getRespondentView`, `answer`, `abandon`, `startByInvite`, `declineInvite`); у `getQuestionnairesByUser`, `startQuestionnaire`, `sendLikertInvite`, `getQuestionnaire`, `handleAction`, `getCurrent` нет.
4. Состояния и ввод: одиночный выбор — одно нажатие, один вызов `answer`; текст — сообщением без кнопки «Ответить»; множественный — отметки без UC и «След.» с одним вызовом; повтор нажатия на прошлый вопрос не пишет второй ответ; `/cancel` оставляет на «Вопросе» (тесты `scode` и мира).
5. Лайкерт на экранах: `invited` — приглашение с пояснением, «Начать», «Пропустить» с подтверждением и заметкой «пропущена», затем шкала `pick` колонкой, итог (тесты `scode` и мира).
6. Уведомления: четыре, тексты и ссылки по решению 8, кнопки «Прервать» нет, `closed` приходит только на `timeout` (тесты `ncode`, мир); подключены к приложению.
7. Справка экрана: `/help` на «Вопросе» в мире без моста даёт `hint` экрана и доступных действий; у каждого действия `hint` не совпадает с `label` и `description` (H7-2).
8. Исходы: четыре записи в `CONVERSATION_EXITS`; `bridge.const.test.ts` зелёный без правок; `LEGACY_EXIT_CODES` не тронут.
9. Старая анкета не затронута: `git diff --stat` не затрагивает `frontend/courses`, `platform/ui/src/courses`, `controllers/questionnaire`, `legacy-ui`, `data/`, `pools/*.json`, `platform/domain/src/wish`; тесты старой анкеты и e2e (раздел «Сохраняемое поведение») зелёные без правок.
10. Снимки: в `.snap` только новые записи; CH-01 зелёный; новые тесты — раздел «Судьба тестов», рост числа объяснён поведением (в отчётах авторов).
11. Ревью Opus `high`: замечаний «блокирует» нет.

## Риски

- **UI-37 не возникает** — вывод из чтения кода; проверяется первым `arch:check` после подключения (решение 4); запасной путь описан.
- **`row`-действие без UC на тот же адрес не растит путь** (ловушка 6 спайка) и не плодит экземпляры при каждой отметке: красный сценарий мира (серия отметок, «Назад» ведёт на предыдущий экран, а не на прошлую отметку).
- **`picked` с `F.sensitive` в `params`:** пакет может не принять чувствительное поле в параметрах или в примере с `picked`; запасной вариант — убрать метку и написать в «Сомнение». Массив в параметре не годится страничному каналу (PG-07), если когда-нибудь появится `web` у анкеты.
- **`write` скрыт представлением, но доступен для справки:** текст, набранный на вопросе с выбором, не принимается; поведение пакета не закрепляется своим тестом сверх сценария мира.
- **Дубль уведомлений** между Ф3 и Ф4 (расхождение 5); проверка перед Ф4 — `grep` e2e на `QuestionnaireEvents.continueInvite|abandonWarning|abandoned|invited` вне `QuestionnaireController`.
- **Шум в логе:** `warn` «отказ уведомления» на каждое `by_user`/`declined` (решение 7); платформенный фильтр — хвост Ф7.
- **Набор тест-кита** может потребовать `StreamsUiModuleDef` из-за `leads` сторис `courses` — минимально добавить.
- **Снимки:** в `CI=true` новый снимок — отказ, генерировать без `CI`; в `.snap` — только добавления.
- **Тексты** (приглашение, итог, подтверждения) — предложение; живой `inviteText` пулов устарел до Ф4 (расхождение 9) и в Ф3 не показывается.

## Приёмка (оркестратор, Opus, 2026-12-07)

Принят без доработки. Проверено чтением пакета: `UiSections` (`node_modules/dmg-ui/packages/core/src/graph/ui-sections.ts`) считает корнем сторис без входящих `leads`, модуль с такой сторис — раздел, `AuxiliaryModuleRule` его пропускает. Решения:

- **Запись `C-DEBT-новый` (UI-37) — в Ф4** вместе с `leads`/`to` из `courses`. В Ф3 запись дала бы ARC-12 «не нашло нарушения». Проверочный шаг решения 4 остаётся. План (Ф3, Ф4) поправлен; раздел «u7-school после выпуска» брифа Ф2а — исторический, отсылает сюда.
- **Шкала Лайкерта — `pick` колонкой** (решение 6): spec Р-2, ФР-3, путь п. 8 поправлены. Р-2 помечен «дёшево».
- **`cancelWarning`** (расхождение 3, «Сомнение» 2) — вход брифа Ф4 вместе с Р-6: удалить поле из `RespondentView` или оставить.
- **`WishQuestionnaireOwner` через контракт** («Сомнение» 3) — вход брифа Ф4.
- **`picked` в `params`** («Сомнение» 5, ERR-07) — как в брифе: `F.sensitive`; пакет не принимает — метку убрать и написать в отчёт. Отметки в адресе (`data/conversations`, `data/links`) — пункт аудитора Ф5.
- **Дубль уведомлений между Ф3 и Ф4** (расхождение 5) — принят: ветка не выкатывается до Ф4. Снятие старых подписчиков — Ф4.
- **Хвост Ф7 для `dmg-ui`:** П-2, П-5, П-6, П-7; DISC-UI-15 — восьмая копия `foreign`; формулировка UI-38 в `docs/reference/rules.md`.
- **Шаги 1 и 4 (механика) — flash** по `deepseek.md` (`scripts/pi-role.ts`); шаг 3 — `dmg-ui-author` Sonnet.

## Отчёты

### Бриф — `dmg-tech-lead` (Sonnet `high`, 2026-12-07)

345 тыс. токенов, 90 вызовов, 12 мин. Стратегических вопросов нет.

- **Сомнение:** (1) запись UI-37 в Ф3 → перенос в Ф4 — принято; (2) `RespondentView.cancelWarning` не используется → Ф4; (3) `ownerInfo` разбирается своим `OwnerCourse`, `WishQuestionnaireOwner` не в контракте → Ф4; (4) П-5 — отказ `load` кодом не по смыслу → фильтр в пакете, хвост Ф7; (5) `picked` (ответы) в адресе → `locals`, если аудитор Ф5 заметит.
- **Навигация:** dry-run `bun run gen` запрещён классификатором — план файлов из `dmg-ui/docs/guides/gen-kinds.md` § 3; `row` в рядах, UI-38 и справка экрана найдены поиском по исходникам пакета (`view-rows.ts`, `row-action.rule.ts`, `screen-help.ts`) — формулировка UI-38 в `docs/reference/rules.md` неточна (хвост Ф7).

### Каркас — flash (`dmg-ui-author`, 2026-12-07)

$0.06, 50 ходов, 2 запуска. Генератор: модуль, сторис, экран, 4 уведомления; подключение к набору, приложению, реестрам; `visible: true` у пяти UC; запись `CONVERSATION_EXITS`. Эскалация: шаблонные уведомления без `event` роняют `UiNotifier` и сборку графа — оркестратор: заполнить `event` и `recipients` (решение 8). `arch:check` — 24 нарушения шаблона (UI-13 ×18, UI-11 ×5, UI-07 ×1), **UI-37 нет**; граф — 586 узлов, 974 ребра.

### Red — `dmg-test-designer` (Sonnet `high`, 2026-12-07)

294 тыс. токенов, 94 вызова, 14 мин. 105 тестов в 8 файлах (44 — `scode`, строки `test.each`), тест-киты `questionnaire-test-set` (восьмая копия `foreign`, набор без `streams`) и `questionnaire-world`. Падают по существу: заглушки шага 1, нет `owner-course.ts`/`picked-marks.ts`; один тест вида зелёный — сторож порядка кнопок.

- API: `OwnerCourse.idOf(ownerInfo): string | undefined`; `PickedMarks.toggle(options, picked, code): string[]` (порядок вариантов), `PickedMarks.rows(options, picked)` (`✅ ` у отмеченных).
- Данные уведомлений: continue/warning — `{ remaining, course? }`, closed — `{ course? }`, invited — `{}` (`toStrictEqual`); closed не на `timeout` — `err(NOT_ACTIVE)` без чтений.
- **Сомнение:** (1) `frontend/questionnaire/logic` импортирует `@u7-scl/fe-app/testing` без зависимости в `package.json` — автору шага 3 добавить (ARC-14); (2) зелёная ветка мира не исполнялась — при расхождении автор сверяет с `ConversationScreens`/`ConversationReplies` пакета и возвращает тест, а не подгоняет.

### Экраны и уведомления — `dmg-ui-author` (Sonnet, 2026-12-07)

201 тыс. токенов, 50 вызовов, 8 мин. Эскалация «тест неверен»: гонка в `openByLink` мира (`waitUntil(lines().length > 0)` истинно после `/start`) — правка flash ($0.01): счёт от исходного числа строк. Правка red: из комментария `questionnaire-closed.ncode.test.ts` убрано «П-5» (признак C-DEBT-62 → ARC-12).

- `F.sensitive` у `picked` в `params` пакет принял.
- `intro` читается видом из адреса (`QuestionnaireText.introOf` сужает `unknown`), в `data` не добавлен.
- `longQuestion`: подписи вариантов ≤ 55 знаков (CH-01, лимит кнопки 64).
- `QuestionnaireScreenCode.question()` бросает при отсутствии вопроса — доступность действий это исключает.
- Проверочный шаг решения 4: **UI-37 нет**, долг в Ф3 не пишется. Граф — 597 узлов, 998 рёбер.

### Снимки — flash (`dmg-ui-author`, 2026-12-07)

$0.014. 10 строк экрана и 7 уведомлений в `open-school-bot.preview.test.ts`, 17 снимков, прежние без изменений. `bun run check` — 7019 pass (база Ф2а — 6897), `arch:check` 0.

### Ревью — `dmg-reviewer` (Opus `high`, 2026-12-07)

196 тыс. токенов, 48 вызовов, 6 мин. Блокирующих нет. Подтверждено: `questionCode` из `data` экземпляра + ревизия пакета; `picked` с `F.sensitive` (в `InstanceRecords` — только имя экрана, `mark` без UC); `closed` — только `timeout`, без чтений; отказ чтения курса не отменяет доставку; мост — одна запись; ARC-14; `visible` ровно у пяти UC.

- **major (TST-08/09), ≈20–25 лишних тестов:** «`hint` ≠ `label`/`description`» (DISC-UI-33 — место правилу графа); `mark` на трёх уровнях; «повтор — `stale`» (пакет); тексты состояний вида дублируют снимки; `titleOf`/`NOT_IN_PROGRESS` проверены 2–3 раза.
- **minor:** `intro` — в `data`, а не чтение адреса видом; пример `last` → `closed noCourse`; `next` после `abandon` (кнопка не прыгает); «закрыта»/«прервана» — одно слово; заметка `completed` повторяет итог; `hint` у `leave`; CODE-04 в двух JSDoc; простые типы (`MarkOption`/`MarkRow`, `ReminderData`); `movedTo({})` строго.
- **question:** Лайкерт на экране А2 видит тексты про желание и курс («🎓 К курсу», подтверждения) — **решение оркестратора:** не ветвить сейчас (потребителей в проде нет, Р-2), вход трека потребителей Лайкерта — хвост Ф7.
- **вне границ:** раздел «Читаемость графа» брифа UI (`dmg-ui/docs/process.md` § 3) — по существу закрыт (входы — ссылки уведомлений, состояния — в `description` и примерах); не дописываем.
- **Кандидат в машинную проверку:** DISC-UI-33 — проект второй раз пишет тест «`hint` повторяет `label`/`description`» — хвост Ф7 (`discussion.md` `dmg-ui`).

Правки — тот же автор, один круг (п. 1–14 сообщения оркестратора).

### Правки ревью — `dmg-ui-author` (Sonnet, 2026-12-07)

229 тыс. токенов, 14 вызовов, 6 мин; один круг, п. 1–14 выполнены. Тестов модуля: `frontend/questionnaire` 90 → 69, мир 15 → 14 (red-тесты в историю не попадали — строки TST-08 не нужны, таблица — в отчёте автора). Оставлены ради своих веток кода: `data.marks` в `dataOf`, `availability: disabled` у «След.». `intro` — поле `data`; пример `closed noCourse` вместо `continue last`; `next` после `abandon`; «⏹ Анкета прервана»; исход `completed` — «✅ Анкета пройдена / Желание пройти курс закреплено.»; `QuestionnaireExamples`. `bun run check` — 6997 pass (база Ф2а — 6897, +100), `arch:check` 0, граф 597/998; `.snap` — только добавления; `frontend/courses`, `platform/ui/src/courses`, `controllers`, `legacy-ui`, `wish`, `data/` не тронуты.

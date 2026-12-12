# Бриф Ф1: дело анкеты насквозь

> Процесс — `node_modules/dmg-core/docs/product/processes/shared/design.md`, «Бриф фазы». План — [../plan.md](../plan.md) (Ф1, разделы 1–3, 5, 6, 8), задачи — [../tasks.md](../tasks.md). Формат — штурм, вложенная комната менеджера трека. Шляпы: tech-lead домена и прикладного слоя, tech-lead UI и канала, test-designer обоих слоёв.
>
> **Бриф — заказ исполнителям, spec они не читают.** Не согласны — возврат tech-lead'у своего слоя.

## 1. Цель и режим

**Что заработает.** Желающий начал анкету по курсу — у него в «📋 Мои задачи» дело «📝 Завершить анкету»: курс, «Осталось вопросов: k из N» и пояснение, что желание не учтено, пока анкета не завершена. «▶️ Продолжить анкету» открывает экран «Анкета» на текущем вопросе. «⏹ Прервать анкету» — подтверждение (тот же текст, что в анкете) → анкета прервана, на месте карточки — следующая или пустой список, строки итога нет. Анкету завершили или прервали где угодно (карточка, экран курса, экран анкеты, ссылка напоминания) — дело ушло. Несколько анкет — по делу на анкету.

**Истории:** «вниз» US-2, US-6; «вверх» US-2, US-3, US-9. **Критерии spec:** К-1, К-2, К-3, К-4, К-6, К-9 (карточка), К-10.

**Режим — новое поведение.** Поведение сохраняется (раздел 6): дела организатора на «Моих задачах», заполнение анкеты и «Прервать» в анкете, обход простоя (до Ф3 — как есть), реакции желаний на события анкеты.

**Одна комната, эстафета test-designer → developer, ритм «по одному»** (раздел 12): сначала домен (обещает виду и `refs`), затем UI и канал (пользуется).

## 2. Границы

**Трогаем:**

| Узел | Состояние сейчас | Что с ним |
|---|---|---|
| модуль `questionnaire` | [index.md](../../../docs/state/open-school/questionnaire/index.md) | `dependsOn` += `TaskModuleDef`; += две ER; константа вида и схема `refs` в `contract.ts` |
| события `started`, `completed`, `abandoned` | [events.md](../../../docs/state/open-school/questionnaire/events.md) | как есть; на них подписываются ER |
| `openTasks`, `closeTasks` | [task/index.md](../../../docs/state/open-school/task/index.md) | как есть; вызывают ER анкеты |
| UI `openSchoolUi/tasks/myTasks` | [myTasks.md](../../../docs/state/openSchoolUi/tasks/myTasks.md) | карточка `questionnaireComplete`, действия `continueQuestionnaire`, `abandonQuestionnaire`, `catches`, `reads`, текст пустого списка, описание, примеры |
| UI `openSchoolUi/tasks/viewMyTasks` | там же, `index.md` | `leads` += `fillQuestionnaire` |
| UI `openSchoolUi/questionnaire/questionnaire` | [questionnaire.md](../../../docs/state/openSchoolUi/questionnaire/questionnaire.md) | подтверждение `abandon` — из общей константы (текст тот же) |

**Вне фазы:**

- сверка дел анкет (`syncQuestionnaireTasks`, `findInProgress`) и вход сверки `items[].executorIds` — Ф2. Значит, в Ф1 анкеты, начатые до фазы, делом не становятся; дело, чья реакция не дошла, не заводится и не закрывается до Ф2 (раздел 13, «Риски»);
- агрегат анкеты, обход простоя, напоминания, уведомления «скоро закроется» / «закрыта», текст «Ты начал анкету», экран желания курса — Ф3;
- модуль желаний — не меняется;
- модуль задач — не меняется (кроме комментариев «Кто:» в его `contract.ts`, раздел 9).

## 3. Было → станет

| Шаг желающего | Было | Станет |
|---|---|---|
| Начал анкету и ушёл | ничего не напоминает, кроме уведомлений простоя | дело «Завершить анкету»; в главном меню «📋 Мои задачи (N)» (кнопка уже показывается всем, у кого дела есть — `home-menu.scode.ts`); уведомления о появлении дела нет |
| Открыл «Мои задачи» | «Ничего не ждёт твоего решения…» | карточка анкеты; пусто — «Ничего не ждёт. Новое дело придёт сообщением и появится здесь.» (общий текст для всех) |
| «▶️ Продолжить анкету» | — | экран «Анкета» по `questionnaireId`, без UC; дальше — как сейчас |
| «⏹ Прервать анкету» | только в анкете | подтверждение «Прервать анкету? / Желание пройти курс не закрепится.» → `abandon` → та же страница: на месте карточки соседняя, после последней — пусто; строки итога нет |
| Завершил или прервал в другом месте | — | реакция закрывает дело (`done` / `cancelled`) |

**Устройство.**

- **Домен.** ER `openQuestionnaireTask` на `started` (только `kind: 'standard'`) → `openTasks({ kind: 'questionnaire.complete', key: questionnaireId, refs: { questionnaireId, courseId? }, executorIds: [respondentId] })`. ER `closeQuestionnaireTask` на `completed` → `closeTasks(… outcome: 'done')`, на `abandoned` → `closeTasks(… outcome: 'cancelled')` при любой причине и любом виде анкеты (закрыть несуществующее — ничего не пишется, раздел 13).
- **UI.** Экран дочитывает анкету у владельца: `getRespondentView` (статус, `question.index`, `question.total`), курс — `getCourse` по `refs.courseId`. Анкета не в работе (чтение отказало или статус ≠ `in_progress`) — дело **не показывается и не считается**: на его месте соседнее, `total` − 1 — тем же приёмом, что задача решённого дела в `page()` (D-OS-19, гонка реакции). Так же уходит карточка сразу после «Прервать»: перечитывание видит анкету `abandoned`, даже если реакция ещё не закрыла задачу. Отдельного адреса строки итога для анкеты нет — `DecidedKind` не меняется.

## 4. Что уже есть

| Берём | Где | Как |
|---|---|---|
| Константа вида и схема `refs` | `platform/domain/src/stream/stream-tasks.const.ts` | `questionnaire-tasks.const.ts` рядом с `questionnaire.module.ts` — копия приёма |
| ER владельца → фасад задач, Def, тесты со `StubFacade` и повтором | `platform/domain/src/stream/group-participant/er/{open-join-request,close-join-request,cancel-outsider}-tasks.er.ts`, `backend/stream/src/group-participant/er/*.er.ts` (+ `.test.ts`) | две ER анкеты — тем же приёмом |
| Курс из `ownerInfo` | ключ `courseId` уже известен модулю анкет (`QuestionnaireFilter.courseId` в `questionnaire.repo.ts`) | ER берёт `ownerInfo.courseId`, только если это id курса по схеме `refs` (uuid; правка по ревью Ф1, находка 3) |
| Стенд UC и ER анкеты | `backend/questionnaire/src/questionnaire/uc/questionnaire-uc.fixture.ts` (`makeEnv`, `QUESTIONNAIRE`, `RESPONDENT`, `COURSE`) | `facades` — `ModuleFacades([StubFacade(TaskModuleDef)])` |
| Smoke модуля | `backend/questionnaire/src/questionnaire.module.test.ts` | += одна доставка `subscribe` (у модуля появились ER) |
| Тест сборки «событие → ER → задачи» | `runners/assembly/tests/open-school-app.test.ts`, describe «заявка в группу открывает и закрывает задачи организаторов»; `startQuestionnaire(bundle, …)` там же | соседний describe для анкеты |
| Экран, точка сбора видов, гонка реакции | `my-tasks.screen.ts`, `my-tasks.scode.ts` (`KINDS`, `page()`), `my-tasks.types.ts` (`MyTaskKind`, `CardDraft`), `join-request-card.ts`, `outsider-card.ts` | класс `QuestionnaireCard` в `KINDS`; `page()` обобщается на «задача, которая уже не ждёт» |
| Переход на экран анкеты без UC | `course-wish.screen.ts` (`questionnaire`, `to: [QuestionnaireScreenDef]`), `course-wish.scode.ts` | `continueQuestionnaire` — так же; сторис — `leads` как в `wish-course.story.ts` |
| Общая константа подтверждения в описании | `GROUP_OUTSIDER_CONFIRM` в `platform/ui/src/streams/shared/student-group-data.ts` (берёт экран задач) | `QUESTIONNAIRE_ABANDON_CONFIRM` в `platform/ui/src/questionnaire/shared/questionnaire-data.ts`; `questionnaire.screen.ts` и `my-tasks.screen.ts` берут её |
| Подсчёт «осталось вопросов» | `frontend/questionnaire/logic/src/shared/reminder-data.ts` (`total - index + 1`, считая текущий) | одно место — `QuestionnaireProgress.remaining` в `@o-scl/fe-app` (рядом с `ProfilePerson`); `ReminderData` переходит на него, поведение то же |
| Мир тестов «Моих задач» | `frontend/tasks/logic/src/tasks-world.test-kit.ts`, `tasks-test-set.test-kit.ts` | += анкеты, ответы `getRespondentView`, `getCourse`, `abandon`; в набор — `QuestionnaireUiModuleDef` через `ForeignCodes` (как профиль) |
| Карточка в беседе | `frontend/tasks/chat/src/view-my-tasks/my-tasks.view.ts` (`head`, `row`, ряд `decide`) | ветка `questionnaireComplete` |
| Снимки примеров | `runners/bot/src/ui/open-school-bot.preview.test.ts` | новые примеры — новые снимки; текст «пусто» — обновить снимок |

**Не создаём заново:** правило открытия задач, второй подсчёт прогресса анкеты, второй текст подтверждения прерывания, отдельный механизм «уже не ждёт» для анкеты, строку итога анкеты.

## 5. Контракты

Кода нет — имена и формы. Генератор ER — `bun run gen er questionnaire.questionnaire <имя> --write` (без `--write` — пробный прогон; маркеров в `QuestionnaireModuleDef` может не быть — подключить руками).

### 5.1. Домен `questionnaire`

**Константа и `refs`** — `platform/domain/src/questionnaire/questionnaire-tasks.const.ts`, экспорт из `contract.ts`:

```
QUESTIONNAIRE_TASK_KINDS = { complete: 'questionnaire.complete' } as const
QuestionnaireTaskRefs = {
  complete: v.object({
    questionnaireId: F.uuid('анкеты'),
    courseId: v.optional(F.uuid('курса анкеты')),
  }),
} as const
```

**Модуль:** `dependsOn: [UserModuleDef, TaskModuleDef]`; `reactions: [OpenQuestionnaireTaskErDef, CloseQuestionnaireTaskErDef]`; комментарии паспорта и `contract.ts` — с реакциями.

**ER** (`platform/domain/src/questionnaire/questionnaire/er/`, бэк — `backend/questionnaire/src/questionnaire/er/`):

| Def | `name` | `on` | `calls` | Что |
|---|---|---|---|---|
| `OpenQuestionnaireTaskErDef` | `openQuestionnaireTask` | `started` | `OpenTasksUcDef` | `kind: 'standard'` → `openTasks` с ключом-анкетой, `refs` `{ questionnaireId, courseId? }`, `executorIds: [respondentId]`; `likert` — `ok()` без вызова |
| `CloseQuestionnaireTaskErDef` | `closeQuestionnaireTask` | `completed`, `abandoned` | `CloseTasksUcDef` | `completed` → `outcome: 'done'`, `abandoned` → `'cancelled'` |

- `label`: «Открыть задачу «Завершить анкету»», «Закрыть задачу «Завершить анкету»»; `description` — словами человека (кому дело, когда уходит); `touches: []`, `emits: []`.
- Отказ модуля задач — ответ реакции (лог), как у потоков; пропуск чинит сверка (Ф2).
- `courseId` в `refs` — только если `ownerInfo.courseId` проходит схему `refs` (uuid; было «непустая строка» — правка по ревью Ф1, находка 3: иначе карточка «реши по уведомлению»).

### 5.2. UI `tasks` — описание (`platform/ui`)

**Карточка** `QuestionnaireCompleteCard` — третий вариант `data.card`:

```
kind: v.literal('questionnaireComplete'),
questionnaireId: F.uuid('анкеты — адрес «Продолжить» и «Прервать»'),
course: optional string — название курса; курса нет в refs или чтение отказало — поля нет,
remaining: count — сколько вопросов осталось, считая текущий,
total: count — сколько вопросов на маршруте анкеты,
```

«Ждёт N дн.» на карточке анкеты нет (`waitingDays` нет).

**`reads`** += `GetRespondentViewUcDef`, `GetCourseUcDef`.

**Действия:**

| Имя | `label` | Что |
|---|---|---|
| `continueQuestionnaire` | `▶️ Продолжить анкету` | `to: () => [QuestionnaireScreenDef]`, UC нет; переход — `QuestionnaireScreenDef.at({ questionnaireId })` |
| `abandonQuestionnaire` | `⏹ Прервать анкету` | `uc: AbandonUcDef`, `confirm: QUESTIONNAIRE_ABANDON_CONFIRM`; вход — `{ questionnaireId }`; `done` и `caught` → `MyTasksScreenDef.at({ page: data.page })` |

`hint` и `description` — свои, словами желающего. **`catches`** += `QuestionnaireErrors.NOT_ACTIVE` (анкета уже завершена). Повтор на прерванной — успех без события (домен), отдельного перехвата не нужно.

**`QUESTIONNAIRE_ABANDON_CONFIRM`** — `platform/ui/src/questionnaire/shared/questionnaire-data.ts`: `{ label: 'Прервать анкету?', description: 'Желание пройти курс не закрепится.' }` — текст как сейчас на экране «Анкета»; `questionnaire.screen.ts` переходит на константу.

**Сторис** `viewMyTasks`: `leads: () => [ViewProfileStoryDef, FillQuestionnaireStoryDef]`; описание — про переход в анкету.

**Описание экрана** — += карточка анкеты (курс, осталось вопросов, пояснение, две кнопки), пусто — «Ничего не ждёт»; общий текст пустого списка.

**Примеры** (имена — подсказка): `questionnaire` (первое из двух: курс «JavaScript с нуля», 3 из 10), `questionnaireNoCourse` (курса нет), `questionnaireLong` (длинное название курса — лимиты), `empty` — как есть (текст поменяется в канале).

### 5.3. UI `tasks` — код (`frontend/tasks/logic`)

- `QuestionnaireCard implements MyTaskKind` (`questionnaire-card.ts`), строка в `KINDS`. Ключ `KINDS` — имя карточки; `DecidedKind` (адрес строки итога) не меняется, поэтому тип ключа реестра расширяется до имени карточки, а `settled` у анкеты не нужен.
- Карточка: `refs` по `QuestionnaireTaskRefs.complete` (не по схеме — `other`, как у потоков); `getRespondentView`; курс — `getCourse` (отказ — без курса); `remaining` — `QuestionnaireProgress.remaining(question)`.
- **«Уже не ждёт».** Вид дела может сказать «задача этой страницы уже не ждёт» (анкета: чтение отказало или не `in_progress`). `page()` пропускает такие задачи тем же способом, что задачу решённого дела: на её месте следующая, у последней — предыдущая, `total` минус пропущенные. Форма — решает developer (например, `card()` вида возвращает признак «не ждёт» вместо черновика); у видов потоков поведение не меняется.
- Карточка без человека: общее чтение профилей её не касается (`userId` у черновика необязателен или иной путь — решает developer).

### 5.4. `@o-scl/fe-app`

`QuestionnaireProgress.remaining(question: RespondentQuestion): number` — `total − index + 1` (индекс с 1, считая текущий). Класс со статическим методом, как `ProfilePerson`. Потребители: `ReminderData` (вместо своего выражения), `QuestionnaireCard`; в Ф3 — экран желания курса.

### 5.5. Канал чат (`frontend/tasks/chat`)

Ветка `questionnaireComplete` в `MyTasksView`:

```
📋 Мои задачи · 1 из 2

📝 Завершить анкету                       ← жирным
Анкета по курсу «JavaScript с нуля» не закончена. Пока она не завершена, твоё желание пройти курс не учтено: приглашение на набор придёт только после анкеты.

📚 Курс: JavaScript с нуля
❓ Осталось вопросов: 3 из 10

[▶️ Продолжить анкету] [⏹ Прервать анкету]
[◀️ Пред.] [След. ▶️]
[↩️ Главное меню]
```

- Курса нет — «Анкета не закончена. Пока она не завершена, …», строки «📚 Курс:» нет.
- Кнопки анкеты — в ряд `decide` (рядом с решениями потоков).
- `TEXTS.empty` — «Ничего не ждёт. Новое дело придёт сообщением и появится здесь.»
- Тексты без рода; «Ты начал» в новых текстах нет.

## 6. Сохраняемое поведение

- Дела организатора: карточки, решения, строки итога, гонка реакции — тесты `my-tasks.scode.test.ts` и `my-tasks.view.test.ts` зелёные без правки ожиданий. Исключение — текст пустого списка (новое поведение, снимок и e2e `tasks.e2e.test.ts` обновляются).
- Экран «Анкета»: подтверждение «Прервать» — тот же текст (снимок не меняется).
- Напоминание «Продолжим анкету»: число оставшихся вопросов то же (`reminder-data` / тесты уведомления зелёные).
- Реакции желаний на `completed` / `abandoned`, обход простоя — не трогаются (их тесты зелёные).

## 7. Случаи

От очевидного к неочевидному. Вид — **красный по контракту**, если не сказано иное.

**Домен и прикладной слой** (`bun test <файл>`):

1. ER «открыть», юнит: `started` обычной анкеты → один вызов `openTasks` `{ kind: 'questionnaire.complete', key: QUESTIONNAIRE, refs: { questionnaireId, courseId: COURSE }, executorIds: [RESPONDENT] }` от имени системы.
2. ER «открыть»: `ownerInfo` без `courseId` (и с нестроковым, пустым, не uuid) → `refs` без `courseId`.
3. ER «открыть»: `started` likert → вызовов нет, `ok`.
4. ER «открыть»: отказ модуля задач → ошибка реакции и запись в лог (`source: 'openQuestionnaireTask'`).
5. ER «открыть»: повтор `started` с новым `eventId` — то же дело (`expectIdempotentReaction`).
6. ER «закрыть»: `completed` → `closeTasks` `{ kind, key: QUESTIONNAIRE, outcome: 'done' }`.
7. ER «закрыть»: `abandoned` (`by_user`; таблицей — и `timeout`) → `outcome: 'cancelled'`.
8. ER «закрыть»: отказ модуля задач → ошибка реакции и лог.
9. Smoke модуля: `started` на шине через `subscribe` → фасад задач получил `openTasks` (один случай).
10. Сборка приложения, связь questionnaire → task: `startQuestionnaire` → у респондента `listMyTasks` — одна задача вида `questionnaire.complete` с `refs.questionnaireId`; `abandon` → задач 0. (Мир анкеты — критерий плана; `completed` — случай 6, цепочку дважды не гоняем.)

**UI, код экрана** (`frontend/tasks/logic/src/view-my-tasks/my-tasks.scode.test.ts`):

11. Карточка анкеты: `{ total, page, card: { kind: 'questionnaireComplete', questionnaireId, course, remaining: 3, total: 10 } }`; чтения — `getRespondentView` по анкете и `getCourse` по курсу из `refs`; профили не читаются.
12. Курса в `refs` нет — карточка без `course`, `getCourse` не вызван; чтение курса отказало — без `course`, экран открыт.
13. `refs` не по схеме — карточка `other` (как у потоков).
14. Анкета не в работе (`completed` / `abandoned` / отказ `NOT_FOUND`) — дело не показывается и не считается: первое из двух → на его месте следующее, `total` 1; последнее → предыдущее; единственное → пусто `{ total: 0, page: 0 }`.
15. «▶️ Продолжить анкету» → переход `QuestionnaireScreenDef.at({ questionnaireId })`, UC не вызван.
16. «⏹ Прервать анкету» — сначала подтверждение, UC не вызван; с подтверждением → `abandon({ questionnaireId })`, переход — та же страница; при перечитывании карточки анкеты нет (реакция ещё не закрыла задачу — мир не закрывает её сам), на её месте следующая, строки итога нет.
17. «Прервать» на завершённой → `NOT_ACTIVE` перехвачен: переход — та же страница без строки итога; карточки анкеты нет.
18. Видимость: у карточки анкеты видны только `continueQuestionnaire`, `abandonQuestionnaire` и листание; у карточек потоков анкетных кнопок нет; «Профиль» у анкеты не виден.
19. Две анкеты на разные курсы — две карточки, `total` 2 (К-6).

**UI, канал** (`my-tasks.view.test.ts`, снимки примеров):

20. Снимок примера `questionnaire`: заголовок, пояснение с курсом, «📚 Курс:», «❓ Осталось вопросов: 3 из 10», ряд из двух кнопок анкеты (критерий плана).
21. Без курса — пояснение без «по курсу «…»», строки «📚 Курс:» нет (граничный, в `view.test`).
22. Пусто — новый текст (снимок `empty`; e2e `NOTHING` → «Ничего не ждёт»).

**`@o-scl/fe-app`:** 23. `QuestionnaireProgress.remaining`: index 8 из 10 → 3; первый вопрос (1 из 10) → 10; последний → 1.

**Не проверяем повторно:** состав модуля, `dependsOn`, `on`/`calls` ER, `reads`, `catches`, `leads` — снимок состояния (`docs gen --check`); ветки открытия и закрытия задач — `TaskOpeningDcs`, тесты `openTasks`/`closeTasks`; Policy `abandon` и `getRespondentView` — их тесты; гонку и листание организаторов — их тесты (не дублируем на анкете то, что `page()` уже держит, кроме случая 14 — свой вход «не ждёт»); текст подтверждения — снимок экрана «Анкета».

## 8. Критерии приёмки фазы

- `bun test` по новым файлам ER и по карточке — зелёные; случаи 1–23 закреплены.
- Мир анкеты (сборка, случай 10): после `started` у респондента одна открытая задача вида `questionnaire.complete`; после `abandoned` — нет; `completed` → `done` — юнит ER (случай 6).
- Снимок примера `questionnaire`: курс и «Осталось вопросов: 3 из 10».
- `flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts` — зелёный.
- В `frontend/tasks/**` нет «Ты начал» (новые тексты без рода). *Отступление от критерия плана «в `frontend/**` нет «Ты начал»» — см. «Вопросы».*

**Правила:** D-OS-19 (владелец → нейтральные команды задач, `dependsOn` без цикла), ARC-06 (фасад по Def, `StubFacade`), D-OS-20 (копии текстов в каналах — `TextCopyScanner`), UI-32 (импорт чужого канала — через `public.ts`; здесь не нужен), класс вместо функции-помощника (дополнение developer'а).

## 9. Документы

- `platform/ui/docs/tasks.md` § 3 — «после последней — «Ничего не ждёт твоего решения»» станет неверным: заменить на новый текст. Остальное о карточке анкеты (§ 4 «Дело-путь … получит «К задаче»», § 5) — знание оседает в конце трека (documentalist, «Закрытие работы»).
- `platform/domain/src/task/contract.ts` — комментарии «Кто:» у `OpenTasksUcDef`, `CloseTasksUcDef`, `TaskOutcome`: += реакции анкеты (иначе неверны: владелец не один).
- Комментарии кода, которые станут неверными: `questionnaireMap` («реакций нет»), smoke модуля анкет («Реакций у модуля нет»), паспорт и `contract.ts` анкет (состав), описание экрана и сторис задач.
- Состояние `docs/state/` — перегенерировать (`bun run docs:gen`) после правки Def; `bun run graph` — для `docs:links`.
- `platform/domain/docs/questionnaire.md`, `platform/domain/docs/task.md`, `docs/roadmap/tasks-system.md` — не затронуто в фазе: новых неверных утверждений нет, знание о втором владельце оседает в конце трека.

## 10. Данные, доступ

- **Данные** (data-keeper) — не нужен: состояние агрегатов не меняется, схем записей нет; задачи заводятся существующей командой `openTasks` (добавление записей, план § 5 — разобрано). Живые данные в фазе не трогаются; мир — временный каталог тестов.
- **Доступ** (security-auditor) — не нужен: разобран в плане § 6 (карточка читает анкету как её респондент — Policy `getRespondentView`; «Прервать» — `abandon` с той же Policy; ER — `system`). Новых вызывающих и чтений сверх плана нет.

## 11. Не покрыто платформой

Нет. Строка итога после «Прервать» не нужна (spec), поэтому третий случай строки итога через адрес (DISC-OS-41) не возникает.

## 12. Комнаты

Одна комната (эта): объём малый, образец есть.

1. **Домен** — эстафета test-designer → developer, по одному: случаи 1–8 (ER), 9 (smoke), 10 (сборка). Файлы: `platform/domain/src/questionnaire/**`, `backend/questionnaire/src/**`, `platform/domain/src/task/contract.ts` (комментарии), `runners/assembly/tests/open-school-app.test.ts`.
2. **UI и канал** — по одному: 23 (`fe-app`), 11–19 (код экрана), 20–22 (канал). Файлы: `platform/ui/src/tasks/**`, `platform/ui/src/questionnaire/shared/questionnaire-data.ts`, `platform/ui/src/questionnaire/fill-questionnaire/questionnaire.screen.ts`, `frontend/app/src/**`, `frontend/tasks/**`, `frontend/questionnaire/logic/src/shared/reminder-data.ts`, `runners/bot/src/ui/__snapshots__/**`, `runners/bot/tests/e2e/tasks.e2e.test.ts`, `platform/ui/docs/tasks.md`, `docs/state/**`.

Гейт шага — `bun test <файл>`; гейт фазы — `flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts` до коммита (гейт берёт пути из `git status`). Модель — Opus.

## 13. Риски, решено без человека, вопросы

**Риски.**

- **Реакция не дошла.** Отказ `openTasks` / `closeTasks` — только лог; до Ф2 дело не заведётся или не уйдёт само. Висящее дело с анкетой не в работе экран не показывает и не считает (случай 14), но счётчик в меню (`listMyTasks.total`) его считает до сверки Ф2. Выпуск — после Ф2 (план).
- **Гонка после «Прервать».** Шина не ждёт реакций: перечитывание может опередить закрытие задачи — карточку убирает правило «анкета не в работе» (случай 16).
- **Два «не ждущих» дела подряд** — `page()` пропускает их по одному чтению на каждое; число чтений растёт с числом висящих дел (редко: только при отказе реакций, чинит Ф2).
- **Листание через висящее дело** (ревью Ф1, находка 2; принято как риск при правках по ревью). Пропуск в `page()` ставит соседнюю карточку под номер запрошенной страницы, а не под её место в отфильтрованном списке: задачи `[Q (анкета не в работе), J1, J2]` → J1 «1 из 2», «След.» → снова J1 «2 из 3», затем J2 «3 из 3». **Не чиним:** номер страницы — индекс задачи у `listMyTasks`; чтобы показать место карточки в отфильтрованном списке, нужно знать, сколько не ждущих дел стоит раньше, то есть читать карточки всех предыдущих задач на каждый показ; «След.» с пропуском требует второго номера (индекс задачи) в данных и адресе экрана — правка контракта экрана, а счёт «k из N» всё равно врёт. **Окно редкое:** висит только дело, у которого не сработала реакция «закрыть» (или анкета пропала), и до сверки Ф2 (`syncQuestionnaireTasks`, раз в сутки); сразу после «Прервать» — до прихода реакции. Ничего не теряется: каждое ждущее дело показывается, повторяется одна карточка.

**Решено без человека.**

| Вопрос | Выбранное | Как переиграть |
|---|---|---|
| Фильтр вида у ER «закрыть» (tech-lead домена) | не фильтруем: `closeTasks` без открытых задач ничего не пишет, likert-анкет сейчас никто не шлёт; у ER «открыть» — только `standard` (план) | дёшево: условие в ER |
| Как убрать карточку после «Прервать» (tech-lead UI) | правилом «анкета не в работе» при перечитывании, без адреса строки итога: строки нет (spec), а то же правило закрывает и «завершили в другом месте» | дёшево: вид в `DecidedKind` и `settled` |
| Чтение анкеты отказало (tech-lead UI) | дело не показывается, как «не в работе»: карточка «реши по уведомлению» желающему неверна, а без прогресса карточки нет | дёшево |
| Где «осталось вопросов» (tech-lead UI) | `QuestionnaireProgress` в `@o-scl/fe-app` (общие помощники фронта — там же `ProfilePerson`, `StudyStatus`); `ReminderData` переходит на него | дёшево: перенос класса |
| Smoke `subscribe` модуля анкет при тесте сборки (test-designer) | оба по пирамиде: smoke — модуль подписал ER, сборка — фасад по `dependsOn` к настоящему модулю задач | дёшево: удалить smoke |
| Подтверждение «Прервать» — текст «не закрепится» (ui в spec меняет «закреплено» → «учтено» только в новых текстах) | общий текст экрана «Анкета» как есть (spec SC-2) | дёшево: константа |

**Вопросы наверх.**

1. **Критерий плана Ф1 «в `frontend/**` нет «Ты начал»»** противоречит нарезке: «Ты начал анкету» живёт в напоминании (`questionnaire-continue.view.ts`), а его текст — задача Ф3 (план § 4, Ф3; `tasks.md`). Позиции: **A (рекомендую)** — в Ф1 критерий по новым текстам (`frontend/tasks/**`), полный — в Ф3; **B** — перенести текст напоминания в Ф1 (Ф3 теряет часть, плану правка нарезки). Бриф идёт по A; переиграть — дёшево.

## 14. Вердикты

- **tech-lead домена и прикладного слоя:** согласен — границы домена (две ER, константа, `dependsOn`) сверены с образцом потоков и кодом анкеты (`started` несёт `kind` и `ownerInfo`, `abandoned` — любые причины); контракт с UI — `QUESTIONNAIRE_TASK_KINDS`, `QuestionnaireTaskRefs`; модуль задач не меняется.
- **tech-lead UI и канала:** согласен — карточка ложится в `KINDS` третьим видом; «не ждёт» — обобщение `page()`, у потоков поведение то же; переход без UC — как `courseWish`; подтверждение — общая константа описания анкеты; подсчёт оставшихся — одно место в `fe-app`. Замечание о критерии «Ты начал» → менеджеру трека (вопрос 1).
- **test-designer:** согласен — у каждого критерия фазы случай (мир — 10, карточка — 11, 20, «не в работе» — 14, «Прервать» — 16–17); уровни — юнит ER, smoke, сборка, код экрана, канал; повторов по уровням нет, состав держит снимок состояния.

## 15. Сдача

**Статус — готово.** Эстафета test-designer → developer одной комнатой, ритм «по одному»: домен (ER → smoke → сборка), затем UI (`fe-app` → код экрана → канал). Каждый новый тест — красный до кода по делу (нет реакции, нет `done` у действия, нет ветки карточки); сборка проверена на красный снятием регистрации ER.

**Сделано:** вид `questionnaire.complete` и `QuestionnaireTaskRefs` (`platform/domain/src/questionnaire/questionnaire-tasks.const.ts`), `dependsOn` анкет на задачи, ER `openQuestionnaireTask` и `closeQuestionnaireTask` (Def и бэк); карточка `questionnaireComplete`, действия `continueQuestionnaire` и `abandonQuestionnaire`, `catches` `NOT_ACTIVE`, `reads`, примеры, `leads` сторис; `QUESTIONNAIRE_ABANDON_CONFIRM` — общий у экрана «Анкета» и карточки; `QuestionnaireProgress` в `fe-app`, `ReminderData` на нём; `QuestionnaireCard`, обобщённый `page()`; ветка карточки в беседе, общий текст пустого списка; состояние перегенерировано; `platform/ui/docs/tasks.md` § 3, комментарии «Кто:» в `task/contract.ts`.

**Отступления от брифа (с причиной):**

1. **C-DEBT-75 закрыт** — запись удалена из `docs/roadmap/debt/code.md`. `leads` «Моих задач» в `fillQuestionnaire` — второй пользователь модуля UI `questionnaire`: сработал триггер записи, `arch:check` красный («отступление UI-37 не нашло нарушения»). Бриф этого не предвидел.
2. **`MyTaskKind` разделён:** `MyTaskKind` (карточка) и `DecidableTaskKind` (+ `settled`); реестры `DECIDABLE` (по виду адреса строки итога) и `KINDS` (все виды). Бриф оставлял форму developer'у — записываю, потому что меняется тип, который реализуют карточки потоков (только `implements`).
3. **Тест сборки:** помощник `waitStreamReaction` выражен через новый `waitModuleReaction(dbDir, module, op)` — реакции анкеты пишутся в лог операций модулем `questionnaire`.
4. **Случай 14 расширен** строкой «два подряд не в работе — оба не в счёте» (обобщённый `page()` идёт дальше, чем на одну соседнюю).
5. **Случай 16:** переход на тот же адрес исполняющая среда отдаёт как `stayed` (экран перечитан на месте), а не `moved`; тест проверяет `stayed` и данные перечитанного экрана.

**Проверки:** `bun test` — `backend/questionnaire` (82), `frontend/tasks/logic` (87), `frontend/tasks/chat` (16), `frontend/questionnaire/logic` (85), `frontend/app` (новый файл), `runners/assembly` (новый describe), `runners/bot` превью (528, снимки: 3 новых, 3 — новый текст пустого списка); `tsc --noEmit` по затронутым пакетам; гейт фазы `flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts` — зелёный (115 с); `docs:gen --check`, `docs:links`, `docs:check` — чисто; `grep "Ты начал" frontend/tasks` — нет.

**Все ли крайние случаи:** да для фазы — курс есть / нет / не прочитан, `refs` не по схеме, анкета завершена / прервана / не найдена, первая / последняя / единственная / две подряд, гонка после «Прервать», `NOT_ACTIVE`, две анкеты, видимость кнопок рядом с делами потоков, likert, курс не строка / пустой. Не покрыто: отказ `listMyTasks` при чтении соседней страницы во время пропуска (ветка возврата ошибки — тот же путь, что у прежнего `page()`).

**Лишних тестов нет:** состав модуля, `on`/`calls`, `reads`, `catches`, `leads` держит снимок состояния; smoke `subscribe` и тест сборки проверяют разное (подписка модуля — фасад к настоящему модулю задач). Удалённых и слитых тестов нет; правленые ожидания — только текст пустого списка (`NOTHING` в `tasks.e2e.test.ts`, три снимка).

**Сомнения для ревьюера:**

- `page()` читает карточку каждой пропускаемой задачи по очереди: при многих висящих делах чтений много. Альтернатива — пропускать только одну задачу (как было) → на второй висящей карточка без прогресса. Выгода сейчас — честный счёт; цена — линейные чтения в редком случае (чинит сверка Ф2).
- `CardDraft.complete(person, waitingDays, directClosed)` у анкеты игнорирует аргументы: контракт черновика заточен под карточку с человеком. Альтернатива — черновик-объединение по виду; выгода — честный тип, цена — правка двух карточек потоков. Порог «больше трёх видов» (D-OS-19, «Цена») — естественный момент пересмотра.
- Счётчик «📋 Мои задачи (N)» в меню считает висящее дело с анкетой не в работе, пока его не закроет реакция или сверка (Ф2).

**Хвосты:**

- Критерий плана Ф1 «в `frontend/**` нет «Ты начал»» не сходится с нарезкой (текст напоминания — Ф3) — вопрос 1 выше.
- Бриф и план не нашли запись долга, которую закрывает фаза (C-DEBT-75): поиск по реестру долга по затронутым узлам (`openSchoolUi/questionnaire`) в шаге «Что уже есть» tech-lead'а не сделан — нашёл `arch:check`.
- `bun run gen er` пишет заготовку под событие `created` и `touches` агрегата: для ER-вызова фасада заготовку переписал целиком (дешевле взять образец потоков).

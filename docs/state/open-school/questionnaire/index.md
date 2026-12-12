<!-- dmg-core docs gen — не править -->

# Анкеты

Карта графа: что есть и кто с кем связан. Логики внутри узлов (ветвления, порядок проверок), значений (сроки, лимиты), текстов интерфейса, вызовов вне графа (скрипты) и тестов здесь нет — они в коде, путь — строка «Код:».

Вид: Модуль (`module`) · id: `open-school/questionnaire`

Анкеты респондентов: запуск, заполнение, завершение.

Код: `platform/domain/src/questionnaire/questionnaire.module.ts`, `backend/questionnaire/src/questionnaire.module.ts`

## Связи

- → Зависит от: [Задачи](../task/index.md), [Пользователи](../user/index.md)
- ← Зависит от: [Желания](../wish/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 1 |
| UC | 12 |
| Реакция на событие | 2 |
| Задание | 2 |
| [Событие](events.md) | 6 |
| [Ошибка](errors.md) | 9 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Анкета](questionnaire.md) `questionnaire` | Анкета респондента: приглашение, заполнение вопросов, завершение или прерывание. |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Прервать анкету](abandon.md) `abandon` | Прерывает приглашённую или заполняемую анкету с причиной by_user; повтор на прерванной — без события. | type: command; callers: user |
| [Ответить на вопрос анкеты](answer.md) `answer` | Записывает ответ на текущий вопрос, заменяя прежний ответ этого вопроса; ответы вопросов, выпавших из маршрута, снимаются. Вариант, требующий уточнения, включает шаг уточнения: на шаге ответ строкой — уточнение к выбору. В конце маршрута завершает анкету событием completed. Чужие ответы писать нельзя, администратору тоже. | type: command; callers: user |
| [Отказаться от приглашения на анкету](declineInvite.md) `declineInvite` | Прерывает приглашённую анкету с причиной by_user и публикует abandoned с reason declined. | type: command; callers: user |
| [Получить анкету](getQuestionnaire.md) `getQuestionnaire` | Возвращает анкету с ответами и состоянием. Читает респондент или администратор. | type: query; callers: user |
| [Получить анкеты пользователя](getQuestionnairesByUser.md) `getQuestionnairesByUser` | Возвращает анкеты респондента. Свой список читает сам пользователь, чужой — администратор. Необязательные фильтры: статус, вид, курс. | type: query; callers: user |
| [Получить анкету для респондента](getRespondentView.md) `getRespondentView` | Возвращает то, что видит респондент: приглашение, текущий вопрос с прогрессом, его прежним ответом и признаками уточнения и возврата, или завершение. Ответов на другие вопросы и данных владельца нет. | type: query; callers: user |
| [Вернуться к предыдущему вопросу анкеты](goBack.md) `goBack` | Делает текущим предыдущий вопрос маршрута; ответы не меняются, ожидаемое уточнение сбрасывается. Чужую анкету трогать нельзя, администратору тоже. | type: command; callers: user |
| [Оставить прежний ответ](keepAnswer.md) `keepAnswer` | Оставляет запись ответа как есть и переходит к следующему вопросу; в конце маршрута завершает анкету событием completed. Чужую анкету трогать нельзя, администратору тоже. | type: command; callers: user |
| [Пригласить на likert-анкету](sendLikertInvite.md) `sendLikertInvite` | Создаёт likert-анкету в статусе invited и публикует invited. Респондент принимает приглашение или отказывается. | type: command; callers: system |
| [Пропустить уточнение к ответу](skipClarification.md) `skipClarification` | Снимает шаг уточнения без текста и переходит к следующему вопросу; на последнем завершает анкету событием completed. Чужую анкету трогать нельзя, администратору тоже. | type: command; callers: user |
| [Запустить анкету по приглашению](startByInvite.md) `startByInvite` | Запускает приглашённую анкету; вопрос читается через getRespondentView. События не публикует: started — только при создании. | type: command; callers: user |
| [Запустить анкету](startQuestionnaire.md) `startQuestionnaire` | Создаёт обычную анкету сразу в работе, публикует started и возвращает её идентификатор. Вызывается владельцем анкеты (wish, peer-review) за респондента. | type: command; callers: system |

## Реакция на событие

| Узел | Описание | Свойства | Связи | Код |
|---|---|---|---|---|
| <a id="closeQuestionnaireTask"></a>Закрыть задачу «Завершить анкету» `open-school/questionnaire/closeQuestionnaireTask` | Когда анкету завершили или прервали — где угодно: на карточке дела, в самой анкете, по ссылке напоминания, — дело «Завершить анкету» уходит из «Моих задач» её респондента: завершённая — с исходом «решено», прерванная — «отменено». |  | → Вызывает UC: [Закрыть задачи](../task/closeTasks.md)<br>→ Подписана на: [Анкета прервана](events.md#questionnaire/abandoned), [Анкета завершена](events.md#questionnaire/completed) | `platform/domain/src/questionnaire/questionnaire/er/close-questionnaire-task.er.ts`, `backend/questionnaire/src/questionnaire/er/close-questionnaire-task.er.ts` |
| <a id="openQuestionnaireTask"></a>Открыть задачу «Завершить анкету» `open-school/questionnaire/openQuestionnaireTask` | Когда человек начал обычную анкету (например, по курсу, который хочет пройти), у него в «Моих задачах» появляется дело «Завершить анкету». Приглашения в likert-анкету делом не становятся. |  | → Вызывает UC: [Открыть задачи](../task/openTasks.md)<br>→ Подписана на: [Анкета запущена](events.md#questionnaire/started) | `platform/domain/src/questionnaire/questionnaire/er/open-questionnaire-task.er.ts`, `backend/questionnaire/src/questionnaire/er/open-questionnaire-task.er.ts` |

## Задание

| Узел | Описание | Свойства | Связи | Код |
|---|---|---|---|---|
| <a id="sweepAbandonedQuestionnaires"></a>Продолжение, предупреждение и закрытие брошенных анкет `open-school/questionnaire/sweepAbandonedQuestionnaires` | Раз в 5 минут обходит обычные анкеты без активности: приглашает продолжить, предупреждает о закрытии, закрывает по таймауту. |  | → Публикует: [Анкета приостановлена](events.md#questionnaire/abandonWarning), [Анкета прервана](events.md#questionnaire/abandoned), [Приглашение продолжить анкету](events.md#questionnaire/continueInvite)<br>→ Работает с агрегатом: [Анкета](questionnaire.md) | `platform/domain/src/questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.ts`, `backend/questionnaire/src/questionnaire/job/sweep-abandoned-questionnaires.job.ts` |
| <a id="syncQuestionnaireTasks"></a>Сверить задачи «Завершить анкету» `open-school/questionnaire/syncQuestionnaireTasks` | При старте и раз в сутки приводит дела «Завершить анкету» к начатым анкетам: заводит дело респонденту анкеты, начатой без дела (в том числе до выпуска), закрывает дела анкет, которые уже завершены или прерваны. |  | → Вызывает UC: [Сверить задачи вида](../task/syncTasks.md)<br>→ Работает с агрегатом: [Анкета](questionnaire.md) | `platform/domain/src/questionnaire/questionnaire/job/sync-questionnaire-tasks.job.ts`, `backend/questionnaire/src/questionnaire/job/sync-questionnaire-tasks.job.ts` |

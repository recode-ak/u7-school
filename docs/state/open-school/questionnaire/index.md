<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire"></a>
# Анкеты

Вид: Модуль (`module`) · id: `open-school/questionnaire` · поставщик: `dmg-core`

Def: `platform/domain/src/questionnaire/questionnaire.module.ts`

Анкеты респондентов: запуск, заполнение, завершение.

## Свойства

- `external`: false

## Связи

### Исходящие

#### Зависит от

- [Пользователи](../user/index.md)

### Входящие

#### Зависит от

- [Желания](../wish/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 1 |
| UC | 12 |
| Задание | 1 |
| [Событие](../../events.md#open-school/questionnaire) | 6 |
| [Ошибка](../../errors.md#open-school/questionnaire) | 9 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Анкета](questionnaire.md) `questionnaire` | Анкета респондента: приглашение, заполнение вопросов, завершение или прерывание. |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Прервать анкету](abandon.md) `abandon` | Прерывает приглашённую или заполняемую анкету с причиной by_user; повтор на прерванной — без события. | exposed: false; type: command; callers: user; personal: false |
| [Ответить на вопрос анкеты](answer.md) `answer` | Записывает ответ на текущий вопрос, заменяя прежний ответ этого вопроса; ответы вопросов, выпавших из маршрута, снимаются. Вариант, требующий уточнения, включает шаг уточнения: на шаге ответ строкой — уточнение к выбору. В конце маршрута завершает анкету событием completed. Чужие ответы писать нельзя, администратору тоже. | exposed: false; type: command; callers: user; personal: false |
| [Отказаться от приглашения на анкету](declineInvite.md) `declineInvite` | Прерывает приглашённую анкету с причиной by_user и публикует abandoned с reason declined. | exposed: false; type: command; callers: user; personal: false |
| [Получить анкету](getQuestionnaire.md) `getQuestionnaire` | Возвращает анкету с ответами и состоянием. Читает респондент или администратор. | exposed: false; type: query; callers: user; personal: false |
| [Получить анкеты пользователя](getQuestionnairesByUser.md) `getQuestionnairesByUser` | Возвращает анкеты респондента. Свой список читает сам пользователь, чужой — администратор. Необязательные фильтры: статус, вид, курс. | exposed: false; type: query; callers: user; personal: false |
| [Получить анкету для респондента](getRespondentView.md) `getRespondentView` | Возвращает то, что видит респондент: приглашение, текущий вопрос с прогрессом, его прежним ответом и признаками уточнения и возврата, или завершение. Ответов на другие вопросы и данных владельца нет. | exposed: false; type: query; callers: user; personal: false |
| [Вернуться к предыдущему вопросу анкеты](goBack.md) `goBack` | Делает текущим предыдущий вопрос маршрута; ответы не меняются, ожидаемое уточнение сбрасывается. Чужую анкету трогать нельзя, администратору тоже. | exposed: false; type: command; callers: user; personal: false |
| [Оставить прежний ответ](keepAnswer.md) `keepAnswer` | Оставляет запись ответа как есть и переходит к следующему вопросу; в конце маршрута завершает анкету событием completed. Чужую анкету трогать нельзя, администратору тоже. | exposed: false; type: command; callers: user; personal: false |
| [Пригласить на likert-анкету](sendLikertInvite.md) `sendLikertInvite` | Создаёт likert-анкету в статусе invited и публикует invited. Респондент принимает приглашение или отказывается. | exposed: false; type: command; callers: system; personal: false |
| [Пропустить уточнение к ответу](skipClarification.md) `skipClarification` | Снимает шаг уточнения без текста и переходит к следующему вопросу; на последнем завершает анкету событием completed. Чужую анкету трогать нельзя, администратору тоже. | exposed: false; type: command; callers: user; personal: false |
| [Запустить анкету по приглашению](startByInvite.md) `startByInvite` | Запускает приглашённую анкету; вопрос читается через getRespondentView. События не публикует: started — только при создании. | exposed: false; type: command; callers: user; personal: false |
| [Запустить анкету](startQuestionnaire.md) `startQuestionnaire` | Создаёт обычную анкету сразу в работе, публикует started и возвращает её идентификатор. Вызывается владельцем анкеты (wish, peer-review) за респондента. | exposed: false; type: command; callers: system; personal: false |

## Задание

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/questionnaire/sweepAbandonedQuestionnaires"></a>Продолжение, предупреждение и закрытие брошенных анкет `sweepAbandonedQuestionnaires` | Раз в 5 минут обходит обычные анкеты без активности: приглашает продолжить, предупреждает о закрытии, закрывает по таймауту. |  | → Публикует: [Анкета приостановлена](../../events.md#open-school/questionnaire/questionnaire/abandonWarning), [Анкета прервана](../../events.md#open-school/questionnaire/questionnaire/abandoned), [Приглашение продолжить анкету](../../events.md#open-school/questionnaire/questionnaire/continueInvite)<br>→ Работает с агрегатом: [Анкета](questionnaire.md) |

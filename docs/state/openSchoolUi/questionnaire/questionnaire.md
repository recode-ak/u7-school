<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire/questionnaire"></a>
# Анкета

Вид: Экран (`screen`) · id: `openSchoolUi/questionnaire/questionnaire` · поставщик: `dmg-ui`

Анкета респондента: приглашение, вопросы по одному, итог и закрытая анкета.

## Свойства

- `hint`: Отвечай на вопросы по одному — когда анкета закончится, желание закрепится
- `primary`: write
- `locals`: []
- `examples`: intro, single, multiple, multipleMarked, other, otherMultiple, clarify, returned, returnedMultiple, text, scale, likertInvite, completed, abandoned, longQuestion

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `questionnaireId` | string (uuid) | да | Идентификатор анкеты |
| `intro` | boolean | нет | Показать приглашение стандартной анкеты перед первым вопросом |
| `picked` | string[] | нет | Набор отмеченных вариантов множественного вопроса: нет — не правили, пустой массив — сняли все отметки |

### `exits`

```json
[
  {
    "name": "completed",
    "label": "✅ Анкета пройдена",
    "description": "Желание пройти курс закреплено."
  },
  {
    "name": "reconsidered",
    "label": "🙅 Анкета закрыта",
    "description": "Захочешь — нажми «Хочу» в карточке курса снова."
  },
  {
    "name": "abandoned",
    "label": "⏹ Анкета прервана",
    "description": "Начать заново можно в карточке курса."
  },
  {
    "name": "skipped",
    "label": "⏭️ Анкета пропущена",
    "description": "Приглашение закрыто."
  }
]
```

## Связи

### Исходящие

#### Перехватывает ошибку

- [Уточнение не ожидается](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_CLARIFICATION_NOT_PENDING)
- [Ответ не подходит к вопросу](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_INVALID_ANSWER) (field: text)
- [Анкета не активна](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_ACTIVE)
- [Анкета не в статусе invited, невозможно запустить или отказаться](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_INVITED)
- [Анкета уже завершена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_IN_PROGRESS)
- [Нет ответа, который можно оставить](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NO_ANSWER_TO_KEEP)
- [Предыдущего вопроса нет](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NO_PREVIOUS_QUESTION)
- [Вопрос не текущий](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_QUESTION_NOT_CURRENT)

#### Читает UC

- [Получить анкету для респондента](../../open-school/questionnaire/getRespondentView.md)

### Входящие

#### Включает

- [Заполнение анкеты](fillQuestionnaire.md)

#### Ведёт на экран

- [🎓 Хочу пройти курс](../courses/courseCard.md#openSchoolUi/courses/courseCard/want)
- [▶️ Продолжить анкету](../courses/courseWish.md#openSchoolUi/courses/courseWish/questionnaire)
- [🎓 Хочу пройти курс](../courses/courseWish.md#openSchoolUi/courses/courseWish/want)
- [▶️ Начать анкету](questionnaire.md#openSchoolUi/questionnaire/questionnaire/begin)
- [Отметить вариант](questionnaire.md#openSchoolUi/questionnaire/questionnaire/mark)

#### Ведёт на экран

- [Продолжим анкету](questionnaireContinue.md)
- [Приглашение на анкету](questionnaireInvited.md)
- [Анкета скоро закроется](questionnaireWarning.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 14 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/questionnaire/questionnaire/abandon"></a>⏹ Прервать анкету `abandon` | Прерывает анкету: желание пройти курс не закрепится. | hint: Прервать анкету: желание не закрепится | → Вызывает UC: [Прервать анкету](../../open-school/questionnaire/abandon.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/accept"></a>▶️ Начать `accept` | Принимает приглашение и открывает первый вопрос. | hint: Принять приглашение и открыть первый вопрос | → Вызывает UC: [Запустить анкету по приглашению](../../open-school/questionnaire/startByInvite.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/begin"></a>▶️ Начать анкету `begin` | Открывает первый вопрос анкеты вместо приглашения. | hint: Открыть первый вопрос | → Ведёт на экран: [Анкета](questionnaire.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/decline"></a>⏭️ Пропустить `decline` | Отказывается от приглашения: анкета закрывается. | hint: Отказаться от приглашения | → Вызывает UC: [Отказаться от приглашения на анкету](../../open-school/questionnaire/declineInvite.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/finish"></a>🎓 К курсу `finish` | Закрывает итог анкеты и возвращает к курсу. | hint: Вернуться к курсу |  |
| <a id="openSchoolUi/questionnaire/questionnaire/keep"></a>След. ▶️ `keep` | Оставляет прежний ответ на вопрос и открывает следующий вопрос. | hint: Оставить прежний ответ и открыть следующий вопрос | → Вызывает UC: [Оставить прежний ответ](../../open-school/questionnaire/keepAnswer.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/leave"></a>↩️ Закрыть `leave` | Закрывает сообщение о закрытой анкете. | hint: Выйти из закрытой анкеты |  |
| <a id="openSchoolUi/questionnaire/questionnaire/mark"></a>Отметить вариант `mark` | Добавляет вариант к отмеченным или снимает отметку; ответ не записывается. | hint: Отметь подходящие варианты; повторное нажатие снимает отметку; input: { code: string } | → Ведёт на экран: [Анкета](questionnaire.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/next"></a>След. ▶️ `next` | Записывает отмеченные варианты и открывает следующий вопрос. | hint: Записать отмеченное и открыть следующий вопрос | → Вызывает UC: [Ответить на вопрос анкеты](../../open-school/questionnaire/answer.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/pick"></a>Выбрать ответ `pick` | Записывает выбранный вариант как ответ на текущий вопрос. | hint: Нажми на подходящий вариант — ответ запишется сразу; input: { code: string } | → Вызывает UC: [Ответить на вопрос анкеты](../../open-school/questionnaire/answer.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/prev"></a>◀️ Пред. `prev` | Возвращает к предыдущему вопросу; ответ на него сохранён. | hint: Вернуться к предыдущему вопросу | → Вызывает UC: [Вернуться к предыдущему вопросу анкеты](../../open-school/questionnaire/goBack.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/reconsider"></a>🙅 Я передумал `reconsider` | Закрывает анкету до первого вопроса: желание не записывается. | hint: Отказаться от анкеты: желание не запишется | → Вызывает UC: [Прервать анкету](../../open-school/questionnaire/abandon.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/skip"></a>⏭️ Пропустить `skip` | Пропускает уточнение выбранного варианта. | hint: Пропустить уточнение и открыть следующий вопрос | → Вызывает UC: [Пропустить уточнение к ответу](../../open-school/questionnaire/skipClarification.md) |
| <a id="openSchoolUi/questionnaire/questionnaire/write"></a>✍️ Ответить `write` | Записывает текст как ответ на текущий вопрос. | hint: Просто отправь ответ сообщением; input: { text: string } | → Вызывает UC: [Ответить на вопрос анкеты](../../open-school/questionnaire/answer.md) |

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/answer"></a>
# Ответить на вопрос анкеты

Вид: UC (`useCase`) · id: `open-school/questionnaire/answer` · поставщик: `dmg-core` · открыт человеку

Записывает ответ на текущий вопрос, заменяя прежний ответ этого вопроса; ответы вопросов, выпавших из маршрута, снимаются. Вариант, требующий уточнения, включает шаг уточнения: на шаге ответ строкой — уточнение к выбору. В конце маршрута завершает анкету событием completed. Чужие ответы писать нельзя, администратору тоже.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "isRespondent",
  "label": "Респондент анкеты",
  "denyMessage": "Нет доступа к анкете"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `questionnaireId` | string (uuid) | да | Анкета |
| `questionCode` | string | да | Код вопроса, на который отвечают: должен быть текущим |
| `answer` | string \| string[] | да | Код варианта, массив кодов (несколько) или текст; на шаге уточнения — текст уточнения |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Анкета завершена](../../events.md#open-school/questionnaire/questionnaire/completed)

#### Отказывает ошибкой

- [Ответ не подходит к вопросу](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_INVALID_ANSWER)
- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)
- [Анкета уже завершена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_IN_PROGRESS)
- [Вопрос не текущий](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_QUESTION_NOT_CURRENT)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [След. ▶️](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/next)
- [Выбрать ответ](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/pick)
- [✍️ Ответить](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/write)

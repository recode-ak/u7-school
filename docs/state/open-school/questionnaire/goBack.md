<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/goBack"></a>
# Вернуться к предыдущему вопросу анкеты

Вид: UC (`useCase`) · id: `open-school/questionnaire/goBack` · поставщик: `dmg-core` · открыт человеку

Делает текущим предыдущий вопрос маршрута; ответы не меняются, ожидаемое уточнение сбрасывается. Чужую анкету трогать нельзя, администратору тоже.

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
| `questionCode` | string | да | Код текущего вопроса; с другим кодом вызов отклоняется |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Отказывает ошибкой

- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)
- [Анкета уже завершена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_IN_PROGRESS)
- [Предыдущего вопроса нет](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NO_PREVIOUS_QUESTION)
- [Вопрос не текущий](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_QUESTION_NOT_CURRENT)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [◀️ Пред.](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/prev)

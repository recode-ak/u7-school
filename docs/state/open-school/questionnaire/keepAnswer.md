<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/keepAnswer"></a>
# Оставить прежний ответ

Вид: UC (`useCase`) · id: `open-school/questionnaire/keepAnswer` · поставщик: `dmg-core` · открыт человеку

Оставляет запись ответа как есть и переходит к следующему вопросу; в конце маршрута завершает анкету событием completed. Чужую анкету трогать нельзя, администратору тоже.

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

#### Публикует

- [Анкета завершена](../../events.md#open-school/questionnaire/questionnaire/completed)

#### Отказывает ошибкой

- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)
- [Анкета уже завершена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_IN_PROGRESS)
- [Нет ответа, который можно оставить](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NO_ANSWER_TO_KEEP)
- [Вопрос не текущий](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_QUESTION_NOT_CURRENT)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [След. ▶️](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/keep)

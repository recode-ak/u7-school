<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/skipClarification"></a>
# Пропустить уточнение к ответу

Вид: UC (`useCase`) · id: `open-school/questionnaire/skipClarification` · поставщик: `dmg-core` · открыт человеку

Снимает шаг уточнения без текста и переходит к следующему вопросу; на последнем завершает анкету событием completed. Чужую анкету трогать нельзя, администратору тоже.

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

- [Уточнение не ожидается](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_CLARIFICATION_NOT_PENDING)
- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)
- [Анкета уже завершена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_IN_PROGRESS)
- [Вопрос не текущий](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_QUESTION_NOT_CURRENT)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [⏭️ Пропустить](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/skip)

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/getRespondentView"></a>
# Получить анкету для респондента

Вид: UC (`useCase`) · id: `open-school/questionnaire/getRespondentView` · поставщик: `dmg-core` · открыт человеку

Возвращает то, что видит респондент: приглашение, текущий вопрос с прогрессом, его прежним ответом и признаками уточнения и возврата, или завершение. Ответов на другие вопросы и данных владельца нет.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canAccess",
  "label": "Респондент или администратор",
  "denyMessage": "Нет доступа к анкете",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isRespondent",
      "label": "Респондент анкеты",
      "denyMessage": "Нет доступа к анкете"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `questionnaireId` | string (uuid) | да | Анкета |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `questionnaireId` | string (uuid) | да | Идентификатор анкеты |
| `kind` | "standard" \| "likert" | да | Вид анкеты: обычная или likert |
| `status` | "invited" \| "in_progress" \| "completed" \| "abandoned" | да | Статус анкеты |
| `inviteText` | string | нет | Текст приглашения к анкете |
| `whyText` | string | нет | Зачем анкета — пояснение респонденту |
| `completionText` | string | нет | Текст после завершения; только у завершённой анкеты |
| `question` | object | нет | Текущий вопрос; только у анкеты в работе |
| `question.code` | string | да | Код вопроса |
| `question.kind` | "single" \| "multiple" \| "text" | да | Вид вопроса: один выбор, несколько или свободный текст |
| `question.text` | string | да | Текст вопроса |
| `question.options` | object[] | да | Варианты ответа; у текстового вопроса пусто |
| `question.options[].code` | string | да | Код варианта ответа |
| `question.options[].label` | string | да | Текст варианта ответа |
| `question.options[].withText` | true | нет | Вариант требует уточнения текстом |
| `question.index` | integer | да | Позиция вопроса на маршруте анкеты (с 1) |
| `question.total` | integer | да | Длина маршрута анкеты |
| `question.answer` | object | нет | Прежний ответ респондента на этот вопрос |
| `question.answer.codes` | string[] | да | Коды выбранных вариантов; у текстового вопроса пусто |
| `question.answer.text` | string | нет | Уточнение к выбору или ответ на текстовый вопрос |
| `question.clarifying` | true | нет | Ждётся уточнение к выбранному варианту |
| `question.hasPrevious` | true | нет | У текущего вопроса есть предыдущий на маршруте |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Читает UC

- [Анкета](../../openSchoolUi/questionnaire/questionnaire.md)
- [Продолжим анкету](../../openSchoolUi/questionnaire/questionnaireContinue.md)
- [Анкета скоро закроется](../../openSchoolUi/questionnaire/questionnaireWarning.md)

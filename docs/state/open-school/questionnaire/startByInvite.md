<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/startByInvite"></a>
# Запустить анкету по приглашению

Вид: UC (`useCase`) · id: `open-school/questionnaire/startByInvite` · поставщик: `dmg-core` · открыт человеку

Запускает приглашённую анкету; вопрос читается через getRespondentView. События не публикует: started — только при создании.

## Свойства

- `exposed`: false
- `type`: command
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

_Полей нет._

## Связи

### Исходящие

#### Отказывает ошибкой

- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)
- [Анкета не в статусе invited, невозможно запустить или отказаться](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_INVITED)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [▶️ Начать](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/accept)

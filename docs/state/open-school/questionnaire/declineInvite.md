<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/declineInvite"></a>
# Отказаться от приглашения на анкету

Вид: UC (`useCase`) · id: `open-school/questionnaire/declineInvite` · поставщик: `dmg-core` · открыт человеку

Прерывает приглашённую анкету с причиной by_user и публикует abandoned с reason declined.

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

#### Публикует

- [Анкета прервана](../../events.md#open-school/questionnaire/questionnaire/abandoned)

#### Отказывает ошибкой

- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)
- [Анкета не в статусе invited, невозможно запустить или отказаться](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_INVITED)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [⏭️ Пропустить](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/decline)

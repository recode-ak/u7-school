<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/abandon"></a>
# Прервать анкету

Вид: UC (`useCase`) · id: `open-school/questionnaire/abandon` · поставщик: `dmg-core` · открыт человеку

Прерывает приглашённую или заполняемую анкету с причиной by_user; повтор на прерванной — без события.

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

- [Анкета не активна](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_ACTIVE)
- [Анкета не найдена](../../errors.md#open-school/questionnaire/questionnaire/QUESTIONNAIRE_NOT_FOUND)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [⏹ Прервать анкету](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/abandon)
- [🙅 Я передумал](../../openSchoolUi/questionnaire/questionnaire.md#openSchoolUi/questionnaire/questionnaire/reconsider)

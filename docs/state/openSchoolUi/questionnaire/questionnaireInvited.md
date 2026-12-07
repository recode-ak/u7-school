<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire/questionnaireInvited"></a>
# Приглашение на анкету

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireInvited` · поставщик: `dmg-ui`

Респонденту пришло приглашение пройти короткую анкету: принять или пропустить.

## Кому и когда
- Событие: [Респондент приглашён пройти анкету](../../events.md#open-school/questionnaire/questionnaire/invited)
- Получатели: из payload события, поля `respondentId`
- Экран: [Анкета](questionnaire.md)

## Свойства

- `examples`: sample

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "respondentId"
  ]
}
```

### `data`

_Полей нет._

## Связи

### Исходящие

#### Ведёт на экран

- [Анкета](questionnaire.md)

#### Уведомляется событием

- [Респондент приглашён пройти анкету](../../events.md#open-school/questionnaire/questionnaire/invited)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

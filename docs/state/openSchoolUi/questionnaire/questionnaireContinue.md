<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire/questionnaireContinue"></a>
# Продолжим анкету

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireContinue` · поставщик: `dmg-ui`

Респондент начал анкету и перестал отвечать: напоминание вернуться к вопросам.

## Кому и когда
- Событие: [Приглашение продолжить анкету](../../events.md#open-school/questionnaire/questionnaire/continueInvite)
- Получатели: из payload события, поля `respondentId`
- Экран: [Анкета](questionnaire.md)

## Свойства

- `examples`: course, noCourse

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

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `remaining` | integer | да | Сколько вопросов осталось, считая текущий |
| `course` | string | нет | Название курса владельца анкеты; нет — анкета без курса |

## Связи

### Исходящие

#### Ведёт на экран

- [Анкета](questionnaire.md)

#### Уведомляется событием

- [Приглашение продолжить анкету](../../events.md#open-school/questionnaire/questionnaire/continueInvite)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Получить анкету для респондента](../../open-school/questionnaire/getRespondentView.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

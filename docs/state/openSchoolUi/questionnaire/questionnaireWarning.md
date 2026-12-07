<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire/questionnaireWarning"></a>
# Анкета скоро закроется

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireWarning` · поставщик: `dmg-ui`

Анкета долго без ответа: предупреждение, что без продолжения желание не закрепится.

## Кому и когда
- Событие: [Анкета приостановлена](../../events.md#open-school/questionnaire/questionnaire/abandonWarning)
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

- [Анкета приостановлена](../../events.md#open-school/questionnaire/questionnaire/abandonWarning)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Получить анкету для респондента](../../open-school/questionnaire/getRespondentView.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

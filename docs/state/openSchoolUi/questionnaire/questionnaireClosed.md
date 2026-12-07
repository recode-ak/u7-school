<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire/questionnaireClosed"></a>
# Анкета закрыта

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireClosed` · поставщик: `dmg-ui`

Анкета закрыта из-за долгого перерыва: желание не записано, начать заново можно в карточке курса.

## Кому и когда
- Событие: [Анкета прервана](../../events.md#open-school/questionnaire/questionnaire/abandoned)
- Получатели: из payload события, поля `respondentId`
- Экран: [Желание пройти курс](../courses/courseWish.md)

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
| `course` | string | нет | Название курса владельца анкеты; нет — анкета без курса |

## Связи

### Исходящие

#### Ведёт на экран

- [Желание пройти курс](../courses/courseWish.md)

#### Уведомляется событием

- [Анкета прервана](../../events.md#open-school/questionnaire/questionnaire/abandoned)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/wish/createCourseWish"></a>
# Выразить желание пройти курс

Вид: UC (`useCase`) · id: `open-school/wish/createCourseWish` · поставщик: `dmg-core` · открыт человеку

Фиксирует желание пользователя пройти курс: сразу или после анкеты, если у курса есть пул анкеты.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Идентификатор курса |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `outcome` | "instant" \| "questionnaire" | да | Исход: желание зафиксировано сразу или запущена анкета |
| `questionnaireId` | string (uuid) | нет | Запущенная анкета; нет — желание зафиксировано сразу |

## Связи

### Исходящие

#### Вызывает UC

- [Запись на курс](../course/getCourseEnrollment.md)
- [Запустить анкету](../questionnaire/startQuestionnaire.md)

#### Проверяет правило

- [Курс открыт для записи](wish.md#open-school/wish/wish/courseEnrollable)
- [Одно активное желание на цель](wish.md#open-school/wish/wish/unique)

#### Отказывает ошибкой

- [Желание уже выражено](../../errors.md#open-school/wish/wish/WISH_ALREADY_EXISTS)
- [Курс не найден](../../errors.md#open-school/wish/wish/WISH_COURSE_NOT_FOUND)

#### Работает с агрегатом

- [Желание](wish.md)

### Входящие

#### Вызывает UC

- [🎓 Хочу пройти курс](../../openSchoolUi/courses/courseCard.md#openSchoolUi/courses/courseCard/want)
- [🎓 Хочу пройти курс](../../openSchoolUi/courses/courseWish.md#openSchoolUi/courses/courseWish/want)

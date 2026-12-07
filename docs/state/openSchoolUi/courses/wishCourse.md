<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/wishCourse"></a>
# Желание пройти курс

Вид: Сторис (`story`) · id: `openSchoolUi/courses/wishCourse` · поставщик: `dmg-ui`

Человек выражает желание пройти курс, продолжает анкету или отменяет желание.

## Вход

- Старт: [Желание пройти курс](courseWish.md)
- Уведомление [Анкета закрыта](../questionnaire/questionnaireClosed.md), событие [Анкета прервана](../../events.md#open-school/questionnaire/questionnaire/abandoned) → [Желание пройти курс](courseWish.md)
- Действие [🎯 Моё желание](courseCard.md#openSchoolUi/courses/courseCard/myWish) на экране [Карточка курса](courseCard.md) → [Желание пройти курс](courseWish.md)
- Действие [🎓 Хочу пройти курс](courseCard.md#openSchoolUi/courses/courseCard/want) на экране [Карточка курса](courseCard.md) → [Желание пройти курс](courseWish.md)
- Действие [🗑️ Отменить желание](streamInvite.md#openSchoolUi/courses/streamInvite/cancelWish) на экране [Приглашение на поток](streamInvite.md) → [Желание пройти курс](courseWish.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fcourses_2fcourseWish
  n_openSchoolUi_2fcourses_2fcourseWish["Желание пройти курс"]
  n_openSchoolUi_2fquestionnaire_2fquestionnaire(["Анкета"])
  n_openSchoolUi_2fcourses_2fcourseWish -->|"🎓 Хочу пройти курс"| n_openSchoolUi_2fcourses_2fcourseWish
  n_openSchoolUi_2fcourses_2fcourseWish -->|"▶️ Продолжить анкету, 🎓 Хочу пройти курс"| n_openSchoolUi_2fquestionnaire_2fquestionnaire
```

## Свойства

- `hint`: Записаться на курс и дождаться набора
- `callers`: user
- `goal`: чтобы пройти курс, когда откроется набор
- `start`: openSchoolUi/courses/courseWish
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/questionnaire/questionnaireClosed",
    "screen": "openSchoolUi/courses/courseWish",
    "event": "open-school/questionnaire/questionnaire/abandoned"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/courseCard/myWish",
    "screen": "openSchoolUi/courses/courseWish"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/courseCard/want",
    "screen": "openSchoolUi/courses/courseWish"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/streamInvite/cancelWish",
    "screen": "openSchoolUi/courses/courseWish"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Желание пройти курс](courseWish.md)

#### Ведёт в сторис

- [Заполнение анкеты](../questionnaire/fillQuestionnaire.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Приглашение на поток](answerInvite.md)
- [Каталог курсов](browseCourses.md)

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire/fillQuestionnaire"></a>
# Заполнение анкеты

Вид: Сторис (`story`) · id: `openSchoolUi/questionnaire/fillQuestionnaire` · поставщик: `dmg-ui`

Респондент принимает приглашение, отвечает на вопросы по одному и получает итог.

## Вход

- Старт: [Анкета](questionnaire.md)
- Уведомление [Продолжим анкету](questionnaireContinue.md), событие [Приглашение продолжить анкету](../../events.md#open-school/questionnaire/questionnaire/continueInvite) → [Анкета](questionnaire.md)
- Уведомление [Приглашение на анкету](questionnaireInvited.md), событие [Респондент приглашён пройти анкету](../../events.md#open-school/questionnaire/questionnaire/invited) → [Анкета](questionnaire.md)
- Уведомление [Анкета скоро закроется](questionnaireWarning.md), событие [Анкета приостановлена](../../events.md#open-school/questionnaire/questionnaire/abandonWarning) → [Анкета](questionnaire.md)
- Действие [🎓 Хочу пройти курс](../courses/courseCard.md#openSchoolUi/courses/courseCard/want) на экране [Карточка курса](../courses/courseCard.md) → [Анкета](questionnaire.md)
- Действие [▶️ Продолжить анкету](../courses/courseWish.md#openSchoolUi/courses/courseWish/questionnaire) на экране [Желание пройти курс](../courses/courseWish.md) → [Анкета](questionnaire.md)
- Действие [🎓 Хочу пройти курс](../courses/courseWish.md#openSchoolUi/courses/courseWish/want) на экране [Желание пройти курс](../courses/courseWish.md) → [Анкета](questionnaire.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fquestionnaire_2fquestionnaire
  n_openSchoolUi_2fquestionnaire_2fquestionnaire["Анкета"]
  n_openSchoolUi_2fquestionnaire_2fquestionnaire -->|"▶️ Начать анкету, Отметить вариант"| n_openSchoolUi_2fquestionnaire_2fquestionnaire
```

## Свойства

- `hint`: Ответь на вопросы анкеты, чтобы желание пройти курс закрепилось
- `callers`: user
- `goal`: чтобы закрепить желание пройти курс
- `start`: openSchoolUi/questionnaire/questionnaire

### `outcomes`

```json
[
  {
    "name": "completed",
    "label": "✅ Анкета пройдена",
    "description": "Желание пройти курс закреплено.",
    "exits": [
      {
        "screen": "openSchoolUi/questionnaire/questionnaire",
        "exit": "completed"
      }
    ],
    "after": "back"
  },
  {
    "name": "reconsidered",
    "label": "🙅 Анкета закрыта",
    "description": "Захочешь — нажми «Хочу» в карточке курса снова.",
    "exits": [
      {
        "screen": "openSchoolUi/questionnaire/questionnaire",
        "exit": "reconsidered"
      }
    ],
    "after": "back"
  },
  {
    "name": "abandoned",
    "label": "⏹ Анкета прервана",
    "description": "Начать заново можно в карточке курса.",
    "exits": [
      {
        "screen": "openSchoolUi/questionnaire/questionnaire",
        "exit": "abandoned"
      }
    ],
    "after": "back"
  },
  {
    "name": "skipped",
    "label": "⏭️ Анкета пропущена",
    "description": "Приглашение закрыто.",
    "exits": [
      {
        "screen": "openSchoolUi/questionnaire/questionnaire",
        "exit": "skipped"
      }
    ],
    "after": "back"
  }
]
```

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/questionnaire/questionnaireContinue",
    "screen": "openSchoolUi/questionnaire/questionnaire",
    "event": "open-school/questionnaire/questionnaire/continueInvite"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/questionnaire/questionnaireInvited",
    "screen": "openSchoolUi/questionnaire/questionnaire",
    "event": "open-school/questionnaire/questionnaire/invited"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/questionnaire/questionnaireWarning",
    "screen": "openSchoolUi/questionnaire/questionnaire",
    "event": "open-school/questionnaire/questionnaire/abandonWarning"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/courseCard/want",
    "screen": "openSchoolUi/questionnaire/questionnaire"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/courseWish/questionnaire",
    "screen": "openSchoolUi/questionnaire/questionnaire"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/courseWish/want",
    "screen": "openSchoolUi/questionnaire/questionnaire"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Анкета](questionnaire.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Каталог курсов](../courses/browseCourses.md)
- [Желание пройти курс](../courses/wishCourse.md)

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/startQuestionnaire"></a>
# Запустить анкету

Вид: UC (`useCase`) · id: `open-school/questionnaire/startQuestionnaire` · поставщик: `dmg-core`

Создаёт обычную анкету сразу в работе, публикует started и возвращает её идентификатор. Вызывается владельцем анкеты (wish, peer-review) за респондента.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: system
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "hasRespondent",
  "label": "Человек-респондент",
  "denyMessage": "Анкету можно запустить только за человека-респондента."
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `pool` | object | да | Пул вопросов анкеты |
| `pool.inviteText` | string | нет | Текст приглашения к анкете |
| `pool.whyText` | string | нет | Зачем анкета — пояснение респонденту |
| `pool.completionText` | string | нет | Текст после завершения анкеты |
| `pool.questions` | object \| object[] | да | Вопросы анкеты в порядке показа |
| `ownerInfo` | object | да | Данные владельца анкеты: модуль анкет их не толкует и передаёт как есть |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `questionnaireId` | string (uuid) | да | Созданная анкета |

## Связи

### Исходящие

#### Публикует

- [Анкета запущена](../../events.md#open-school/questionnaire/questionnaire/started)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

### Входящие

#### Вызывает UC

- [Выразить желание пройти курс](../wish/createCourseWish.md)

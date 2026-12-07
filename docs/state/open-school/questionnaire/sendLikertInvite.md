<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/sendLikertInvite"></a>
# Пригласить на likert-анкету

Вид: UC (`useCase`) · id: `open-school/questionnaire/sendLikertInvite` · поставщик: `dmg-core`

Создаёт likert-анкету в статусе invited и публикует invited. Респондент принимает приглашение или отказывается.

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
| `pool` | object | да | Пул likert-вопросов анкеты |
| `pool.inviteText` | string | нет | Текст приглашения к анкете |
| `pool.whyText` | string | нет | Зачем анкета — пояснение респонденту |
| `pool.completionText` | string | нет | Текст после завершения анкеты |
| `pool.questions` | object[] | да | Вопросы likert-анкеты в порядке показа |
| `pool.questions[].questionCode` | string | да | Код вопроса: уникален в пуле |
| `pool.questions[].question` | string | да | Текст вопроса |
| `pool.questions[].likertMapping` | object | да | Маппинг вопроса на метрику |
| `ownerInfo` | object | да | Данные владельца анкеты: модуль анкет их не толкует и передаёт как есть |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Респондент приглашён пройти анкету](../../events.md#open-school/questionnaire/questionnaire/invited)

#### Работает с агрегатом

- [Анкета](questionnaire.md)

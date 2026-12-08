<!-- dmg-core docs gen — не править -->

# Запустить анкету

Вид: UC (`useCase`) · id: `open-school/questionnaire/startQuestionnaire`

Создаёт обычную анкету сразу в работе, публикует started и возвращает её идентификатор. Вызывается владельцем анкеты (wish, peer-review) за респондента.

Код: `platform/domain/src/questionnaire/questionnaire/uc/start-questionnaire.uc.ts`, `backend/questionnaire/src/questionnaire/uc/start-questionnaire.uc.ts`

## Связи

- → Публикует: [Анкета запущена](events.md#questionnaire/started)
- → Работает с агрегатом: [Анкета](questionnaire.md)
- ← Вызывает UC: [Выразить желание пройти курс](../wish/createCourseWish.md)

## Свойства

- `type`: command
- `callers`: system
- `policy`: `hasRespondent` — Человек-респондент; отказ: «Анкету можно запустить только за человека-респондента.»

### `input`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `pool` | object (поля — в Def) | да | Пул вопросов анкеты |  |
| `ownerInfo` | object | да | Данные владельца анкеты: модуль анкет их не толкует и передаёт как есть | чувствительное |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `questionnaireId` | string (uuid) | да | Созданная анкета |

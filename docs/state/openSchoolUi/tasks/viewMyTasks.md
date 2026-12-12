<!-- dmg-core docs gen — не править -->

# Мои задачи

Вид: Сторис (`story`) · id: `openSchoolUi/tasks/viewMyTasks`

Человек разбирает дела, которые ждут его решения: смотрит карточку дела и решает его прямо на ней.

Код: `platform/ui/src/tasks/view-my-tasks/view-my-tasks.story.ts`

## Вход

- Старт: [📋 Мои задачи](myTasks.md)
- Вход приложения [Бот платформы](../../index.md#openSchoolBot) (`tasks`) → [📋 Мои задачи](myTasks.md)
- Действие [📋 Мои задачи](../home/homeMenu.md#tasks) на экране [Главное меню](../home/homeMenu.md) → [📋 Мои задачи](myTasks.md)

## Переходы

- [📋 Мои задачи](myTasks.md) → [👤 Профиль](../profile/profile.md) (👤 Профиль), [Анкета](../questionnaire/questionnaire.md) (▶️ Продолжить анкету), [📋 Мои задачи](myTasks.md) (След. ▶️, ◀️ Пред.)

## Связи

- → Включает: [📋 Мои задачи](myTasks.md)
- → Ведёт в сторис: [Профиль](../profile/viewProfile.md), [Заполнение анкеты](../questionnaire/fillQuestionnaire.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Главное меню](../home/openMenu.md)

## Свойства

- `hint`: Дела, которые ждут твоего решения
- `callers`: user
- `goal`: чтобы решить дела, которые ждут меня

### `outcomes`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Человек открывает главное меню.","exits":[{"screen":"openSchoolUi/tasks/myTasks","exit":"mainMenu"}],"after":"home"}]
```

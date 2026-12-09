<!-- dmg-core docs gen — не править -->

# ✍️ Авторство

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileAuthoring`

Курсы и опубликованные модули человека: число и до десяти названий каждого, остальные — числом «ещё N». Оба чтения обязательны: окно и есть эти данные, отказ любого — отказ экрана.

Код: `platform/ui/src/profile/view-profile/profile-authoring.screen.ts`, `frontend/profile/logic/src/view-profile/profile-authoring.scode.ts`, `frontend/profile/chat/src/view-profile/profile-authoring.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [✍️ Авторство](profile.md#authoring)

## Свойства

- `hint`: Что написал этот человек
- `examples`: both, coursesOnly, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё авторство показано |

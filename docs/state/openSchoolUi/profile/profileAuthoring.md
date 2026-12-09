<!-- dmg-core docs gen — не править -->

# ✍️ Авторство

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileAuthoring`

Курсы и опубликованные модули человека: число и до десяти названий каждого, остальные — числом «ещё N». Оба чтения обязательны: окно и есть эти данные, отказ любого — отказ экрана. Остальные достижения человека (участия и потоки ментора) читаются декоративно и дают кнопки других окон.

Код: `platform/ui/src/profile/view-profile/profile-authoring.screen.ts`, `frontend/profile/logic/src/view-profile/profile-authoring.scode.ts`, `frontend/profile/chat/src/view-profile/profile-authoring.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [✍️ Авторство](profile.md#authoring), [✍️ Авторство](profileMentoring.md#authoring), [✍️ Авторство](profileStudy.md#authoring)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="mentoring"></a>🧑‍🏫 Менторство `openSchoolUi/profile/profileAuthoring/mentoring` | Окно «Менторство» того же человека; видно, если у него есть достижение «ментор». | hint: Какие потоки вёл человек | → Ведёт на экран: [🧑‍🏫 Менторство](profileMentoring.md) |
| <a id="study"></a>🎓 Учёба `openSchoolUi/profile/profileAuthoring/study` | Окно «Учёба» того же человека; видно, если у него есть достижение «студент». | hint: Где и как человек учился | → Ведёт на экран: [🎓 Учёба](profileStudy.md) |

## Свойства

- `hint`: Что написал этот человек
- `examples`: both, coursesOnly, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё авторство показано |

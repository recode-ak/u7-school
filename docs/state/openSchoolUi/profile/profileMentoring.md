<!-- dmg-core docs gen — не править -->

# 🧑‍🏫 Менторство

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileMentoring`

Сколько потоков вёл человек (по статусам), за какой период, сколько различных студентов и чем у них закончилась учёба; до пяти потоков строками с датами, числом студентов и исходами, остальные — числом. «Отзывов как ментору» — число отзывов студентов о нём; нет таких или чтение не удалось — строки нет. `getUserMentoring` обязательно: отказ — отказ экрана; `listReviewsAbout` декоративно. Остальные достижения человека (участия, курсы и модули) читаются декоративно и дают кнопки других окон.

Код: `platform/ui/src/profile/view-profile/profile-mentoring.screen.ts`, `frontend/profile/logic/src/view-profile/profile-mentoring.scode.ts`, `frontend/profile/chat/src/view-profile/profile-mentoring.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Отзывы о человеке](../../open-school/peer-review/listReviewsAbout.md), [Менторство человека](../../open-school/stream/getUserMentoring.md), [Учёба человека](../../open-school/stream/getUserStudy.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [🧑‍🏫 Менторство](profile.md#mentoring), [🧑‍🏫 Менторство](profileAuthoring.md#mentoring), [🧑‍🏫 Менторство](profileStudy.md#mentoring)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="authoring"></a>✍️ Авторство `openSchoolUi/profile/profileMentoring/authoring` | Окно «Авторство» того же человека; видно, если у него есть достижение «автор». | hint: Что написал человек | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="study"></a>🎓 Учёба `openSchoolUi/profile/profileMentoring/study` | Окно «Учёба» того же человека; видно, если у него есть достижение «студент». | hint: Где и как человек учился | → Ведёт на экран: [🎓 Учёба](profileStudy.md) |

## Свойства

- `hint`: Какие потоки вёл человек и как они закончились
- `examples`: full, oneStream, noReviews

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё менторство показано |

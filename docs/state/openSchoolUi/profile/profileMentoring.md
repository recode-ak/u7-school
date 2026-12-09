<!-- dmg-core docs gen — не править -->

# 🧑‍🏫 Менторство

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileMentoring`

Сколько потоков вёл человек (по статусам), за какой период, сколько различных студентов и чем у них закончилась учёба; до пяти потоков строками с датами, числом студентов и исходами, остальные — числом. «Отзывов как ментору» — число отзывов студентов о нём; нет таких или чтение не удалось — строки нет. `getUserMentoring` обязательно: отказ — отказ экрана; `listReviewsAbout` декоративно.

Код: `platform/ui/src/profile/view-profile/profile-mentoring.screen.ts`, `frontend/profile/logic/src/view-profile/profile-mentoring.scode.ts`, `frontend/profile/chat/src/view-profile/profile-mentoring.view.ts`

## Связи

- → Читает UC: [Отзывы о человеке](../../open-school/peer-review/listReviewsAbout.md), [Менторство человека](../../open-school/stream/getUserMentoring.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [🧑‍🏫 Менторство](profile.md#mentoring)

## Свойства

- `hint`: Какие потоки вёл человек и как они закончились
- `examples`: full, oneStream, noReviews

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё менторство показано |

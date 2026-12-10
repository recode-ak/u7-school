<!-- dmg-core docs gen — не править -->

# 🧭 Менторство

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileMentoring`

Потоки, которые вёл человек, по одной карточке, свежие по старту сверху: название и статус, даты, студентов и их исходы; «Поток N из M» и листание. На первой карточке — итоги: различных студентов за все потоки, их исходы и «Отзывов как ментору» — число отзывов студентов о нём (нет таких или чтение не удалось — строки нет). `getUserMentoring` обязательно: отказ — отказ экрана; `listReviewsAbout` декоративно. Остальные участия человека (учёба, курсы и модули) читаются декоративно и дают кнопки других окон.

Код: `platform/ui/src/profile/view-profile/profile-mentoring.screen.ts`, `frontend/profile/logic/src/view-profile/profile-mentoring.scode.ts`, `frontend/profile/chat/src/view-profile/profile-mentoring.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Отзывы о человеке](../../open-school/peer-review/listReviewsAbout.md), [Менторство человека](../../open-school/stream/getUserMentoring.md), [Учёба человека](../../open-school/stream/getUserStudy.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [🧭 Менторство](profile.md#mentoring), [🧭 Менторство](profileAuthoring.md#mentoring), [След. ▶️](profileMentoring.md#next), [◀️ Пред.](profileMentoring.md#prev), [🧭 Менторство](profileStudy.md#mentoring)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 4 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="authoring"></a>✍️ Авторство `openSchoolUi/profile/profileMentoring/authoring` | Окно «Авторство» того же человека; видно, если он писал курсы или модули. | hint: Что написал человек | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="next"></a>След. ▶️ `openSchoolUi/profile/profileMentoring/next` | Следующий поток того же ментора. | hint: Показать более ранний поток | → Ведёт на экран: [🧭 Менторство](profileMentoring.md) |
| <a id="prev"></a>◀️ Пред. `openSchoolUi/profile/profileMentoring/prev` | Предыдущий поток того же ментора. | hint: Вернуться к более свежему потоку | → Ведёт на экран: [🧭 Менторство](profileMentoring.md) |
| <a id="study"></a>🎓 Студенчество `openSchoolUi/profile/profileMentoring/study` | Окно «Студенчество» того же человека; видно, если он учился. | hint: Где и как человек учился | → Ведёт на экран: [🎓 Студенчество](profileStudy.md) |

## Свойства

- `hint`: Какие потоки вёл человек и как они закончились
- `examples`: first, finished, single, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё менторство показано |
| `page` | integer | да | Номер карточки окна, с нуля |

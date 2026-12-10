<!-- dmg-core docs gen — не править -->

# ✍️ Авторство

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileAuthoring`

Курсы и опубликованные модули человека по одной карточке, сначала курсы: название, у курса — модулей в программе, и сколько потоков по ним шло; «N из M» и листание, на первой карточке — сколько курсов и модулей всего. Курсы и модули читаются обязательно: окно и есть эти данные, отказ любого — отказ экрана; потоки — декоративно, без них строки потоков нет. Остальные участия человека (учёба и потоки ментора) читаются декоративно и дают кнопки других окон.

Код: `platform/ui/src/profile/shared/profile-authoring.screen.ts`, `frontend/profile/logic/src/shared/profile-authoring.scode.ts`, `frontend/profile/chat/src/shared/profile-authoring.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md)
- ← Включает: [Авторство человека](viewAuthoring.md), [Профиль](viewProfile.md)
- ← Ведёт на экран: [✍️ Авторство](profile.md#authoring), [След. ▶️](profileAuthoring.md#next), [◀️ Пред.](profileAuthoring.md#prev), [✍️ Авторство](profileMentoring.md#authoring), [✍️ Авторство](../streams/studentCard.md#authoring)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 4 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="mentoring"></a>🧭 Менторство `openSchoolUi/profile/profileAuthoring/mentoring` | Окно «Менторство» того же человека; видно, если он вёл потоки. | hint: Какие потоки вёл человек | → Ведёт на экран: [🧭 Менторство](profileMentoring.md) |
| <a id="next"></a>След. ▶️ `openSchoolUi/profile/profileAuthoring/next` | Следующая работа того же автора. | hint: Показать следующую работу | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="prev"></a>◀️ Пред. `openSchoolUi/profile/profileAuthoring/prev` | Предыдущая работа того же автора. | hint: Вернуться к предыдущей работе | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="study"></a>🎓 Студенчество `openSchoolUi/profile/profileAuthoring/study` | Карточка студента того же человека (вход по человеку); видно, если он учился. | hint: Где и как человек учился | → Ведёт на экран: [🎓 Карточка студента](../streams/studentCard.md) |

## Свойства

- `hint`: Что написал этот человек
- `examples`: course, module, noStreams, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё авторство показано |
| `page` | integer | да | Номер карточки окна, с нуля |

<!-- dmg-core docs gen — не править -->

# 🎓 Студенчество

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileStudy`

Участия человека в потоках по одной карточке, живые первыми, затем свежие: поток, исход, даты, шаги и время на шагах; «Поток N из M» и листание. На первой карточке — итоги: в учёбе с какого дня, последнее занятие, дней занятий и ритм по неделям (от четырёх недель). Дата ухода не хранится, поэтому у ушедшего конца участия нет. Чтение участий обязательное: отказ — отказ экрана. Остальные участия человека (потоки ментора, курсы и модули) читаются декоративно и дают кнопки других окон.

Код: `platform/ui/src/profile/view-profile/profile-study.screen.ts`, `frontend/profile/logic/src/view-profile/profile-study.scode.ts`, `frontend/profile/chat/src/view-profile/profile-study.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [🎓 Студенчество](profile.md#study), [🎓 Студенчество](profileAuthoring.md#study), [🎓 Студенчество](profileMentoring.md#study), [След. ▶️](profileStudy.md#next), [◀️ Пред.](profileStudy.md#prev)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 4 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="authoring"></a>✍️ Авторство `openSchoolUi/profile/profileStudy/authoring` | Окно «Авторство» того же человека; видно, если он писал курсы или модули. | hint: Что написал человек | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="mentoring"></a>🧭 Менторство `openSchoolUi/profile/profileStudy/mentoring` | Окно «Менторство» того же человека; видно, если он вёл потоки. | hint: Какие потоки вёл человек | → Ведёт на экран: [🧭 Менторство](profileMentoring.md) |
| <a id="next"></a>След. ▶️ `openSchoolUi/profile/profileStudy/next` | Следующий поток того же человека. | hint: Показать более ранний поток | → Ведёт на экран: [🎓 Студенчество](profileStudy.md) |
| <a id="prev"></a>◀️ Пред. `openSchoolUi/profile/profileStudy/prev` | Предыдущий поток того же человека. | hint: Вернуться к более свежему потоку | → Ведёт на экран: [🎓 Студенчество](profileStudy.md) |

## Свойства

- `hint`: Где и как человек учился
- `examples`: first, finished, left, minimal, empty, switches

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чья учёба показана |
| `page` | integer | да | Номер карточки окна, с нуля |

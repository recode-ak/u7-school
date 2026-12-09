<!-- dmg-core docs gen — не править -->

# 🎓 Учёба

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileStudy`

Участия человека в потоках: исход, даты, шаги и время на шагах; итоги — в учёбе с какого дня, последнее занятие, дней занятий и ритм по неделям (от четырёх недель). Показано до десяти потоков, остальные — числом. Дата ухода не хранится, поэтому у ушедшего конца участия нет. Чтение участий обязательное: отказ — отказ экрана. Остальные достижения человека (потоки ментора, курсы и модули) читаются декоративно и дают кнопки других окон.

Код: `platform/ui/src/profile/view-profile/profile-study.screen.ts`, `frontend/profile/logic/src/view-profile/profile-study.scode.ts`, `frontend/profile/chat/src/view-profile/profile-study.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [🎓 Учёба](profile.md#study), [🎓 Учёба](profileAuthoring.md#study), [🎓 Учёба](profileMentoring.md#study)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="authoring"></a>✍️ Авторство `openSchoolUi/profile/profileStudy/authoring` | Окно «Авторство» того же человека; видно, если у него есть достижение «автор». | hint: Что написал человек | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="mentoring"></a>🧑‍🏫 Менторство `openSchoolUi/profile/profileStudy/mentoring` | Окно «Менторство» того же человека; видно, если у него есть достижение «ментор». | hint: Какие потоки вёл человек | → Ведёт на экран: [🧑‍🏫 Менторство](profileMentoring.md) |

## Свойства

- `hint`: Где и как человек учился
- `examples`: full, minimal, empty, switches

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чья учёба показана |

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/studyProgress"></a>
# 📊 Прогресс студента

Вид: Экран (`screen`) · id: `openSchoolUi/learning/studyProgress` · поставщик: `dmg-ui`

Общий экран прогресса записи студента: шаги и проекты модуля, текущий проект и урок, типичное время на шаг, шаги по категориям времени, дата записи, состояние записи, отставание и последняя активность. Адрес — запись студента; поток берётся из прогресса записи. Данные — `GetStudentProgressUcDef` (запись, модуль, проекты, карточка, признак «ждёт итога»), поток — `GetStreamUcDef`. Аудитория по ответам UC: `student` — своя запись (`GetStudentInStreamUcDef` вернул эту же запись), `mentor` — `canManage` потока записи, `guest` — все прочие (студент того же потока на чужой записи, ментор другого потока, организатор). Имя студента — `GetUsersByIdsUcDef`, только не студенту. Закрытая запись видна как живая. «📜 История шагов» — всем аудиториям (история публична); скрытые действия: «Итог» — только ментору и не выбывшему, «К учёбе» — только студенту. Записи нет — отказ домена.

## Свойства

- `hint`: Как идёт учёба студента: шаги, проекты, текущий этап и темп
- `primary`: result
- `locals`: []
- `examples`: full, noCurrent, noTime, withSessions, noClosed, noSessions, guestStudying, guestProgramDone, guestLeft, mentorStudying, mentorProgramDone, mentorOutcome, mentorLeft

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentId` | string (uuid) | да | Идентификатор записи студента |

### `exits`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Открываю главное меню."
  }
]
```

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Моя учёба](myStudy.md)
- [Прогресс студента](viewStudentProgress.md)

#### Ведёт на экран

- [📊 Мой прогресс](studyHub.md#openSchoolUi/learning/studyHub/toProgress)
- [⬅️ К студенту](../mentoring/studentHistory.md#openSchoolUi/mentoring/studentHistory/toStudent)
- [📊 Прогресс](../streams/streamStudents.md#openSchoolUi/streams/streamStudents/progress)

#### Ведёт на экран

- [🏁 Студент прошёл программу](../streams/programFinished.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/studyProgress/history"></a>📜 История шагов `history` | История шагов студента: когда выдан и пройден каждый шаг, время на шаг; публична, видна всем аудиториям. | hint: Когда и какие шаги прошёл студент | → Ведёт на экран: [📜 История шагов](../mentoring/studentHistory.md) |
| <a id="openSchoolUi/learning/studyProgress/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/learning/studyProgress/result"></a>🎯 Итог `result` | Экран итога студента: поставить или сменить итог по модулю, снять с учёбы; только ментору потока, выбывшему не показывается. | hint: Поставить итог по модулю | → Ведёт на экран: [🎯 Итог](../mentoring/studentOutcome.md) |
| <a id="openSchoolUi/learning/studyProgress/toStream"></a>📋 Поток `toStream` | Карточка потока записи. | hint: Карточка потока: что дальше, участники и отзывы | → Ведёт на экран: [Карточка потока](../streams/streamCard.md) |
| <a id="openSchoolUi/learning/studyProgress/toStudy"></a>⬅️ К учёбе `toStudy` | Хаб учёбы с записью этого потока; только студенту записи. | hint: Вернуться к учёбе | → Ведёт на экран: [🎓 Моя учёба](studyHub.md) |

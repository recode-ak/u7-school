<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/mentoring/studentOutcome"></a>
# 🎯 Итог

Вид: Экран (`screen`) · id: `openSchoolUi/mentoring/studentOutcome` · поставщик: `dmg-ui`

Итог студента по модулю: три итога по словарю («Пройден», «Пройден, но не освоен», «Не пройден») и «Снять с учёбы». Каждый итог и снятие — с подтверждением: студент получит сообщение. Заголовок «Итог» или «Сменить итог» (итог уже есть, он показан строкой «Сейчас»). Без права управлять потоком действий нет; зачисленному, не начавшему, итоги отключены с причиной домена; у закрытой записи скрыты все четыре действия, после итога скрыто «Снять с учёбы». Запись должна быть из потока адреса.

## Свойства

- `hint`: Поставь итог по модулю или сними студента с учёбы
- `locals`: []
- `exits`: []
- `examples`: studying, completed, enrolled, left, noName, viewer

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока записи |
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `nextStudentId` | string (uuid) | нет | Идентификатор записи следующего студента карточки; после итога открывается он |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Нельзя завершить студента: он не учится.](../../errors.md#open-school/stream/student/STUDENT_NOT_COMPLETABLE)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Нельзя снять студента с учёбы: он уже не учится.](../../errors.md#open-school/stream/student/STUDENT_NOT_STUDYING)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Итог студента](setStudentOutcome.md)

#### Ведёт на экран

- [🎯 Итог](../learning/studyProgress.md#openSchoolUi/learning/studyProgress/result)
- [🎯 Итог](../streams/streamStudents.md#openSchoolUi/streams/streamStudents/result)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/mentoring/studentOutcome/abandon"></a>⛔ Снять с учёбы `abandon` | Снимает студента с учёбы по решению ментора: причина `by_mentor`, студент получает сообщение; доступно зачисленному и учащемуся, после итога и у ушедшего скрыто; после — карточка студентов. | hint: Снять студента с учёбы | → Вызывает UC: [Снять студента с учёбы](../../open-school/stream/markAbandoned.md)<br>→ Ведёт на экран: [👥 Студенты](../streams/streamStudents.md) |
| <a id="openSchoolUi/mentoring/studentOutcome/advanced"></a>✅ Пройден `advanced` | Итог «пройден»; нужны права на поток и учащийся или завершённый студент. Студент получает сообщение; после — карточка студентов. | hint: Студент прошёл модуль | → Вызывает UC: [Указать исход студента](../../open-school/stream/completeStudent.md)<br>→ Ведёт на экран: [👥 Студенты](../streams/streamStudents.md) |
| <a id="openSchoolUi/mentoring/studentOutcome/notAdvanced"></a>🟡 Пройден, но не освоен `notAdvanced` | Итог «пройден, но не освоен»; те же условия, что у «Пройден». Студент получает сообщение; после — карточка студентов. | hint: Студент прошёл модуль, но не освоил его | → Вызывает UC: [Указать исход студента](../../open-school/stream/completeStudent.md)<br>→ Ведёт на экран: [👥 Студенты](../streams/streamStudents.md) |
| <a id="openSchoolUi/mentoring/studentOutcome/toStudent"></a>⬅️ К студенту `toStudent` | Возврат к карточке студента в списке студентов потока. | hint: Вернуться к студенту | → Ведёт на экран: [👥 Студенты](../streams/streamStudents.md) |
| <a id="openSchoolUi/mentoring/studentOutcome/unfinished"></a>❌ Не пройден `unfinished` | Итог «не пройден»; те же условия, что у «Пройден». Студент получает сообщение; после — карточка студентов. | hint: Студент не прошёл модуль | → Вызывает UC: [Указать исход студента](../../open-school/stream/completeStudent.md)<br>→ Ведёт на экран: [👥 Студенты](../streams/streamStudents.md) |

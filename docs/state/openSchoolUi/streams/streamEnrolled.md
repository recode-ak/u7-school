<!-- dmg-core docs gen — не править -->

# ✅ Запись прошла

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamEnrolled`

Подтверждение записи: название потока, дата начала и ссылка школы в группу студентов — только для своей живой записи этого потока (`GetActiveStudentUcDef`).

Код: `platform/ui/src/streams/enroll-in-stream/stream-enrolled.screen.ts`, `frontend/streams/logic/src/enroll-in-stream/stream-enrolled.scode.ts`, `frontend/streams/chat/src/enroll-in-stream/stream-enrolled.view.ts`

## Связи

- → Читает UC: [Живая запись студента](../../open-school/stream/getActiveStudent.md), [Ссылка в группу студентов](../../open-school/stream/getGroupInvite.md), [Поток](../../open-school/stream/getStream.md)
- ← Включает: [Запись на поток](enrollInStream.md)
- ← Ведёт на экран: [🔑 Ввести слово](streamEnroll.md#enterKey), [📝 Записаться](streamEnroll.md#join)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="mainMenu"></a>↩️ Главное меню `openSchoolUi/streams/streamEnrolled/mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="toStream"></a>К потоку `openSchoolUi/streams/streamEnrolled/toStream` | Возврат в карточку потока — для входа по ссылке, когда пути назад нет. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="toStudy"></a>🎓 Моя учёба `openSchoolUi/streams/streamEnrolled/toStudy` | Хаб учёбы — только когда запись своя и живая: уводит в учёбу кнопкой меню «🎓 Моя учёба». | hint: Открыть учёбу: первый шаг и программа модуля |  |

## Свойства

- `hint`: Запись прошла: когда начинается учёба и как войти в группу студентов
- `examples`: withGroup, withoutGroup, notEnrolled

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `exits`

```json
[{"name":"study","label":"В мою учёбу","description":"Открываю твою учёбу."},{"name":"mainMenu","label":"В главное меню","description":"Открываю главное меню."}]
```

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamEnrolled"></a>
# ✅ Запись прошла

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamEnrolled` · поставщик: `dmg-ui`

Подтверждение записи: название потока, дата начала и ссылка школы в группу студентов — только для своей живой записи этого потока (`GetActiveStudentUcDef`).

## Свойства

- `hint`: Запись прошла: когда начинается учёба и как войти в группу студентов
- `locals`: []
- `examples`: withGroup, withoutGroup, notEnrolled

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `exits`

```json
[
  {
    "name": "study",
    "label": "В мою учёбу",
    "description": "Открываю твою учёбу."
  },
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

- [Живая запись студента](../../open-school/stream/getActiveStudent.md)
- [Ссылка в группу студентов](../../open-school/stream/getGroupInvite.md)
- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Запись на поток](enrollInStream.md)

#### Ведёт на экран

- [🔑 Ввести слово](streamEnroll.md#openSchoolUi/streams/streamEnroll/enterKey)
- [📝 Записаться](streamEnroll.md#openSchoolUi/streams/streamEnroll/join)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamEnrolled/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/streams/streamEnrolled/toStream"></a>К потоку `toStream` | Возврат в карточку потока — для входа по ссылке, когда пути назад нет. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamEnrolled/toStudy"></a>🎓 Моя учёба `toStudy` | Хаб учёбы — только когда запись своя и живая: уводит в учёбу кнопкой меню «🎓 Моя учёба». | hint: Открыть учёбу: первый шаг и программа модуля |  |

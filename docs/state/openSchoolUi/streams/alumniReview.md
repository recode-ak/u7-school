<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/alumniReview"></a>
# Пересмотр выпускников

Вид: Экран (`screen`) · id: `openSchoolUi/streams/alumniReview` · поставщик: `dmg-ui`

Выпускники, которые не учатся дольше срока пересмотра школы: список с выбором, «Убрать выбранных» снимает основание, «Оставить выбранных» откладывает следующий вопрос.

## Свойства

- `hint`: Реши, кто остаётся в группе студентов
- `examples`: list, selected, empty, full, long

### `params`

_Полей нет._

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `selected` | string (uuid)[] | да | Отмеченные выпускники |

### `locals`

```json
[
  {
    "name": "toggle",
    "label": "☑️ Отметить выпускника",
    "description": "Добавляет выпускника в выбор или убирает из него.",
    "input": {
      "type": "object",
      "properties": {
        "userId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор выпускника"
        }
      },
      "required": [
        "userId"
      ],
      "$schema": "http://json-schema.org/draft-07/schema#"
    }
  },
  {
    "name": "selectAll",
    "label": "☑️ Отметить всех",
    "description": "Отмечает всех выпускников списка."
  }
]
```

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

- [Пересмотр выпускников](../../open-school/stream/listAlumniReview.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Пересмотр выпускников](reviewAlumni.md)

#### Ведёт на экран

- [Пора пересмотреть выпускников](alumniReviewDue.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/alumniReview/dismiss"></a>🚪 Убрать выбранных `dismiss` | Убирает отмеченных выпускников из группы студентов; вернуться они смогут по ссылке с заявкой. | hint: Вывести отмеченных выпускников из группы студентов | → Вызывает UC: [Убрать выпускников из группы](../../open-school/stream/dismissAlumni.md) |
| <a id="openSchoolUi/streams/alumniReview/keep"></a>✅ Оставить выбранных `keep` | Оставляет отмеченных выпускников в группе: следующий вопрос о них — через срок пересмотра. | hint: Оставить отмеченных выпускников в группе студентов | → Вызывает UC: [Оставить выпускников в группе](../../open-school/stream/keepAlumni.md) |
| <a id="openSchoolUi/streams/alumniReview/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться к общему входу |  |

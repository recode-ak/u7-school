<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getCourseByModule"></a>
# Курс модуля

Вид: UC (`useCase`) · id: `open-school/course/getCourseByModule` · поставщик: `dmg-core`

Курс, в программу которого входит модуль, любого статуса; модуль вне курсов — пусто.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `title` | string | да | Заголовок курса |
| `description` | string | да | Описание курса |
| `authorId` | string (uuid) | да | Идентификатор автора |
| `status` | "draft" \| "published" \| "archived" | да | Статус курса: черновик, опубликован, в архиве |
| `moduleIds` | string (uuid)[] | да | Программа: модули по порядку прохождения |
| `stages` | object[] | да | Этапы курса по порядку прохождения |
| `stages[].title` | string | да | Заголовок этапа |
| `stages[].track` | string | нет | Трек этапа: tech, design |
| `stages[].moduleIds` | string[] | да | Модули этапа в порядке прохождения |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | да | Версия сущности (оптимистичная блокировка) |

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

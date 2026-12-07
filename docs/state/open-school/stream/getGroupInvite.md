<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getGroupInvite"></a>
# Ссылка в группу студентов

Вид: UC (`useCase`) · id: `open-school/stream/getGroupInvite` · поставщик: `dmg-core` · открыт человеку

Ссылка школы на группу студентов — для кнопки «Войти в группу» у того, у кого есть основание остаться в группе.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

_Полей нет._

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `inviteUrl` | string | нет | Ссылка на группу студентов школы |

## Связи

### Исходящие

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Читает UC

- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
- [✅ Запись прошла](../../openSchoolUi/streams/streamEnrolled.md)

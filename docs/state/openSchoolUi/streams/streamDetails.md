<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamDetails"></a>
# 📋 Детали потока

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamDetails` · поставщик: `dmg-ui`

Расширенная информация потока: цель, результат, правила, аудитория и дополнения; заполненные поля.

## Свойства

- `hint`: Цель, результат и правила потока словами
- `locals`: []
- `exits`: []
- `examples`: filled, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Поток](viewStream.md)

#### Ведёт на экран

- [📋 Детали](streamCard.md#openSchoolUi/streams/streamCard/details)

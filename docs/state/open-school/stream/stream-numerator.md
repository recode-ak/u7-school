<!-- dmg-core docs gen — не править -->

# Нумератор потоков школы

Вид: Агрегат (`aggregate`) · id: `open-school/stream/stream-numerator`

Последний номер потока, выданный системой: один счёт на школу, сквозной по модулям курсов.

Код: `platform/domain/src/stream/stream-numerator/stream-numerator.ar.ts`

## Связи

- ← Работает с агрегатом: [Номер следующего потока](getNextStreamNumber.md)

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `lastNumber` | integer | нет | последнего выданного номера потока |

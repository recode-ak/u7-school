<!-- dmg-core docs gen — не править -->

# Попытки ввода кодового слова

Вид: Агрегат (`aggregate`) · id: `open-school/stream/enrollment-attempt`

Счёт неверных кодовых слов одной пары «человек + поток» и блокировка записи после исчерпания попыток.

Код: `platform/domain/src/stream/enrollment-attempt/enrollment-attempt.ar.ts`

## Связи

- ← Работает с агрегатом: [Попытки записаться на поток](getEnrollmentAttempts.md)

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `streamId` | string (uuid) | да | Идентификатор потока |
| `failures` | integer | да | неверных слов в серии |
| `lastFailureAt` | integer | нет | Время последнего неверного слова |
| `lockedUntil` | integer | нет | Время окончания блокировки записи |

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/user"></a>
# Пользователь

Вид: Агрегат (`aggregate`) · id: `open-school/user/user` · поставщик: `dmg-core`

Учётная запись пользователя школы: профиль и роли.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `name` | string | да | Имя пользователя |
| `telegramId` | integer | да | telegramId пользователя |
| `roles` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN"[] | да | Роли пользователя в порядке выдачи |
| `nick` | string | нет | Ник в Telegram |
| `timeZone` | string | нет | Часовая зона (имя IANA) |

## Связи

### Входящие

#### Работает с агрегатом

- [Добавить роль пользователю](addRoleToUser.md)
- [Адреса Telegram пользователей](getTelegramAddresses.md)
- [Получить пользователя](getUser.md)
- [Найти пользователя по Telegram ID](getUserByTelegramId.md)
- [Пользователи по списку UUID](getUsersByIds.md)
- [Войти в сообщество](joinCommunity.md)
- [Выйти из сообщества](leaveCommunity.md)
- [Список пользователей](listUsers.md)
- [Зарегистрировать гостя](registerGuest.md)
- [Снять роль у пользователя](removeRoleFromUser.md)

## Состав

| Вид | Узлов |
|---|---|
| Доменное правило | 1 |
| [Ошибка](../../errors.md#open-school/user) | 2 |

## Доменное правило

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/user/user/telegramIdFree"></a>Telegram ID свободен `telegramIdFree` | Регистрация гостя возможна, только если этот telegramId ещё не занят другим пользователем. |  | → Отказывает ошибкой: [Этот Telegram ID уже занят](../../errors.md#open-school/user/user/USER_TELEGRAM_ID_TAKEN)<br>← Проверяет правило: [Зарегистрировать гостя](registerGuest.md) |

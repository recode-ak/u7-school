<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user"></a>
# Пользователи

Вид: Модуль (`module`) · id: `open-school/user` · поставщик: `dmg-core`

Def: `platform/domain/src/user/user.module.ts`

Учётные записи пользователей школы и их роли.

## Свойства

- `external`: false

## Связи

### Входящие

#### Зависит от

- [Курсы](../course/index.md)
- [Взаимные проверки](../peer-review/index.md)
- [Анкеты](../questionnaire/index.md)
- [Потоки](../stream/index.md)
- [Желания](../wish/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 1 |
| UC | 10 |
| Доменное правило | 1 |
| [Ошибка](../../errors.md#open-school/user) | 2 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Пользователь](user.md) `user` | Учётная запись пользователя школы: профиль и роли. |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Добавить роль пользователю](addRoleToUser.md) `addRoleToUser` | Добавляет роль пользователю; роль уже есть — состояние не меняется. | exposed: false; type: command; callers: user; personal: false |
| [Адреса Telegram пользователей](getTelegramAddresses.md) `getTelegramAddresses` | У каких из переданных пользователей известен telegramId, и каков он, — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Получить пользователя](getUser.md) `getUser` | Профиль пользователя по UUID; нет пользователя — USER_NOT_FOUND. | exposed: false; type: query; callers: guest, user, system; personal: false |
| [Найти пользователя по Telegram ID](getUserByTelegramId.md) `getUserByTelegramId` | Профиль пользователя по telegramId; нет пользователя — USER_NOT_FOUND. | exposed: false; type: query; callers: guest, user, system; personal: false |
| [Пользователи по списку UUID](getUsersByIds.md) `getUsersByIds` | Профили пользователей одним запросом; ненайденные пропускаются, порядок — как во входе. | exposed: false; type: query; callers: guest, user, system; personal: false |
| [Войти в сообщество](joinCommunity.md) `joinCommunity` | Выдаёт роль сообщества (вход из канала сообщества); повтор состояние не меняет. | exposed: false; type: command; callers: system; personal: false |
| [Выйти из сообщества](leaveCommunity.md) `leaveCommunity` | Снимает роль сообщества (выход из канала); нет роли — состояние не меняется. | exposed: false; type: command; callers: system; personal: false |
| [Список пользователей](listUsers.md) `listUsers` | Пользователи с фильтрами по роли, имени и telegramId, сортировкой и лимитом; по умолчанию — 20 последних созданных. | exposed: false; type: query; callers: guest, user, system; personal: false |
| [Зарегистрировать гостя](registerGuest.md) `registerGuest` | Создаёт пользователя с ролью GUEST на свободный telegramId: имя и необязательный ник. | exposed: false; type: command; callers: user; personal: false |
| [Снять роль у пользователя](removeRoleFromUser.md) `removeRoleFromUser` | Снимает роль у пользователя; без ролей он остаётся гостем, отсутствующая роль состояние не меняет. | exposed: false; type: command; callers: user; personal: false |

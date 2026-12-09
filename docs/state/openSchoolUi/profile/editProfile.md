<!-- dmg-core docs gen — не править -->

# Настройки профиля

Вид: Сторис (`story`) · id: `openSchoolUi/profile/editProfile`

Человек задаёт свой часовой пояс из списка городов или сбрасывает его к зоне школы.

Код: `platform/ui/src/profile/edit-profile/edit-profile.story.ts`

## Вход

- Старт: [⚙️ Настройки](profileSettings.md)
- Действие [⚙️ Настройки](profile.md#settings) на экране [👤 Профиль](profile.md) → [⚙️ Настройки](profileSettings.md)

## Связи

- → Включает: [⚙️ Настройки](profileSettings.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Профиль](viewProfile.md)

## Свойства

- `hint`: Настрой, по какому времени показывать тебе даты
- `callers`: user
- `goal`: чтобы настроить, как приложение показывает мне время

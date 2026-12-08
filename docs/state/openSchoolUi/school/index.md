<!-- dmg-core docs gen — не править -->

# Школа

Вид: UI-модуль (`uiModule`) · id: `openSchoolUi/school`

Визитная карточка школы: контакты, отзывы о менторах и сообщество.

Код: `platform/ui/src/school/school.ui-module.ts`

## Состав

| Вид | Узлов |
|---|---|
| Сторис | 1 |
| Экран | 4 |
| Действие экрана | 7 |

## Сторис

| Узел | Описание | Свойства |
|---|---|---|
| [Знакомство со школой](exploreSchool.md) `exploreSchool` | Человек смотрит визитную карточку школы, её контакты и отзывы о менторах. | hint: Кто мы, где учим и что говорят выпускники; callers: user; goal: чтобы узнать школу и решить, где учиться; start: openSchoolUi/school/schoolHub |

## Экран

| Узел | Описание | Свойства |
|---|---|---|
| [Сообщество школы](schoolCommunity.md) `schoolCommunity` | Что даёт сообщество школы и ссылка на группу. | examples: full |
| [Школа](schoolHub.md) `schoolHub` | Визитная карточка школы: описание, менторы; вход в сообщество. | examples: full, noMentors |
| [О школе](schoolInfo.md) `schoolInfo` | Адрес и контакты школы. | examples: withSite, noSite |
| [Отзывы о школе](schoolReviews.md) `schoolReviews` | Отзывы студентов о менторах в потоках школы. | examples: empty, single, middle, unknownNames |

## Свойства

- `section`: true

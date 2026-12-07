<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/school"></a>
# Школа

Вид: UI-модуль (`uiModule`) · id: `openSchoolUi/school` · поставщик: `dmg-ui`

Визитная карточка школы: контакты, отзывы о менторах и сообщество.

## Свойства

- `section`: true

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
| [Сообщество школы](schoolCommunity.md) `schoolCommunity` | Что даёт сообщество школы и ссылка на группу. | locals: []; exits: []; examples: full |
| [Школа](schoolHub.md) `schoolHub` | Визитная карточка школы: описание, менторы; вход в сообщество. | locals: []; examples: full, noMentors |
| [О школе](schoolInfo.md) `schoolInfo` | Адрес и контакты школы. | locals: []; exits: []; examples: withSite, noSite |
| [Отзывы о школе](schoolReviews.md) `schoolReviews` | Отзывы студентов о менторах в потоках школы. | locals: []; exits: []; examples: empty, single, middle, unknownNames |

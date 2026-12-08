<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/wish"></a>
# Желания

Вид: Модуль (`module`) · id: `open-school/wish` · поставщик: `dmg-core`

Def: `platform/domain/src/wish/wish.module.ts`

Желания пользователей пройти курс или модуль: фиксация сразу или после анкеты, отмена и реализация зачислением на поток.

## Свойства

- `external`: false

## Связи

### Исходящие

#### Зависит от

- [Курсы](../course/index.md)
- [Анкеты](../questionnaire/index.md)
- [Потоки](../stream/index.md)
- [Пользователи](../user/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 1 |
| UC | 4 |
| Реакция на событие | 5 |
| Доменное правило | 4 |
| [Событие](../../events.md#open-school/wish) | 2 |
| [Ошибка](../../errors.md#open-school/wish) | 10 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Желание](wish.md) `wish` | Желание пользователя пройти курс или модуль: фиксируется сразу или после анкеты, затем отменяется или реализуется зачислением на поток. |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Отменить желание](cancelWish.md) `cancelWish` | Отменяет текущее желание пользователя на курс или модуль: выраженное или подтверждённое. | exposed: false; type: command; callers: user; personal: false |
| [Выразить желание пройти курс](createCourseWish.md) `createCourseWish` | Фиксирует желание пользователя пройти курс: сразу или после анкеты, если у курса есть пул анкеты. | exposed: false; type: command; callers: user; personal: false |
| [Выразить желание пройти модуль](createModuleWish.md) `createModuleWish` | Фиксирует желание пользователя пройти отдельный модуль опубликованного курса. | exposed: false; type: command; callers: user; personal: false |
| [Мои желания](listUserWishes.md) `listUserWishes` | Все желания вызывающего пользователя: любые статусы, курсы и модули. | exposed: false; type: query; callers: user; personal: false |

## Реакция на событие

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/wish/abandonWish"></a>Пометить желание брошенным по прерыванию анкеты `abandonWish` | Когда анкета курса прервана (таймаут или решение пользователя), его ожидающее анкету желание на этот курс становится брошенным; остальные желания и чужие анкеты не затрагиваются. |  | → Подписана на: [Анкета прервана](../../events.md#open-school/questionnaire/questionnaire/abandoned)<br>→ Работает с агрегатом: [Желание](wish.md) |
| <a id="open-school/wish/confirmWish"></a>Подтвердить желание по завершении анкеты `confirmWish` | Когда пользователь завершил анкету курса, его ожидающее анкету желание на этот курс становится подтверждённым; остальные желания и чужие анкеты не затрагиваются. |  | → Публикует: [Желание подтверждено](../../events.md#open-school/wish/wish/confirmed)<br>→ Подписана на: [Анкета завершена](../../events.md#open-school/questionnaire/questionnaire/completed)<br>→ Работает с агрегатом: [Желание](wish.md) |
| <a id="open-school/wish/fulfillWish"></a>Отметить желание реализованным `fulfillWish` | Когда студент зачислен на поток или его заявку в идущий поток приняли, его желания пройти курс этого модуля или сам модуль становятся реализованными; остальные желания не меняются. |  | → Вызывает UC: [Курсы, включающие модуль](../course/getCoursesIncludingModule.md), [Тот же модуль](../course/getSameModules.md)<br>→ Подписана на: [Студент зачислен](../../events.md#open-school/stream/student/enrolled), [Заявка в идущий поток принята](../../events.md#open-school/stream/student/requestApproved)<br>→ Работает с агрегатом: [Желание](wish.md) |
| <a id="open-school/wish/inviteWishers"></a>Пригласить желающих при открытии набора `inviteWishers` | Когда создан поток, желающие пройти его курс (если модуль стартовый) или сам модуль получают приглашение на поток; без telegramId приглашение пропускается с предупреждением. |  | → Вызывает UC: [Курсы, начинающиеся с модуля](../course/getCoursesStartingWithModule.md), [Тот же модуль](../course/getSameModules.md), [Наличие потока](../stream/getStreamPresence.md), [Адреса Telegram пользователей](../user/getTelegramAddresses.md)<br>→ Публикует: [Желающий приглашён на поток](../../events.md#open-school/wish/wish/invited)<br>→ Подписана на: [Поток создан](../../events.md#open-school/stream/stream/created)<br>→ Работает с агрегатом: [Желание](wish.md) |
| <a id="open-school/wish/wishFromNextChoice"></a>Желание по выбору «что дальше» `wishFromNextChoice` | Когда выпускник выбрал «учиться дальше» или «повторить», появляется желание пройти следующий или тот же модуль — при открытии набора придёт приглашение; смена выбора отменяет желание прошлого выбора, выраженные самим желания не меняются. |  | → Вызывает UC: [Место модуля в курсе](../course/getModulePlace.md)<br>→ Подписана на: [Студент выбрал, что дальше](../../events.md#open-school/stream/student/nextPreferenceChosen)<br>→ Работает с агрегатом: [Желание](wish.md) |

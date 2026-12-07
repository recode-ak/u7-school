<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamNext"></a>
# 🤔 Что дальше?

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamNext` · поставщик: `dmg-ui`

Выбор выпускника после потока: учиться дальше, повторить модуль или пока не решать; показывает исход записи и текущий выбор.

## Свойства

- `hint`: Остаться в группе студентов или уйти — реши сам
- `locals`: []
- `exits`: []
- `examples`: advanced, lastModule, advancedChosen, notAdvanced, unfinished, studying, abandoned, notEnrolled

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

## Связи

### Исходящие

#### Перехватывает ошибку

- [«Дальше» доступно только при итоге «Пройден».](../../errors.md#open-school/stream/student/STUDENT_NEXT_NOT_ALLOWED)
- [Выбор «что дальше» — только после завершения потока](../../errors.md#open-school/stream/student/STUDENT_NOT_COMPLETED)

#### Читает UC

- [Модуль](../../open-school/course/getModule.md)
- [Место модуля в курсе](../../open-school/course/getModulePlace.md)
- [Поток](../../open-school/stream/getStream.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)

### Входящие

#### Включает

- [Что дальше?](chooseNext.md)

#### Ведёт на экран

- [🤔 Что дальше?](streamCard.md#openSchoolUi/streams/streamCard/chooseNext)

#### Ведёт на экран

- [🎓 Итог по модулю](studyOutcome.md)
- [🎓 Итог по модулю изменён](studyOutcomeChanged.md)
- [⏳ Тема потока скоро удалится](topicRemovalSoon.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 4 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamNext/toStream"></a>К потоку `toStream` | Возврат в карточку потока. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamNext/undecided"></a>🤔 Пока не решил `undecided` | Записывает выбор «пока не решил» — желание прошлого выбора отменяется; доступно после любого исхода завершённой записи. | hint: Останешься в группе, пока жива тема потока; приглашений не будет | → Вызывает UC: [Выбрать, что дальше](../../open-school/stream/setNextPreference.md)<br>→ Ведёт на экран: [✅ Выбор записан](streamNextChosen.md) |
| <a id="openSchoolUi/streams/streamNext/wantsNext"></a>🎯 Хочу учиться дальше `wantsNext` | Записывает выбор «учиться дальше» — появится желание следующего модуля курса и приглашение при открытии набора; доступно только при итоге «пройден». | hint: Приглашение на следующий модуль курса — останешься в группе студентов | → Вызывает UC: [Выбрать, что дальше](../../open-school/stream/setNextPreference.md)<br>→ Ведёт на экран: [✅ Выбор записан](streamNextChosen.md) |
| <a id="openSchoolUi/streams/streamNext/wantsRepeat"></a>🔁 Хочу повторить `wantsRepeat` | Записывает выбор «повторить модуль» — появится желание этого модуля и приглашение при открытии набора; доступно после любого исхода завершённой записи. | hint: Приглашение в следующий поток этого модуля — останешься в группе студентов | → Вызывает UC: [Выбрать, что дальше](../../open-school/stream/setNextPreference.md)<br>→ Ведёт на экран: [✅ Выбор записан](streamNextChosen.md) |

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamCompare"></a>
# 📋 Сравнение студентов

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamCompare` · поставщик: `dmg-ui`

Таблица студентов потока: значок положения, имя и процент прогресса, заметка о паузе или ожидании итога; три сортировки (по состоянию, по прогрессу, по последнему занятию), легенда значков показанной страницы, листание по 20 и переключатель выбывших. Кнопок на студента нет, «К студентам» ведёт на карточку. Видят все.

## Свойства

- `hint`: Сравни студентов потока в одной таблице
- `locals`: []
- `exits`: []
- `examples`: standing, progress, activity, paged, leftShown, longest, allLeft, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `sort` | "standing" \| "progress" \| "activity" | нет | Сортировка: по состоянию (порядок домена), по прогрессу, по последнему занятию; нет — по состоянию |
| `showLeft` | boolean | нет | Показать выбывших студентов; нет — скрыты |
| `page` | integer | нет | Номер страницы, с нуля; нет — первая |

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Прогресс студентов потока](../../open-school/stream/getStreamProgress.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Студенты потока](viewStreamStudents.md)

#### Ведёт на экран

- [📋 Сравнить всех](streamStudents.md#openSchoolUi/streams/streamStudents/compare)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 8 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamCompare/hideLeft"></a>🙈 Скрыть выбывших `hideLeft` | Таблица без выбывших; страница сбрасывается. | hint: Убрать выбывших из таблицы |  |
| <a id="openSchoolUi/streams/streamCompare/next"></a>След. ▶️ `next` | Следующая страница с той же сортировкой и фильтром. | hint: Показать следующих студентов |  |
| <a id="openSchoolUi/streams/streamCompare/prev"></a>◀️ Пред. `prev` | Предыдущая страница с той же сортировкой и фильтром. | hint: Вернуться к предыдущим студентам |  |
| <a id="openSchoolUi/streams/streamCompare/showLeft"></a>🚪 Показать выбывших `showLeft` | Таблица вместе с выбывшими; страница сбрасывается. | hint: Посмотреть и тех, кто выбыл из потока |  |
| <a id="openSchoolUi/streams/streamCompare/sortActivity"></a>📅 По последнему занятию `sortActivity` | Не начавшие и давно не занимавшиеся выше; итоги и выбывшие в конце; текущая сортировка скрыта. | hint: Сначала те, кто давно не занимался |  |
| <a id="openSchoolUi/streams/streamCompare/sortProgress"></a>📈 По прогрессу `sortProgress` | Процент прогресса по убыванию; текущая сортировка скрыта. | hint: Сначала продвинувшиеся дальше всех |  |
| <a id="openSchoolUi/streams/streamCompare/sortStanding"></a>↕️ По состоянию `sortStanding` | Порядок домена; текущая сортировка скрыта. | hint: Сначала тем, кому внимание нужнее |  |
| <a id="openSchoolUi/streams/streamCompare/toStudents"></a>⬅️ К студентам `toStudents` | Возврат к карточке студентов с тем же фильтром. | hint: Вернуться к карточке студента | → Ведёт на экран: [👥 Студенты](streamStudents.md) |

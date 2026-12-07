<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamModulePick"></a>
# 📦 Модуль потока

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamModulePick` · поставщик: `dmg-ui`

Опубликованные модули курсов строками: выбор модуля ведёт на форму нового потока; список можно обновить, выйти — к «Моим потокам».

## Свойства

- `hint`: Выбери модуль, по которому откроется поток
- `locals`: []
- `exits`: []
- `examples`: modules, empty

### `params`

_Полей нет._

## Связи

### Исходящие

#### Читает UC

- [Модули](../../open-school/course/listModules.md)

### Входящие

#### Открывает экран

- [Новый поток](../../index.md#openSchoolBot/enter-newStream)

#### Вход

- [Бот платформы](../../index.md#openSchoolBot)

#### Включает

- [Новый поток](newStream.md)

#### Ведёт на экран

- [➕ Создать поток](../mentoring/mentorStreams.md#openSchoolUi/mentoring/mentorStreams/create)
- [⬅️ Другой модуль](streamCreate.md#openSchoolUi/streams/streamCreate/otherModule)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamModulePick/myStreams"></a>📋 Мои потоки `myStreams` | Список потоков ментора. | hint: Вернуться к списку своих потоков | → Ведёт на экран: [📋 Мои потоки](../mentoring/mentorStreams.md) |
| <a id="openSchoolUi/streams/streamModulePick/pick"></a>Выбрать модуль `pick` | Форма нового потока по модулю из строки списка. | hint: Выбери модуль — поток возьмёт из него описание и правила; input: { moduleId: string (uuid) } | → Ведёт на экран: [📝 Новый поток](streamCreate.md) |
| <a id="openSchoolUi/streams/streamModulePick/refresh"></a>🔄 Обновить список `refresh` | Перечитывает опубликованные модули. | hint: Перечитать список модулей |  |

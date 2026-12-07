<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/studyHub"></a>
# 🎓 Моя учёба

Вид: Экран (`screen`) · id: `openSchoolUi/learning/studyHub` · поставщик: `dmg-ui`

Хаб учёбы: что человек делает в своих записях. Запись выбирает правило по порядку: `all` — список всех потоков, где человек был студентом, брошенные и снятые тоже, и в ответе они уже идут живой первой, затем свежие сверху; `streamId` из его записей — эта запись; есть живая запись — она открывается сама, без списка; запись одна — она; записей несколько и живой нет — список; записей нет — «не записан» и «📚 Потоки». Одна строка на поток: повторная запись того же потока в списке не появляется второй строкой. Состояние записи: учится — есть текущий шаг; программа пройдена, итога нет — ждёт итог ментора; итог — «пройден» / «пройден, но не освоен» / «не пройден»; к итогу добавляется «поток завершён», когда поток закрыт; ушёл — сам или снят ментором. Занятие: блок занятия есть только у живой записи со шагом; идёт — есть открытое занятие, и тогда «Продолжить занятие» и «Завершить занятие»; занятия нет — «Начать занятие»; окно возврата — последнее занятие закрыто по таймеру и срок возврата не истёк, — ещё «Вернуть занятие»; восстановленное занятие «последним» не считается. У остальных состояний — чтение: программа модуля и карточка потока. «🗂 Мои потоки» — когда потоков больше одного. «✍️ Написать отзывы» — когда у человека открыто окно о нём самом (человек — субъект окна) с адресатами: дверь не зависит от выбранной записи и режима, а отказ чтения окон скрывает только её.

## Свойства

- `hint`: Твоя учёба: текущий шаг, программа модуля и твои потоки
- `locals`: []
- `examples`: sessionNone, sessionOpen, sessionTimedOut, sessionLast, sessionReconstructed, waiting, programDone, advanced, notAdvanced, unfinished, streamEnded, left, all, withReviews, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | нет | Показать запись этого потока из списка; нет — правило выбора записи |
| `all` | boolean | нет | Показать список всех потоков человека; нет — правило выбора записи |

### `exits`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Открываю главное меню."
  }
]
```

## Связи

### Исходящие

#### Перехватывает ошибку

- [Возвращать нечего: занятие не было закрыто по таймеру.](../../errors.md#open-school/stream/student/STUDENT_NOTHING_TO_RETURN)
- [Вернуть занятие уже нельзя: прошло больше 3 часов. Начни новое — «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_RETURN_EXPIRED)
- [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_SESSION_NOT_OPEN)
- [Ты уже начал новое занятие — прошлое вернуть нельзя.](../../errors.md#open-school/stream/student/STUDENT_SESSION_SUPERSEDED)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Читает UC

- [Мои кампании отзывов](../../open-school/peer-review/getMyCampaigns.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)
- [Мои записи](../../open-school/stream/listOwnStudents.md)

### Входящие

#### Открывает экран

- [Моя учёба](../../index.md#openSchoolBot/enter-study)

#### Вход

- [Бот платформы](../../index.md#openSchoolBot)

#### Включает

- [Моя учёба](myStudy.md)

#### Ведёт на экран

- [🎓 Моя учёба](../home/homeMenu.md#openSchoolUi/home/homeMenu/study)
- [🎓 Моя учёба](programStep.md#openSchoolUi/learning/programStep/toStudy)
- [⏹ Завершить занятие](stepDone.md#openSchoolUi/learning/stepDone/end)
- [🎓 Моя учёба](stepDone.md#openSchoolUi/learning/stepDone/toStudy)
- [⏹ Завершить занятие](studyHub.md#openSchoolUi/learning/studyHub/endSession)
- [Открыть поток](studyHub.md#openSchoolUi/learning/studyHub/open)
- [🗂 Мои потоки](studyHub.md#openSchoolUi/learning/studyHub/toAll)
- [⬅️ К учёбе](studyProgress.md#openSchoolUi/learning/studyProgress/toStudy)
- [⏹ Завершить занятие](studyStep.md#openSchoolUi/learning/studyStep/end)
- [🎓 Моя учёба](studyStep.md#openSchoolUi/learning/studyStep/toStudy)

#### Ведёт на экран

- [Занятие скоро закроется](sessionReminder.md)
- [Занятие закрыто по таймеру](sessionTimedOut.md)

#### Направляет исход

- [Запись на поток](../streams/enrollInStream.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 12 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/studyHub/endSession"></a>⏹ Завершить занятие `endSession` | Закрывает идущее занятие; итог — в хабе. | hint: Закончить занятие, время перестанет идти | → Вызывает UC: [Закончить занятие](../../open-school/stream/endSession.md)<br>→ Ведёт на экран: [🎓 Моя учёба](studyHub.md) |
| <a id="openSchoolUi/learning/studyHub/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/learning/studyHub/open"></a>Открыть поток `open` | Открывает запись потока из строки списка. | hint: Выбери поток — увидишь свою запись в нём; input: { streamId: string (uuid) } | → Ведёт на экран: [🎓 Моя учёба](studyHub.md) |
| <a id="openSchoolUi/learning/studyHub/resumeSession"></a>▶️ Продолжить занятие `resumeSession` | Продолжает занятие — идущее или начатое без шагов: текущий шаг учащегося. | hint: Продолжить занятие с текущего шага | → Вызывает UC: [Начать занятие](../../open-school/stream/startSession.md)<br>→ Ведёт на экран: [Шаг занятия](studyStep.md) |
| <a id="openSchoolUi/learning/studyHub/returnSession"></a>↩️ Вернуть занятие `returnSession` | Возвращает закрытое по таймеру занятие, пока не прошёл срок возврата. | hint: Занятие закрылось само, а ты занимался — вернуть его | → Вызывает UC: [Вернуть занятие](../../open-school/stream/returnSession.md)<br>→ Ведёт на экран: [Шаг занятия](studyStep.md) |
| <a id="openSchoolUi/learning/studyHub/startSession"></a>▶️ Начать занятие `startSession` | Открывает занятие и текущий шаг учащегося. | hint: Начать занятие и открыть текущий шаг | → Вызывает UC: [Начать занятие](../../open-school/stream/startSession.md)<br>→ Ведёт на экран: [Шаг занятия](studyStep.md) |
| <a id="openSchoolUi/learning/studyHub/toAll"></a>🗂 Мои потоки `toAll` | Список всех записей человека, включая закрытые. | hint: Посмотреть остальные свои потоки | → Ведёт на экран: [🎓 Моя учёба](studyHub.md) |
| <a id="openSchoolUi/learning/studyHub/toProgram"></a>📖 Программа модуля `toProgram` | Программа модуля потока: проекты, уроки и шаги. | hint: Посмотреть, что ещё предстоит пройти | → Ведёт на экран: [📖 Программа модуля](streamProgram.md) |
| <a id="openSchoolUi/learning/studyHub/toProgress"></a>📊 Мой прогресс `toProgress` | Прогресс этой записи: шаги, проекты, текущий этап и темп. Есть у записи любого состояния. | hint: Сколько пройдено и как идёт учёба | → Ведёт на экран: [📊 Прогресс студента](studyProgress.md) |
| <a id="openSchoolUi/learning/studyHub/toStream"></a>📋 Поток `toStream` | Карточка потока своей записи — когда учёба кончилась (программа пройдена, итог, ушёл); у итога там «Что дальше?». Учащемуся — через «Мой прогресс». | hint: Карточка потока: что дальше, участники и отзывы | → Ведёт на экран: [Карточка потока](../streams/streamCard.md) |
| <a id="openSchoolUi/learning/studyHub/toStreams"></a>📚 Потоки `toStreams` | Каталог потоков школы — записи ещё нет. | hint: Выбрать поток и записаться на него | → Ведёт на экран: [📚 Потоки курсов](../streams/streamCatalog.md) |
| <a id="openSchoolUi/learning/studyHub/writeReviews"></a>✍️ Написать отзывы `writeReviews` | Хаб отзывов: открытые окна, где человек пишет отзывы ментору и одногруппникам. | hint: Открыто окно отзывов — расскажи о менторе и одногруппниках | → Ведёт на экран: [💬 Мои отзывы](../peer-review/reviewHub.md) |

<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/studyStep"></a>
# Шаг занятия

Вид: Экран (`screen`) · id: `openSchoolUi/learning/studyStep` · поставщик: `dmg-ui`

Шаг в занятии: крошки до урока, место шага, статус, полоса урока и тело — как у шага программы, но действия — только прохождения. Данные — те же, что у `programStep`: `contentSnapshot` из `GetStreamUcDef`, прогресс — `GetStudentProgressUcDef`, тело — `GetStreamStepUcDef`, запись — `GetStudentInStreamUcDef`. Текущий шаг живой записи: занятие идёт — «Выполнено» (`completeStep`, переход по уровню завершения) и «Завершить занятие»; занятия нет — «Начать занятие», шаг остаётся. Не текущий шаг (устаревшая кнопка, повтор отметки) — «К текущему шагу» в занятии; текущего нет (программа пройдена, запись закрыта) или шага нет — «Моя учёба». Ментор и гость сюда не ходят: им данных прохождения нет.

## Свойства

- `hint`: Шаг в занятии: прочитать и отметить выполненным
- `locals`: []
- `exits`: []
- `examples`: inSession, noSession, notCurrent, finished, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `projectId` | string (uuid) | да | Идентификатор проекта |
| `lessonId` | string (uuid) | да | Идентификатор урока |
| `stepId` | string (uuid) | да | Идентификатор шага |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_SESSION_NOT_OPEN)
- [Сначала начни занятие — шаг отмечается только внутри занятия.](../../errors.md#open-school/stream/student/STUDENT_SESSION_REQUIRED)
- [Отметить можно только текущий шаг.](../../errors.md#open-school/stream/student/STUDENT_STEP_NOT_CURRENT)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Шаг потока](../../open-school/stream/getStreamStep.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)

### Входящие

#### Включает

- [Моя учёба](myStudy.md)

#### Ведёт на экран

- [▶️ Начать занятие](stepDone.md#openSchoolUi/learning/stepDone/begin)
- [▶️ Следующий урок](stepDone.md#openSchoolUi/learning/stepDone/nextLesson)
- [▶️ Следующий проект](stepDone.md#openSchoolUi/learning/stepDone/nextProject)
- [▶️ Продолжить занятие](studyHub.md#openSchoolUi/learning/studyHub/resumeSession)
- [↩️ Вернуть занятие](studyHub.md#openSchoolUi/learning/studyHub/returnSession)
- [▶️ Начать занятие](studyHub.md#openSchoolUi/learning/studyHub/startSession)
- [▶️ Начать занятие](studyStep.md#openSchoolUi/learning/studyStep/begin)
- [✅ Выполнено](studyStep.md#openSchoolUi/learning/studyStep/complete)
- [▶️ К текущему шагу](studyStep.md#openSchoolUi/learning/studyStep/toCurrent)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/studyStep/begin"></a>▶️ Начать занятие `begin` | Открывает занятие и остаётся на том же шаге: после него доступно «Выполнено». | hint: Начать занятие, чтобы отмечать шаги | → Вызывает UC: [Начать занятие](../../open-school/stream/startSession.md)<br>→ Ведёт на экран: [Шаг занятия](studyStep.md) |
| <a id="openSchoolUi/learning/studyStep/complete"></a>✅ Выполнено `complete` | Отмечает текущий шаг выполненным: следующий шаг того же урока в занятии или итог урока, проекта, программы. | hint: Отметить шаг выполненным | → Вызывает UC: [Завершить шаг](../../open-school/stream/completeStep.md)<br>→ Ведёт на экран: [Шаг завершён](stepDone.md), [Шаг занятия](studyStep.md) |
| <a id="openSchoolUi/learning/studyStep/end"></a>⏹ Завершить занятие `end` | Закрывает идущее занятие; итог — в хабе учёбы. | hint: Закончить занятие, время перестанет идти | → Вызывает UC: [Закончить занятие](../../open-school/stream/endSession.md)<br>→ Ведёт на экран: [🎓 Моя учёба](studyHub.md) |
| <a id="openSchoolUi/learning/studyStep/toCurrent"></a>▶️ К текущему шагу `toCurrent` | Текущий шаг студента по дереву прогресса — в занятии. | hint: Продолжить с шага, на котором остановился | → Ведёт на экран: [Шаг занятия](studyStep.md) |
| <a id="openSchoolUi/learning/studyStep/toStudy"></a>🎓 Моя учёба `toStudy` | Хаб учёбы своей записи. | hint: К учёбе: занятие, программа и прогресс | → Ведёт на экран: [🎓 Моя учёба](studyHub.md) |

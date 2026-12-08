<!-- dmg-core docs gen — не править -->

# Запись студента в потоке

Вид: UC (`useCase`) · id: `open-school/stream/getStudentInStream` · открыт человеку

Запись вызывающего в потоке с исходом и выбором «что дальше»; записи нет — пусто.

Код: `platform/domain/src/stream/student/uc/get-student-in-stream.uc.ts`, `backend/stream/src/student/uc/get-student-in-stream.uc.ts`

## Связи

- → Работает с агрегатом: [Студент](student.md)
- ← Читает UC: [Урок программы](../../openSchoolUi/learning/programLesson.md), [Проект программы](../../openSchoolUi/learning/programProject.md), [Шаг программы](../../openSchoolUi/learning/programStep.md), [Шаг завершён](../../openSchoolUi/learning/stepDone.md), [📖 Программа модуля](../../openSchoolUi/learning/streamProgram.md), [📊 Прогресс студента](../../openSchoolUi/learning/studyProgress.md), [Шаг занятия](../../openSchoolUi/learning/studyStep.md), [Карточка потока](../../openSchoolUi/streams/streamCard.md), [📝 Запись на поток](../../openSchoolUi/streams/streamEnroll.md), [✅ Запись прошла](../../openSchoolUi/streams/streamEnrolled.md), [🤔 Что дальше?](../../openSchoolUi/streams/streamNext.md), [✅ Выбор записан](../../openSchoolUi/streams/streamNextChosen.md), [⏳ Тема потока скоро удалится](../../openSchoolUi/streams/topicRemovalSoon.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `student` | object (поля — в Def) | нет | Запись вызывающего в потоке |

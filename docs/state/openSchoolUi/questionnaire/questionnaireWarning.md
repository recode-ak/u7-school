<!-- dmg-core docs gen — не править -->

# Анкета скоро закроется

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireWarning`

Анкета долго без ответа: предупреждение, что без продолжения желание не закрепится.

Код: `platform/ui/src/questionnaire/fill-questionnaire/questionnaire-warning.notification.ts`, `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-warning.ncode.ts`, `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire-warning.view.ts`

## Получатели

из payload события, поля `respondentId`

## Связи

- → Ведёт на экран: [Анкета](questionnaire.md)
- → Уведомляется событием: [Анкета приостановлена](../../open-school/questionnaire/events.md#questionnaire/abandonWarning)
- → Читает UC: [Курс](../../open-school/course/getCourse.md), [Получить анкету для респондента](../../open-school/questionnaire/getRespondentView.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: course, noCourse

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `remaining` | integer | да | Сколько вопросов осталось, считая текущий |
| `course` | string | нет | Название курса владельца анкеты; нет — анкета без курса |

<!-- dmg-core docs gen — не править -->

# Анкета закрыта

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireClosed`

Анкета закрыта из-за долгого перерыва: желание не записано, начать заново можно в карточке курса.

Код: `platform/ui/src/questionnaire/fill-questionnaire/questionnaire-closed.notification.ts`, `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-closed.ncode.ts`, `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire-closed.view.ts`

## Получатели

из payload события, поля `respondentId`

## Связи

- → Ведёт на экран: [Желание пройти курс](../courses/courseWish.md)
- → Уведомляется событием: [Анкета прервана](../../open-school/questionnaire/events.md#questionnaire/abandoned)
- → Читает UC: [Курс](../../open-school/course/getCourse.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: course, noCourse

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `course` | string | нет | Название курса владельца анкеты; нет — анкета без курса |

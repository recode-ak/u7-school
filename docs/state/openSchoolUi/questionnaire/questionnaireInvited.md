<!-- dmg-core docs gen — не править -->

# Приглашение на анкету

Вид: Уведомление (`notification`) · id: `openSchoolUi/questionnaire/questionnaireInvited`

Респонденту пришло приглашение пройти короткую анкету: принять или пропустить.

Код: `platform/ui/src/questionnaire/fill-questionnaire/questionnaire-invited.notification.ts`, `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-invited.ncode.ts`, `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire-invited.view.ts`

## Получатели

из payload события, поля `respondentId`

## Связи

- → Ведёт на экран: [Анкета](questionnaire.md)
- → Уведомляется событием: [Респондент приглашён пройти анкету](../../open-school/questionnaire/events.md#questionnaire/invited)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: sample

### `data`

_Полей нет._

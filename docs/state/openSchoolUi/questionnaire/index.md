<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/questionnaire"></a>
# Анкета

Вид: UI-модуль (`uiModule`) · id: `openSchoolUi/questionnaire` · поставщик: `dmg-ui`

Анкета респондента: приглашение, вопросы, итог, напоминания.

## Свойства

- `section`: false

## Состав

| Вид | Узлов |
|---|---|
| Сторис | 1 |
| Экран | 1 |
| Уведомление | 4 |
| Действие экрана | 14 |

## Сторис

| Узел | Описание | Свойства |
|---|---|---|
| [Заполнение анкеты](fillQuestionnaire.md) `fillQuestionnaire` | Респондент принимает приглашение, отвечает на вопросы по одному и получает итог. | hint: Ответь на вопросы анкеты, чтобы желание пройти курс закрепилось; callers: user; goal: чтобы закрепить желание пройти курс; start: openSchoolUi/questionnaire/questionnaire |

## Экран

| Узел | Описание | Свойства |
|---|---|---|
| [Анкета](questionnaire.md) `questionnaire` | Анкета респондента: приглашение, вопросы по одному, итог и закрытая анкета. | hint: Отвечай на вопросы по одному — когда анкета закончится, желание закрепится; primary: write; locals: []; examples: intro, single, multiple, multipleMarked, other, otherMultiple, clarify, returned, returnedMultiple, text, scale, likertInvite, completed, abandoned, longQuestion |

## Уведомление

| Узел | Описание | Свойства |
|---|---|---|
| [Анкета закрыта](questionnaireClosed.md) `questionnaireClosed` | Анкета закрыта из-за долгого перерыва: желание не записано, начать заново можно в карточке курса. | examples: course, noCourse |
| [Продолжим анкету](questionnaireContinue.md) `questionnaireContinue` | Респондент начал анкету и перестал отвечать: напоминание вернуться к вопросам. | examples: course, noCourse |
| [Приглашение на анкету](questionnaireInvited.md) `questionnaireInvited` | Респонденту пришло приглашение пройти короткую анкету: принять или пропустить. | examples: sample |
| [Анкета скоро закроется](questionnaireWarning.md) `questionnaireWarning` | Анкета долго без ответа: предупреждение, что без продолжения желание не закрепится. | examples: course, noCourse |

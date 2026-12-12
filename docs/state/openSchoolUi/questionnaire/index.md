<!-- dmg-core docs gen — не править -->

# Анкета

Карта графа: что есть и кто с кем связан. Логики внутри узлов (ветвления, порядок проверок), значений (сроки, лимиты), текстов интерфейса, вызовов вне графа (скрипты) и тестов здесь нет — они в коде, путь — строка «Код:».

Вид: UI-модуль (`uiModule`) · id: `openSchoolUi/questionnaire`

Анкета респондента: приглашение, вопросы, итог, напоминания.

Код: `platform/ui/src/questionnaire/questionnaire.ui-module.ts`

## Состав

| Вид | Узлов |
|---|---|
| Сторис | 1 |
| Экран | 1 |
| Уведомление | 2 |
| Действие экрана | 14 |

## Сторис

| Узел | Описание | Свойства |
|---|---|---|
| [Заполнение анкеты](fillQuestionnaire.md) `fillQuestionnaire` | Респондент принимает приглашение, отвечает на вопросы по одному и получает итог. | hint: Ответь на вопросы анкеты, чтобы желание пройти курс закрепилось; callers: user; goal: чтобы записать желание пройти курс; start: openSchoolUi/questionnaire/questionnaire |

## Экран

| Узел | Описание | Свойства |
|---|---|---|
| [Анкета](questionnaire.md) `questionnaire` | Анкета респондента: приглашение, вопросы по одному, итог и закрытая анкета. | hint: Отвечай на вопросы по одному — когда анкета закончится, желание будет записано; primary: write; examples: intro, single, multiple, multipleMarked, other, otherMultiple, clarify, returned, returnedMultiple, text, scale, likertInvite, completed, abandoned, longQuestion |

## Уведомление

| Узел | Описание | Свойства |
|---|---|---|
| [Продолжим анкету](questionnaireContinue.md) `questionnaireContinue` | Респондент начал анкету и перестал отвечать: напоминание через сутки и через неделю простоя — ответы сохранены, приглашение на набор только после анкеты. | examples: course, noCourse |
| [Приглашение на анкету](questionnaireInvited.md) `questionnaireInvited` | Респонденту пришло приглашение пройти короткую анкету: принять или пропустить. | examples: sample |

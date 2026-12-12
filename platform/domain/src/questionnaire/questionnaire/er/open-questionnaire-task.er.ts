import { OpenTasksUcDef } from '@o-scl/domain/task/contract';
import { EventReactionDef } from 'dmg-core';
import { QuestionnaireEvents } from '../questionnaire.events';

/**
 * Обычная анкета запущена — дело «Завершить анкету» в «Моих задачах» её
 * респондента. Ключ дела — анкета, `refs` — анкета и курс владельца.
 */
export const OpenQuestionnaireTaskErDef = EventReactionDef.define({
  name: 'openQuestionnaireTask',
  label: 'Открыть задачу «Завершить анкету»',
  description:
    'Когда человек начал обычную анкету (например, по курсу, который хочет пройти), у него в «Моих задачах» появляется дело «Завершить анкету». Приглашения в likert-анкету делом не становятся.',
  on: [QuestionnaireEvents.started],
  touches: [],
  calls: [OpenTasksUcDef],
  emits: [],
});

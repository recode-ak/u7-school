import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import {
  GetRespondentViewUcDef,
  QuestionnaireEvents,
} from '@u7-scl/domain/questionnaire/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReminderFields } from '../shared/questionnaire-data';
import { COURSE_EXAMPLE_TITLE } from '../shared/questionnaire-examples';
import { QuestionnaireScreenDef } from './questionnaire.screen';

/** Анкета простаивает 6 часов: предупреждение, что она скоро закроется; ссылка — экран анкеты. */
export const QuestionnaireWarningNotificationDef = NotificationDef.define({
  name: 'questionnaireWarning',
  label: 'Анкета скоро закроется',
  description:
    'Анкета долго без ответа: предупреждение, что без продолжения желание не закрепится.',
  event: QuestionnaireEvents.abandonWarning,
  recipients: { from: 'payload', fields: ['respondentId'] },
  reads: [GetRespondentViewUcDef, GetCourseUcDef],
  data: v.object(ReminderFields),
  links: () => [QuestionnaireScreenDef],
  examples: {
    course: {
      label: 'Анкета по курсу',
      description: 'Осталось несколько вопросов, курс известен.',
      data: { remaining: 3, course: COURSE_EXAMPLE_TITLE },
    },
    noCourse: {
      label: 'Анкета без курса',
      description: 'Курс владельца не определён: текст без названия.',
      data: { remaining: 3 },
    },
  },
});

import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import { QuestionnaireEvents } from '@u7-scl/domain/questionnaire/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { CourseWishScreenDef } from '../../courses/wish-course/course-wish.screen';
import { ReminderFields } from '../shared/questionnaire-data';
import { COURSE_EXAMPLE_TITLE } from '../shared/questionnaire-examples';

/** Анкета закрыта по простою: желание не записано; ссылка — желание курса, чтобы начать заново. */
export const QuestionnaireClosedNotificationDef = NotificationDef.define({
  name: 'questionnaireClosed',
  label: 'Анкета закрыта',
  description:
    'Анкета закрыта из-за долгого перерыва: желание не записано, начать заново можно в карточке курса.',
  event: QuestionnaireEvents.abandoned,
  recipients: { from: 'payload', fields: ['respondentId'] },
  reads: [GetCourseUcDef],
  data: v.object({ course: ReminderFields.course }),
  links: () => [CourseWishScreenDef],
  examples: {
    course: {
      label: 'Анкета по курсу',
      description: 'Курс известен: в тексте его название и ссылка на желание.',
      data: { course: COURSE_EXAMPLE_TITLE },
    },
    noCourse: {
      label: 'Анкета без курса',
      description:
        'Курс владельца не определён: текст без названия и без ссылок.',
      data: {},
    },
  },
});

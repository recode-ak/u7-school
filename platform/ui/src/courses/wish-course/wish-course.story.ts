import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { FillQuestionnaireStoryDef } from '../../questionnaire/fill-questionnaire/fill-questionnaire.story';
import { CourseWishScreenDef } from './course-wish.screen';

/** Сторис «Желание пройти курс»: один экран; исходов нет, анкета — переход в сторис анкеты, возврат — «Назад» беседы. */
export const WishCourseStoryDef = StoryDef.define({
  name: 'wishCourse',
  label: 'Желание пройти курс',
  description:
    'Человек выражает желание пройти курс, продолжает анкету или отменяет желание.',
  hint: 'Записаться на курс и дождаться набора',
  callers: ['user'],
  goal: 'чтобы пройти курс, когда откроется набор',
  start: CourseWishScreenDef,
  screens: [CourseWishScreenDef],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [FillQuestionnaireStoryDef],
});

import { StoryDef } from 'dmg-ui';
import { CourseWishScreenDef } from './course-wish.screen';

/** Сторис «Желание пройти курс»: один экран; исходы — анкета и главное меню. */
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
  outcomes: {
    questionnaire: {
      label: 'К анкете',
      description: 'Человек пошёл заполнять анкету курса.',
      exits: [CourseWishScreenDef.exits.questionnaire],
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню.',
      exits: [CourseWishScreenDef.exits.mainMenu],
    },
  },
});

import { StoryDef } from 'dmg-ui';
import { AlumniReviewScreenDef } from './alumni-review.screen';
// gen:imports

/**
 * Пересмотр выпускников: организатор открывает список по ссылке уведомления,
 * отмечает людей и убирает их из группы студентов или оставляет. Один экран;
 * выход — главное меню.
 */
export const ReviewAlumniStoryDef = StoryDef.define({
  name: 'reviewAlumni',
  label: 'Пересмотр выпускников',
  description:
    'Организатор школы видит выпускников, которым пора решить судьбу в группе студентов, отмечает людей и убирает их из группы или оставляет.',
  hint: 'Реши, кто остаётся в группе студентов',
  callers: ['user'],
  goal: 'чтобы решить, кто из выпускников остаётся в группе студентов',
  start: AlumniReviewScreenDef,
  screens: [
    AlumniReviewScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Организатор открывает главное меню с экрана пересмотра.',
      exits: [AlumniReviewScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
});

import { StoryDef } from 'dmg-ui';
import { StudyHubScreenDef } from './study-hub.screen';
// gen:imports

/** Корневая сторис учёбы: хаб «Моя учёба» (в Ф1 — заготовка). */
export const MyStudyStoryDef = StoryDef.define({
  name: 'myStudy',
  label: 'Моя учёба',
  description:
    'Человек открывает свою учёбу: хаб с входом в программу (в Ф1 — заготовка корня модуля).',
  hint: 'Открой свою учёбу',
  callers: ['user'],
  goal: 'чтобы перейти к своей учёбе из главного меню',
  start: StudyHubScreenDef,
  screens: [
    StudyHubScreenDef,
    // gen:screens
  ],
  outcomes: {},
});

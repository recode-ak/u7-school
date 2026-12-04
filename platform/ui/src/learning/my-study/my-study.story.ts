import { StoryDef } from 'dmg-ui';
import { StudyHubScreenDef } from './study-hub.screen';
// gen:imports

/** Корневая сторис учёбы: хаб «Моя учёба» (пока без действий). */
export const MyStudyStoryDef = StoryDef.define({
  name: 'myStudy',
  label: 'Моя учёба',
  description: 'Человек открывает свою учёбу: хаб учёбы без действий.',
  hint: 'Открой свою учёбу',
  callers: ['user'],
  goal: 'чтобы открыть хаб своей учёбы',
  start: StudyHubScreenDef,
  screens: [
    StudyHubScreenDef,
    // gen:screens
  ],
  outcomes: {},
});

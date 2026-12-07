import { UiModuleDef } from 'dmg-ui';
import { HomeMenuScreenDef } from './open-menu/home-menu.screen';
import { OpenMenuStoryDef } from './open-menu/open-menu.story';
// gen:imports

/** UI-модуль `home`: главное меню приложения — домашний экран с дверями в разделы школы. */
export const HomeUiModuleDef = UiModuleDef.define({
  name: 'home',
  label: 'Главное меню',
  description:
    'Домашний экран приложения: приветствие и двери в разделы школы по правам человека.',
  screens: [
    HomeMenuScreenDef,
    // gen:screens
  ],
  stories: [
    OpenMenuStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});

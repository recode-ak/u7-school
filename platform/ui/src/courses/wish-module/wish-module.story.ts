import { StoryDef } from 'dmg-ui';
import { ModuleWishScreenDef } from './module-wish.screen';

/** Сторис «Желание пройти модуль»: один экран; исход — главное меню. */
export const WishModuleStoryDef = StoryDef.define({
  name: 'wishModule',
  label: 'Желание пройти модуль',
  description: 'Человек выражает желание пройти модуль или отменяет его.',
  hint: 'Записаться на модуль и дождаться набора',
  callers: ['user'],
  goal: 'чтобы пройти модуль, когда откроется набор',
  start: ModuleWishScreenDef,
  screens: [ModuleWishScreenDef],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню.',
      exits: [ModuleWishScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
});

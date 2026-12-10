import { StoryDef } from 'dmg-ui';
import { TimeZoneScreenDef } from './time-zone.screen';
// gen:imports

/**
 * Часовой пояс профиля: один экран. Исходов нет: выбор и текст с зоной
 * оставляют на экране, уходят «Назад» в карточку.
 */
export const EditProfileStoryDef = StoryDef.define({
  name: 'editProfile',
  label: 'Часовой пояс',
  description:
    'Человек задаёт свой часовой пояс: номером города из списка или зоной IANA текстом.',
  hint: 'Настрой, по какому времени показывать тебе даты',
  callers: ['user'],
  goal: 'чтобы настроить, как приложение показывает мне время',
  start: TimeZoneScreenDef,
  screens: [
    TimeZoneScreenDef,
    // gen:screens
  ],
  outcomes: {},
});

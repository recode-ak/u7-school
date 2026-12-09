import { StoryDef } from 'dmg-ui';
import { ProfileSettingsScreenDef } from './profile-settings.screen';
// gen:imports

/**
 * Настройки профиля: один экран — свой часовой пояс. Исходов нет: выбор и
 * сброс зоны оставляют на экране, уходят «Назад» в карточку.
 */
export const EditProfileStoryDef = StoryDef.define({
  name: 'editProfile',
  label: 'Настройки профиля',
  description:
    'Человек задаёт свой часовой пояс из списка городов или сбрасывает его к зоне школы.',
  hint: 'Настрой, по какому времени показывать тебе даты',
  callers: ['user'],
  goal: 'чтобы настроить, как приложение показывает мне время',
  start: ProfileSettingsScreenDef,
  screens: [
    ProfileSettingsScreenDef,
    // gen:screens
  ],
  outcomes: {},
});

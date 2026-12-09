import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { EditProfileStoryDef } from '../edit-profile/edit-profile.story';
import { WriteMessageStoryDef } from '../write-message/write-message.story';
import { ProfileScreenDef } from './profile.screen';
import { ProfileAuthoringScreenDef } from './profile-authoring.screen';
import { ProfileMentoringScreenDef } from './profile-mentoring.screen';
import { ProfileReviewsScreenDef } from './profile-reviews.screen';
import { ProfileStudyScreenDef } from './profile-study.screen';
// gen:imports

/**
 * Профиль человека: свой — из главного меню, чужой — по адресу с `userId`.
 * Исход «Имя сохранено» возвращает на свою карточку (адрес того же экрана в
 * `after`): человек видит текст выхода и карточку с новым именем. «Настройки» и «Написать» ведут в свои сторис — `leads`.
 */
export const ViewProfileStoryDef = StoryDef.define({
  name: 'viewProfile',
  label: 'Профиль',
  description:
    'Человек смотрит свой или чужой профиль: имя, ник, достижения, потоки и число отзывов; из карточки открываются окна «Учёба», «Менторство», «Авторство» (по достижениям) и экран «Отзывы»; владелец меняет имя и открывает настройки, чужой — связывается и пишет через бота.',
  hint: 'Кто этот человек и как с ним связаться',
  callers: ['user'],
  goal: 'чтобы узнать, кто этот человек, и связаться',
  start: ProfileScreenDef,
  screens: [
    ProfileScreenDef,
    ProfileStudyScreenDef,
    ProfileMentoringScreenDef,
    ProfileAuthoringScreenDef,
    ProfileReviewsScreenDef,
    // gen:screens
  ],
  outcomes: {
    renamed: {
      label: 'Имя сохранено',
      description:
        'Владелец сохранил имя; цель — его же карточка (адрес профиля без userId), с новым именем и без пометки.',
      exits: [ProfileScreenDef.exits.renamed],
      after: ProfileScreenDef.at({}),
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    EditProfileStoryDef,
    WriteMessageStoryDef,
  ],
});

import { UiModuleDef } from 'dmg-ui';
import { EditProfileStoryDef } from './edit-profile/edit-profile.story';
import { ProfileSettingsScreenDef } from './edit-profile/profile-settings.screen';
import { ProfileScreenDef } from './view-profile/profile.screen';
import { ProfileAuthoringScreenDef } from './view-profile/profile-authoring.screen';
import { ProfileMentoringScreenDef } from './view-profile/profile-mentoring.screen';
import { ProfileReviewsScreenDef } from './view-profile/profile-reviews.screen';
import { ProfileStudyScreenDef } from './view-profile/profile-study.screen';
import { ViewProfileStoryDef } from './view-profile/view-profile.story';
// gen:imports

/** UI-модуль `profile`: карточка человека и его настройки. */
export const ProfileUiModuleDef = UiModuleDef.define({
  name: 'profile',
  label: 'Профиль',
  description:
    'Карточка человека — своя и чужая: имя, ник, достижения, потоки, отзывы и связь; своё имя и часовой пояс.',
  screens: [
    ProfileScreenDef,
    ProfileSettingsScreenDef,
    ProfileStudyScreenDef,
    ProfileMentoringScreenDef,
    ProfileAuthoringScreenDef,
    ProfileReviewsScreenDef,
    // gen:screens
  ],
  stories: [
    ViewProfileStoryDef,
    EditProfileStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});

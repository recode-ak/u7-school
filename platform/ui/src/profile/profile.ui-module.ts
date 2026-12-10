import { UiModuleDef } from 'dmg-ui';
import { EditProfileStoryDef } from './edit-profile/edit-profile.story';
import { ProfileSettingsScreenDef } from './edit-profile/profile-settings.screen';
import { ProfileAuthoringScreenDef } from './shared/profile-authoring.screen';
import { ProfileMentoringScreenDef } from './shared/profile-mentoring.screen';
import { ProfileReviewsScreenDef } from './shared/profile-reviews.screen';
import { ViewAuthoringStoryDef } from './view-authoring/view-authoring.story';
import { ViewMentoringStoryDef } from './view-mentoring/view-mentoring.story';
import { ProfileScreenDef } from './view-profile/profile.screen';
import { ViewProfileStoryDef } from './view-profile/view-profile.story';
import { ViewReviewsStoryDef } from './view-reviews/view-reviews.story';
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
    ProfileMentoringScreenDef,
    ProfileAuthoringScreenDef,
    ProfileReviewsScreenDef,
    // gen:screens
  ],
  stories: [
    ViewProfileStoryDef,
    EditProfileStoryDef,
    ViewMentoringStoryDef,
    ViewAuthoringStoryDef,
    ViewReviewsStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});

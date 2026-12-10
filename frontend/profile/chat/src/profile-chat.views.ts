import { ProfileUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { TimeZoneView } from './edit-profile/time-zone.view';
import { ProfileAuthoringView } from './shared/profile-authoring.view';
import { ProfileMentoringView } from './shared/profile-mentoring.view';
import { ProfileReviewsView } from './shared/profile-reviews.view';
import { ProfileView } from './view-profile/profile.view';
// gen:imports

/** Представления модуля `profile` в канале `chat`. */
export const profileChatViews = ChatViews.of(ProfileUiModuleDef, [
  ProfileView,
  TimeZoneView,
  ProfileMentoringView,
  ProfileAuthoringView,
  ProfileReviewsView,
  // gen:views
]);

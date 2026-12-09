import { ProfileUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { ProfileSettingsView } from './edit-profile/profile-settings.view';
import { ProfileView } from './view-profile/profile.view';
import { ProfileAuthoringView } from './view-profile/profile-authoring.view';
import { ProfileMentoringView } from './view-profile/profile-mentoring.view';
import { ProfileReviewsView } from './view-profile/profile-reviews.view';
import { ProfileStudyView } from './view-profile/profile-study.view';
import { ProfileMessageView } from './write-message/profile-message.view';
import { ProfileMessageReceivedView } from './write-message/profile-message-received.view';
import { ProfileMessageSentView } from './write-message/profile-message-sent.view';
import { ProfileReplyView } from './write-message/profile-reply.view';
// gen:imports

/** Представления модуля `profile` в канале `chat`. */
export const profileChatViews = ChatViews.of(ProfileUiModuleDef, [
  ProfileView,
  ProfileSettingsView,
  ProfileStudyView,
  ProfileMentoringView,
  ProfileAuthoringView,
  ProfileReviewsView,
  ProfileMessageView,
  ProfileReplyView,
  ProfileMessageSentView,
  ProfileMessageReceivedView,
  // gen:views
]);

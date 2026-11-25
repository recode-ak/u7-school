import { SchoolUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { SchoolCommunityView } from './school/school-community.view';
import { SchoolHubView } from './school/school-hub.view';
import { SchoolInfoView } from './school/school-info.view';
import { SchoolReviewsView } from './school/school-reviews.view';

/** Представления UI-модуля `school` в беседе мессенджера: все экраны модуля (UI-06). */
export const schoolChatViews = ChatViews.of(SchoolUiModuleDef, [
  SchoolHubView,
  SchoolInfoView,
  SchoolReviewsView,
  SchoolCommunityView,
]);

import { SchoolUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { SchoolCommunityView } from './explore-school/school-community.view';
import { SchoolHubView } from './explore-school/school-hub.view';
import { SchoolInfoView } from './explore-school/school-info.view';
import { SchoolReviewsView } from './explore-school/school-reviews.view';

/** Представления UI-модуля `school` в беседе мессенджера: все экраны модуля (UI-06). */
export const schoolChatViews = ChatViews.of(SchoolUiModuleDef, [
  SchoolHubView,
  SchoolInfoView,
  SchoolReviewsView,
  SchoolCommunityView,
]);

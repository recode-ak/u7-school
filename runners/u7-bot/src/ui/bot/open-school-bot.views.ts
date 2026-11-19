import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { SchoolCommunityView } from './school/school-community.view';
import { SchoolHubView } from './school/school-hub.view';
import { SchoolInfoView } from './school/school-info.view';
import { SchoolReviewsView } from './school/school-reviews.view';

/** Представления приложения `openSchoolBot` в беседе мессенджера: все экраны набора. */
export const openSchoolBotViews = ChatViews.of(OpenSchoolUiSetDef, [
  SchoolHubView,
  SchoolInfoView,
  SchoolReviewsView,
  SchoolCommunityView,
]);

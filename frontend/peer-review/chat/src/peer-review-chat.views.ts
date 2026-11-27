import { PeerReviewUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { ReviewCampaignView } from './write-reviews/review-campaign.view';
import { ReviewGuideView } from './write-reviews/review-guide.view';
import { ReviewHubView } from './write-reviews/review-hub.view';
import { ReviewInputView } from './write-reviews/review-input.view';
// gen:imports

/** Представления модуля `peer-review` в канале `chat`. */
export const peerReviewChatViews = ChatViews.of(PeerReviewUiModuleDef, [
  ReviewHubView,
  ReviewCampaignView,
  ReviewInputView,
  ReviewGuideView,
  // gen:views
]);

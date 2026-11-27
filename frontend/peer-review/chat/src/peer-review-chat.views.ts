import { PeerReviewUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { ReviewReceivedView } from './read-scope-reviews/review-received.view';
import { ScopeReviewsView } from './read-scope-reviews/scope-reviews.view';
import { MentorInvitedView } from './write-reviews/mentor-invited.view';
import { ReviewCampaignView } from './write-reviews/review-campaign.view';
import { ReviewGuideView } from './write-reviews/review-guide.view';
import { ReviewHubView } from './write-reviews/review-hub.view';
import { ReviewInputView } from './write-reviews/review-input.view';
import { SubjectInvitedView } from './write-reviews/subject-invited.view';
// gen:imports

/** Представления модуля `peer-review` в канале `chat`. */
export const peerReviewChatViews = ChatViews.of(PeerReviewUiModuleDef, [
  ReviewHubView,
  ReviewCampaignView,
  ReviewInputView,
  ReviewGuideView,
  ScopeReviewsView,
  SubjectInvitedView,
  MentorInvitedView,
  ReviewReceivedView,
  // gen:views
]);

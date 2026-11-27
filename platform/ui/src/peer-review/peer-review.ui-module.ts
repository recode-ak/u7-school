import { UiModuleDef } from 'dmg-ui';
import { ReadScopeReviewsStoryDef } from './read-scope-reviews/read-scope-reviews.story';
import { ReviewReceivedNotificationDef } from './read-scope-reviews/review-received.notification';
import { ScopeReviewsScreenDef } from './read-scope-reviews/scope-reviews.screen';
import { MentorInvitedNotificationDef } from './write-reviews/mentor-invited.notification';
import { ReviewCampaignScreenDef } from './write-reviews/review-campaign.screen';
import { ReviewGuideScreenDef } from './write-reviews/review-guide.screen';
import { ReviewHubScreenDef } from './write-reviews/review-hub.screen';
import { ReviewInputScreenDef } from './write-reviews/review-input.screen';
import { SubjectInvitedNotificationDef } from './write-reviews/subject-invited.notification';
import { WriteReviewsStoryDef } from './write-reviews/write-reviews.story';
// gen:imports

/** UI-модуль `peer-review`: его экраны, сторис и уведомления. */
export const PeerReviewUiModuleDef = UiModuleDef.define({
  name: 'peer-review',
  label: 'Отзывы',
  description:
    'Отзывы студентов и менторов: написание отзывов в окнах кампаний.',
  screens: [
    ReviewHubScreenDef,
    ReviewCampaignScreenDef,
    ReviewInputScreenDef,
    ReviewGuideScreenDef,
    ScopeReviewsScreenDef,
    // gen:screens
  ],
  stories: [
    WriteReviewsStoryDef,
    ReadScopeReviewsStoryDef,
    // gen:stories
  ],
  notifications: [
    SubjectInvitedNotificationDef,
    MentorInvitedNotificationDef,
    ReviewReceivedNotificationDef,
    // gen:notifications
  ],
});

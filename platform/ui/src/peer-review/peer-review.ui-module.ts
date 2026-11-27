import { UiModuleDef } from 'dmg-ui';
import { ReviewCampaignScreenDef } from './write-reviews/review-campaign.screen';
import { ReviewGuideScreenDef } from './write-reviews/review-guide.screen';
import { ReviewHubScreenDef } from './write-reviews/review-hub.screen';
import { ReviewInputScreenDef } from './write-reviews/review-input.screen';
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
    // gen:screens
  ],
  stories: [
    WriteReviewsStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});

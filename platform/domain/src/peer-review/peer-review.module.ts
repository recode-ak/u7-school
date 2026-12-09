import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { ModuleDef } from 'dmg-core';
import { ReviewArDef } from './review/review.ar';
import { CreateReviewUcDef } from './review/uc/create-review.uc';
import { GetMyReviewUcDef } from './review/uc/get-my-review.uc';
import { GetUserReviewStatsUcDef } from './review/uc/get-user-review-stats.uc';
import { ListMyReviewsUcDef } from './review/uc/list-my-reviews.uc';
import { ListReviewsAboutUcDef } from './review/uc/list-reviews-about.uc';
import { ListScopeFactsUcDef } from './review/uc/list-scope-facts.uc';
import { ListScopeReviewsUcDef } from './review/uc/list-scope-reviews.uc';
import { CloseLeftCampaignErDef } from './review-campaign/er/close-left-campaign.er';
import { CreateStudentCampaignErDef } from './review-campaign/er/create-student-campaign.er';
import { ReviewCampaignArDef } from './review-campaign/review-campaign.ar';
import { GetCampaignRecipientsUcDef } from './review-campaign/uc/get-campaign-recipients.uc';
import { GetMyCampaignsUcDef } from './review-campaign/uc/get-my-campaigns.uc';
import { GetReviewOccasionsUcDef } from './review-campaign/uc/get-review-occasions.uc';

/**
 * Модуль взаимных проверок: кампании отзывов (агрегат, 3 UC, 2 ER — создание
 * окна по судьбе и закрытие окна «ушёл» при возврате) и отзывы (агрегат,
 * 7 UC). Уведомление адресату — `NotificationDef` UI на
 * `ReviewEvents.created`, не ER модуля.
 */
export const PeerReviewModuleDef = ModuleDef.define({
  name: 'peer-review',
  label: 'Взаимные проверки',
  description: 'Кампании и рецензии взаимных проверок студентов.',
  dependsOn: [UserModuleDef, StreamModuleDef],
  aggregates: [ReviewCampaignArDef, ReviewArDef],
  useCases: [
    GetMyCampaignsUcDef,
    GetCampaignRecipientsUcDef,
    GetReviewOccasionsUcDef,
    CreateReviewUcDef,
    GetMyReviewUcDef,
    ListMyReviewsUcDef,
    ListReviewsAboutUcDef,
    GetUserReviewStatsUcDef,
    ListScopeReviewsUcDef,
    ListScopeFactsUcDef,
  ],
  reactions: [CreateStudentCampaignErDef, CloseLeftCampaignErDef],
  jobs: [],
});

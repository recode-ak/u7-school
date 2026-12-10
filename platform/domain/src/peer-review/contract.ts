/**
 * Контракт модуля peer-review: паспорт, Def операций кампаний, события и
 * ошибки; Ar, Policy и DQS — по нужде зависимых (D-45, D-69).
 */
export { PeerReviewModuleDef } from './peer-review.module';
/** Кто: описание UI, ввод отзыва. Зачем: пределы поля и тексты. */
/** Кто: экраны отзывов. Зачем: роли автора и адресата по направлению — одно место. */
export {
  AUTHOR_ROLE,
  RECIPIENT_ROLE,
  REVIEW_TEXT_MAX_LENGTH,
  REVIEW_TEXT_MIN_LENGTH,
} from './review/review.constants';
export { ReviewErrors } from './review/review.errors';
/** Кто: уведомление UI `reviewReceived`. Зачем: событие первой записи отзыва. */
export { ReviewEvents } from './review/review.events';
/** Кто: stories и тесты бота. Зачем: направление отзывов и их снимки. */
export type { ReviewDirection, ReviewRole } from './review/review.state';
/** Кто: форма ввода отзыва и фильтр по роли адресата. Зачем: поле текста, схема роли. */
export { ReviewRoleSchema, ReviewTextSchema } from './review/review.state';
export type {
  RecipientReviewsGroup,
  ReviewFilter,
  ReviewSnapshot,
  ReviewsAboutFilter,
} from './review/review.types';
/** Кто: stories бота. Зачем: написать или перезаписать отзыв. */
export { CreateReviewUcDef } from './review/uc/create-review.uc';
/** Кто: stories бота. Зачем: мой отзыв адресату. */
export { GetMyReviewUcDef, type MyReview } from './review/uc/get-my-review.uc';
/** Кто: окна профиля и карточка студента. Зачем: отзывы о человеке в роли — по всем потокам или за один. */
export {
  ListReviewsAboutUcDef,
  type ReviewsAboutProjection,
} from './review/uc/list-reviews-about.uc';
/** Кто: модуль streams (карточка потока). Зачем: факты отзывов скоупа. */
export {
  ListScopeFactsUcDef,
  type ScopeFacts,
} from './review/uc/list-scope-facts.uc';
/** Кто: stories бота. Зачем: отзывы скоупов по адресатам. */
export {
  ListScopeReviewsUcDef,
  type ScopeReviewsProjection,
} from './review/uc/list-scope-reviews.uc';
export { REVIEW_WINDOW_DAYS } from './review-campaign/constants';
/** Кто: реализация ER в backend. Зачем: закрыть окно «ушёл» при возврате. */
export { CloseLeftCampaignErDef } from './review-campaign/er/close-left-campaign.er';
export { CreateStudentCampaignErDef } from './review-campaign/er/create-student-campaign.er';
export { ReviewCampaignErrors } from './review-campaign/review-campaign.errors';
/** Кто: ER создания кампании, адаптеры; уведомления приглашений UI. Зачем: событие открытия окна. */
export { ReviewCampaignEvents } from './review-campaign/review-campaign.events';
/** Кто: stories бота. Зачем: адресаты автора в окне. */
export {
  GetCampaignRecipientsUcDef,
  type MyRecipientsView,
} from './review-campaign/uc/get-campaign-recipients.uc';
/** Кто: stories бота. Зачем: список «моих кампаний». */
export {
  GetMyCampaignsUcDef,
  type MyCampaignCard,
} from './review-campaign/uc/get-my-campaigns.uc';
/** Кто: экраны чтения отзывов. Зачем: повод отзыва в карточке. */
export {
  GetReviewOccasionsUcDef,
  type ReviewOccasions,
} from './review-campaign/uc/get-review-occasions.uc';
/** Кто: описание UI отзывов. Зачем: схемы данных экранов. */
export {
  type CampaignAuthorRole,
  CampaignAuthorRoleSchema,
  type CampaignContext,
  CampaignContextSchema,
  type StudentOutcome,
  StudentOutcomeSchema,
} from './shared/campaign-fields';

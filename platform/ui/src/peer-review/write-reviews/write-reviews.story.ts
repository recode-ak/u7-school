import { StoryDef } from 'dmg-ui';
import { ReviewCampaignScreenDef } from './review-campaign.screen';
import { ReviewGuideScreenDef } from './review-guide.screen';
import { ReviewHubScreenDef } from './review-hub.screen';
import { ReviewInputScreenDef } from './review-input.screen';

/**
 * Написать отзывы: хаб открытых окон, кампания, ввод и справка. Входы
 * снаружи (меню, приглашение) — адреса экранов этой сторис.
 */
export const WriteReviewsStoryDef = StoryDef.define({
  name: 'writeReviews',
  label: 'Отзывы',
  description:
    'Автор окна судьбы студента пишет отзывы адресатам: хаб кампаний, список адресатов, ввод текста и справка.',
  hint: 'Расскажи о менторе и одногруппниках, пока открыто окно отзывов',
  callers: ['user'],
  goal: 'чтобы поделиться отзывом и помочь школе стать лучше',
  start: ReviewHubScreenDef,
  screens: [
    ReviewHubScreenDef,
    ReviewCampaignScreenDef,
    ReviewInputScreenDef,
    ReviewGuideScreenDef,
  ],
  outcomes: {
    sent: {
      label: '✅ Отзыв отправлен',
      description: 'Его увидят адресат и участники потока.',
      exits: [ReviewInputScreenDef.exits.sent],
    },
    updated: {
      label: '✏️ Отзыв обновлён',
      description: 'Новый текст заменил прежний.',
      exits: [ReviewInputScreenDef.exits.updated],
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню из хаба отзывов.',
      exits: [ReviewHubScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
});

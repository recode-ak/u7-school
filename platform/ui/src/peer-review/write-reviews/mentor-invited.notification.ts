import { ReviewCampaignEvents } from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReviewCampaignFields } from '../shared/review-data';
import { STREAM_TITLE } from '../shared/review-examples';
import { ReviewCampaignScreenDef } from './review-campaign.screen';

/** Ментор потока узнаёт, что открыто окно отзывов о его подопечном; субъекту — `subjectInvited`. */
export const MentorInvitedNotificationDef = NotificationDef.define({
  name: 'mentorInvited',
  label: 'Окно отзывов о подопечном',
  description:
    'Ментору сообщают, что открыто окно отзывов о судьбе его подопечного в потоке.',
  event: ReviewCampaignEvents.created,
  recipients: { from: 'payload', fields: ['mentorId'] },
  reads: [GetStreamUcDef, GetUsersByIdsUcDef],
  data: v.object({
    context: ReviewCampaignFields.context,
    title: ReviewCampaignFields.title,
    outcome: ReviewCampaignFields.subjectOutcome,
    name: ReviewCampaignFields.subjectName,
  }),
  links: () => [ReviewCampaignScreenDef],
  examples: {
    completed: {
      label: 'Подопечный завершил',
      description: 'Подопечный завершил обучение.',
      data: {
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'completed_passed',
        name: 'Иван Студентов',
      },
    },
    left: {
      label: 'Подопечный выбыл',
      description: 'Подопечный покинул обучение.',
      data: {
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'dropped',
        name: 'Ольга Студентова',
      },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиль подопечного не найден — запасное слово.',
      data: {
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'never_started',
      },
    },
  },
});

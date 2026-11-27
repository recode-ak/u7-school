import { ReviewCampaignEvents } from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReviewCampaignFields } from '../shared/review-data';
import { STREAM_TITLE } from '../shared/review-examples';
import { ReviewCampaignScreenDef } from './review-campaign.screen';

/**
 * Субъект окна судьбы узнаёт, что открыто окно отзывов; список адресатов — на
 * экране кампании. Ментору — свой Def: тексты разные, а получателя `load`
 * не знает.
 */
export const SubjectInvitedNotificationDef = NotificationDef.define({
  name: 'subjectInvited',
  label: 'Окно отзывов открыто',
  description:
    'Студенту сообщают, что открыто окно отзывов о его судьбе в потоке.',
  event: ReviewCampaignEvents.created,
  recipients: { from: 'payload', fields: ['subjectId'] },
  reads: [GetStreamUcDef],
  data: v.object({
    context: ReviewCampaignFields.context,
    title: ReviewCampaignFields.title,
    outcome: ReviewCampaignFields.subjectOutcome,
  }),
  links: () => [ReviewCampaignScreenDef],
  examples: {
    completed: {
      label: 'Завершил',
      description: 'Студент завершил обучение.',
      data: {
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'completed_passed',
      },
    },
    dropped: {
      label: 'Забросил',
      description: 'Студент покинул обучение.',
      data: {
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'dropped',
      },
    },
    neverStarted: {
      label: 'Не начал',
      description: 'Студент записался, но не начал обучение.',
      data: {
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'never_started',
      },
    },
  },
});

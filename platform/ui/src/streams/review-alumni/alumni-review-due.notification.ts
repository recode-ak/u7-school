import {
  GroupReviewEvents,
  ListSchoolOrganizersUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { AlumniReviewScreenDef } from './alumni-review.screen';

/**
 * Организаторам школы пора пересмотреть выпускников. Событие круга пересмотра —
 * школы, не потока, поэтому получателей выбирает `ListSchoolOrganizersUcDef`
 * без входа: ментор и организатор в одном лице получает одно сообщение. Число
 * — из payload, чтений нет; имён в тексте нет — список живой читает экран.
 */
export const AlumniReviewDueNotificationDef = NotificationDef.define({
  name: 'alumniReviewDue',
  label: 'Пора пересмотреть выпускников',
  description:
    'Организаторам школы сообщают, что пора решить, кто из выпускников остаётся в группе студентов: число людей и ссылка на экран пересмотра.',
  event: GroupReviewEvents.requested,
  recipients: {
    from: 'query',
    uc: ListSchoolOrganizersUcDef,
    input: {},
    fields: ['userId'],
  },
  reads: [],
  data: v.object({ count: F.int('выпускников на пересмотре') }),
  links: () => [AlumniReviewScreenDef],
  examples: {
    review: {
      label: 'Типичный случай',
      description: 'Двое выпускников на пересмотре.',
      data: { count: 2 },
    },
    one: {
      label: 'Один человек',
      description: 'На пересмотре один выпускник.',
      data: { count: 1 },
    },
    many: {
      label: 'Много людей',
      description: 'На пересмотре двенадцать выпускников.',
      data: { count: 12 },
    },
  },
});

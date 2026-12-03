import { EventDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * События круга пересмотра выпускников (В7): `requested` — организаторам пора
 * решить судьбу выпускников, `count` — сколько человек в этом вопросе. Событие
 * публикуется один раз за прогон Job, а не на каждого выпускника.
 */
export const GroupReviewEvents = EventDef.define('stream.group-review', {
  requested: {
    label: 'Пора пересмотреть выпускников',
    description:
      'Срок пересмотра вышел у нескольких выпускников школы: организаторам пора решить, кто остаётся в группе студентов.',
    payload: v.object({
      reviewId: F.uuid('круга пересмотра'),
      count: F.int('выпускников на пересмотре'),
    }),
  },
});

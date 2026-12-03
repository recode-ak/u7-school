import { describe, expect, it } from 'bun:test';
import { GroupReviewArDef } from '../group-review.ar';
import { GroupReviewEvents } from '../group-review.events';
import { RequestGroupReviewJobDef } from './request-group-review.job';

// Def Job (MAN-04/05/13, D-90): ежедневно, 04:00 UTC = 09:00 по школе (UTC+5) —
// сообщение организаторам приходит днём, не в ночное окно удаления тем.
// Прогон и его ветки — `backend/stream/src/group-review/job/`.

describe('RequestGroupReviewJobDef', () => {
  it('имя и расписание — раз в сутки в 04:00 UTC', () => {
    expect(RequestGroupReviewJobDef.name).toBe('requestGroupReview');
    expect(RequestGroupReviewJobDef.schedule).toEqual({
      kind: 'dailyAt',
      hour: 4,
      minute: 0,
    });
  });

  it('читает агрегат круга и публикует одно событие requested', () => {
    expect(RequestGroupReviewJobDef.scans).toEqual([GroupReviewArDef]);
    expect(RequestGroupReviewJobDef.emits).toEqual([
      GroupReviewEvents.requested,
    ]);
  });
});

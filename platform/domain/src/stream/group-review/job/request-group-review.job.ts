import { JobDef } from 'dmg-core';
import { GroupReviewArDef } from '../group-review.ar';
import { GroupReviewEvents } from '../group-review.events';

/**
 * Пересмотр выпускников (Ф7, В8): раз в сутки берёт круг школы, спрашивает у
 * `AlumniReviewDqs`, о ком пора спросить организаторов, и отмечает вопрос
 * одним событием `requested`. Отбор — домен; Job только проводит его.
 */
export const RequestGroupReviewJobDef = JobDef.define({
  name: 'requestGroupReview',
  label: 'Спросить организаторов о выпускниках',
  description:
    'Раз в сутки проверяет, у кого из выпускников школы вышел срок пересмотра, и публикует один вопрос организаторам; повторный прогон и пустой круг молчат.',
  // 04:00 UTC — 09:00 по школе (UTC+5): сообщение организаторам приходит днём,
  // не в ночное окно удаления тем (D-90, расписание Job — в UTC).
  schedule: { kind: 'dailyAt', hour: 4, minute: 0 },
  scans: [GroupReviewArDef],
  emits: [GroupReviewEvents.requested],
});

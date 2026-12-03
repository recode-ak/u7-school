import { JobDef } from 'dmg-core';
import { StreamArDef } from '../stream.ar';
import { StreamEvents } from '../stream.events';

/**
 * Удаление тем по сроку (Ф6, В6): раз в сутки берёт потоки, чей `topic.removeAt`
 * наступил, и просит порт удалить тему. Статус потока не смотрит — после
 * завершения поток может уйти в архив раньше срока. Отбор — выборкой
 * `StreamRepo.findTopicsDue`, событие `topicRemoved` публикует `markTopicRemoved`.
 */
export const RemoveStreamTopicsJobDef = JobDef.define({
  name: 'removeStreamTopics',
  label: 'Удалить темы потоков по сроку',
  description:
    'Раз в сутки удаляет темы потоков, у которых наступил срок; основания выпускников потока пересматриваются по событию удаления, повторный прогон пуст.',
  // 21:00 UTC — 02:00 по школе (UTC+5): в день удаления тема снимается первым
  // же прогоном (D-90, расписание Job — в UTC).
  schedule: { kind: 'dailyAt', hour: 21, minute: 0 },
  scans: [StreamArDef],
  emits: [StreamEvents.topicRemoved],
});

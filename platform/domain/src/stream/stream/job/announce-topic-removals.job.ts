import { JobDef } from 'dmg-core';
import { StreamArDef } from '../stream.ar';
import { StreamEvents } from '../stream.events';

/**
 * Напоминание «тема скоро удалится»: раз в сутки берёт потоки, у которых до
 * `topic.removeAt` осталось не больше двух суток и напоминания не было, и
 * отмечает напоминание — событие `topicRemovalAnnounced` ведёт к личному
 * сообщению выпускникам без другого основания. Отбор — вопрос Ar
 * (`isTopicAnnounceDue`) через `StreamRepo.findTopicsToAnnounce`.
 */
export const AnnounceTopicRemovalsJobDef = JobDef.define({
  name: 'announceTopicRemovals',
  label: 'Напомнить об удалении тем потоков',
  description:
    'Раз в сутки отмечает потоки, чья тема удалится в ближайшие двое суток: выпускникам без другого основания остаться приходит напоминание выбрать «Что дальше?»; повторный прогон пуст.',
  // 04:00 UTC — 09:00 по школе (UTC+5): напоминание приходит утром, за два
  // дня до ночного удаления в 02:00 дня `removeAt` (D-90, расписание — в UTC).
  schedule: { kind: 'dailyAt', hour: 4, minute: 0 },
  scans: [StreamArDef],
  emits: [StreamEvents.topicRemovalAnnounced],
});

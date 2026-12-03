import { EventReactionDef } from 'dmg-core';
import { StreamArDef } from '../stream.ar';
import { StreamEvents } from '../stream.events';

/**
 * Тема завершённого потока (Ф6, В5): на `stream.completed` тема переименовывается
 * с «🏁 » в начале. Переименование — внешний эффект порта: на отказе «тема
 * чужая» привязка снимается без события, на прочих отказах тема остаётся
 * прежней и реакция успешна.
 */
export const MarkStreamTopicFinishedErDef = EventReactionDef.define({
  name: 'markStreamTopicFinished',
  label: 'Отметить тему потока завершённой',
  description:
    'Когда поток завершён, его тема получает метку «🏁 » в начале названия; тему из чужой группы бот не переименовывает, а привязка к ней снимается.',
  on: [StreamEvents.completed],
  touches: [StreamArDef],
  emits: [],
});

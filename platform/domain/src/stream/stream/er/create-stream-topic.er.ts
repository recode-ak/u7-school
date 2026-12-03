import { EventReactionDef } from 'dmg-core';
import { StreamArDef } from '../stream.ar';
import { StreamEvents } from '../stream.events';

/**
 * Тема нового потока (Ф6, В5): на `stream.created` порт создаёт тему в группе
 * студентов, ссылка пишется в поток. Название строит `StreamTopicTitle` по
 * названию потока и дню старта в зоне школы; нужна ли тема, решает
 * `StreamAr.wantsTopic`. Сбой порта — поток без темы, событий нет.
 */
export const CreateStreamTopicErDef = EventReactionDef.define({
  name: 'createStreamTopic',
  label: 'Создать тему потока',
  description:
    'Когда поток создан, в группе студентов появляется тема с названием потока и днём старта; сбой порта оставляет поток без темы, повтор события тему не создаёт.',
  on: [StreamEvents.created],
  touches: [StreamArDef],
  emits: [],
});

import { EventReactionDef } from 'dmg-core';
import { StreamArDef } from '../stream.ar';
import { StreamEvents } from '../stream.events';

/**
 * Тема нового потока: на `stream.created` порт создаёт тему в группе
 * студентов с названием потока, ссылка пишется в поток, привязка публикует
 * `topicAttached` — повод приветствия. Нужна ли тема, решает
 * `StreamAr.wantsTopic`. Сбой порта — поток без темы, событий нет.
 */
export const CreateStreamTopicErDef = EventReactionDef.define({
  name: 'createStreamTopic',
  label: 'Создать тему потока',
  description:
    'Когда поток создан, в группе студентов появляется тема с названием потока и приветствием; сбой порта оставляет поток без темы, повтор события тему не создаёт.',
  on: [StreamEvents.created],
  touches: [StreamArDef],
  emits: [StreamEvents.topicAttached],
});

import {
  GetStreamUcDef,
  ListStreamTopicPlacesUcDef,
  StreamEvents,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { LONG_STREAM_TITLE, StreamTitle } from '../shared/inactivity-data';
import {
  MARKDOWN_STREAM_TITLE,
  STREAM_TOPIC_EXAMPLE,
  TopicRemovalDay,
} from '../shared/stream-topic-data';

/**
 * Сообщение в тему завершённого потока в группе студентов: поток завершён,
 * когда тема удалится и кто останется. Адресат — место (тема потока), не
 * человек: `ListStreamTopicPlacesUcDef` отдаёт тему по `streamId` события,
 * потока без темы — пусто, и сообщение не уходит. Данные видит вся группа,
 * поэтому только название потока и день; ссылок нет (UI-41) — выбор «Что
 * дальше?» бот задаёт лично.
 */
export const StreamTopicFinishedNotificationDef = NotificationDef.define({
  name: 'streamTopicFinished',
  label: 'Поток завершён: сообщение в тему',
  description:
    'В тему завершённого потока в группе студентов пишут, когда тема удалится и кто останется в группе: название потока и день удаления, без ссылок.',
  event: StreamEvents.completed,
  recipients: {
    from: 'place',
    uc: ListStreamTopicPlacesUcDef,
    input: { streamId: 'streamId' },
    place: { community: 'community', topic: 'topic' },
  },
  reads: [GetStreamUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    topicRemovalDay: TopicRemovalDay,
  }),
  examples: {
    finished: {
      label: 'Поток завершён',
      description: 'Тема живая, день удаления назван.',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
      },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока — проверка лимита сообщения мессенджера.',
      data: {
        streamTitle: LONG_STREAM_TITLE,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока со спецсимволами MarkdownV2 — экранирование.',
      data: {
        streamTitle: MARKDOWN_STREAM_TITLE,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
      },
    },
  },
});

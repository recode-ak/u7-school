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
  StartDay,
  StartTime,
} from '../shared/stream-topic-data';

/**
 * Приветствие в новой теме потока в группе студентов: название потока, дата
 * и время старта, место. Адресат — место (тема потока): `ListStreamTopicPlacesUcDef`
 * отдаёт тему по `streamId` события, потока без темы — пусто, и сообщение не
 * уходит. Данные видит вся группа: место — то, что ментор сам написал для
 * студентов; ссылок-кнопок нет (UI-41).
 */
export const StreamTopicWelcomeNotificationDef = NotificationDef.define({
  name: 'streamTopicWelcome',
  label: 'Тема потока создана: приветствие',
  description:
    'В новую тему потока в группе студентов бот пишет приветствие: название потока, дата и время старта по зоне школы и место встречи, если оно указано.',
  event: StreamEvents.topicAttached,
  recipients: {
    from: 'place',
    uc: ListStreamTopicPlacesUcDef,
    input: { streamId: 'streamId' },
    place: { community: 'community', topic: 'topic' },
  },
  reads: [GetStreamUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    startDay: StartDay,
    startTime: StartTime,
    venue: v.optional(
      v.pipe(
        v.string(),
        v.description('Место встречи: адрес или ссылка; нет — строки нет'),
      ),
    ),
  }),
  examples: {
    welcome: {
      label: 'Тема создана, место указано',
      description: 'Название, старт и место встречи.',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        startDay: STREAM_TOPIC_EXAMPLE.startDay,
        startTime: STREAM_TOPIC_EXAMPLE.startTime,
        venue: STREAM_TOPIC_EXAMPLE.venue,
      },
    },
    noVenue: {
      label: 'Место не указано',
      description: 'Строки места нет.',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        startDay: STREAM_TOPIC_EXAMPLE.startDay,
        startTime: STREAM_TOPIC_EXAMPLE.startTime,
      },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока — проверка лимита сообщения мессенджера.',
      data: {
        streamTitle: LONG_STREAM_TITLE,
        startDay: STREAM_TOPIC_EXAMPLE.startDay,
        startTime: STREAM_TOPIC_EXAMPLE.startTime,
        venue: STREAM_TOPIC_EXAMPLE.venue,
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока и место со спецсимволами MarkdownV2 — экранирование.',
      data: {
        streamTitle: MARKDOWN_STREAM_TITLE,
        startDay: STREAM_TOPIC_EXAMPLE.startDay,
        startTime: STREAM_TOPIC_EXAMPLE.startTime,
        venue: 'ул. Щукина, 5 (каб. 2) [вход_со_двора]',
      },
    },
  },
});

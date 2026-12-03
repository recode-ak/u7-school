import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  ListTopicWarningRecipientsUcDef,
  StreamEvents,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamNextScreenDef } from '../choose-next/stream-next.screen';
import { LONG_STREAM_TITLE, StreamTitle } from '../shared/inactivity-data';
import {
  MARKDOWN_STREAM_TITLE,
  STREAM_TOPIC_EXAMPLE,
  TopicRemovalDay,
} from '../shared/stream-topic-data';

/**
 * Личное сообщение выпускнику завершённого потока: что поток завершён, когда
 * тема удалится и бот исключит из группы студентов, и что выбрать, чтобы
 * остаться. Получатели — `ListTopicWarningRecipientsUcDef`: выпускники потока,
 * у которых не останется другого основания, с живой темой и без неё. День
 * удаления необязателен: темы нет — текст про пересмотр выпускников.
 * `canChooseNext` — «дальше» доступно только прошедшему модуль. Ссылка ведёт на
 * «Что дальше?» этого потока.
 */
export const StreamCompletedNotificationDef = NotificationDef.define({
  name: 'streamCompleted',
  label: '🎓 Поток завершён',
  description:
    'Выпускнику, у которого после удаления темы не останется основания остаться в группе студентов, сообщают о завершении потока и ведут в «Что дальше?».',
  event: StreamEvents.completed,
  recipients: {
    from: 'query',
    uc: ListTopicWarningRecipientsUcDef,
    input: { streamId: 'streamId' },
    fields: ['userId'],
  },
  reads: [GetStreamUcDef, GetStudentInStreamUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    topicRemovalDay: v.optional(TopicRemovalDay),
    canChooseNext: v.pipe(
      v.boolean(),
      v.description('Модуль пройден: «Хочу учиться дальше» доступно'),
    ),
  }),
  links: () => [StreamNextScreenDef],
  examples: {
    advanced: {
      label: 'Модуль пройден',
      description: 'Тема живая, выпускник может выбрать «дальше».',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
        canChooseNext: true,
      },
    },
    notAdvanced: {
      label: 'Модуль не пройден',
      description: 'Тема живая, «дальше» недоступно — только «повторить».',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
        canChooseNext: false,
      },
    },
    noTopic: {
      label: 'Темы нет',
      description:
        'У потока нет живой темы — выпускник остаётся до пересмотра выпускников.',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        canChooseNext: true,
      },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока — проверка лимита сообщения мессенджера.',
      data: {
        streamTitle: LONG_STREAM_TITLE,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
        canChooseNext: false,
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока со спецсимволами MarkdownV2 — экранирование.',
      data: {
        streamTitle: MARKDOWN_STREAM_TITLE,
        topicRemovalDay: STREAM_TOPIC_EXAMPLE.topicRemovalDay,
        canChooseNext: true,
      },
    },
  },
});

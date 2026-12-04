import { GetModulePlaceUcDef } from '@u7-scl/domain/course/contract';
import { GetStreamUcDef, StudentEvents } from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { LONG_STREAM_TITLE, StreamTitle } from '../shared/inactivity-data';
import {
  MARKDOWN_STREAM_TITLE,
  STREAM_TOPIC_EXAMPLE,
} from '../shared/stream-topic-data';
import { StreamNextScreenDef } from './stream-next.screen';

/**
 * Итог по модулю студенту: один тип сообщения на три исхода (Д-3). Текст
 * выбирается по `outcome` — исходу на момент события; `isLastModule` —
 * поздравление «Курс завершён» вместо приглашения решить, что дальше. Ссылка
 * ведёт в «Что дальше?» потока из события: там выбор читает живое состояние.
 */
export const StudyOutcomeNotificationDef = NotificationDef.define({
  name: 'studyOutcome',
  label: '🎓 Итог по модулю',
  description:
    'Студенту сообщают итог по модулю и ведут в «Что дальше?»: учиться дальше, повторить модуль или пока не решать.',
  event: StudentEvents.completed,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetStreamUcDef, GetModulePlaceUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    outcome: F.picklist(
      ['advanced', 'not_advanced', 'unfinished'],
      'Итог по модулю на момент события',
    ),
    isLastModule: v.optional(
      v.pipe(
        v.literal(true),
        v.description('Модуль последний в курсе: поздравление «Курс завершён»'),
      ),
    ),
  }),
  links: () => [StreamNextScreenDef],
  examples: {
    advanced: {
      label: 'Модуль пройден',
      description:
        'Итог «пройден», в курсе есть следующий модуль: студент решает, что дальше.',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        outcome: 'advanced',
      },
    },
    advancedLastModule: {
      label: 'Курс завершён',
      description:
        'Модуль последний в курсе: поздравление вместо приглашения решить.',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        outcome: 'advanced',
        isLastModule: true,
      },
    },
    notAdvanced: {
      label: 'Пройден, но не освоен',
      description:
        'Итог «пройден, но не освоен»: единственный путь — «Хочу повторить».',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        outcome: 'not_advanced',
      },
    },
    unfinished: {
      label: 'Не пройден',
      description: 'Итог «не пройден»: единственный путь — «Хочу повторить».',
      data: {
        streamTitle: STREAM_TOPIC_EXAMPLE.streamTitle,
        outcome: 'unfinished',
      },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока — проверка лимита сообщения мессенджера.',
      data: {
        streamTitle: LONG_STREAM_TITLE,
        outcome: 'advanced',
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока со спецсимволами MarkdownV2 — экранирование.',
      data: {
        streamTitle: MARKDOWN_STREAM_TITLE,
        outcome: 'unfinished',
      },
    },
  },
});

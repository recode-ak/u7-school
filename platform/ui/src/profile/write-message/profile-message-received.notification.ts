import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetMessageUcDef,
  MESSAGE_TEXT_MAX_LENGTH,
  MessageEvents,
  MessageViewSchema,
} from '@u7-scl/domain/messages/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import {
  GetUsersByIdsUcDef,
  USER_NAME_DEFAULT,
} from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { ACHIEVEMENT_KINDS } from '../shared/achievement-data';
import { MESSAGE_EXAMPLES } from '../shared/message-data';
import { PersonVo } from '../shared/person-data';
import { ProfileScreenDef } from '../view-profile/profile.screen';
import { ProfileReplyScreenDef } from './profile-reply.screen';

const { marina: MARINA, askar: ASKAR } = MESSAGE_EXAMPLES;

/** Отправитель примеров: имя и ник заданы. */
const SENDER = {
  uuid: MARINA,
  name: 'Марина Иванова',
  nick: 'marina_u7',
  nameSource: 'given',
} as const;

/** Текст сообщения примеров. */
const TEXT = 'Привет! Можно вопрос по заданию?';

/** Ровно предельная длина текста: вымышленный, повторяется и усекается. */
const LONG_TEXT = 'Хочу уточнить детали задания перед сдачей. '
  .repeat(40)
  .slice(0, MESSAGE_TEXT_MAX_LENGTH);

/** Текст в событии не лежит (D-63): его читает код уведомления. */
export const ProfileMessageReceivedNotificationDef = NotificationDef.define({
  name: 'profileMessageReceived',
  label: 'Тебе написали',
  description:
    'Адресату сообщают, что ему написали через бота: имя отправителя, его достижения и текст сообщения; кнопки ведут к ответу и в профиль отправителя. Если у отправителя есть ник, добавлена ненавязчивая строка со ссылкой на личный чат. Текст — обязательное чтение; имя и достижения декоративны: отказ скрывает имя или достижение, уведомление уходит.',
  event: MessageEvents.sent,
  recipients: { from: 'payload', fields: ['toUserId'] },
  reads: [
    GetMessageUcDef,
    GetUsersByIdsUcDef,
    GetUserStudyUcDef,
    ListStreamsUcDef,
    ListCoursesUcDef,
    ListModulesUcDef,
  ],
  data: v.object({
    person: v.pipe(
      v.optional(PersonVo),
      v.description('Отправитель; профиль не найден — нет'),
    ),
    achievements: v.pipe(
      v.array(v.picklist(ACHIEVEMENT_KINDS)),
      v.description(
        'Достижения отправителя в порядке набора; источника нет — нет вида',
      ),
    ),
    text: MessageViewSchema.entries.text,
  }),
  links: () => [ProfileReplyScreenDef, ProfileScreenDef],
  examples: {
    full: {
      label: 'Студент, ментор и автор',
      description: 'Отправитель с именем, ником и тремя достижениями.',
      data: {
        person: SENDER,
        achievements: ['student', 'mentor', 'author'],
        text: TEXT,
      },
    },
    temporary: {
      label: 'Имя ещё не указано',
      description:
        'Временное имя: «Без имени», ник — строкой для личного чата.',
      data: {
        person: {
          uuid: MARINA,
          name: USER_NAME_DEFAULT,
          nick: 'newbie_42',
          nameSource: 'default',
        },
        achievements: [],
        text: TEXT,
      },
    },
    noAchievements: {
      label: 'Без достижений',
      description: 'Достижений нет — скобок в шапке нет.',
      data: { person: SENDER, achievements: [], text: TEXT },
    },
    noName: {
      label: 'Профиль не найден',
      description: 'Профиль отправителя не найден — шапка без имени.',
      data: { achievements: [], text: TEXT },
    },
    noNick: {
      label: 'Без ника',
      description: 'Ника нет — строки со ссылкой на личный чат нет.',
      data: {
        person: { uuid: ASKAR, name: 'Аскар Нурланов' },
        achievements: ['student'],
        text: TEXT,
      },
    },
    long: {
      label: 'Предельный текст',
      description: 'Текст предельной длины.',
      data: { person: SENDER, achievements: ['student'], text: LONG_TEXT },
    },
    markdown: {
      label: 'Спецсимволы в имени и тексте',
      description: 'Разметка в имени и тексте показывается как есть.',
      data: {
        person: {
          uuid: MARINA,
          name: 'Марина *Иванова* [x](y)',
          nameSource: 'given',
        },
        achievements: ['mentor'],
        text: 'Смотри _курсив_, `код`, [ссылка](https://example.com) и спецсимволы: . ! # + - = | { } ~ > *',
      },
    },
  },
});

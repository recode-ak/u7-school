import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamEnrollScreenDef } from './stream-enroll.screen';
import { StreamEnrolledScreenDef } from './stream-enrolled.screen';
// gen:imports

/**
 * Запись на поток: экран записи с кодовым словом и подтверждение записи.
 * Вход — «Записаться» карточки потока и приглашения; «К потоку» с обоих
 * экранов ведёт в карточку, поэтому связь `leads` на сторис потока.
 */
export const EnrollInStreamStoryDef = StoryDef.define({
  name: 'enrollInStream',
  label: 'Запись на поток',
  description:
    'Человек записывается на поток: вводит кодовое слово, если оно задано, и получает подтверждение записи с датой начала и группой студентов.',
  hint: 'Запишись на поток, пока идёт набор',
  callers: ['user'],
  goal: 'чтобы попасть на поток и начать учиться',
  start: StreamEnrollScreenDef,
  screens: [
    StreamEnrollScreenDef,
    StreamEnrolledScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню с экрана «Вы записаны».',
      exits: [StreamEnrolledScreenDef.exits.mainMenu],
    },
  },
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});

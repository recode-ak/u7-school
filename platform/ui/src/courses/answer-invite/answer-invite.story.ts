import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { EnrollInStreamStoryDef } from '../../streams/enroll-in-stream/enroll-in-stream.story';
import { WishCourseStoryDef } from '../wish-course/wish-course.story';
import { WishModuleStoryDef } from '../wish-module/wish-module.story';
import { StreamInviteScreenDef } from './stream-invite.screen';
// gen:imports

/**
 * Сторис «Приглашение на поток»: один экран, вход — ссылка уведомления.
 * Запись и отмена желания — переходы: запись ведёт в сторис записи, отмена — на
 * экран желания, поэтому `leads` на их сторис.
 */
export const AnswerInviteStoryDef = StoryDef.define({
  name: 'answerInvite',
  label: 'Приглашение на поток',
  description:
    'Желающему открылся набор: он смотрит поток, записывается или отменяет желание.',
  hint: 'Откликнись на приглашение и запишись на поток',
  callers: ['user'],
  goal: 'чтобы записаться на поток, на который открыт набор',
  start: StreamInviteScreenDef,
  screens: [
    StreamInviteScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню.',
      exits: [StreamInviteScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    WishCourseStoryDef,
    WishModuleStoryDef,
    EnrollInStreamStoryDef,
  ],
});

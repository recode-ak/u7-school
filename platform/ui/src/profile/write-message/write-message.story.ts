import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewProfileStoryDef } from '../view-profile/view-profile.story';
import { ProfileMessageScreenDef } from './profile-message.screen';
import { ProfileMessageSentScreenDef } from './profile-message-sent.screen';
import { ProfileReplyScreenDef } from './profile-reply.screen';
// gen:imports

/** `leads` на `viewProfile`: переход «Профиль» с подтверждения уходит в карточку другой сторис (UI-03). Исходов нет — формы ведут на подтверждение. */
export const WriteMessageStoryDef = StoryDef.define({
  name: 'writeMessage',
  label: 'Написать через бота',
  description:
    'Человек пишет другому человеку через бота и отвечает на полученное сообщение; если адресат остановил бота, отправка отключена и показан другой путь связи.',
  hint: 'Напиши человеку, не выходя из бота',
  callers: ['user'],
  goal: 'чтобы написать человеку через бота',
  start: ProfileMessageScreenDef,
  screens: [
    ProfileMessageScreenDef,
    ProfileReplyScreenDef,
    ProfileMessageSentScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewProfileStoryDef],
});

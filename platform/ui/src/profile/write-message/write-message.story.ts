import { StoryDef } from 'dmg-ui';
import { ProfileMessageScreenDef } from './profile-message.screen';
import { ProfileReplyScreenDef } from './profile-reply.screen';
// gen:imports

/** Исход один у обеих форм; из карточки человек возвращается в профиль (`after` по умолчанию — назад). */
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
    // gen:screens
  ],
  outcomes: {
    sent: {
      label: 'Сообщение отправлено',
      description:
        'Сообщение ушло адресату, ответ придёт от бота; человек возвращается назад.',
      exits: [
        ProfileMessageScreenDef.exits.sent,
        ProfileReplyScreenDef.exits.sent,
      ],
    },
  },
});

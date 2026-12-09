import { GetUserUcDef, USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { MESSAGE_EXAMPLES } from '../shared/message-data';
import { PersonVo } from '../shared/person-data';
import { ProfileScreenDef } from '../view-profile/profile.screen';

/**
 * Подтверждение отправки: куда ушло сообщение. Имя адресата делает ошибку
 * видимой — форму забирает любой свободный текст.
 */
export const ProfileMessageSentScreenDef = ScreenDef.define({
  name: 'profileMessageSent',
  label: '✅ Сообщение отправлено',
  description:
    'Подтверждение после отправки сообщения или ответа: имя адресата (временное — «Без имени», как есть) и напоминание, что ответ придёт от бота. Единственное действие — карточка адресата.',
  hint: 'Кому ушло сообщение',
  params: v.strictObject({
    toUserId: F.uuid('адресата, которому ушло сообщение'),
  }),
  reads: [GetUserUcDef],
  data: v.object({ person: PersonVo }),
  actions: {
    profile: {
      label: '👤 Профиль',
      description: 'Открывает карточку адресата.',
      hint: 'Кому ты написал',
      to: (): readonly AnyScreenDef[] => [ProfileScreenDef],
    },
  },
  examples: {
    full: {
      label: 'Имя и ник',
      description: 'Адресат с именем и ником.',
      params: { toUserId: MESSAGE_EXAMPLES.marina },
      data: { person: MESSAGE_EXAMPLES.open.person },
    },
    temporary: {
      label: 'Имя ещё не указано',
      description: 'Временное имя адресата: «Без имени», как есть.',
      params: { toUserId: MESSAGE_EXAMPLES.marina },
      data: {
        person: {
          uuid: MESSAGE_EXAMPLES.marina,
          name: USER_NAME_DEFAULT,
          nick: 'newbie_42',
          nameSource: 'default',
        },
      },
    },
  },
});

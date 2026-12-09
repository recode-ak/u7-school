import * as v from 'valibot';
import { PersonVo } from './person-data';

/**
 * Данные формы сообщения: адресат (с признаком личного канала) и группа
 * сообщества — связь, когда бот ему не напишет. Текст сообщения в данных
 * экрана не хранится: человек вводит его в действии.
 */
export const MessageFormData = v.object({
  person: PersonVo,
  communityUrl: v.pipe(
    v.string(),
    v.description('Ссылка на группу сообщества школы — связь без ника'),
  ),
});

/** Исход отправки: общий у форм «Написать» и «Ответить». */
export const MESSAGE_SENT_EXIT = {
  label: '✅ Сообщение отправлено',
  description: 'Если человек ответит, ответ придёт сюда — от бота.',
} as const;

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';
const ASKAR = 'c0a1b2c3-2222-4a5b-8c6d-7e8f90a1b302';

/** Группа сообщества школы в примерах. */
const COMMUNITY = 'https://t.me/+communityInvite';

/** Идентификатор сообщения, на которое отвечают, в примерах. */
export const MESSAGE_EXAMPLE_REPLY_TO = 'c0a1b2c3-4444-4a5b-8c6d-7e8f90a1b304';

/** Адресаты и данные форм в примерах: открыт, закрыл бота с ником и без. */
export const MESSAGE_EXAMPLES = {
  marina: MARINA,
  askar: ASKAR,
  open: {
    person: {
      uuid: MARINA,
      name: 'Марина Иванова',
      nick: 'marina_u7',
      nameSource: 'given',
      directChannel: 'open',
    },
    communityUrl: COMMUNITY,
  },
  blocked: {
    person: {
      uuid: MARINA,
      name: 'Марина Иванова',
      nick: 'marina_u7',
      nameSource: 'given',
      directChannel: 'blocked',
    },
    communityUrl: COMMUNITY,
  },
  blockedNoNick: {
    person: { uuid: ASKAR, name: 'Аскар Нурланов', directChannel: 'blocked' },
    communityUrl: COMMUNITY,
  },
} as const;

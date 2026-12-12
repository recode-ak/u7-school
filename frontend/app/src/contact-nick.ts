import type { PersonVo } from '@o-scl/ui';

/** Ник, из которого строится адрес: латиница, цифры, «_». Иное — как ника нет. */
const NICK = /^[A-Za-z0-9_]+$/;

/**
 * Ник человека допустимого вида — одно правило для вида (адрес ника ссылкой,
 * подсказка) и для кода экрана (кнопка группы сообщества нужна, только когда
 * ника нет). Ник приходит из Telegram: чужой текст адресом не становится.
 *
 * @see ./contact-nick.test.ts
 */
export class ContactNick {
  private constructor() {}

  /** Ник допустимого вида; ника нет или он недопустим — `undefined`. */
  static of(person: PersonVo): string | undefined {
    const { nick } = person;
    return nick !== undefined && NICK.test(nick) ? nick : undefined;
  }

  /** Есть ли ник допустимого вида, по которому можно писать напрямую. */
  static has(person: PersonVo): boolean {
    return ContactNick.of(person) !== undefined;
  }
}

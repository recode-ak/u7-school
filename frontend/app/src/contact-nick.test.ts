import { describe, expect, test } from 'bun:test';
import type { PersonVo } from '@o-scl/ui';
import { ContactNick } from './contact-nick';

// Ник допустимого вида — латиница, цифры, «_»: от него зависят адрес ника в
// тексте и показ кнопки группы сообщества (нет ника — есть кнопка).

const personOf = (nick?: string): PersonVo => ({
  uuid: '00000000-0000-4000-8000-0000000a1b2c',
  name: 'Марина Иванова',
  ...(nick === undefined ? {} : { nick }),
});

describe('ContactNick', () => {
  test('допустимый ник — отдаётся как есть', () => {
    expect(ContactNick.of(personOf('marina_u7'))).toBe('marina_u7');
    expect(ContactNick.has(personOf('marina_u7'))).toBe(true);
  });

  test('ника нет — нет и признака', () => {
    expect(ContactNick.of(personOf())).toBeUndefined();
    expect(ContactNick.has(personOf())).toBe(false);
  });

  test.each([
    ['пробел', 'marina u7'],
    ['путь', 'marina/../admin'],
    ['не латиница', 'марина'],
    ['вторая строка', 'marina\n@evil'],
  ])('ник недопустимого вида (%s) — как без ника', (_title, nick) => {
    expect(ContactNick.of(personOf(nick))).toBeUndefined();
    expect(ContactNick.has(personOf(nick))).toBe(false);
  });
});

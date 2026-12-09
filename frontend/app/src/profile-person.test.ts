import { describe, expect, test } from 'bun:test';
import type { UserView } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from './profile-person';

// Человек для экрана: из записи идут только поля показа. В записи есть
// Telegram-идентификатор и роли — на экран, в данные и в уведомление они
// попадать не должны.

const STAMP = Date.UTC(2026, 5, 1, 10);

/** Запись человека со всеми полями: пригодное имя, ник, Telegram-идентификатор и роли. */
const personOf = (extra: Partial<UserView> = {}): UserView => ({
  uuid: '00000000-0000-4000-8000-0000000c0001',
  name: 'Марина Иванова',
  telegramId: 424_242,
  roles: ['GUEST'],
  nick: 'marina_u7',
  nameSource: 'given',
  createdAt: STAMP,
  updatedAt: STAMP,
  version: 0,
  ...extra,
});

describe('человек для экрана', () => {
  test('приватность: от записи со всеми полями идут только uuid, name, nick, nameSource, directChannel', () => {
    const person = ProfilePerson.of(personOf({ directChannel: 'blocked' }));

    expect(Object.keys(person).sort()).toEqual([
      'directChannel',
      'name',
      'nameSource',
      'nick',
      'uuid',
    ]);
    expect(person.directChannel).toBe('blocked');
  });

  test('запись без необязательных полей — без этих ключей', () => {
    const user = personOf({
      nick: undefined,
      nameSource: undefined,
      directChannel: undefined,
    });

    expect(ProfilePerson.of(user)).toStrictEqual({
      uuid: user.uuid,
      name: user.name,
    });
  });
});

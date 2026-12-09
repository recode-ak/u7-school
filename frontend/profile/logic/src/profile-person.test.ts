import { describe, expect, test } from 'bun:test';
import { ProfilePerson } from './profile-person';
import { personOf } from './profile-world.test-kit';

// Человек для экрана: из записи идут только поля показа. В записи есть
// Telegram-идентификатор и роли — на экран, в данные и в уведомление они
// попадать не должны.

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

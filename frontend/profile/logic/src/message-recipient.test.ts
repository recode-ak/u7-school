import { describe, expect, test } from 'bun:test';
import { GetUserUcDef, UserErrors } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { err, ok } from 'dmg-core';
import { MessageRecipient } from './message-recipient';
import { ProfilePerson } from './profile-person';
import { COMMUNITY_URL } from './profile-test-set.test-kit';
import { OWNER, personOf } from './profile-world.test-kit';

// Адресат формы: человек читается один раз по `toUserId` из адреса, в данные
// идут поля показа вместе с признаком `directChannel`. Отказ чтения человека
// форма не прячет: адрес недоверенный, экрана без адресата нет.

const facts = { communityUrl: COMMUNITY_URL };

describe('адресат формы', () => {
  test('getUser один раз по toUserId; данные — человек и группа сообщества, признак канала идёт в данные', async () => {
    const user = personOf({ directChannel: 'blocked' });
    const stub = new ReadStub().answer(GetUserUcDef, ok(user));

    const result = await MessageRecipient.load(stub.read, OWNER, facts);

    expect(stub.calls).toEqual([{ uc: 'getUser', input: { uuid: OWNER } }]);
    expect(result).toEqual(
      ok({ person: ProfilePerson.of(user), communityUrl: COMMUNITY_URL }),
    );
  });

  test('человека нет (USER_NOT_FOUND) — отказ как есть', async () => {
    const refused = UserErrors.NOT_FOUND.make({ uuid: OWNER });
    const stub = new ReadStub().answer(GetUserUcDef, err(refused));

    const result = await MessageRecipient.load(stub.read, OWNER, facts);

    expect(result).toEqual(err(refused));
  });
});

import { describe, expect, test } from 'bun:test';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { GroupOutsidersScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  CANDIDATE_NAME,
  CANDIDATE_USER,
  candidateProfile,
} from '../streams-world.test-kit';
import { StudentGroupOutsiderNotificationCode } from './student-group-outsider.ncode';

// Код уведомления организаторам «Участник без основания» (событие
// `outsiderJoined` участника группы): имя и ник вступившего — из профиля,
// который заводит регистрация гостя; читается от имени получателя. Ссылка —
// список «Участники без основания» (без параметров: за уведомлением может
// прийти сразу несколько). Получателей решает `listSchoolOrganizers` (тест —
// `list-school-organizers.uc.test.ts`), участник в событии всегда опознан —
// `userId` обязателен. Нет профиля — данные без имени (текст — только факт
// вступления). Тексты — `student-group-outsider.view.test.ts` и снимки примеров.
// Перенос из `manage-stream/` (Ф5.2): ветки данных те же, добавлена ссылка.

const PARTICIPANT = '00000000-0000-4000-8000-0000000c0001';
const NICK = 'askar_zh';

const payload = { participantId: PARTICIPANT, userId: CANDIDATE_USER } as const;

const code = new StudentGroupOutsiderNotificationCode();

const profileWithNick = () => ({ ...candidateProfile(), nick: NICK });

describe('studentGroupOutsider — данные', () => {
  test('имя и ник — из профиля; читается getUsersByIds по userId', async () => {
    const stub = new ReadStub().answer(
      GetUsersByIdsUcDef,
      ok([profileWithNick()]),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(ok({ name: CANDIDATE_NAME, nick: NICK }));
    expect(stub.calls).toEqual([
      { uc: 'getUsersByIds', input: { userIds: [CANDIDATE_USER] } },
    ]);
  });

  test('у профиля нет ника — данные только с именем', async () => {
    const stub = new ReadStub().answer(
      GetUsersByIdsUcDef,
      ok([candidateProfile()]),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ name: CANDIDATE_NAME }));
  });

  test('профиля нет (пустой ответ) — данные без имени и ника, уведомление уходит', async () => {
    const stub = new ReadStub().answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({}));
  });

  test('в ответе чужой профиль — имя не берётся, данные пусты', async () => {
    const stranger = {
      ...profileWithNick(),
      uuid: '00000000-0000-4000-8000-0000000a0999',
    };
    const stub = new ReadStub().answer(GetUsersByIdsUcDef, ok([stranger]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({}));
  });

  test('отказ getUsersByIds — отказ загрузки, уведомления нет', async () => {
    const refused = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Нет',
    });
    const stub = new ReadStub().answer(GetUsersByIdsUcDef, err(refused));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(err(refused));
  });
});

describe('studentGroupOutsider — ссылка', () => {
  test('одна ссылка — экран «Участники без основания» без параметров', () => {
    expect(code.links(undefined, payload)).toEqual([
      GroupOutsidersScreenDef.at({}),
    ]);
  });
});

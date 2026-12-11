import { describe, expect, test } from 'bun:test';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { GroupRequestScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  APPLICANT,
  APPLICANT_NAME,
  APPLICANT_NICK,
  PARTICIPANT,
} from '../streams-group-world.test-kit';
import { candidateProfile } from '../streams-world.test-kit';
import { GroupJoinRequestLingeringReminderNotificationCode } from './group-join-request-lingering-reminder.ncode';

// Код напоминания организаторам «Заявка в группу ждёт 3 дня» (событие
// `joinRequestLingered`): имя и ник подавшего — из профиля, от имени
// получателя, как у `groupJoinRequest`; ссылка — экран заявки по участнику из
// события. Получателей решает `listSchoolOrganizers` (e2e — доставка).
// Нет профиля — данные без имени. Тексты — снимки примеров.

const payload = { participantId: PARTICIPANT, userId: APPLICANT } as const;

const code = new GroupJoinRequestLingeringReminderNotificationCode();

const profile = () => ({
  ...candidateProfile(),
  uuid: APPLICANT,
  name: APPLICANT_NAME,
});

describe('groupJoinRequestLingeringReminder — данные', () => {
  test('имя и ник — из профиля; читается getUsersByIds по userId подавшего', async () => {
    const stub = new ReadStub().answer(
      GetUsersByIdsUcDef,
      ok([{ ...profile(), nick: APPLICANT_NICK }]),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(ok({ name: APPLICANT_NAME, nick: APPLICANT_NICK }));
    expect(stub.calls).toEqual([
      { uc: 'getUsersByIds', input: { userIds: [APPLICANT] } },
    ]);
  });

  test('у профиля нет ника — данные только с именем', async () => {
    const stub = new ReadStub().answer(GetUsersByIdsUcDef, ok([profile()]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ name: APPLICANT_NAME }));
  });

  test('профиля нет (пустой ответ) — данные без имени и ника, уведомление уходит', async () => {
    const stub = new ReadStub().answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({}));
  });

  test('в ответе чужой профиль — имя не берётся, данные пусты', async () => {
    const stranger = {
      ...profile(),
      uuid: '00000000-0000-4000-8000-0000000a0999',
    };
    const stub = new ReadStub().answer(GetUsersByIdsUcDef, ok([stranger]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({}));
  });
});

describe('groupJoinRequestLingeringReminder — ссылка', () => {
  test('одна ссылка — экран заявки с участником из события', () => {
    expect(code.links(undefined, payload)).toEqual([
      GroupRequestScreenDef.at({ participantId: PARTICIPANT }),
    ]);
  });
});

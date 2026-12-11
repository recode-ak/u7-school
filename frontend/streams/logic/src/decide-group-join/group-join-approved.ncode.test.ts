import { describe, expect, test } from 'bun:test';
import { GetGroupInviteUcDef } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { CoreErrors, err, ok } from 'dmg-core';
import { APPLICANT, PARTICIPANT } from '../streams-group-world.test-kit';
import { GroupJoinApprovedNotificationCode } from './group-join-approved.ncode';

// Код уведомления подавшему «Тебя приняли в группу студентов» (событие
// `joinApproved`, в котором есть `userId`): ссылка школы на группу — из
// `getGroupInvite` от имени получателя (ссылку отдаёт только тому, у кого есть
// основание; одобренная организатором заявка — основание). Пусто или отказ
// чтения — данные без `inviteUrl`, уведомление уходит. Ссылок-кнопок нет:
// ссылка — текстом. Тексты — снимки примеров. Кому уведомление не уходит
// (одобренному по основанию, в том числе повторной заявкой после решения
// организатора) — доставка по `userId` события, а не по `by`; не код:
// `streams-group.e2e.test.ts`.

const payload = {
  participantId: PARTICIPANT,
  by: 'organizer',
  userId: APPLICANT,
} as const;

const URL = 'https://t.me/+schoolStudentsInvite';

const code = new GroupJoinApprovedNotificationCode();

describe('groupJoinApproved — данные', () => {
  test('ссылка — из getGroupInvite без изменений; чтение — пустым входом, от имени получателя', async () => {
    const stub = new ReadStub().answer(
      GetGroupInviteUcDef,
      ok({ inviteUrl: URL }),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ inviteUrl: URL }));
    expect(stub.calls).toEqual([{ uc: 'getGroupInvite', input: {} }]);
  });

  test('ответ без ссылки — данные без inviteUrl, уведомление уходит', async () => {
    const stub = new ReadStub().answer(GetGroupInviteUcDef, ok({}));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({}));
  });

  test('чтение отказало — данные без inviteUrl, а не отказ уведомления', async () => {
    const stub = new ReadStub().answer(
      GetGroupInviteUcDef,
      err(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({}));
  });
});

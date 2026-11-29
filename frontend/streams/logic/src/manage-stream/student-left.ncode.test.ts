import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { ok } from 'dmg-core';
import { LeftStudentCard } from '../shared/left-student-card';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { StudentLeftNotificationCode } from './student-left.ncode';

// Код уведомления ментору «Студент покинул учёбу»: данные и ссылка — из общей
// части ухода (`LeftStudentCard`) по payload своего события `abandoned`.
// Общие ветки ухода («профиля нет», «отказ чтения») проверяются в
// `shared/left-student-card.test.ts` — это тот же помощник. Получателя решает
// домен (`listAbandonmentRecipients`).

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  who: 'self',
  cause: 'voluntary',
} as const;

const code = new StudentLeftNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1)))
    .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

describe('studentLeft — общая часть ухода', () => {
  test('load делегирует в LeftStudentCard данные по payload события abandoned', async () => {
    const mine = stubOf();
    const helper = stubOf();

    expect(await code.load({ payload, read: mine.read })).toEqual(
      await LeftStudentCard.data(helper.read, payload),
    );
    expect(mine.calls).toContainEqual({
      uc: 'getStream',
      input: { streamId: payload.streamId },
    });
  });

  test('links делегирует в LeftStudentCard ссылку по payload события abandoned', () => {
    expect(code.links(undefined, payload)).toEqual(
      LeftStudentCard.links(payload),
    );
  });
});

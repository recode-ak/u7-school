import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { StudentRemovedNotificationCode } from './student-removed.ncode';

// Код уведомления студенту «Ты снят с учёбы»: название потока читается от
// имени студента. Получателя и пропуск по причине решает
// `listAbandonmentRecipients`. Ссылка — карточка потока из payload.

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  who: 'mentor',
  cause: 'inactivity',
} as const;

const code = new StudentRemovedNotificationCode();

describe('studentRemoved — данные', () => {
  test('название потока из чтения getStream по streamId', async () => {
    const stub = new ReadStub().answer(GetStreamUcDef, ok(streamOf(1)));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(ok({ streamTitle: 'Поток 1' }));
    expect(stub.calls).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
    ]);
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM });
    const stub = new ReadStub().answer(GetStreamUcDef, err(refused));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(err(refused));
  });
});

describe('studentRemoved — ссылка', () => {
  test('карточка потока из payload', () => {
    expect(code.links({ streamTitle: 'Поток 1' }, payload)).toEqual([
      StreamCardScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

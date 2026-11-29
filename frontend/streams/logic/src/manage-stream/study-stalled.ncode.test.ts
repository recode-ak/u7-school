import { describe, expect, test } from 'bun:test';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamCardScreenDef } from '@u7-scl/ui';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  streamId,
} from '../streams-world.test-kit';
import { StudyStalledNotificationCode } from './study-stalled.ncode';

// Код уведомления студенту «Учёба стоит»: дни — из payload события (на момент
// прогона Job), чтений нет. Ссылка — карточка потока из payload.

const STREAM = streamId(1);

const payloadOf = (days: number) => ({
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  days,
});

const code = new StudyStalledNotificationCode();

describe('studyStalled — данные', () => {
  test('данные — дни из payload, чтений нет', async () => {
    const stub = new ReadStub();

    const result = await code.load({
      payload: payloadOf(5),
      read: stub.read,
    });

    expect(result).toEqual({ ok: true, value: { days: 5 } });
    expect(stub.calls).toEqual([]);
  });
});

describe('studyStalled — ссылка', () => {
  test('карточка потока из payload', () => {
    expect(code.links({ days: 5 }, payloadOf(5))).toEqual([
      StreamCardScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

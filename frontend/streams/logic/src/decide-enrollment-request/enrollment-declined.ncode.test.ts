import { describe, expect, test } from 'bun:test';
import {
  GetStreamUcDef,
  StreamErrors,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import {
  EnrollmentDeclinedNotificationDef,
  StreamEnrollScreenDef,
} from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { EnrollmentDeclinedNotificationCode } from './enrollment-declined.ncode';

// Код уведомления студенту «Заявка отклонена» (событие `requestDeclined`):
// название потока — из `getStream` от имени студента, причина — из payload
// (`reason`, как ввёл ментор; экранирование и длина — вид и примеры). Получатель
// — сам студент из payload (`userId`). Ссылка — `streamEnroll` этого потока:
// заявку можно подать заново. Действий нет.

const STREAM = streamId(1);
const REASON = 'Нет мест в группе';

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  reason: REASON,
} as const;

const code = new EnrollmentDeclinedNotificationCode();

describe('enrollmentDeclined — данные', () => {
  test('название потока — из getStream, причина — из payload без изменений', async () => {
    const stub = new ReadStub().answer(
      GetStreamUcDef,
      ok(streamOf(1, { status: 'active' })),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(
      ok({ streamTitle: 'Поток 1', reason: REASON }),
    );
    expect(stub.calls).toContainEqual({
      uc: 'getStream',
      input: { streamId: STREAM },
    });
  });

  test('причина с разметкой и длинная приходят в данные как есть — не обрезаются и не экранируются кодом', async () => {
    const reason = `*жирный* _курсив_ [ссылка](x) ${'я'.repeat(480)}`;
    const stub = new ReadStub().answer(GetStreamUcDef, ok(streamOf(1)));

    const result = await code.load({
      payload: { ...payload, reason },
      read: stub.read,
    });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1', reason }));
  });

  test('отказ getStream — отказ загрузки', async () => {
    const stub = new ReadStub().answer(
      GetStreamUcDef,
      err(StreamErrors.NOT_FOUND.make({ streamId: STREAM })),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result.ok).toBe(false);
  });
});

describe('enrollmentDeclined — ссылка', () => {
  test('одна ссылка — экран записи этого потока: можно подать заявку снова', () => {
    expect(code.links(undefined, payload)).toEqual([
      StreamEnrollScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

describe('enrollmentDeclined — манифест', () => {
  const def = EnrollmentDeclinedNotificationDef.normalize();

  test('событие — `requestDeclined`; получатель — userId из payload; ссылка — streamEnroll; действий нет', () => {
    expect(EnrollmentDeclinedNotificationDef.event).toBe(
      StudentEvents.requestDeclined,
    );
    expect(def.recipients).toEqual({ from: 'payload', fields: ['userId'] });
    expect(def.links).toEqual([StreamEnrollScreenDef.name]);
    expect(def.actions).toEqual([]);
  });

  test('примеры — спецсимволы MarkdownV2 и длинная причина', () => {
    expect(Object.keys(EnrollmentDeclinedNotificationDef.examples)).toEqual(
      expect.arrayContaining(['markdown', 'long']),
    );
  });
});

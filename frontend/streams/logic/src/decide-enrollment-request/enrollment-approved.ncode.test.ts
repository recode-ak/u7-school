import { describe, expect, test } from 'bun:test';
import {
  GetStreamUcDef,
  StreamErrors,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import {
  EnrollmentApprovedNotificationDef,
  StreamEnrolledScreenDef,
} from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { EnrollmentApprovedNotificationCode } from './enrollment-approved.ncode';

// Код уведомления студенту «Заявка принята» (событие `requestApproved`):
// название потока — из `getStream` от имени студента. Получатель — сам
// студент из payload (`userId`). Ссылка — `streamEnrolled` этого потока: там
// «Войти в группу» и «Моя учёба» (ссылка в группу URL-кнопкой не бывает).
// Действий нет. Тексты — `enrollment-approved.view.test.ts`.

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  moduleId: '00000000-0000-4000-8000-0000000a0101',
} as const;

const code = new EnrollmentApprovedNotificationCode();

describe('enrollmentApproved — данные', () => {
  test('название потока — из getStream по streamId из payload', async () => {
    const stub = new ReadStub().answer(
      GetStreamUcDef,
      ok(streamOf(1, { status: 'active' })),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
    expect(stub.calls).toContainEqual({
      uc: 'getStream',
      input: { streamId: STREAM },
    });
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const stub = new ReadStub().answer(
      GetStreamUcDef,
      err(StreamErrors.NOT_FOUND.make({ streamId: STREAM })),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result.ok).toBe(false);
  });
});

describe('enrollmentApproved — ссылка', () => {
  test('одна ссылка — «Вы записаны» этого потока из payload', () => {
    expect(code.links(undefined, payload)).toEqual([
      StreamEnrolledScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

describe('enrollmentApproved — манифест', () => {
  const def = EnrollmentApprovedNotificationDef.normalize();

  test('событие — `requestApproved`; получатель — userId из payload; ссылка — streamEnrolled; действий нет', () => {
    expect(EnrollmentApprovedNotificationDef.event).toBe(
      StudentEvents.requestApproved,
    );
    expect(def.recipients).toEqual({ from: 'payload', fields: ['userId'] });
    expect(def.links).toEqual([StreamEnrolledScreenDef.name]);
    expect(def.actions).toEqual([]);
  });
});

import { describe, expect, test } from 'bun:test';
import {
  ApproveEnrollmentRequestUcDef,
  GetStreamUcDef,
  ListStreamMentorsUcDef,
  StreamErrors,
  StudentErrors,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import {
  EnrollmentRequestedNotificationDef,
  EnrollmentRequestScreenDef,
} from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { EnrollmentRequestedNotificationCode } from './enrollment-requested.ncode';

// Код уведомления ментору «Заявка в поток» (событие `requested`): имя
// подавшего и название потока — от имени ментора. Ссылка — экран заявки
// (поток и запись-заявка из payload). Кнопка «✅ Принять» — действие
// уведомления: вход UC собирается из payload по `input` (граф, UI-42),
// `REQUEST_NOT_PENDING` перехвачен, ответ — `reply`; «Отклонить» действием не
// бывает — ввод причины только на экране. Получатели — менторы потока.

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
} as const;

const code = new EnrollmentRequestedNotificationCode();

describe('enrollmentRequested — данные', () => {
  test('имя подавшего и название потока — из чтений: getStream по streamId, getUsersByIds по userId', async () => {
    const stub = new ReadStub()
      .answer(GetStreamUcDef, ok(streamOf(1, { status: 'active' })))
      .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(
      ok({ studentName: 'Иван Студентов', streamTitle: 'Поток 1' }),
    );
    expect(stub.calls).toContainEqual({
      uc: 'getStream',
      input: { streamId: STREAM },
    });
    expect(stub.calls).toContainEqual({
      uc: 'getUsersByIds',
      input: { userIds: [CANDIDATE_USER] },
    });
  });

  test('профиля нет — данные без имени (вид напишет «Студент»)', async () => {
    const stub = new ReadStub()
      .answer(GetStreamUcDef, ok(streamOf(1)))
      .answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
  });

  test('отказ getStream — отказ загрузки', async () => {
    const stub = new ReadStub()
      .answer(
        GetStreamUcDef,
        err(StreamErrors.NOT_FOUND.make({ streamId: STREAM })),
      )
      .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

    const result = await code.load({ payload, read: stub.read });

    expect(result.ok).toBe(false);
  });
});

describe('enrollmentRequested — ссылка', () => {
  test('одна ссылка — экран заявки: поток и запись-заявка из payload', () => {
    expect(code.links(undefined, payload)).toEqual([
      EnrollmentRequestScreenDef.at({
        streamId: STREAM,
        studentId: CANDIDATE_RECORD,
      }),
    ]);
  });
});

describe('enrollmentRequested — манифест: получатели, ссылки, действие', () => {
  const def = EnrollmentRequestedNotificationDef.normalize();
  const approve = () => def.actions.find((action) => action.name === 'approve');

  test('событие — `requested`; получатели — менторы потока с streamId из payload', () => {
    expect(EnrollmentRequestedNotificationDef.event).toBe(
      StudentEvents.requested,
    );
    expect(def.recipients).toMatchObject({
      from: 'query',
      uc: ListStreamMentorsUcDef.name,
      input: { streamId: 'streamId' },
      fields: ['mentorId'],
    });
    expect(def.links).toEqual([EnrollmentRequestScreenDef.name]);
  });

  test('действие одно — approve: «Отклонить» не действие уведомления (нужна причина)', () => {
    expect(def.actions.map((action) => action.name)).toEqual(['approve']);
  });

  test('approve: «✅ Принять» вызывает approveEnrollmentRequest, вход — streamId и studentId из payload', () => {
    expect(approve()).toMatchObject({
      label: '✅ Принять',
      uc: ApproveEnrollmentRequestUcDef.name,
      input: { streamId: 'streamId', studentId: 'studentId' },
    });
  });

  test('approve: перехвачен только REQUEST_NOT_PENDING (гонка двух решающих); отказы правил — тостом с текстом правила', () => {
    expect(approve()?.catches).toEqual([
      StudentErrors.REQUEST_NOT_PENDING.code,
    ]);
  });

  test('approve: ответ на нажатие — «✅ Заявка принята — <имя> начал учиться»', () => {
    const reply = approve()?.reply;

    expect(reply).toContain('✅ Заявка принята');
    expect(reply).toContain('начал учиться');
  });

  test('примеры — по варианту, спецсимволы MarkdownV2 и длинное имя', () => {
    expect(Object.keys(EnrollmentRequestedNotificationDef.examples)).toEqual(
      expect.arrayContaining(['markdown', 'long']),
    );
  });
});

import { describe, expect, test } from 'bun:test';
import {
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamEnrolledScreenDef } from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { StudentReinstatedNotificationCode } from './student-reinstated.ncode';

// Код уведомления студенту «Возвращён в поток» (событие `reinstated`):
// название потока — из `getStream`, прогресс — из `getStudentProgress` по
// записи из payload, оба от имени студента. Число «N из M» — `module` домена,
// своей арифметики нет (DOM-18). Нет прогресса или чтение отказало — данные
// без `progress`: возврат важнее счётчика; нет потока — отказ загрузки.
// Получатель — `userId` из payload (`from: 'payload'` в Def). Ссылка —
// `streamEnrolled` этого потока. Действий нет. Тексты — `student-reinstated.view.test.ts`.

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
} as const;

const code = new StudentReinstatedNotificationCode();

const progressOk = (completed: number, total: number) =>
  ok({
    student: { uuid: CANDIDATE_RECORD },
    progress: {
      module: {
        completed,
        total,
        percent: Math.round((completed / total) * 100),
      },
    },
  });

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1, { status: 'active' })))
    .answer(GetStudentProgressUcDef, progressOk(7, 20));

describe('studentReinstated — данные', () => {
  test('название потока и прогресс «пройдено из» — из чтений домена по payload', async () => {
    const stub = stubOf();

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(
      ok({ streamTitle: 'Поток 1', progress: { completed: 7, total: 20 } }),
    );
    expect(stub.calls).toContainEqual({
      uc: 'getStream',
      input: { streamId: STREAM },
    });
    expect(stub.calls).toContainEqual({
      uc: 'getStudentProgress',
      input: { studentId: CANDIDATE_RECORD },
    });
  });

  test('число — как отдал домен: процент и прочее в данные не попадают, completed и total не пересчитываются', async () => {
    const stub = stubOf().answer(GetStudentProgressUcDef, progressOk(0, 12));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(
      ok({ streamTitle: 'Поток 1', progress: { completed: 0, total: 12 } }),
    );
  });

  test('отказ чтения прогресса — данные без progress, уведомление доставляется', async () => {
    const stub = stubOf().answer(
      GetStudentProgressUcDef,
      err(StudentErrors.NOT_FOUND.make()),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
  });

  test('ответ без расчётов (progress отсутствует) — данные без progress', async () => {
    const stub = stubOf().answer(
      GetStudentProgressUcDef,
      ok({ student: { uuid: CANDIDATE_RECORD } }),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const stub = stubOf().answer(
      GetStreamUcDef,
      err(StreamErrors.NOT_FOUND.make({ streamId: STREAM })),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result.ok).toBe(false);
  });
});

describe('studentReinstated — ссылка', () => {
  test('одна ссылка — «Вы записаны» этого потока из payload', () => {
    expect(code.links(undefined, payload)).toEqual([
      StreamEnrolledScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

import { describe, expect, test } from 'bun:test';
import {
  CourseErrors,
  GetCourseUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamInviteScreenDef } from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import { STREAM_ID, STREAM_TITLE, streamOf } from '../courses-invites.test-kit';
import {
  COURSE_ID,
  COURSE_TITLE,
  MODULE_ID,
  MODULE_TITLE,
  USER,
} from '../courses-wishes.test-kit';
import { WishInvitedNotificationCode } from './wish-invited.ncode';

// Код уведомления «открылся набор»: данные собираются чтением от имени
// получателя (поток и цель), ссылка берётся из payload события. Доставку и
// получателей проверяют сквозные сценарии оболочки.

const COURSE_PAYLOAD = {
  userId: USER,
  telegramId: 1002,
  streamId: STREAM_ID,
  targetKind: 'course',
  courseId: COURSE_ID,
} as const;

const MODULE_PAYLOAD = {
  userId: USER,
  telegramId: 1002,
  streamId: STREAM_ID,
  targetKind: 'module',
  moduleId: MODULE_ID,
} as const;

const code = new WishInvitedNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf()))
    .answer(
      GetCourseUcDef,
      ok({ uuid: COURSE_ID, title: COURSE_TITLE } as never),
    )
    .answer(
      GetModuleUcDef,
      ok({ uuid: MODULE_ID, title: MODULE_TITLE } as never),
    );

describe('wishInvited — данные', () => {
  test('желание на курс: вид, название курса, название потока; модуль не читается', async () => {
    const stub = stubOf();

    const result = await code.load({
      payload: COURSE_PAYLOAD,
      read: stub.read,
    });

    expect(result).toEqual(
      ok({ kind: 'course', title: COURSE_TITLE, stream: STREAM_TITLE }),
    );
    expect(stub.calls).toEqual([
      { uc: 'getStream', input: { streamId: STREAM_ID } },
      { uc: 'getCourse', input: { courseId: COURSE_ID } },
    ]);
  });

  test('желание на модуль: вид, название модуля, название потока; курс не читается', async () => {
    const stub = stubOf();

    const result = await code.load({
      payload: MODULE_PAYLOAD,
      read: stub.read,
    });

    expect(result).toEqual(
      ok({ kind: 'module', title: MODULE_TITLE, stream: STREAM_TITLE }),
    );
    expect(stub.calls).toEqual([
      { uc: 'getStream', input: { streamId: STREAM_ID } },
      { uc: 'getModule', input: { moduleId: MODULE_ID } },
    ]);
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM_ID });
    const stub = stubOf().answer(GetStreamUcDef, err(refused));

    const result = await code.load({
      payload: COURSE_PAYLOAD,
      read: stub.read,
    });

    expect(result).toEqual(err(refused));
  });

  test('отказ чтения цели — отказ загрузки, уведомления нет (название id не подменяет)', async () => {
    const refused = CourseErrors.NOT_FOUND.make({ courseId: COURSE_ID });
    const stub = stubOf().answer(GetCourseUcDef, err(refused));

    const result = await code.load({
      payload: COURSE_PAYLOAD,
      read: stub.read,
    });

    expect(result).toEqual(err(refused));
  });
});

describe('wishInvited — ссылка', () => {
  test('курс: экран приглашения с потоком, видом и курсом из payload', () => {
    const data = {
      kind: 'course',
      title: COURSE_TITLE,
      stream: STREAM_TITLE,
    } as const;

    expect(code.links(data, COURSE_PAYLOAD)).toEqual([
      StreamInviteScreenDef.at({
        streamId: STREAM_ID,
        kind: 'course',
        targetId: COURSE_ID,
      }),
    ]);
  });

  test('модуль: экран приглашения с потоком, видом и модулем из payload', () => {
    const data = {
      kind: 'module',
      title: MODULE_TITLE,
      stream: STREAM_TITLE,
    } as const;

    expect(code.links(data, MODULE_PAYLOAD)).toEqual([
      StreamInviteScreenDef.at({
        streamId: STREAM_ID,
        kind: 'module',
        targetId: MODULE_ID,
      }),
    ]);
  });
});

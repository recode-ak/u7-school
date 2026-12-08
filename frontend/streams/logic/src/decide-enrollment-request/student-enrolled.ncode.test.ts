import { describe, expect, test } from 'bun:test';
import {
  GetStreamUcDef,
  ListStreamMentorsUcDef,
  StreamErrors,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import {
  StreamStudentsScreenDef,
  StudentEnrolledNotificationDef,
} from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { StudentEnrolledNotificationCode } from './student-enrolled.ncode';

// Код уведомления ментору «Новый студент» (событие `enrolled`: запись в набор,
// без заявки): имя студента и название потока читаются от имени ментора
// (`getUsersByIds`, `getStream`); профиля нет — данных без имени (вид пишет
// «Студент», ERR-07). Ссылка — «Студенты потока» этого потока из payload.
// Получателей решает запрос менторов потока (`listStreamMentors`) с `streamId`
// из payload. Тексты — `student-enrolled.view.test.ts`.

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  moduleId: '00000000-0000-4000-8000-0000000a0101',
} as const;

const code = new StudentEnrolledNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1)))
    .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

describe('studentEnrolled — данные', () => {
  test('имя студента и название потока — из чтений от имени ментора: getStream по streamId и getUsersByIds по userId из payload', async () => {
    const stub = stubOf();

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

  test('профиля нет — данные без имени (вид напишет «Студент»), уведомление уходит', async () => {
    const stub = new ReadStub()
      .answer(GetStreamUcDef, ok(streamOf(1)))
      .answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM });
    const stub = new ReadStub()
      .answer(GetStreamUcDef, err(refused))
      .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

    const result = await code.load({ payload, read: stub.read });

    expect(result.ok).toBe(false);
  });

  test('отказ getUsersByIds — отказ загрузки', async () => {
    const stub = new ReadStub().answer(GetStreamUcDef, ok(streamOf(1))).answer(
      GetUsersByIdsUcDef,
      err(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'allowAll',
          denyMessage: 'Нет',
        }),
      ),
    );

    const result = await code.load({ payload, read: stub.read });

    expect(result.ok).toBe(false);
  });
});

describe('studentEnrolled — ссылка', () => {
  test('одна ссылка — «Студенты потока» этого потока из payload', () => {
    expect(code.links(undefined, payload)).toEqual([
      StreamStudentsScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

describe('studentEnrolled — манифест', () => {
  const def = StudentEnrolledNotificationDef.normalize();

  test('событие — `enrolled`; получатели — менторы потока по запросу с streamId из payload', () => {
    expect(StudentEnrolledNotificationDef.event).toBe(StudentEvents.enrolled);
    expect(def.recipients).toMatchObject({
      from: 'query',
      uc: ListStreamMentorsUcDef.name,
      input: { streamId: 'streamId' },
      fields: ['mentorId'],
    });
  });

  test('чтения — профили и поток; ссылка — «Студенты потока»; действий нет', () => {
    expect([...def.reads].sort()).toEqual(
      [GetUsersByIdsUcDef.name, GetStreamUcDef.name].sort(),
    );
    expect(def.links).toEqual([StreamStudentsScreenDef.name]);
    expect(def.actions).toEqual([]);
  });

  test('примеры — по варианту, спецсимволы MarkdownV2 и длинное имя', () => {
    expect(Object.keys(StudentEnrolledNotificationDef.examples)).toEqual(
      expect.arrayContaining(['markdown', 'long']),
    );
  });
});

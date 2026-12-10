import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectOk } from 'dmg-core/testing';
import { GetUserStudyUc } from './get-user-study.uc';
import {
  done,
  makeEnv,
  OTHER_ID,
  OTHER_STREAM,
  owner,
  REQ,
  STEP_1,
  STEP_2,
  STREAM,
  streamOf,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// Сводка «Учёба» человека: UC — только проводка. Читает записи человека из входа
// (`findByUser(userId)`) и отдаёт сборку `UserStudyDqs` на зоне школы и
// «сейчас». Что входит в строки и итоги, ритм, заявки — тесты DQS
// (user-study.dqs.test.ts); допуск `allowAll` — по построению.

const OWN = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const OTHERS = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

let env: ReturnType<typeof makeEnv>;
const ask = (userId: string) =>
  new GetUserStudyUc(env.deps, StreamModuleDef).handle({ userId }, owner, REQ);

beforeEach(() => {
  env = makeEnv();
});

describe('GetUserStudyUc', () => {
  it('читаются записи указанного userId, а не вызывающего', async () => {
    env.seedStreams(
      streamOf('active'),
      streamOf('completed', { uuid: OTHER_STREAM }),
    );
    env.seedStudents(
      studentState('active', { uuid: OWN, userId: USER }),
      studentState('advanced', {
        uuid: OTHERS,
        userId: OTHER_ID,
        streamId: OTHER_STREAM,
      }),
    );

    const res = expectOk(await ask(OTHER_ID));

    expect(res.streams.map((row) => row.studentId)).toEqual([OTHERS]);
    expect(res.streams[0]?.streamId).toBe(OTHER_STREAM);
  });

  it('строка участия — только запись и поток: название, исход, даты и шаги читаются из getStudentProgress и getStream', async () => {
    env.seedStreams(streamOf('active', { title: 'Поток для сводки' }));
    env.seedStudents(studentState('active', { uuid: OWN }));

    const res = expectOk(await ask(USER));

    expect<unknown>(res.streams).toStrictEqual([
      { studentId: OWN, streamId: STREAM },
    ]);
  });

  it('зона школы применена: занятия в 18:30 и 19:30 UTC — два дня школы (в UTC был бы один)', async () => {
    env.seedStreams(streamOf('active'));
    env.seedStudents(
      studentState('active', {
        uuid: OWN,
        steps: [
          done(STEP_1, T0, Date.UTC(2026, 5, 1, 18, 30)),
          done(STEP_2, T0, Date.UTC(2026, 5, 1, 19, 30)),
        ],
        currentStepId: STEP_2,
      }),
    );

    const res = expectOk(await ask(USER));

    expect(res.summary?.studyDays).toBe(2);
  });
});

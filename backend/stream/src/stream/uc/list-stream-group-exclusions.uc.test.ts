import { beforeEach, describe, expect, it } from 'bun:test';
import {
  STUDENT_GROUP_KEY,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import {
  makeEnv,
  mentor,
  REQ,
  STREAM,
  streamOf,
  studentState,
  system,
  T0,
  USER,
} from '../../student/uc/student-uc.fixture';
import { ListStreamGroupExclusionsUc } from './list-stream-group-exclusions.uc';

// Кого исключить из группы студентов, когда у потока удалили тему (Ф6, В8):
// query реакции сообщества на `topicRemoved`, зовёт её система без субъекта.
// Ветки DQS — `stream-topic-leavers.dqs.test.ts`, сборка кандидатов —
// `group-facts.collector.test.ts`; здесь — проводка UC: поток из состояния,
// кандидаты из сборщика, вызывающий.

const HANDLE = '-1001234567890:42';

let env: ReturnType<typeof makeEnv>;

const ask = (caller: typeof system | typeof mentor = system) =>
  new ListStreamGroupExclusionsUc(env.deps, StreamModuleDef).handle(
    { streamId: STREAM },
    caller,
    REQ,
  );

/** Выпускник потока без выбора «что дальше»: основание только `graduate`. */
const seedGraduate = () =>
  env.seedStudents(
    studentState('advanced', {
      completionDetails: { nextPreference: 'undecided' },
    }),
  );

beforeEach(() => {
  env = makeEnv();
});

describe('ListStreamGroupExclusionsUc', () => {
  it('тема потока удалена, у выпускника нет другого основания — цель исключения, ничего не записано', async () => {
    env.seedStreams(streamOf('completed', { topicRemovedAt: T0 }));
    seedGraduate();

    expect(expectOk(await ask())).toEqual([
      { community: STUDENT_GROUP_KEY, person: USER },
    ]);
    expect(env.students.saved).toEqual([]);
    expect(env.streams.saved).toEqual([]);
  });

  it('тема ещё жива (устаревшее событие) — пусто', async () => {
    env.seedStreams(
      streamOf('completed', { topic: { handle: HANDLE, removeAt: T0 } }),
    );
    seedGraduate();

    expect(expectOk(await ask())).toEqual([]);
  });

  it('потока нет — пусто, не ошибка', async () => {
    seedGraduate();

    expect(expectOk(await ask())).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.seedStreams(streamOf('completed', { topicRemovedAt: T0 }));
    seedGraduate();

    const res = await ask(mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});

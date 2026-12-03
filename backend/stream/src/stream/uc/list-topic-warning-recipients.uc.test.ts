import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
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
import { HANDLE } from '../../topics/stream-topics.fixture';
import { ListTopicWarningRecipientsUc } from './list-topic-warning-recipients.uc';

// Кому личное сообщение о завершении потока (Ф6, П-4): query получателей
// уведомления, зовёт её система без субъекта. Получатели — выпускники потока,
// у которых после удаления темы не останется основания: и при живой теме, и
// без неё (без темы это вход в «Что дальше?», Р-20). Ветки оснований — в
// `stream-topic-leavers.dqs.test.ts`, сборка кандидатов — в
// `group-facts.collector.test.ts`; здесь — проводка UC.

let env: ReturnType<typeof makeEnv>;

const ask = (caller: typeof system | typeof mentor = system) =>
  new ListTopicWarningRecipientsUc(env.deps, StreamModuleDef).handle(
    { streamId: STREAM },
    caller,
    REQ,
  );

/** Выпускник потока: `nextPreference` задаёт, выбрал ли он «дальше/повторить». */
const seedGraduate = (nextPreference: 'undecided' | 'wants_repeat') =>
  env.seedStudents(
    studentState('advanced', { completionDetails: { nextPreference } }),
  );

beforeEach(() => {
  env = makeEnv();
});

describe('ListTopicWarningRecipientsUc', () => {
  it('тема жива, у выпускника нет другого основания — он получатель; ничего не записано', async () => {
    env.seedStreams(
      streamOf('completed', { topic: { handle: HANDLE, removeAt: T0 } }),
    );
    seedGraduate('undecided');

    expect(expectOk(await ask())).toEqual([{ userId: USER }]);
    expect(env.students.saved).toEqual([]);
    expect(env.streams.saved).toEqual([]);
  });

  it('темы у потока нет — выпускник без основания всё равно получатель', async () => {
    env.seedStreams(streamOf('completed'));
    seedGraduate('undecided');

    expect(expectOk(await ask())).toEqual([{ userId: USER }]);
  });

  it('выпускник выбрал «повторить» — не получатель', async () => {
    env.seedStreams(
      streamOf('completed', { topic: { handle: HANDLE, removeAt: T0 } }),
    );
    seedGraduate('wants_repeat');

    expect(expectOk(await ask())).toEqual([]);
  });

  it('потока нет — пусто, не ошибка', async () => {
    seedGraduate('undecided');

    expect(expectOk(await ask())).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.seedStreams(streamOf('completed'));
    seedGraduate('undecided');

    const res = await ask(mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});

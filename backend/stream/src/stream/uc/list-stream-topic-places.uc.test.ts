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
  system,
  T0,
} from '../../student/uc/student-uc.fixture';
import { HANDLE } from '../../topics/stream-topics.fixture';
import { ListStreamTopicPlacesUc } from './list-stream-topic-places.uc';

// Место сообщения о завершении потока (Ф6, В9): query получателей уведомления
// в место (D-UI-143), зовёт её система без субъекта. Одна строка
// `{ community, topic }` — живая тема потока; темы нет — пусто, и уведомление
// не уходит (в общую ленту писать нельзя).

let env: ReturnType<typeof makeEnv>;

const ask = (caller: typeof system | typeof mentor = system) =>
  new ListStreamTopicPlacesUc(env.deps, StreamModuleDef).handle(
    { streamId: STREAM },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('ListStreamTopicPlacesUc', () => {
  it('тема жива — одно место: группа студентов и ссылка на тему; ничего не записано', async () => {
    env.seedStreams(
      streamOf('completed', { topic: { handle: HANDLE, removeAt: T0 } }),
    );

    expect(expectOk(await ask())).toEqual([
      { community: STUDENT_GROUP_KEY, topic: HANDLE },
    ]);
    expect(env.streams.saved).toEqual([]);
  });

  it('темы нет — пусто, не ошибка', async () => {
    env.seedStreams(streamOf('completed'));

    expect(expectOk(await ask())).toEqual([]);
  });

  it('потока нет — пусто, не ошибка', async () => {
    expect(expectOk(await ask())).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.seedStreams(
      streamOf('completed', { topic: { handle: HANDLE, removeAt: T0 } }),
    );

    const res = await ask(mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});

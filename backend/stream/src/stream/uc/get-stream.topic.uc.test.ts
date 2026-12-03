import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectOk } from 'dmg-core/testing';
import { GetStreamUc } from './get-stream.uc';
import {
  anonymous,
  makeEnv,
  mentor,
  REQ,
  STREAM,
  state,
  system,
  T0,
} from './stream-uc.fixture';

// Тема потока в карточке (Ф6, П-2): `topicRemovalDay` — день удаления темы
// по зоне школы (`ГГГГ-ММ-ДД`), он нужен двум уведомлениям о завершении, а сами
// `topic` и `topicRemovedAt` наружу не выходят. Читает и система: уведомление в
// место читает поток от её имени (D-UI-143).

const HANDLE = '-1001234567890:42';
/** Начало 2026-06-08 по школе (Asia/Oral, UTC+5): 19:00 UTC накануне. */
const REMOVE_AT = Date.UTC(2026, 5, 7, 19);

let env: ReturnType<typeof makeEnv>;
const uc = () => new GetStreamUc(env.deps, StreamModuleDef);
const input = { streamId: STREAM };

beforeEach(() => {
  env = makeEnv();
});

describe('GetStreamUc — день удаления темы', () => {
  it('тема жива, срок записан — topicRemovalDay: день школы, а не UTC', async () => {
    env.streams.seed(
      state('completed', {
        completedAt: T0,
        topic: { handle: HANDLE, removeAt: REMOVE_AT },
      }),
    );

    const view = expectOk(await uc().handle(input, mentor, REQ));

    expect(view.topicRemovalDay).toBe('2026-06-08');
  });

  it.each([
    ['темы нет', {}],
    ['тема без срока: поток ещё идёт', { topic: { handle: HANDLE } }],
    ['тему уже удалили', { topicRemovedAt: T0 }],
  ])('%s — поля нет вовсе', async (_, extra) => {
    env.streams.seed(state('active', extra));

    const view = expectOk(await uc().handle(input, mentor, REQ));

    expect('topicRemovalDay' in view).toBe(false);
  });

  it('topic, handle и topicRemovedAt в ответ не попадают; completedAt отдаётся', async () => {
    env.streams.seed(
      state('completed', {
        completedAt: T0,
        topic: { handle: HANDLE, removeAt: REMOVE_AT },
      }),
    );

    const view = expectOk(await uc().handle(input, mentor, REQ));

    expect('topic' in view).toBe(false);
    expect('topicRemovedAt' in view).toBe(false);
    expect(JSON.stringify(view)).not.toContain(HANDLE);
    expect(view.completedAt).toBe(T0);
  });

  it('читает система (уведомление в место) и гость: день удаления им безвреден', async () => {
    env.streams.seed(
      state('completed', {
        completedAt: T0,
        topic: { handle: HANDLE, removeAt: REMOVE_AT },
      }),
    );

    expect(
      expectOk(await uc().handle(input, system, REQ)).topicRemovalDay,
    ).toBe('2026-06-08');
    expect(
      expectOk(await uc().handle(input, anonymous, REQ)).topicRemovalDay,
    ).toBe('2026-06-08');
  });
});

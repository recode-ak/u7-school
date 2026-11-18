import { describe, expect, test } from 'bun:test';
import { ChatQueues } from './chat-queues';

// Общая очередь на чат: порядок задач одного чата, независимость
// чатов, сбой задачи не роняет хвост.

/** Задача, которая держится до `release`. */
const gate = () => {
  let release: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { opened, release };
};

describe('ChatQueues', () => {
  test('задачи одного чата — по одной, в порядке постановки', async () => {
    const queues = new ChatQueues();
    const log: string[] = [];
    const first = gate();

    const a = queues.run(1, async () => {
      log.push('a:начало');
      await first.opened;
      log.push('a:конец');
    });
    const b = queues.run(1, async () => {
      log.push('b');
    });
    first.release();
    await Promise.all([a, b]);

    expect(log).toEqual(['a:начало', 'a:конец', 'b']);
  });

  test('задача другого чата не ждёт занятый чат', async () => {
    const queues = new ChatQueues();
    const held = gate();
    const busy = queues.run(1, () => held.opened);

    const other = await queues.run(2, async () => 'другой чат');
    held.release();
    await busy;

    expect(other).toBe('другой чат');
  });

  test('сбой задачи уходит её вызывающему, хвост чата исполняется', async () => {
    const queues = new ChatQueues();

    const failed = queues.run(1, async () => {
      throw new Error('сбой задачи');
    });
    const next = queues.run(1, async () => 'хвост');

    await expect(failed).rejects.toThrow('сбой задачи');
    expect(await next).toBe('хвост');
  });
});

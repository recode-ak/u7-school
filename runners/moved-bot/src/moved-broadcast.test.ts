import { describe, expect, test } from 'bun:test';
import { MovedBroadcast } from './moved-broadcast';
import type { SendOutcome } from './moved-broadcast.types';

const pace = { gapMs: 100, retries: 2, failStreak: 3 };
const recipients = (...ids: number[]) =>
  ids.map((chatId) => ({ chatId, group: 'other' as const }));

/** Отправка по сценарию: ответы по очереди на каждый chatId. */
const scripted = (answers: Record<number, SendOutcome[]>) => {
  const calls: number[] = [];
  return {
    calls,
    sender: {
      send: async (chatId: number) => {
        calls.push(chatId);
        return answers[chatId]?.shift() ?? { kind: 'sent' as const };
      },
    },
  };
};

describe('MovedBroadcast — рассылка «бот переехал» старым ботом', () => {
  test('всем по порядку, с паузой между отправками', async () => {
    const { sender, calls } = scripted({});
    const pauses: number[] = [];
    const report = await new MovedBroadcast(
      { sender, pause: async (ms) => void pauses.push(ms) },
      pace,
    ).run(recipients(1, 2, 3));

    expect(calls).toEqual([1, 2, 3]);
    expect(pauses).toEqual([100, 100, 100]);
    expect(report).toEqual({ sent: 3, blocked: 0, failed: 0, reasons: {} });
    expect(report.stoppedAt).toBeUndefined();
  });

  test('заблокировал бота — пропуск и счёт, рассылка идёт дальше', async () => {
    const { sender, calls } = scripted({ 1: [{ kind: 'blocked' }] });
    const report = await new MovedBroadcast(
      { sender, pause: async () => {} },
      pace,
    ).run(recipients(1, 2));

    expect(calls).toEqual([1, 2]);
    expect(report.blocked).toBe(1);
    expect(report.sent).toBe(1);
  });

  test('лимит Telegram — ждёт retry_after и повторяет тому же адресату', async () => {
    const { sender, calls } = scripted({ 1: [{ kind: 'retry', after: 3 }] });
    const pauses: number[] = [];
    const report = await new MovedBroadcast(
      { sender, pause: async (ms) => void pauses.push(ms) },
      pace,
    ).run(recipients(1));

    expect(calls).toEqual([1, 1]);
    expect(pauses).toContain(3000);
    expect(report.sent).toBe(1);
  });

  test('лимит дольше предела повторов — отказ с причиной', async () => {
    const retry = { kind: 'retry', after: 1 } as const;
    const { sender } = scripted({ 1: [retry, retry, retry] });
    const report = await new MovedBroadcast(
      { sender, pause: async () => {} },
      pace,
    ).run(recipients(1));

    expect(report.failed).toBe(1);
    expect(report.reasons).toEqual({ 'повторы исчерпаны': 1 });
  });

  test('отказ — счёт по причине', async () => {
    const chatNotFound = {
      kind: 'failed',
      reason: '400 chat not found',
    } as const;
    const { sender } = scripted({ 1: [chatNotFound], 2: [chatNotFound] });
    const report = await new MovedBroadcast(
      { sender, pause: async () => {} },
      pace,
    ).run(recipients(1, 2));

    expect(report.reasons).toEqual({ '400 chat not found': 2 });
  });

  test('ход — после каждой отправки, без данных человека', async () => {
    const { sender } = scripted({});
    const progress: string[] = [];
    await new MovedBroadcast(
      {
        sender,
        pause: async () => {},
        progress: (done, total) => progress.push(`${done}/${total}`),
      },
      pace,
    ).run(recipients(1, 2));

    expect(progress).toEqual(['1/2', '2/2']);
  });

  test('отказы подряд — остановка и позиция, с которой продолжить', async () => {
    const down = { kind: 'failed', reason: 'ошибка транспорта' } as const;
    const { sender, calls } = scripted({ 2: [down], 3: [down], 4: [down] });
    const report = await new MovedBroadcast(
      { sender, pause: async () => {} },
      pace,
    ).run(recipients(1, 2, 3, 4, 5));

    expect(calls).toEqual([1, 2, 3, 4]);
    expect(report.stoppedAt).toBe(2);
    expect(report.sent).toBe(1);
  });

  test('отказ, затем доставка — серия сброшена', async () => {
    const down = { kind: 'failed', reason: 'x' } as const;
    const { sender } = scripted({ 1: [down], 2: [down], 4: [down] });
    const report = await new MovedBroadcast(
      { sender, pause: async () => {} },
      pace,
    ).run(recipients(1, 2, 3, 4, 5));

    expect(report.stoppedAt).toBeUndefined();
    expect(report.failed).toBe(3);
  });

  test('продолжение с позиции — первые пропускаются, ход и позиции по полному списку', async () => {
    const { sender, calls } = scripted({});
    const progress: string[] = [];
    await new MovedBroadcast(
      {
        sender,
        pause: async () => {},
        progress: (done, total) => progress.push(`${done}/${total}`),
      },
      pace,
    ).run(recipients(1, 2, 3), 3);

    expect(calls).toEqual([3]);
    expect(progress).toEqual(['3/3']);
  });
});

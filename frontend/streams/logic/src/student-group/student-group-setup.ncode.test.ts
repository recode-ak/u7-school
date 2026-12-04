import { describe, expect, test } from 'bun:test';
import { ok } from 'dmg-core';
import { StudentGroupSetupNotificationCode } from './student-group-setup.ncode';

// Код `studentGroupSetup`: что включить в группе — уже в payload события
// проверки, чтений нет. Ссылок нет: настройки группы правят в Telegram.

const SETUP = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const code = new StudentGroupSetupNotificationCode();

describe('studentGroupSetup', () => {
  test('проблемы — из payload как есть, чтений нет', async () => {
    const payload = { setupId: SETUP, problems: ['notForum', 'hiddenHistory'] };

    expect(
      await code.load({ payload, read: () => Promise.reject() } as never),
    ).toEqual(ok({ problems: ['notForum', 'hiddenHistory'] }));
  });

  test('ссылок нет', () => {
    expect(code.links?.({}, {}) ?? []).toEqual([]);
  });
});

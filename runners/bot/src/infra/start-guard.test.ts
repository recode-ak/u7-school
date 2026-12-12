import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { StartGuard } from './start-guard';

// Сбой сети на старте приносит ошибку с адресом, где токен бота: наружу идёт
// только фиксированный текст.

describe('StartGuard', () => {
  test('успех — результат действия', async () => {
    const logger = new MemoryLogger();

    expect(await new StartGuard(logger).run('шаг', async () => 42)).toBe(42);
  });

  test('сбой — фиксированный бросок без причины и токена; в лог — только имя ошибки', async () => {
    const TOKEN = '123456:AAH-secret_token';
    const logger = new MemoryLogger();
    const failure = new TypeError(`https://api.telegram.org/bot${TOKEN}/getMe`);

    const thrown = await new StartGuard(logger)
      .run('getMe', async () => {
        throw failure;
      })
      .catch((e: unknown) => e);

    const err = thrown as Error;
    expect(err).toBeInstanceOf(Error);
    expect(err.cause).toBeUndefined();
    expect(err.message).not.toContain(TOKEN);
    expect(Bun.inspect(err)).not.toContain(TOKEN);
    expect(JSON.stringify(logger.records)).not.toContain(TOKEN);
    expect(JSON.stringify(logger.records)).toContain('TypeError');
  });
});

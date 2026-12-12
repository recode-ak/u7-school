import { describe, expect, test } from 'bun:test';
import { GrammyError, HttpError } from 'grammy';
import { MovedBotStart } from './moved-bot-start';

describe('MovedBotStart — токены и причины отказа старого бота', () => {
  const start = new MovedBotStart({});

  test('оба токена заданы и разные — токены', () => {
    expect(
      new MovedBotStart({ OLD_BOT_TOKEN: 'old', BOT_TOKEN: 'new' }).tokens(),
    ).toEqual({ old: 'old', next: 'new' });
  });

  test('нет токена — отказ с именами переменных', () => {
    expect(() => new MovedBotStart({ BOT_TOKEN: 'new' }).tokens()).toThrow(
      'OLD_BOT_TOKEN и BOT_TOKEN обязательны',
    );
  });

  test('токены совпадают — отказ: polling снял бы вебхук основного бота', () => {
    expect(() =>
      new MovedBotStart({ OLD_BOT_TOKEN: 'same', BOT_TOKEN: 'same' }).tokens(),
    ).toThrow('OLD_BOT_TOKEN совпадает с BOT_TOKEN');
  });

  test('отказ Telegram — код и описание', () => {
    const refusal = new GrammyError(
      'отказ',
      { ok: false, error_code: 403, description: 'Forbidden: bot was blocked' },
      'sendMessage',
      {},
    );

    expect(start.failure(refusal)).toBe('403 Forbidden: bot was blocked');
  });

  test('сбой сети — без текста исходной ошибки: в нём адрес с токеном', () => {
    const network = new HttpError(
      'сеть',
      new Error('fetch https://api.telegram.org/botSECRET/getMe'),
    );

    expect(start.failure(network)).toBe('ошибка транспорта');
  });
});

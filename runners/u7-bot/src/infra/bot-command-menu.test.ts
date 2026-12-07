import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { BotCommandMenu } from './bot-command-menu';
import type { CommandMenuApi } from './bot-command-menu.types';

// Меню команд бота при старте: список публикует `OpenSchoolBot.publishMenu`
// (`TelegramMenu` пакета, личные чаты), а `BotCommandMenu` снимает только
// область «по умолчанию» — там остаются команды пробных запусков на том же
// токене. Область личных чатов не снимается: сбой публикации после снятия
// оставил бы бота без меню.

class RecordingMenuApi implements CommandMenuApi {
  readonly calls: unknown[] = [];

  constructor(private readonly failure?: Error) {}

  async deleteMyCommands(other?: unknown): Promise<true> {
    this.calls.push(['delete', other]);
    if (this.failure) throw this.failure;
    return true;
  }

  async setMyCommands(commands: unknown, other?: unknown): Promise<true> {
    this.calls.push(['set', commands, other]);
    return true;
  }
}

describe('BotCommandMenu', () => {
  test('clear снимает область по умолчанию — один вызов; областей личных чатов и списка команд не трогает', async () => {
    const api = new RecordingMenuApi();

    await new BotCommandMenu(api, new MemoryLogger()).clear();

    expect(api.calls).toEqual([['delete', { scope: { type: 'default' } }]]);
  });

  test('сбой Bot API — warn без текста ошибки, старт не прерывается', async () => {
    const TOKEN = '123456:AAH-secret_token';
    const api = new RecordingMenuApi(
      new Error(`https://api.telegram.org/bot${TOKEN}/deleteMyCommands`),
    );
    const logger = new MemoryLogger();

    await new BotCommandMenu(api, logger).clear();

    expect(logger.records.map((r) => r.level)).toEqual(['warn']);
    expect(JSON.stringify(logger.records)).not.toContain(TOKEN);
  });
});

import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { BotCommandMenu } from './bot-command-menu';
import type { CommandMenuApi } from './bot-command-menu.types';

// Меню команд бота при старте: прежние списки (в том числе чужие — от пробных
// запусков на том же токене) снимаются, ставится список бота.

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
  test('снимает списки по умолчанию и личных чатов, ставит /start, /study, /help, /cancel, /link для личных чатов', async () => {
    const api = new RecordingMenuApi();

    await new BotCommandMenu(api, new MemoryLogger()).publish();

    expect(api.calls).toEqual([
      ['delete', { scope: { type: 'default' } }],
      ['delete', { scope: { type: 'all_private_chats' } }],
      [
        'set',
        [
          { command: 'start', description: 'Главное меню' },
          { command: 'study', description: 'Моя учёба' },
          { command: 'help', description: 'Справка' },
          { command: 'cancel', description: 'Отменить ввод' },
          { command: 'link', description: 'Ссылка на этот экран' },
        ],
        { scope: { type: 'all_private_chats' } },
      ],
    ]);
  });

  test('сбой Bot API — warn без текста ошибки, старт не прерывается', async () => {
    const TOKEN = '123456:AAH-secret_token';
    const api = new RecordingMenuApi(
      new Error(`https://api.telegram.org/bot${TOKEN}/deleteMyCommands`),
    );
    const logger = new MemoryLogger();

    await new BotCommandMenu(api, logger).publish();

    expect(logger.records.map((r) => r.level)).toEqual(['warn']);
    expect(JSON.stringify(logger.records)).not.toContain(TOKEN);
  });
});

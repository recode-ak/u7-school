import { describe, expect, test } from 'bun:test';
import { err, ok } from 'dmg-core';
import { TelegramGroupSetup } from './telegram-group-setup';
import type {
  StudentGroupApi,
  StudentGroupInfo,
} from './telegram-group-setup.types';

// Адаптер порта настроек группы студентов: читает группу (`getChat`) и
// называет проблемы — темы живут только в форуме, а новичок видит прошлые
// сообщения темы, только если история для новых участников открыта. Bot API
// этих настроек не меняет: что включить, организаторам пишет уведомление.
// Сбой Bot API — `unavailable`, текст ошибки (в нём бывает токен) не выходит.

const GROUP = -1001234567890;

class FixedGroupApi implements StudentGroupApi {
  readonly asked: number[] = [];

  constructor(private readonly answer: StudentGroupInfo | Error) {}

  async getChat(chatId: number): Promise<StudentGroupInfo> {
    this.asked.push(chatId);
    if (this.answer instanceof Error) throw this.answer;
    return this.answer;
  }
}

const problemsOf = async (answer: StudentGroupInfo | Error) => {
  const api = new FixedGroupApi(answer);
  const result = await new TelegramGroupSetup(api, GROUP).problems();
  expect(api.asked).toEqual([GROUP]);
  return result;
};

describe('TelegramGroupSetup', () => {
  test('форум с видимой историей — проблем нет', async () => {
    expect(
      await problemsOf({ is_forum: true, has_visible_history: true }),
    ).toEqual(ok([]));
  });

  test('история скрыта — hiddenHistory', async () => {
    expect(await problemsOf({ is_forum: true })).toEqual(ok(['hiddenHistory']));
  });

  test('не форум и история скрыта — обе проблемы по порядку', async () => {
    expect(await problemsOf({})).toEqual(ok(['notForum', 'hiddenHistory']));
  });

  test('Bot API отказал — unavailable без текста ошибки', async () => {
    const result = await problemsOf(
      new TypeError('https://api.telegram.org/bot123:SECRET/getChat'),
    );

    expect(result).toEqual(err({ reason: 'unavailable' }));
  });
});

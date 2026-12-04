import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { StudentGroupCheck } from './student-group-check';
import type {
  StudentGroupApi,
  StudentGroupInfo,
} from './student-group-check.types';

// Проверка группы студентов при старте: темы потоков живут только в форуме,
// а новичок видит прошлые сообщения темы (приветствие, объявления ментора),
// только если история для новых участников открыта. Bot API менять это не
// умеет — бот предупреждает в логе, что включить в настройках группы. Старт
// проверка не прерывает.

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

const warningsOf = async (answer: StudentGroupInfo | Error) => {
  const logger = new MemoryLogger();
  const api = new FixedGroupApi(answer);
  await new StudentGroupCheck(api, logger).run(GROUP);
  expect(api.asked).toEqual([GROUP]);
  return logger.records
    .filter((record) => record.level === 'warn')
    .map((record) => record.message);
};

describe('StudentGroupCheck', () => {
  test('форум с видимой историей — предупреждений нет', async () => {
    expect(
      await warningsOf({ is_forum: true, has_visible_history: true }),
    ).toEqual([]);
  });

  test('история скрыта от новых участников — предупреждение с тем, что включить', async () => {
    expect(await warningsOf({ is_forum: true })).toEqual([
      'группа студентов: история скрыта от новых участников — новичок не увидит приветствие и прошлые сообщения темы; включи «История чата для новых участников: видна» в настройках группы',
    ]);
  });

  test('группа не форум — предупреждение: темы потоков не создадутся', async () => {
    expect(await warningsOf({ has_visible_history: true })).toEqual([
      'группа студентов не форум — темы потоков не создадутся; включи «Темы» в настройках группы',
    ]);
  });

  test('Bot API отказал — одно предупреждение с именем ошибки, без текста (в нём бывает адрес с токеном), старт идёт дальше', async () => {
    const logger = new MemoryLogger();
    const api = new FixedGroupApi(
      new TypeError('https://api.telegram.org/bot123:SECRET/getChat'),
    );

    await new StudentGroupCheck(api, logger).run(GROUP);

    expect(logger.records).toEqual([
      expect.objectContaining({
        level: 'warn',
        message: 'группа студентов не проверена',
        meta: { name: 'TypeError' },
      }),
    ]);
    expect(JSON.stringify(logger.records)).not.toContain('SECRET');
  });
});

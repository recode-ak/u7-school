import { describe, expect, test } from 'bun:test';
import { loadConfig } from './config';

describe('loadConfig', () => {
  const setValidEnv = () => {
    process.env.BOT_TOKEN = 'test-token';
    process.env.COMMUNITY_GROUP_URL = 'https://t.me/+comm';
    process.env.COMMUNITY_GROUP_ID = '-1003964284604';
    process.env.STUDENT_GROUP_INVITE = 'https://t.me/+stud';
    process.env.STUDENT_GROUP_ID = '-1003960918937';
    process.env.BOT_ADMIN_UUID = '550e8400-e29b-41d4-a716-446655440000';
    process.env.NODE_ENV = 'test';
    process.env.DB_DIR = './test-data';
  };

  test('валидный env загружается корректно', () => {
    const originalEnv = { ...process.env };
    setValidEnv();

    const config = loadConfig(process.env);

    expect(config.botToken).toBe('test-token');
    expect(config.communityGroupUrl).toBe('https://t.me/+comm');
    expect(config.communityGroupId).toBe(-1003964284604);
    expect(config.studentGroupInvite).toBe('https://t.me/+stud');
    expect(config.studentGroupId).toBe(-1003960918937);
    expect(config.botAdminUuid).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(config.mode).toBe('test');
    expect(config.dbDir).toBe('./test-data');

    process.env = originalEnv;
  });

  test("dbDir по умолчанию './data'", () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.DB_DIR;

    const config = loadConfig(process.env);

    expect(config.dbDir).toBe('./data');

    process.env = originalEnv;
  });

  test('отсутствующий BOT_TOKEN выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.BOT_TOKEN;

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('невалидный BOT_ADMIN_UUID выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    process.env.BOT_ADMIN_UUID = 'not-a-uuid';

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('отсутствующий COMMUNITY_GROUP_ID выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.COMMUNITY_GROUP_ID;

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('отсутствующий COMMUNITY_GROUP_URL выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.COMMUNITY_GROUP_URL;

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('отсутствующий STUDENT_GROUP_ID выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.STUDENT_GROUP_ID;

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('отсутствующий STUDENT_GROUP_INVITE выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.STUDENT_GROUP_INVITE;

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('отсутствующий NODE_ENV выбрасывает ошибку (дефолта нет)', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    delete process.env.NODE_ENV;

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('невалидный NODE_ENV выбрасывает ошибку', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    process.env.NODE_ENV = 'staging';

    expect(() => loadConfig(process.env)).toThrow();

    process.env = originalEnv;
  });

  test('NODE_ENV=production принимается', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    process.env.NODE_ENV = 'production';

    const config = loadConfig(process.env);
    expect(config.mode).toBe('production');

    process.env = originalEnv;
  });

  test('NODE_ENV=development принимается', () => {
    const originalEnv = { ...process.env };
    setValidEnv();
    process.env.NODE_ENV = 'development';

    const config = loadConfig(process.env);
    expect(config.mode).toBe('development');

    process.env = originalEnv;
  });

  test('окружение — параметр: глобальный process.env не читается', () => {
    const config = loadConfig({
      BOT_TOKEN: 'literal-token',
      COMMUNITY_GROUP_URL: 'https://t.me/+comm',
      COMMUNITY_GROUP_ID: '-1',
      STUDENT_GROUP_INVITE: 'https://t.me/+stud',
      STUDENT_GROUP_ID: '-2',
      BOT_ADMIN_UUID: '550e8400-e29b-41d4-a716-446655440000',
      NODE_ENV: 'test',
    });

    expect(config.botToken).toBe('literal-token');
    expect(config.dbDir).toBe('./data');
  });
});

describe('loadConfig: WEBHOOK_SECRET', () => {
  const base = {
    BOT_TOKEN: 'test-token',
    COMMUNITY_GROUP_URL: 'https://t.me/+comm',
    COMMUNITY_GROUP_ID: '-1',
    STUDENT_GROUP_INVITE: 'https://t.me/+stud',
    STUDENT_GROUP_ID: '-2',
    BOT_ADMIN_UUID: '550e8400-e29b-41d4-a716-446655440000',
    NODE_ENV: 'test',
  };

  test('секрет читается в webhookSecret', () => {
    const config = loadConfig({ ...base, WEBHOOK_SECRET: 'abc_DEF-123' });

    expect(config.webhookSecret).toBe('abc_DEF-123');
  });

  test('неверный формат — бросок, значения нет в сообщении', () => {
    const bad = 'плохой секрет с пробелом';
    let message = '';
    try {
      loadConfig({ ...base, WEBHOOK_SECRET: bad });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).not.toBe('');
    expect(message).not.toContain(bad);
  });

  test('слишком длинный секрет (257 знаков) — бросок', () => {
    expect(() =>
      loadConfig({ ...base, WEBHOOK_SECRET: 'a'.repeat(257) }),
    ).toThrow();
  });

  test('не задан или пуст — undefined', () => {
    expect(loadConfig(base).webhookSecret).toBeUndefined();
    expect(
      loadConfig({ ...base, WEBHOOK_SECRET: '' }).webhookSecret,
    ).toBeUndefined();
  });
});

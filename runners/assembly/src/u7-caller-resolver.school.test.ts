import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { TempDir, testTrace } from 'dmg-core/testing';
import { ConsoleLogger } from './console-logger';
import { U7App } from './u7-app';

// Выжимка школы на субъекте: список школы задаёт сборка, роль MENTOR записи
// на неё не влияет.

describe('U7CallerResolver: роли школы по списку', () => {
  const LISTED = '22222222-2222-4222-8222-222222222222';
  const OUTSIDER = '66666666-6666-4666-8666-666666666666';
  const row = (uuid: string, telegramId: number, roles: string[]) => ({
    uuid,
    name: `Пользователь ${telegramId}`,
    telegramId,
    roles,
    createdAt: Date.UTC(2026, 5, 1),
  });

  let tmp: TempDir;
  let app: U7App;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-school-roles-');
    await mkdir(join(tmp.path, 'users'), { recursive: true });
    await Bun.write(
      join(tmp.path, 'users', 'users.json'),
      JSON.stringify([
        row(LISTED, 11, ['GUEST']),
        row(OUTSIDER, 13, ['MENTOR']),
      ]),
    );
    app = new U7App(
      {
        mode: 'test',
        dbDir: tmp.path,
        communityGroup: { id: 1, url: 'https://t.me/test-comm' },
        studentGroup: { id: 2, inviteUrl: 'https://t.me/test-stud' },
      },
      {
        logger: new ConsoleLogger(),
        school: { mentors: [LISTED] },
      },
    );
  });

  afterAll(() => {
    tmp.dispose();
  });

  test('resolve: uuid из списка менторов — isSchoolMentor() true, без роли MENTOR в записи', async () => {
    const subject = (await app.callers.resolve(LISTED, testTrace())).subject();

    expect(subject?.isSchoolMentor()).toBe(true);
    expect(subject?.hasRole('MENTOR')).toBe(false);
  });

  test('resolve: roles MENTOR вне списка — isSchoolMentor() false, пустая выжимка', async () => {
    const subject = (
      await app.callers.resolve(OUTSIDER, testTrace())
    ).subject();

    expect(subject?.hasRole('MENTOR')).toBe(true);
    expect(subject?.isSchoolMentor()).toBe(false);
    expect(subject?.schoolRoles()).toEqual([]);
  });
});

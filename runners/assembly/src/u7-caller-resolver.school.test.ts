import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { UserAr } from '@u7-scl/domain/user/contract';
import { ok } from 'dmg-core';
import { TempDir, testTrace } from 'dmg-core/testing';
import { ConsoleLogger } from './console-logger';
import { SchoolRoster } from './school/school-roster';
import { U7App } from './u7-app';
import { U7CallerResolver } from './u7-caller-resolver';

// Выжимка школы на субъекте (Р1-1): список школы задаёт сборка, роль MENTOR
// записи на неё не влияет. Оба входа резолвера.

describe('U7CallerResolver: роли школы по списку', () => {
  const LISTED = '22222222-2222-4222-8222-222222222222';
  const ORGANIZER = '55555555-5555-4555-8555-555555555555';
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
        row(ORGANIZER, 12, ['GUEST']),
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
        school: { mentors: [LISTED], organizers: [ORGANIZER] },
      },
    );
  });

  afterAll(() => {
    tmp.dispose();
  });

  test('resolve: uuid из списка менторов — isSchoolMentor() true, без роли MENTOR в записи', async () => {
    const subject = (await app.callers.resolve(LISTED, testTrace())).subject();

    expect(subject?.isSchoolMentor()).toBe(true);
    expect(subject?.isSchoolOrganizer()).toBe(false);
    expect(subject?.isMentor()).toBe(false);
  });

  test('resolve: uuid из списка организаторов — isSchoolOrganizer() true', async () => {
    const subject = (
      await app.callers.resolve(ORGANIZER, testTrace())
    ).subject();

    expect(subject?.isSchoolOrganizer()).toBe(true);
    expect(subject?.isSchoolMentor()).toBe(false);
  });

  test('resolve: roles MENTOR вне списка — isSchoolMentor() false, пустая выжимка', async () => {
    const subject = (
      await app.callers.resolve(OUTSIDER, testTrace())
    ).subject();

    expect(subject?.isMentor()).toBe(true);
    expect(subject?.isSchoolMentor()).toBe(false);
    expect(subject?.schoolRoles()).toEqual([]);
  });

  test('resolveByTelegramId: uuid из списка менторов — isSchoolMentor() true', async () => {
    const subject = (
      await app.callers.resolveByTelegramId(11, testTrace())
    ).subject();

    expect(subject?.uuid).toBe(LISTED);
    expect(subject?.isSchoolMentor()).toBe(true);
  });

  test('resolveByTelegramId: roles MENTOR вне списка — isSchoolMentor() false', async () => {
    const subject = (
      await app.callers.resolveByTelegramId(13, testTrace())
    ).subject();

    expect(subject?.isMentor()).toBe(true);
    expect(subject?.isSchoolMentor()).toBe(false);
  });

  test('роли берутся у переданного списка (подмена api): оба входа', async () => {
    const view = UserAr.restore({
      uuid: LISTED,
      name: 'Список',
      telegramId: 1,
      roles: ['GUEST'],
      createdAt: 1,
      updatedAt: 1,
      version: 0,
    }).view();
    const resolver = new U7CallerResolver(
      { dispatch: async () => ok(view) } as never,
      new SchoolRoster([LISTED], [LISTED]),
    );

    const byId = (await resolver.resolve(LISTED, testTrace())).subject();
    const byTg = (await resolver.resolveByTelegramId(1, testTrace())).subject();

    for (const subject of [byId, byTg]) {
      expect(subject?.isSchoolMentor()).toBe(true);
      expect(subject?.isSchoolOrganizer()).toBe(true);
    }
  });
});

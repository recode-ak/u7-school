import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TempDir } from 'dmg-core/testing';
import { ConsoleLogger } from '../src/console-logger';
import { U7_SCHOOL_STATIC } from '../src/school';
import { U7App } from '../src/u7-app';
import type { U7AppEnv } from '../src/u7-app.types';

// Школа в сборке: списки менторов и организаторов задаёт сборка, не окружение.
// Выбор между переопределением и статикой — `createSchool` (`school.test.ts`);
// здесь — проводка порта `school` и граница окружения.

const env = (dbDir: string): U7AppEnv => ({
  mode: 'test',
  dbDir,
  communityGroup: { id: 1, url: 'https://t.me/test-comm' },
  studentGroup: { id: 2, inviteUrl: 'https://t.me/test-stud' },
});

let tmp: TempDir;

beforeEach(() => {
  tmp = TempDir.create('u7-app-school-');
});

afterEach(() => {
  tmp.dispose();
});

const appWith = (school: { mentors?: string[]; organizers?: string[] }) =>
  new U7App(env(tmp.path), { logger: new ConsoleLogger(), school });

describe('U7App: список школы из сборки', () => {
  test('порт school переопределяет менторов и организаторов', () => {
    const app = appWith({ mentors: ['m-1'], organizers: ['o-1'] });

    expect(app.school.mentors).toEqual(['m-1']);
    expect(app.school.organizers).toEqual(['o-1']);
  });

  test('production с портом school — исключение сборки', () => {
    expect(
      () =>
        new U7App(
          { ...env(tmp.path), mode: 'production' },
          { logger: new ConsoleLogger(), school: { mentors: ['m-1'] } },
        ),
    ).toThrow('Порт school в production');
  });

  test('окружение списков не задаёт: поле `mentors` окружения игнорируется', () => {
    const app = new U7App(
      { ...env(tmp.path), mode: 'production', mentors: ['from-env'] } as never,
      { logger: new ConsoleLogger() },
    );

    expect(app.school.mentors).not.toContain('from-env');
    expect(app.school.mentors).toEqual([...U7_SCHOOL_STATIC.mentors]);
  });
});

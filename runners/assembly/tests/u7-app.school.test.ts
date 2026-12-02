import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  AcceptGroupLeaveUcDef,
  ListStreamGroupRecipientsUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { SystemCaller } from 'dmg-core';
import { expectOk, TempDir, testTrace } from 'dmg-core/testing';
import { ConsoleLogger } from '../src/console-logger';
import { TEST_SCHOOL, U7_SCHOOL_STATIC } from '../src/school';
import { TestU7App } from '../src/testing';
import { U7App } from '../src/u7-app';
import type { U7AppEnv } from '../src/u7-app.types';

// Школа в сборке (Ф1 streams-group-wizard): список менторов и организаторов
// задаёт сборка, не окружение (Р1-3); групповое уведомление о выходе из
// группы идёт получателям одним списком без повторов (Р1-6).
//
// Уровень «одно сообщение» — ближайший достижимый из сборки: доставку
// уведомлений строит UI-раннер (`runners/u7-bot`), сборка её не содержит.
// Здесь — путь события и запрос получателей, как их читает уведомление
// (`from: 'query'`, `streamId` из payload): человек с двумя ролями приходит в
// списке один раз, а число сообщений равно числу элементов (`fields: ['userId']`).

const STREAM = '0b6f2c1e-8a4d-4f3b-9c2e-1d5a7b9e3f10';
const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const BOTH = '66666666-6666-4666-8666-666666666666'; // ментор потока и организатор
const OTHER_ORGANIZER = '77777777-7777-4777-8777-777777777777';
const LEAVER = '88888888-8888-4888-8888-888888888888';
const LEAVER_ROW = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const STEP = '33333333-3333-4333-8333-333333333333';
const T0 = Date.UTC(2026, 5, 1, 10);

const system = new SystemCaller({
  kind: 'app',
  module: 'u7-app',
  name: 'school-test',
});

const env = (dbDir: string): U7AppEnv => ({
  mode: 'test',
  dbDir,
  communityGroup: { id: 1, url: 'https://t.me/test-comm' },
  studentGroup: { id: 2, inviteUrl: 'https://t.me/test-stud' },
});

const stream = {
  uuid: STREAM,
  schoolId: SCHOOL,
  title: 'Поток JS-1',
  description: 'Основной поток курса JavaScript',
  mentorId: BOTH,
  moduleId: MODULE,
  startDate: T0,
  status: 'active',
  contentSnapshot: [
    {
      projectId: '11111111-1111-4111-8111-111111111111',
      projectTitle: 'Введение',
      lessons: [
        {
          lessonId: '22222222-2222-4222-8222-222222222222',
          lessonTitle: 'Урок 1',
          stepIds: [STEP],
        },
      ],
    },
  ],
  createdAt: T0,
  updatedAt: T0,
  version: 0,
};

const leaverRow = {
  uuid: LEAVER_ROW,
  streamId: STREAM,
  userId: LEAVER,
  enrolledAt: T0,
  status: 'active',
  currentStepId: STEP,
  steps: [{ stepId: STEP, status: 'issued', issuedAt: T0 }],
  createdAt: T0,
  updatedAt: T0,
  version: 0,
};

let tmp: TempDir;

beforeEach(async () => {
  tmp = TempDir.create('u7-app-school-');
  await mkdir(join(tmp.path, 'streams'), { recursive: true });
  await Bun.write(
    join(tmp.path, 'streams', 'streams.json'),
    JSON.stringify([stream]),
  );
  await Bun.write(
    join(tmp.path, 'streams', 'students.json'),
    JSON.stringify([leaverRow]),
  );
});

afterEach(() => {
  tmp.dispose();
});

const appWith = (school: { mentors?: string[]; organizers?: string[] }) =>
  new U7App(env(tmp.path), { logger: new ConsoleLogger(), school });

/** Получатели так, как их запрашивает уведомление по `streamId` события. */
const recipientsOf = async (app: U7App) =>
  expectOk(
    await app.apiApp.dispatch(
      StreamModuleDef,
      ListStreamGroupRecipientsUcDef.command({ streamId: STREAM }),
      system,
      testTrace(),
    ),
  );

describe('U7App: получатели групповых уведомлений', () => {
  test('выход из группы: человек и ментор потока, и организатор — одно сообщение', async () => {
    const app = appWith({ mentors: [BOTH], organizers: [BOTH] });
    const delivered: Array<{ userId: string }[]> = [];
    const unsubscribe = app.eventBus.subscribe(
      StudentEvents.leftGroup,
      async (envelope) => {
        delivered.push(
          expectOk(
            await app.apiApp.dispatch(
              StreamModuleDef,
              ListStreamGroupRecipientsUcDef.command({
                streamId: envelope.payload.streamId,
              }),
              system,
              testTrace(),
            ),
          ),
        );
      },
    );

    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        AcceptGroupLeaveUcDef.command({ userId: LEAVER }),
        system,
        testTrace(),
      ),
    );
    await Bun.sleep(100);
    unsubscribe();

    expect(delivered).toEqual([[{ userId: BOTH }]]);
  });

  test('организатор и ментор потока — разные люди: два сообщения', async () => {
    const app = appWith({ mentors: [BOTH], organizers: [OTHER_ORGANIZER] });

    expect(await recipientsOf(app)).toEqual([
      { userId: OTHER_ORGANIZER },
      { userId: BOTH },
    ]);
  });

  test('список организаторов порта — источник получателей, а не роль в записи', async () => {
    const app = appWith({ organizers: [OTHER_ORGANIZER] });

    const ids = (await recipientsOf(app)).map((r) => r.userId);

    expect(ids).toContain(OTHER_ORGANIZER);
    expect(ids).toContain(BOTH);
  });
});

describe('U7App: список школы из сборки', () => {
  test('порт school переопределяет менторов и организаторов', () => {
    const app = appWith({ mentors: ['m-1'], organizers: ['o-1'] });

    expect(app.school.mentors).toEqual(['m-1']);
    expect(app.school.organizers).toEqual(['o-1']);
  });

  test('порт задан частично — второй список остаётся из статики школы', () => {
    const app = appWith({ mentors: ['m-1'] });

    expect(app.school.mentors).toEqual(['m-1']);
    expect(app.school.organizers).toEqual([...U7_SCHOOL_STATIC.organizers]);
  });

  test('production без порта — статичные списки школы', () => {
    const app = new U7App(
      { ...env(tmp.path), mode: 'production' },
      { logger: new ConsoleLogger() },
    );

    expect(app.school.mentors).toEqual([...U7_SCHOOL_STATIC.mentors]);
    expect(app.school.organizers).toEqual([...U7_SCHOOL_STATIC.organizers]);
  });

  test('окружение списков не задаёт: поле `mentors` окружения игнорируется', () => {
    const app = new U7App(
      { ...env(tmp.path), mode: 'production', mentors: ['from-env'] } as never,
      { logger: new ConsoleLogger() },
    );

    expect(app.school.mentors).not.toContain('from-env');
    expect(app.school.mentors).toEqual([...U7_SCHOOL_STATIC.mentors]);
  });

  test('TestU7App без списка — менторы тестовой школы', () => {
    const app = new TestU7App(tmp.path).app;

    expect(app.school.mentors).toEqual([...TEST_SCHOOL.mentors]);
  });

  test('TestU7App со списком мира — менторы мира', () => {
    const app = new TestU7App(tmp.path, ['world-mentor']).app;

    expect(app.school.mentors).toEqual(['world-mentor']);
  });
});

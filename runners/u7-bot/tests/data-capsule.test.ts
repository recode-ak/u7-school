import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConsoleLogger, TEST_SCHOOL, U7App } from '@u7-scl/assembly';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { type BridgePerson, BridgeWorld } from './helpers/bridge-world';
import { createTestApp, type TestApp } from './helpers/test-app';
import { waitUntil } from './helpers/wait-until';

// Капсула данных: записи релиза 0.5.0 читаются текущим кодом, диалог
// продолжается. Утверждения не меняются при переездах; капсулу не
// перегенерировать (README).

const CAPSULE = join(import.meta.dir, 'fixtures', 'data-capsule');
const DB = join(CAPSULE, 'db');
/** Каталог бесед в раскладке 0.5.0: капсула хранит именно её. */
const CAPSULE_CONVERSATIONS = 'conversations/open-school-bot';
const OPLOG_SCRIPT = join(import.meta.dir, '../../../scripts/oplog.ts');

/** Гость: беседа школы открыта на отзывах (1/3). */
const SCHOOL_TG = 1001;
/** Кандидат: старый механизм на карточке курса «Основы программирования». */
const LEGACY_TG = 1002;
const JOB = 'inactivitySweep';
/** Прогон Job в капсуле: 2026-11-25 18:59:59.990 UTC. */
const CAPSULE_JOB_RUN = Date.UTC(2026, 10, 25, 18, 59, 59, 990);
/** Сутки спустя после 19:00: запуск 2026-11-26 упущен. */
const AFTER_MISSED_RUN = Date.UTC(2026, 10, 26, 20);
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;

type TelegramSide = {
  readonly chats: Readonly<Record<string, readonly BotChatLine[]>>;
};

const lineOf = (person: BridgePerson, messageId: number) =>
  person.lines().find((line) => line.message_id === messageId);

describe('Капсула 0.5.0: беседа школы и сессия старого механизма продолжаются', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('data-capsule');
    await cp(join(DB, CAPSULE_CONVERSATIONS), world.conversations, {
      recursive: true,
    });
    await cp(join(DB, 'bot'), join(world.dbDir, 'bot'), {
      recursive: true,
    });
    // Telegram помнит сообщения прошлой жизни бота: те же id, текст и кнопки.
    const telegram = (await Bun.file(
      join(CAPSULE, 'telegram.json'),
    ).json()) as TelegramSide;
    for (const [chat, lines] of Object.entries(telegram.chats)) {
      for (const line of lines) {
        const sent = await world.api.sendMessage({
          chat_id: Number(chat),
          text: line.text,
          entities: line.entities,
          reply_markup: { inline_keyboard: line.keyboard },
        });
        // Ломается стенд, а не капсула: нумерация message_id в подставном
        // Telegram изменилась, и ссылки беседы из капсулы указывают мимо.
        const issued = sent.ok
          ? (sent.result as { message_id?: number }).message_id
          : undefined;
        expect(
          issued,
          `СТЕНД СЛОМАН, не капсула: подставной Telegram выдал message_id ${issued}, а в telegram.json у чата ${chat} — ${line.message_id}`,
        ).toBe(line.message_id);
      }
    }
    world = await world.restart();
  });

  afterEach(async () => {
    await world.cleanup();
  });

  // Вид экрана отзывов сменился намеренно (0.7.0, общая карточка отзыва):
  // первое нажатие на старом сообщении — «Экран обновился.» и свежий вид той
  // же карточки (D-UI-46), второе листает. Решение Нурболата, 2026-11-27.
  test('«След. ▶️» на отзывах из капсулы правит то же сообщение — «Экран обновился.», затем отзыв 2/3', async () => {
    const school = world.person(SCHOOL_TG);
    const reviews = school.last();
    expect(reviews.text).toContain('Отзывы о школе · 1/3');

    await school.press('След. ▶️');

    expect(lineOf(school, reviews.message_id)?.edits).toBe(1);
    expect(school.last().message_id).toBe(reviews.message_id);
    expect(school.last().text).toContain('Экран обновился.');
    expect(school.last().text).toContain('Отзывы о школе · 1/3');

    await school.press('След. ▶️');

    expect(lineOf(school, reviews.message_id)?.edits).toBe(2);
    expect(school.last().text).toContain('Отзывы о школе · 2/3');
  });

  test('«Назад» на отзывах из капсулы — хаб школы, путь старой сессии — якорь моста', async () => {
    const school = world.person(SCHOOL_TG);

    await school.press('Назад');

    expect(school.last().text).toContain(HUB_TITLE);
    expect(world.dialogOf(SCHOOL_TG)?.path).toBe('school/bridge');
  });

  test('текст при экране школы из капсулы — «Выберите вариант.» беседы', async () => {
    const school = world.person(SCHOOL_TG);

    await school.say('привет');

    expect(school.last().text).toBe('Выберите вариант.');
  });

  test('«1. Синтаксис» карточки курса из капсулы — каталог беседы с начала, путь — якорь курсов: штамп и shortId прошлой жизни приняты', async () => {
    const legacy = world.person(LEGACY_TG);
    expect(world.dialogOf(LEGACY_TG)).toEqual({
      path: 'course/course-catalog',
      seq: 2,
    });

    await legacy.press('1. Синтаксис');

    expect(world.lastAnswer()).toBeUndefined();
    expect(legacy.last().text).toContain('Курс 1/');
    expect(world.dialogOf(LEGACY_TG)?.path).toBe('course/bridge');
  });
});

describe('Капсула 0.5.0: лог операций читается `bun run oplog`', () => {
  let dbDir: string;

  beforeEach(async () => {
    dbDir = await mkdtemp(join(tmpdir(), 'data-capsule-oplog-'));
    await cp(join(DB, 'oplog'), join(dbDir, 'oplog'), { recursive: true });
  });

  afterEach(() => rm(dbDir, { recursive: true, force: true }));

  const oplog = (args: string[]) => {
    const proc = Bun.spawnSync(
      [process.execPath, 'run', OPLOG_SCRIPT, ...args],
      {
        env: { ...process.env, DB_DIR: dbDir },
      },
    );
    return { code: proc.exitCode, stdout: proc.stdout.toString() };
  };

  test('--op inactivitySweep --json — запись прогона Job: вид, итог, событие и запись агрегата', () => {
    const res = oplog(['--op', JOB, '--json']);

    expect(res.code).toBe(0);
    const rows = res.stdout
      .trimEnd()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      at: CAPSULE_JOB_RUN,
      module: 'stream',
      op: JOB,
      kind: 'job',
      result: { ok: true, output: { processed: 1, failed: 0 } },
      writes: [{ aggregate: 'student', from: 0, to: 1 }],
    });
    expect(rows[0].events.map((e: { name: string }) => e.name)).toContain(
      'stream.student.inactivityWarning',
    );
  });

  test('--request tg:5 — лента цепочки апдейта старого механизма: каталог курсов', () => {
    const res = oplog(['--request', 'tg:5']);

    expect(res.code).toBe(0);
    expect(res.stdout).toContain('course.listCourses');
    expect(res.stdout).toContain('wish.listUserWishes');
    expect(res.stdout).not.toContain(`stream.${JOB}`);
  });
});

describe('Капсула 0.5.0: история прогонов Job читается планировщиком', () => {
  let app: TestApp;
  let scheduler: U7App | undefined;

  beforeEach(async () => {
    app = await createTestApp('data-capsule-job', undefined, {
      clock: { startAt: AFTER_MISSED_RUN },
    });
  });

  afterEach(async () => {
    scheduler?.stop();
    scheduler = undefined;
    await app.cleanup();
  });

  const startScheduler = () => {
    scheduler = new U7App(
      {
        mode: 'test',
        dbDir: app.fixtures.dbDir,
        communityGroup: TEST_SCHOOL.communityGroup,
        studentGroup: TEST_SCHOOL.studentGroup,
        mentors: [...TEST_SCHOOL.mentors],
      },
      { logger: new ConsoleLogger(), jobStartDelayMs: 0 },
    );
    scheduler.start();
  };

  const lastRun = async (): Promise<number | undefined> => {
    const file = join(app.fixtures.dbDir, 'jobs', 'last-runs.json');
    if (!existsSync(file)) return undefined;
    const parsed = JSON.parse(await readFile(file, 'utf8')) as {
      lastRuns: Record<string, number>;
    };
    return parsed.lastRuns[JOB];
  };

  test('прогон из капсулы прочитан: упущенный запуск догоняется сразу после старта', async () => {
    await cp(join(DB, 'jobs'), join(app.fixtures.dbDir, 'jobs'), {
      recursive: true,
    });
    expect(await lastRun()).toBe(CAPSULE_JOB_RUN);

    startScheduler();
    await waitUntil(async () => (await lastRun()) === AFTER_MISSED_RUN);

    expect(await lastRun()).toBe(AFTER_MISSED_RUN);
  });

  // Контроль предыдущего теста: догон — следствие прочитанной истории.
  test('без истории прогонов тот же старт не прогоняет Job до 19:00', async () => {
    startScheduler();
    await Bun.sleep(100);

    expect(await lastRun()).toBeUndefined();
  });
});

import { beforeEach, describe, expect, test } from 'bun:test';
import {
  chmod,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  utimes,
} from 'node:fs/promises';
import path from 'node:path';
import { U7_SCHOOL_ID } from '@u7-scl/assembly';
import { GroupReviewState } from '@u7-scl/domain/stream/testing';
import { useTempDir } from 'dmg-core/testing';
import * as v from 'valibot';
import { GroupReviewId } from '../backend/stream/src/group-review/group-review-id';
import {
  type MigrationIo,
  run,
  StreamsGroupMigration,
} from './migrate-streams-group';

// Скрипт правит сырые JSON-файлы каталога данных напрямую.
// Каталог — временный, живые данные и фикстуры проекта не читаются.

const NOW = Date.UTC(2026, 11, 3, 10);
const OLD = new Date('2026-01-01T00:00:00Z');

const STREAMS = 'streams/streams.json';
const REVIEWS = 'streams/group-reviews.json';
const SESSIONS = 'bot/sessions.json';
const LINKS = 'links/open-school-bot';
const CONVERSATIONS = 'conversations/open-school-bot';

const STREAM_A = '11111111-1111-4111-8111-111111111111';
const STREAM_B = '22222222-2222-4222-8222-222222222222';
const INVITE = 'https://t.me/+SECRET_INVITE_VALUE';
const GROUP_ID = '-1001234567890';
const KEY = 'секретное-слово-потока';
const TITLE = 'Поток-с-уникальным-названием';

/** Адрес в ссылке и снимке несёт полный id экрана: приложение UI, UI-модуль, экран. */
const enrollAddress = (extra: Record<string, unknown> = {}) => ({
  screen: 'openSchoolUi/streams/streamEnroll',
  params: { streamId: STREAM_A, ...extra },
});
const otherAddress = () => ({
  screen: 'openSchoolUi/streams/streamView',
  params: { streamId: STREAM_A, attempts: 7 },
});

const streamRecord = (
  uuid: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  uuid,
  schoolId: 'a0000000-0000-4000-8000-000000000001',
  title: TITLE,
  status: 'enrollment',
  enrollmentKey: KEY,
  createdAt: 1000,
  updatedAt: 2000,
  version: 5,
  ...extra,
});

const dirty = () => [
  streamRecord(STREAM_A, {
    telegramGroupId: GROUP_ID,
    telegramGroupInvite: INVITE,
  }),
  streamRecord(STREAM_B, { telegramGroupId: GROUP_ID }),
];

/** Снимок беседы: `streamEnroll` с `attempts` во всех четырёх местах и «чужие» адреса. */
const conversation = () => ({
  version: 2,
  person: 'p',
  serial: 3,
  refs: [
    {
      ref: 'a1',
      kind: 'open',
      address: enrollAddress({ attempts: 2 }),
      label: 'x',
    },
    { ref: 'a2', kind: 'open', address: otherAddress(), label: 'y' },
    { ref: 'a3', kind: 'home', label: 'z' },
  ],
  seen: [],
  screen: {
    serial: 1,
    instance: { address: enrollAddress({ attempts: 1 }), extra: 'e' },
    shown: 'h',
    handles: [],
    page: 0,
  },
  draft: {
    serial: 2,
    screen: 1,
    address: enrollAddress({ attempts: 4 }),
    target: { kind: 'action', action: 'send', revision: 0 },
    form: { attempts: 9, word: KEY },
    cursor: { kind: 'summary' },
    page: 0,
  },
  path: [
    { address: enrollAddress({ attempts: 5 }) },
    { address: otherAddress() },
  ],
});

const cleanConversation = () => {
  const c = conversation();
  c.refs[0] = {
    ref: 'a1',
    kind: 'open',
    address: enrollAddress(),
    label: 'x',
  };
  c.screen.instance = { address: enrollAddress(), extra: 'e' };
  c.draft.address = enrollAddress();
  c.path = [{ address: enrollAddress() }, { address: otherAddress() }];
  return c;
};

/** Сессии: у первой — диалог и экран старого мастера (слово лежало открытым текстом). */
const sessions = () => [
  {
    tgId: 1,
    session: {
      dialog: {
        path: 'mentor/create-stream',
        seq: 1,
        input: { context: { enrollmentKey: KEY } },
      },
      screen: { messageId: 5, ownerSeq: 1, text: `Кодовое слово: ${KEY}` },
    },
  },
  {
    tgId: 2,
    session: {
      dialog: { path: 'other/dialog', seq: 2, input: { context: { a: 1 } } },
      screen: { messageId: 6, ownerSeq: 2, text: 'Экран' },
    },
  },
  { tgId: 3, session: {} },
];

/** Текст и mtime всех файлов каталога: «не переписан» = то же и то же. */
async function fingerprintOf(root: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else {
        const info = await stat(full);
        out[path.relative(root, full)] =
          `${info.mtimeMs}:${await readFile(full, 'utf8')}`;
      }
    }
  };
  await walk(root);
  return out;
}

/** Файлы с временным суффиксом: после прогона их быть не должно. */
async function tempLeftovers(root: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) await walk(path.join(dir, entry.name));
      else if (entry.name.includes('.tmp')) out.push(entry.name);
    }
  };
  await walk(root);
  return out.sort();
}

describe('StreamsGroupMigration', () => {
  const tmp = useTempDir('migrate-streams-group-');

  const file = (rel: string) => tmp().file(rel);

  async function put(rel: string, data: unknown): Promise<void> {
    await mkdir(path.dirname(file(rel)), { recursive: true });
    await Bun.write(file(rel), JSON.stringify(data));
    await utimes(file(rel), OLD, OLD);
  }

  const read = async (rel: string): Promise<unknown> =>
    JSON.parse(await readFile(file(rel), 'utf8'));

  const fingerprint = () => fingerprintOf(tmp().path);

  // Каталог данных без streams/streams.json — отказ: в каждом тесте он есть.
  beforeEach(async () => {
    await put(STREAMS, []);
  });

  const migration = (seedReview = false) =>
    new StreamsGroupMigration({
      dbDir: tmp().path,
      seedReview,
      now: () => NOW,
    });

  async function fillAll(): Promise<void> {
    await put(STREAMS, dirty());
    await put(`${LINKS}/aaaa.json`, enrollAddress({ attempts: 3 }));
    await put(`${LINKS}/bbbb.json`, otherAddress());
    await put(`${CONVERSATIONS}/c1.json`, conversation());
    await put(SESSIONS, sessions());
  }

  describe('streams/streams.json', () => {
    test('удаляет telegramGroupId и telegramGroupInvite, остальное не трогает', async () => {
      await put(STREAMS, dirty());

      await migration().apply();

      expect(await read(STREAMS)).toEqual([
        streamRecord(STREAM_A),
        streamRecord(STREAM_B),
      ]);
    });

    test('порядок записей сохраняется', async () => {
      await put(STREAMS, [...dirty().reverse(), streamRecord('z-last')]);

      await migration().apply();

      const rows = (await read(STREAMS)) as Array<Record<string, unknown>>;
      expect(rows.map((r) => r.uuid)).toEqual([STREAM_B, STREAM_A, 'z-last']);
    });

    test('запись без этих полей не меняется и не считается изменённой', async () => {
      await put(STREAMS, [streamRecord(STREAM_A), ...dirty().slice(1)]);

      const report = await migration().plan();

      const entry = report.files.find((f) => f.path === STREAMS);
      expect(entry).toEqual({ path: STREAMS, records: 2, changes: 1 });
    });
  });

  describe('links/open-school-bot', () => {
    test('у streamEnroll удаляет params.attempts, streamId остаётся', async () => {
      await put(`${LINKS}/aaaa.json`, enrollAddress({ attempts: 3 }));

      await migration().apply();

      expect(await read(`${LINKS}/aaaa.json`)).toEqual(enrollAddress());
    });

    test('ссылки других экранов не тронуты', async () => {
      await put(`${LINKS}/bbbb.json`, otherAddress());
      const before = await fingerprint();

      await migration().apply();

      expect(await fingerprint()).toEqual(before);
    });
  });

  describe('conversations/open-school-bot', () => {
    test('attempts удаляется в screen.instance.address, draft.address, refs[open], path[].address', async () => {
      await put(`${CONVERSATIONS}/c1.json`, conversation());

      await migration().apply();

      expect(await read(`${CONVERSATIONS}/c1.json`)).toEqual(
        cleanConversation(),
      );
    });

    test('снимок без streamEnroll не переписывается', async () => {
      const clean = cleanConversation();
      await put(`${CONVERSATIONS}/c2.json`, clean);
      const before = await fingerprint();

      const report = await migration().apply();

      expect(await fingerprint()).toEqual(before);
      expect(report.changes).toBe(0);
    });
  });

  describe('bot/sessions.json', () => {
    test('у mentor/create-stream удаляются dialog и screen, прочие сессии нетронуты', async () => {
      await put(SESSIONS, sessions());

      await migration().apply();

      const [, other, empty] = sessions();
      expect(await read(SESSIONS)).toEqual([
        { tgId: 1, session: {} },
        other,
        empty,
      ]);
    });
  });

  describe('целостность записи', () => {
    test('файл переписан целиком, права сохранены, временных файлов нет', async () => {
      await put(STREAMS, dirty());
      await chmod(file(STREAMS), 0o640);

      await migration().apply();

      expect((await stat(file(STREAMS))).mode & 0o777).toBe(0o640);
      expect(await read(STREAMS)).toEqual([
        streamRecord(STREAM_A),
        streamRecord(STREAM_B),
      ]);
      expect(await tempLeftovers(tmp().path)).toEqual([]);
    });

    test('запись второго файла падает: первый записан целиком, второй нетронут', async () => {
      await put(STREAMS, dirty());
      await put(`${CONVERSATIONS}/c1.json`, conversation());
      const second = `${CONVERSATIONS}/c1.json`;
      const before = await readFile(file(second), 'utf8');
      // Каталог на месте временного файла: запись снимка падает после потоков.
      const blocker = `${file(second)}.tmp-${process.pid}`;
      await mkdir(blocker);

      await expect(migration().apply()).rejects.toThrow();

      expect(await read(STREAMS)).toEqual([
        streamRecord(STREAM_A),
        streamRecord(STREAM_B),
      ]);
      expect(await readFile(file(second), 'utf8')).toBe(before);
      await rm(blocker, { recursive: true });
      expect(await tempLeftovers(tmp().path)).toEqual([]);
    });
  });

  describe('--seed-review', () => {
    const reviewId = GroupReviewId.of(U7_SCHOOL_ID);

    test('нет файла: одна запись круга школы, проходит схему записи круга', async () => {
      await migration(true).apply();

      const rows = (await read(REVIEWS)) as unknown[];
      expect(rows).toHaveLength(1);
      const parsed = v.parse(GroupReviewState, rows[0]);
      expect(parsed.uuid).toBe(reviewId);
      expect(parsed.requestedAt).toBe(NOW);
    });

    test('пустой массив в файле: запись добавляется', async () => {
      await put(REVIEWS, []);

      await migration(true).apply();

      expect(await read(REVIEWS)).toHaveLength(1);
    });

    test('непустой файл не трогается', async () => {
      const existing = [
        {
          uuid: reviewId,
          createdAt: 1,
          updatedAt: 2,
          version: 3,
          requestedAt: 10,
        },
      ];
      await put(REVIEWS, existing);
      const before = await fingerprint();

      const report = await migration(true).apply();

      expect(await fingerprint()).toEqual(before);
      expect(report.changes).toBe(0);
    });

    test('без флага файл не создаётся', async () => {
      await migration(false).apply();

      expect(await Bun.file(file(REVIEWS)).exists()).toBe(false);
    });
  });

  describe('план и применение', () => {
    test('plan() ничего не пишет: содержимое и mtime те же', async () => {
      await fillAll();
      const before = await fingerprint();

      await migration(true).plan();

      expect(await fingerprint()).toEqual(before);
      expect(await Bun.file(file(REVIEWS)).exists()).toBe(false);
    });

    test('plan() даёт по каждому файлу число записей и изменений', async () => {
      await fillAll();

      const plan = await migration(true).plan();

      const by = (p: string) => plan.files.find((f) => f.path === p);
      expect(by(STREAMS)).toEqual({ path: STREAMS, records: 2, changes: 2 });
      expect(by(LINKS)).toEqual({ path: LINKS, records: 2, changes: 1 });
      expect(by(CONVERSATIONS)).toEqual({
        path: CONVERSATIONS,
        records: 1,
        changes: 1,
      });
      expect(by(SESSIONS)).toEqual({ path: SESSIONS, records: 3, changes: 1 });
      expect(by(REVIEWS)).toEqual({ path: REVIEWS, records: 0, changes: 1 });
      expect(plan.changes).toBe(6);
    });

    test('идемпотентность: повторный прогон — 0 изменений, файлы не переписаны', async () => {
      await fillAll();
      await migration(true).apply();
      for (const rel of [STREAMS, SESSIONS, REVIEWS]) {
        await utimes(file(rel), OLD, OLD);
      }
      const before = await fingerprint();

      const again = await migration(true).apply();

      expect(again.changes).toBe(0);
      for (const f of again.files) expect(f.changes).toBe(0);
      expect(await fingerprint()).toEqual(before);
    });

    test('нет каталогов ссылок, бесед и сессий — не ошибка, 0 записей', async () => {
      const plan = await migration(false).plan();

      expect(plan.changes).toBe(0);
      for (const f of plan.files.filter((x) => x.path !== STREAMS)) {
        expect(f.records).toBe(0);
        expect(f.changes).toBe(0);
      }
      expect(plan.files.map((f) => f.path)).toEqual(
        expect.arrayContaining([STREAMS, LINKS, CONVERSATIONS, SESSIONS]),
      );
    });

    test('нет streams/streams.json — отказ с абсолютным путём каталога данных', async () => {
      await rm(file(STREAMS));

      await expect(migration().plan()).rejects.toThrow(
        `Каталог данных без ${STREAMS}: ${tmp().path}`,
      );
    });
  });
});

describe('run (CLI)', () => {
  const tmp = useTempDir('migrate-streams-group-cli-');

  function fakeIo(answers: string[] = []) {
    const out: string[] = [];
    const err: string[] = [];
    const io: MigrationIo = {
      log: (line) => out.push(line),
      error: (line) => err.push(line),
      prompt: () => answers.shift() ?? null,
    };
    return { io, out, err };
  }

  async function seed(): Promise<void> {
    await mkdir(tmp().file('streams'), { recursive: true });
    await mkdir(tmp().file('bot'), { recursive: true });
    await Bun.write(tmp().file(STREAMS), JSON.stringify(dirty()));
    await Bun.write(tmp().file(SESSIONS), JSON.stringify(sessions()));
    await utimes(tmp().file(STREAMS), OLD, OLD);
    await utimes(tmp().file(SESSIONS), OLD, OLD);
  }

  const streamsText = () => readFile(tmp().file(STREAMS), 'utf8');
  const mtime = async () => (await stat(tmp().file(STREAMS))).mtimeMs;

  test('--dry-run: печатает отчёт, не спрашивает и не пишет', async () => {
    await seed();
    const before = await streamsText();
    const time = await mtime();
    const { io, out, err } = fakeIo(['y']);

    const code = await run(['--dry-run'], tmp().path, io, () => NOW);

    expect(code).toBe(0);
    expect(err).toEqual([]);
    expect(out.join('\n')).toContain(STREAMS);
    expect(await streamsText()).toBe(before);
    expect(await mtime()).toBe(time);
  });

  test('ответ y: файл переписан, отчёт и итог в выводе', async () => {
    await seed();
    const before = await streamsText();
    const { io, out } = fakeIo(['y']);

    const code = await run([], tmp().path, io, () => NOW);

    expect(code).toBe(0);
    expect(out.join('\n')).toContain(STREAMS);
    expect(await streamsText()).not.toBe(before);
  });

  test.each([['n'], ['']])('ответ «%s» — ничего не пишет', async (answer) => {
    await seed();
    const before = await streamsText();
    const { io } = fakeIo([answer]);

    const code = await run([], tmp().path, io, () => NOW);

    expect(code).toBe(0);
    expect(await streamsText()).toBe(before);
  });

  test('менять нечего — вопроса нет, код 0', async () => {
    const asked: string[] = [];
    const io: MigrationIo = {
      log: () => undefined,
      error: () => undefined,
      prompt: (q) => {
        asked.push(q);
        return 'y';
      },
    };
    await mkdir(tmp().file('streams'), { recursive: true });
    await Bun.write(
      tmp().file(STREAMS),
      JSON.stringify([streamRecord(STREAM_A)]),
    );

    expect(await run([], tmp().path, io, () => NOW)).toBe(0);
    expect(asked).toEqual([]);
  });

  test('--seed-review с подтверждением создаёт круг школы', async () => {
    await seed();
    const { io } = fakeIo(['y']);

    await run(['--seed-review'], tmp().path, io, () => NOW);

    expect(await Bun.file(tmp().file(REVIEWS)).json()).toHaveLength(1);
  });

  test('первая строка вывода — каталог данных абсолютным путём', async () => {
    await seed();
    const { io, out } = fakeIo();

    await run(['--dry-run'], tmp().path, io, () => NOW);

    expect(out[0]).toBe(`Каталог данных: ${tmp().path}`);
  });

  test('нет streams/streams.json — код 1, в сообщении абсолютный путь', async () => {
    const empty = tmp().file('без-потоков');
    await mkdir(empty);
    const { io, err } = fakeIo(['y']);

    const code = await run(['--dry-run'], empty, io, () => NOW);

    expect(code).toBe(1);
    expect(err.join('\n')).toContain(`Каталог данных без ${STREAMS}: ${empty}`);
  });

  test('битый JSON в streams/streams.json — код 1, без куска содержимого в выводе', async () => {
    await seed();
    await Bun.write(tmp().file(STREAMS), '[{"uuid": "secretword"');
    const before = await fingerprintOf(tmp().path);
    const { io, out, err } = fakeIo(['y']);

    const code = await run([], tmp().path, io, () => NOW);

    expect(code).toBe(1);
    expect(err.join('\n')).toContain(`Битый файл данных: ${STREAMS}`);
    expect([...out, ...err].join('\n')).not.toContain('secretword');
    expect(await fingerprintOf(tmp().path)).toEqual(before);
  });

  test('битый JSON в снимке беседы — код 1, остальные файлы не тронуты', async () => {
    await seed();
    await mkdir(tmp().file(CONVERSATIONS), { recursive: true });
    await Bun.write(tmp().file(`${CONVERSATIONS}/c1.json`), '{secretword');
    const before = await fingerprintOf(tmp().path);
    const { io, out, err } = fakeIo(['y']);

    const code = await run([], tmp().path, io, () => NOW);

    expect(code).toBe(1);
    expect(err.join('\n')).toContain(
      `Битый файл данных: ${CONVERSATIONS}/c1.json`,
    );
    expect([...out, ...err].join('\n')).not.toContain('secretword');
    expect(await fingerprintOf(tmp().path)).toEqual(before);
  });

  test('объект вместо массива в bot/sessions.json — код 1, ничего не записано', async () => {
    await seed();
    await Bun.write(tmp().file(SESSIONS), JSON.stringify({ secretword: 1 }));
    const before = await fingerprintOf(tmp().path);
    const { io, out, err } = fakeIo(['y']);

    const code = await run([], tmp().path, io, () => NOW);

    expect(code).toBe(1);
    expect(err.join('\n')).toContain(`Битый файл данных: ${SESSIONS}`);
    expect([...out, ...err].join('\n')).not.toContain('secretword');
    expect(await fingerprintOf(tmp().path)).toEqual(before);
  });

  test('массив вместо объекта в снимке беседы — код 1, ничего не записано', async () => {
    await seed();
    await mkdir(tmp().file(CONVERSATIONS), { recursive: true });
    await Bun.write(
      tmp().file(`${CONVERSATIONS}/c1.json`),
      JSON.stringify([{ secretword: 1 }]),
    );
    const before = await fingerprintOf(tmp().path);
    const { io, err } = fakeIo(['y']);

    const code = await run([], tmp().path, io, () => NOW);

    expect(code).toBe(1);
    expect(err.join('\n')).toContain(
      `Битый файл данных: ${CONVERSATIONS}/c1.json`,
    );
    expect(await fingerprintOf(tmp().path)).toEqual(before);
  });

  test('неизвестный флаг — код 1, сообщение в error, ничего не пишет', async () => {
    await seed();
    const before = await streamsText();
    const { io, err } = fakeIo(['y']);

    const code = await run(['--force'], tmp().path, io, () => NOW);

    expect(code).toBe(1);
    expect(err.join('\n')).toContain('--force');
    expect(await streamsText()).toBe(before);
  });

  test('вывод не содержит значений полей: только пути и счётчики', async () => {
    await seed();
    await mkdir(tmp().file(CONVERSATIONS), { recursive: true });
    await Bun.write(
      tmp().file(`${CONVERSATIONS}/c1.json`),
      JSON.stringify(conversation()),
    );
    const { io, out, err } = fakeIo(['y']);

    await run(['--seed-review'], tmp().path, io, () => NOW);
    const { io: dryIo, out: dryOut } = fakeIo();
    await run(['--dry-run'], tmp().path, dryIo, () => NOW);

    const text = [...out, ...err, ...dryOut].join('\n');
    expect(text.length).toBeGreaterThan(0);
    for (const secret of [INVITE, GROUP_ID, KEY, TITLE, STREAM_A, STREAM_B]) {
      expect(text).not.toContain(secret);
    }
  });
});

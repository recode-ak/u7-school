import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  EnrollmentAttemptAr,
  type EnrollmentAttemptState,
} from '@u7-scl/domain/stream';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, TempDir } from 'dmg-core/testing';
import { ValiError } from 'valibot';
import { EnrollmentAttemptId } from '../enrollment-attempt/enrollment-attempt-id';
import { EnrollmentAttemptJsonRepo } from './enrollment-attempt.json-repo';

// Репозиторий попыток кодового слова (`<dbDir>/streams/enrollment-attempts.json`):
// запись пары «человек + поток». Контракт по образцу `student.json-repo.test.ts`:
// round-trip, поиск по паре, запись без version (D-36), устаревшая версия,
// битая запись — исключение, файл цел. Одна пара — одна запись (П-3): id
// выводит прикладной слой (`EnrollmentAttemptId`), вторая запись той же пары —
// `VersionConflict`, а не дубль в файле. В файле нет слова: пара, счёт и
// моменты. Каталог временный, живые данные не читаются.

let tmpDir: TempDir;
beforeAll(() => {
  tmpDir = TempDir.create('enrollment-attempt-json-repo-test-');
});
afterAll(() => tmpDir.dispose());

const STREAM = '77777777-7777-4777-8777-777777777777';
const OTHER_STREAM = '88888888-8888-4888-8888-888888888888';
const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const T0 = Date.UTC(2026, 5, 1, 10);
const MINUTE = 60_000;
const filePath = (name: string) => tmpDir.file(name);

const pairOf = (extra: { userId?: string; streamId?: string } = {}) => ({
  userId: extra.userId ?? USER,
  streamId: extra.streamId ?? STREAM,
});

const makeAttempt = (extra: { userId?: string; streamId?: string } = {}) => {
  const pair = pairOf(extra);
  return expectOk(
    EnrollmentAttemptAr.create(
      { uuid: EnrollmentAttemptId.of(pair), ...pair },
      T0,
    ),
  );
};

const makeState = (
  extra: Partial<EnrollmentAttemptState> = {},
): EnrollmentAttemptState => ({
  uuid: crypto.randomUUID(),
  ...pairOf(),
  failures: 0,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

async function repoWith(name: string, rows: unknown[]) {
  await Bun.write(filePath(name), JSON.stringify(rows));
  return new EnrollmentAttemptJsonRepo(filePath(name));
}

describe('EnrollmentAttemptJsonRepo — save и findByPair', () => {
  test('round-trip: сохранённая запись читается по паре тем же состоянием', async () => {
    const repo = new EnrollmentAttemptJsonRepo(filePath('roundtrip.json'));
    const attempt = makeAttempt();
    expectOk(attempt.recordFailure(T0 + MINUTE));
    expectOk(attempt.recordFailure(T0 + 2 * MINUTE));
    expectOk(attempt.recordFailure(T0 + 3 * MINUTE));

    await repo.save(attempt);

    const read = await repo.findByPair(USER, STREAM);
    expect(read?.snapshot()).toEqual(attempt.snapshot());
    expect(read?.snapshot()).toMatchObject({
      failures: 3,
      lastFailureAt: T0 + 3 * MINUTE,
      lockedUntil: T0 + 3 * MINUTE + 15 * MINUTE,
    });
  });

  test('пары нет — undefined, файл не создаётся', async () => {
    const path = filePath('missing.json');
    const repo = new EnrollmentAttemptJsonRepo(path);

    expect(await repo.findByPair(USER, STREAM)).toBeUndefined();
    expect(await Bun.file(path).exists()).toBe(false);
  });

  test('поиск точный по паре: другой человек и другой поток не находятся', async () => {
    const repo = new EnrollmentAttemptJsonRepo(filePath('pair.json'));
    await repo.save(makeAttempt());

    expect(await repo.findByPair(OTHER_USER, STREAM)).toBeUndefined();
    expect(await repo.findByPair(USER, OTHER_STREAM)).toBeUndefined();
    expect((await repo.findByPair(USER, STREAM))?.snapshot().userId).toBe(USER);
  });

  test('записи разных пар лежат рядом и не мешают друг другу', async () => {
    const path = filePath('pairs.json');
    const repo = new EnrollmentAttemptJsonRepo(path);
    const a = makeAttempt();
    const b = makeAttempt({ userId: OTHER_USER });
    const c = makeAttempt({ streamId: OTHER_STREAM });

    await repo.save(a);
    await repo.save(b);
    await repo.save(c);

    const rows = JSON.parse(await Bun.file(path).text()) as unknown[];
    expect(rows).toHaveLength(3);
    expect((await repo.findByPair(OTHER_USER, STREAM))?.uuid).toBe(b.uuid);
    expect((await repo.findByPair(USER, OTHER_STREAM))?.uuid).toBe(c.uuid);
  });

  test('обновление: запись пары правится на месте, строк в файле по-прежнему одна на пару, версия растёт', async () => {
    const path = filePath('update.json');
    const repo = new EnrollmentAttemptJsonRepo(path);
    await repo.save(makeAttempt());

    const loaded = await repo.findByPair(USER, STREAM);
    if (!loaded) throw new Error('запись не найдена');
    expectOk(loaded.recordFailure(T0 + MINUTE));
    await repo.save(loaded);

    const rows = JSON.parse(
      await Bun.file(path).text(),
    ) as EnrollmentAttemptState[];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ failures: 1, version: 1 });
  });

  test('одна пара — одна запись: вторая новая запись той же пары — VersionConflict, в файле не дубль', async () => {
    const path = filePath('same-pair.json');
    const repo = new EnrollmentAttemptJsonRepo(path);
    const first = makeAttempt();
    const second = makeAttempt();
    await repo.save(first);

    await expect(repo.save(second)).rejects.toBeInstanceOf(VersionConflict);

    const rows = JSON.parse(await Bun.file(path).text()) as unknown[];
    expect(rows).toHaveLength(1);
  });

  test('запись по устаревшей версии — VersionConflict', async () => {
    const repo = new EnrollmentAttemptJsonRepo(filePath('stale.json'));
    await repo.save(makeAttempt());
    const first = await repo.findByPair(USER, STREAM);
    const second = await repo.findByPair(USER, STREAM);
    if (!first || !second) throw new Error('запись не найдена');
    expectOk(first.recordFailure(T0 + MINUTE));
    expectOk(second.recordFailure(T0 + 2 * MINUTE));
    await repo.save(first);

    await expect(repo.save(second)).rejects.toBeInstanceOf(VersionConflict);
  });

  test('в файле только пара, счёт и моменты: слова нет ни в каком виде', async () => {
    const path = filePath('shape.json');
    const repo = new EnrollmentAttemptJsonRepo(path);
    const attempt = makeAttempt();
    expectOk(attempt.recordFailure(T0 + MINUTE));
    expectOk(attempt.recordFailure(T0 + 2 * MINUTE));
    expectOk(attempt.recordFailure(T0 + 3 * MINUTE));
    await repo.save(attempt);

    const [row] = JSON.parse(await Bun.file(path).text()) as Record<
      string,
      unknown
    >[];

    const allowed = [
      'uuid',
      'userId',
      'streamId',
      'failures',
      'lastFailureAt',
      'lockedUntil',
      'createdAt',
      'updatedAt',
      'version',
    ];
    expect(Object.keys(row ?? {}).filter((k) => !allowed.includes(k))).toEqual(
      [],
    );
  });
});

describe('EnrollmentAttemptJsonRepo — записи без version (D-36)', () => {
  test('нет updatedAt и version → updatedAt = createdAt, version = 0', async () => {
    const id = crypto.randomUUID();
    const repo = await repoWith('no-version.json', [
      {
        uuid: id,
        userId: USER,
        streamId: STREAM,
        failures: 2,
        lastFailureAt: T0,
        createdAt: T0,
      },
    ]);

    const state = (await repo.findByPair(USER, STREAM))?.snapshot();

    expect(state).toMatchObject({
      uuid: id,
      failures: 2,
      lastFailureAt: T0,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  test('запись без version после неудачи сохраняется с version 1, соседние записи целы', async () => {
    const path = filePath('no-version-update.json');
    const id = crypto.randomUUID();
    const neighbour = crypto.randomUUID();
    const repo = await repoWith('no-version-update.json', [
      {
        uuid: id,
        userId: USER,
        streamId: STREAM,
        failures: 1,
        lastFailureAt: T0,
        createdAt: T0,
      },
      makeState({ uuid: neighbour, userId: OTHER_USER }),
    ]);

    const loaded = await repo.findByPair(USER, STREAM);
    if (!loaded) throw new Error('запись не найдена');
    expectOk(loaded.recordFailure(T0 + MINUTE));
    await repo.save(loaded);

    const rows = JSON.parse(
      await Bun.file(path).text(),
    ) as EnrollmentAttemptState[];
    expect(rows.find((r) => r.uuid === id)).toMatchObject({
      failures: 2,
      version: 1,
    });
    expect(rows.find((r) => r.uuid === neighbour)).toMatchObject({
      userId: OTHER_USER,
      version: 0,
    });
  });
});

describe('EnrollmentAttemptJsonRepo — битая запись', () => {
  test('невалидная запись — ValiError, файл не изменён', async () => {
    const path = filePath('broken.json');
    const text = JSON.stringify([
      makeState(),
      { uuid: 'not-a-uuid', failures: 'many' },
    ]);
    await Bun.write(path, text);
    const repo = new EnrollmentAttemptJsonRepo(path);

    await expect(repo.findByPair(USER, STREAM)).rejects.toBeInstanceOf(
      ValiError,
    );
    await expect(
      repo.save(makeAttempt({ userId: OTHER_USER })),
    ).rejects.toBeInstanceOf(ValiError);

    expect(await Bun.file(path).text()).toBe(text);
  });

  test('невалидный JSON — исключение, файл не изменён', async () => {
    const path = filePath('bad-json.json');
    const text = '[{"uuid": ';
    await Bun.write(path, text);
    const repo = new EnrollmentAttemptJsonRepo(path);

    await expect(repo.findByPair(USER, STREAM)).rejects.toThrow();
    await expect(repo.save(makeAttempt())).rejects.toThrow();

    expect(await Bun.file(path).text()).toBe(text);
  });
});

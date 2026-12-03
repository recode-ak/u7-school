import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { GroupReviewAr } from '@u7-scl/domain/stream';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, TempDir } from 'dmg-core/testing';
import { ValiError } from 'valibot';
import { GroupReviewId } from '../group-review/group-review-id';
import { GroupReviewJsonRepo } from './group-review.json-repo';

// Репозиторий круга пересмотра выпускников (`<dbDir>/streams/group-reviews.json`,
// Ф7.2, В7): запись на школу, пишет её только Job раз в сутки. Контракт по
// образцу `group-participant.json-repo.test.ts`: round-trip, поиск по id, запись
// без version (D-36), устаревшая версия, битая запись — исключение, файл цел.
// Round-trip новой записи — `create` + `save`: `restore` + `save` в пустую базу
// даёт `VersionConflict` (D-36). Каталог временный, живые данные не читаются.

let tmpDir: TempDir;
beforeAll(() => {
  tmpDir = TempDir.create('group-review-json-repo-test-');
});
afterAll(() => tmpDir.dispose());

const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const REVIEW = GroupReviewId.of(SCHOOL);
const T0 = Date.UTC(2026, 5, 1, 10);
const DAY = 24 * 60 * 60 * 1000;
const filePath = (name: string) => tmpDir.file(name);

const makeReview = () => expectOk(GroupReviewAr.create({ uuid: REVIEW }, T0));

type Row = Record<string, unknown>;
const readRows = async (path: string) =>
  JSON.parse(await Bun.file(path).text()) as Row[];

describe('GroupReviewJsonRepo — save и findById', () => {
  test('round-trip: созданный круг читается по id тем же состоянием, метки ещё нет', async () => {
    const repo = new GroupReviewJsonRepo(filePath('roundtrip.json'));
    const review = makeReview();

    await repo.save(review);

    const read = await repo.findById(REVIEW);
    expect(read?.snapshot()).toEqual(review.snapshot());
    expect(read?.lastRequestedAt()).toBeUndefined();
  });

  test('обновление: метка записывается на месте, строка в файле одна, версия растёт', async () => {
    const path = filePath('update.json');
    const repo = new GroupReviewJsonRepo(path);
    await repo.save(makeReview());

    const loaded = await repo.findById(REVIEW);
    if (!loaded) throw new Error('запись не найдена');
    expect(expectOk(loaded.request(3, T0 + DAY))).toBe('requested');
    await repo.save(loaded);

    const rows = await readRows(path);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      uuid: REVIEW,
      requestedAt: T0 + DAY,
      version: 1,
    });
    expect((await repo.findById(REVIEW))?.lastRequestedAt()).toBe(T0 + DAY);
  });

  test('круга нет — undefined, файл не создаётся', async () => {
    const path = filePath('missing.json');
    const repo = new GroupReviewJsonRepo(path);

    expect(await repo.findById(REVIEW)).toBeUndefined();
    expect(await Bun.file(path).exists()).toBe(false);
  });

  test('одна школа — одна запись: вторая новая запись с тем же id — VersionConflict, в файле не дубль', async () => {
    const path = filePath('same-school.json');
    const repo = new GroupReviewJsonRepo(path);
    await repo.save(makeReview());

    await expect(repo.save(makeReview())).rejects.toBeInstanceOf(
      VersionConflict,
    );

    expect(await readRows(path)).toHaveLength(1);
  });

  test('запись по устаревшей версии — VersionConflict', async () => {
    const repo = new GroupReviewJsonRepo(filePath('stale.json'));
    await repo.save(makeReview());
    const first = await repo.findById(REVIEW);
    const second = await repo.findById(REVIEW);
    if (!first || !second) throw new Error('запись не найдена');
    expectOk(first.request(1, T0 + DAY));
    expectOk(second.request(2, T0 + 2 * DAY));
    await repo.save(first);

    await expect(repo.save(second)).rejects.toBeInstanceOf(VersionConflict);
  });

  test('в файле только id, метка и версионные поля — ничего лишнего', async () => {
    const path = filePath('shape.json');
    const repo = new GroupReviewJsonRepo(path);
    const review = makeReview();
    expectOk(review.request(5, T0 + DAY));
    await repo.save(review);

    const [row] = await readRows(path);

    const allowed = [
      'uuid',
      'requestedAt',
      'createdAt',
      'updatedAt',
      'version',
    ];
    expect(Object.keys(row ?? {}).filter((k) => !allowed.includes(k))).toEqual(
      [],
    );
  });
});

describe('GroupReviewJsonRepo — записи без version (D-36)', () => {
  test('нет updatedAt и version → updatedAt = createdAt, version 0, метка сохранена', async () => {
    const path = filePath('no-version.json');
    await Bun.write(
      path,
      JSON.stringify([{ uuid: REVIEW, requestedAt: T0 + DAY, createdAt: T0 }]),
    );
    const repo = new GroupReviewJsonRepo(path);

    const state = (await repo.findById(REVIEW))?.snapshot();

    expect(state).toEqual({
      uuid: REVIEW,
      requestedAt: T0 + DAY,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  test('запись без version после нового круга сохраняется с version 1', async () => {
    const path = filePath('no-version-update.json');
    await Bun.write(
      path,
      JSON.stringify([{ uuid: REVIEW, requestedAt: T0 + DAY, createdAt: T0 }]),
    );
    const repo = new GroupReviewJsonRepo(path);

    const loaded = await repo.findById(REVIEW);
    if (!loaded) throw new Error('запись не найдена');
    expectOk(loaded.request(2, T0 + 200 * DAY));
    await repo.save(loaded);

    expect(await readRows(path)).toEqual([
      expect.objectContaining({
        uuid: REVIEW,
        requestedAt: T0 + 200 * DAY,
        version: 1,
      }),
    ]);
  });
});

describe('GroupReviewJsonRepo — битая запись', () => {
  test('невалидная запись — ValiError, файл не изменён', async () => {
    const path = filePath('broken.json');
    const text = JSON.stringify([{ uuid: 'not-a-uuid', requestedAt: 'вчера' }]);
    await Bun.write(path, text);
    const repo = new GroupReviewJsonRepo(path);

    await expect(repo.findById(REVIEW)).rejects.toBeInstanceOf(ValiError);
    await expect(repo.save(makeReview())).rejects.toBeInstanceOf(ValiError);

    expect(await Bun.file(path).text()).toBe(text);
  });

  test('невалидный JSON — исключение, файл не изменён', async () => {
    const path = filePath('bad-json.json');
    const text = '[{"uuid": ';
    await Bun.write(path, text);
    const repo = new GroupReviewJsonRepo(path);

    await expect(repo.findById(REVIEW)).rejects.toThrow();
    await expect(repo.save(makeReview())).rejects.toThrow();

    expect(await Bun.file(path).text()).toBe(text);
  });
});

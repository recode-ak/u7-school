import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { cleanupFixtures, loadFixtures } from './fixture-loader';

describe('FixtureLoader (powered by Test Worlds)', () => {
  // Изоляция копий по тегу — `materializer.test.ts` (copy-on-write); здесь
  // только то, чего там нет: `cleanupFixtures` снимает каталог копии.
  it('cleanupFixtures снимает каталог копии', async () => {
    const fixtures = await loadFixtures('cleanup-check');
    expect(existsSync(fixtures.dbDir)).toBe(true);

    await cleanupFixtures(fixtures);

    expect(existsSync(fixtures.dbDir)).toBe(false);
  });

  it('предоставляет все ожидаемые пути и сущности', async () => {
    const fixtures = await loadFixtures('schema-check');

    expect(existsSync(fixtures.streams)).toBe(true);
    expect(existsSync(fixtures.students)).toBe(true);
    expect(existsSync(fixtures.courses.courses)).toBe(true);
    expect(existsSync(fixtures.courses.modules)).toBe(true);
    expect(existsSync(fixtures.courses.lessons)).toBe(true);
    expect(existsSync(fixtures.courses.steps)).toBe(true);
    expect(existsSync(fixtures.peerReview.campaigns)).toBe(true);
    expect(existsSync(fixtures.peerReview.reviews)).toBe(true);

    const users = JSON.parse(await readFile(fixtures.users, 'utf-8'));
    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);

    await cleanupFixtures(fixtures);
  });
});

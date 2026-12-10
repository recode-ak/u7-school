import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { CancelWishUcDef, WishModuleDef } from '@u7-scl/domain/wish/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { TestApp } from '../helpers/test-app';
import { createTestApp, type TestActor } from '../helpers/test-app';

/**
 * Наследные записи желаний без `updatedAt` и `version` (сырой
 * `wish/wishes.json`, createdAt — число): переход cancel-wish читает такую
 * запись и переписывает файл в формате spec, соседняя запись не теряется.
 * Чтение без `updatedAt`/`version` как таковое — `dmg-core`
 * (`aggregate-def.test.ts`, `repository.test.ts`).
 */
describe('Wish: записи без updatedAt и version в wishes.json (интеграционный)', () => {
  let app: TestApp;
  let guest: TestActor;

  const INSTANT_COURSE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const OTHER_COURSE_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const TARGET_UUID = '11111111-1111-4111-8111-111111111111';
  const NEIGHBOR_UUID = '22222222-2222-4222-8222-222222222222';
  const CREATED_AT = Date.UTC(2026, 2, 1, 10, 0);
  const NEIGHBOR_AT = Date.UTC(2026, 2, 2, 11, 30);

  let wishesPath: string;

  beforeAll(async () => {
    app = await createTestApp('wish-legacy-records');
    guest = await app.userByTelegramId(1001);
    wishesPath = `${app.fixtures.dbDir}/wish/wishes.json`;

    // Сырые записи: без updatedAt/version, createdAt — число
    await Bun.write(
      wishesPath,
      JSON.stringify([
        {
          uuid: TARGET_UUID,
          userId: guest.user.uuid,
          target: { kind: 'course', courseId: INSTANT_COURSE_ID },
          status: 'expressed',
          createdAt: CREATED_AT,
        },
        {
          uuid: NEIGHBOR_UUID,
          userId: guest.user.uuid,
          target: { kind: 'course', courseId: OTHER_COURSE_ID },
          status: 'expressed',
          createdAt: NEIGHBOR_AT,
        },
      ]),
    );
  });

  afterAll(async () => {
    await app.cleanup();
  });

  const rawRows = async (): Promise<Array<Record<string, unknown>>> =>
    JSON.parse(await Bun.file(wishesPath).text());

  test('cancel-wish: файл переписан в формате spec, соседняя запись не потеряна', async () => {
    expectOk(
      await app.apiApp.dispatch(
        WishModuleDef,
        CancelWishUcDef.command({
          kind: 'course',
          courseId: INSTANT_COURSE_ID,
        }),
        guest,
        testTrace(),
      ),
    );

    const rows = await rawRows();
    expect(rows).toHaveLength(2);

    const target = rows.find((r) => r.uuid === TARGET_UUID)!;
    expect(target.status).toBe('cancelled');
    expect(target.version).toBe(1);
    expect(target.createdAt).toBe(CREATED_AT);
    expect(typeof target.updatedAt).toBe('number');

    const neighbor = rows.find((r) => r.uuid === NEIGHBOR_UUID)!;
    expect(neighbor.status).toBe('expressed');
    expect(neighbor.createdAt).toBe(NEIGHBOR_AT);
    expect(typeof neighbor.updatedAt).toBe('number');
  });
});

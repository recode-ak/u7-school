import { describe, expect, test } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { ProfileAuthoringScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { OWNER, ProfileWorld, refuse } from '../profile-world.test-kit';

// Код окна «Авторство»: два обязательных чтения — курсы автора (без статуса:
// домен отдаёт опубликованные) и его опубликованные модули, без `limit`:
// модули режутся до отбора видимых. Окно и есть эти данные, поэтому отказ
// любого чтения — отказ экрана. В данных только названия (до десяти) и
// общее число. Слова — вид окна.

type Data = DataOf<typeof ProfileAuthoringScreenDef>;

/** Названий каждого списка, которые окно показывает; остальные — числом. */
const SHOWN = 10;

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileAuthoringScreenDef.at({ userId: OWNER }),
    RuntimeKit.options(),
  );

const dataOf = async (world: ProfileWorld): Promise<Data> =>
  (await open(world.kit())).view().data as Data;

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('окно «Авторство» — чтения', () => {
  test('курсы читаются по автору без статуса и limit, модули — по автору и статусу «опубликован» без limit', async () => {
    const kit = new ProfileWorld().withCourses(1).withModules(1).kit();

    await open(kit);

    expect([...kit.ucs.names()].sort()).toEqual(['listCourses', 'listModules']);
    expect(callsOf(kit, ListCoursesUcDef.name)[0]?.input).toStrictEqual({
      authorId: OWNER,
    });
    expect(callsOf(kit, ListModulesUcDef.name)[0]?.input).toStrictEqual({
      authorId: OWNER,
      status: 'published',
    });
  });

  test.each([
    ['listCourses', ListCoursesUcDef],
    ['listModules', ListModulesUcDef],
  ] as const)('отказ %s — отказ экрана', async (_name, def) => {
    const kit = new ProfileWorld().withCourses(1).withModules(1).kit();
    kit.ucs.answer(def, refuse(CoreErrors.SERVER_INTERNAL.make()));

    const view = (await open(kit)).view();

    expect(view).toMatchObject({
      status: 'refused',
      refusal: { code: 'SERVER_INTERNAL' },
    });
  });
});

describe('окно «Авторство» — данные', () => {
  test('названия курсов и модулей как у домена и их число', async () => {
    const world = new ProfileWorld()
      .withCourseTitles(['Основы JS', 'Node.js'])
      .withModuleTitles(['Замыкания']);

    const data = await dataOf(world);

    expect(data).toStrictEqual({
      courses: { titles: ['Основы JS', 'Node.js'], total: 2 },
      modules: { titles: ['Замыкания'], total: 1 },
    });
  });

  test.each([
    [SHOWN, SHOWN],
    [SHOWN + 1, SHOWN],
  ] as const)(
    'названий %p: показано %p, число — настоящее',
    async (count, shown) => {
      const data = await dataOf(
        new ProfileWorld().withCourses(count).withModules(count),
      );

      expect(data.courses.titles).toHaveLength(shown);
      expect(data.courses.total).toBe(count);
      expect(data.modules.titles).toHaveLength(shown);
      expect(data.modules.total).toBe(count);
    },
  );
});

import { describe, expect, test } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { ProfileAuthoringScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  movedTo,
  OWNER,
  ProfileWorld,
  refuse,
} from '../profile-world.test-kit';

// Код окна «Авторство»: два обязательных чтения — курсы автора (без статуса:
// домен отдаёт опубликованные) и его опубликованные модули, без `limit`:
// модули режутся до отбора видимых. Окно и есть эти данные, поэтому отказ
// любого — отказ экрана. Потоки платформы (`listStreams` без ментора)
// декоративны: из них — сколько потоков шло по модулям курса или по модулю.
// Карточка — работа номер `page`: сначала курсы, затем модули; за концом —
// последняя. Слова — вид окна.

type Data = DataOf<typeof ProfileAuthoringScreenDef>;

const trace = requestTrace('r-act');

const open = (kit: RuntimeKit, page = 0) =>
  kit.runtime.open(
    ProfileAuthoringScreenDef.at({ userId: OWNER, page }),
    RuntimeKit.options(),
  );

const dataOf = async (world: ProfileWorld, page = 0): Promise<Data> =>
  (await open(world.kit(), page)).view().data as Data;

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('окно «Авторство» — чтения', () => {
  test('курсы — по автору без статуса и limit, модули — по автору и статусу «опубликован», потоки — без фильтра', async () => {
    const kit = new ProfileWorld().withCourses(1).withModules(1).kit();

    await open(kit);

    expect(callsOf(kit, ListCoursesUcDef.name)[0]?.input).toStrictEqual({
      authorId: OWNER,
    });
    expect(callsOf(kit, ListModulesUcDef.name)[0]?.input).toStrictEqual({
      authorId: OWNER,
      status: 'published',
    });
    expect(
      callsOf(kit, ListStreamsUcDef.name).map((call) => call.input),
    ).toContainEqual({});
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

  test('отказ listStreams — окно открыто, у работы нет строки потоков', async () => {
    const kit = new ProfileWorld().withCourseTitles(['Основы JS']).kit();
    kit.ucs.answer(ListStreamsUcDef, refuse(CoreErrors.SERVER_INTERNAL.make()));

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect((screen.view().data as Data).item).toStrictEqual({
      kind: 'course',
      title: 'Основы JS',
      modules: 0,
    });
    expect(kit.faults).toEqual([]);
  });
});

describe('окно «Авторство» — карточка работы', () => {
  test('курс: название, модулей в программе, потоков по его модулям; всего курсов и модулей', async () => {
    const world = new ProfileWorld()
      .withCourseTitles(['Основы JS'])
      .withCourseProgram(0, ['m-1', 'm-2'])
      .withModuleTitles(['Замыкания'])
      .withStreamsOn(['m-1', 'm-2', 'm-2', 'other']);

    const data = await dataOf(world);

    expect(data).toStrictEqual({
      item: { kind: 'course', title: 'Основы JS', modules: 2, streams: 3 },
      index: 0,
      courses: 1,
      modules: 1,
    });
  });

  test('модуль идёт после курсов: название и потоков по нему', async () => {
    const world = new ProfileWorld()
      .withCourseTitles(['Основы JS'])
      .withModuleTitles(['Замыкания'])
      .withStreamsOn(['module-0', 'other']);

    const data = await dataOf(world, 1);

    expect(data.item).toStrictEqual({
      kind: 'module',
      title: 'Замыкания',
      streams: 1,
    });
  });

  test('работ нет: карточки нет, числа нулевые', async () => {
    const data = await dataOf(new ProfileWorld());

    expect(data).toStrictEqual({ index: 0, courses: 0, modules: 0 });
  });
});

describe('окно «Авторство» — листание', () => {
  const world = () => new ProfileWorld().withCourses(2).withModules(1);

  test('номер за концом — последняя работа', async () => {
    const data = await dataOf(world(), 9);

    expect(data.item?.title).toBe('Модуль 1');
    expect(data.index).toBe(2);
  });

  test.each([
    [0, ['next']],
    [1, ['prev', 'next']],
    [2, ['prev']],
  ] as const)('карточка %p — кнопки листания %p', async (page, shown) => {
    const screen = await open(world().kit(), page);

    expect(
      screen
        .view()
        .actions.map((action) => action.name)
        .filter((name) => name === 'prev' || name === 'next'),
    ).toEqual([...shown]);
  });

  test.each([
    ['prev', 0],
    ['next', 2],
  ] as const)(
    '«%s» со второй карточки — тот же экран, тот же userId, страница %p',
    async (action, page) => {
      const screen = await open(world().kit(), 1);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual(
        movedTo('profileAuthoring', { userId: OWNER, page }),
      );
    },
  );
});

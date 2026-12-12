import { describe, expect, test } from 'bun:test';
import { movedTo } from '@u7-scl/fe-app/testing';
import { StageCardScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  CatalogWorld,
  courseId,
  courseOf,
  moduleId,
  snapshotOf,
} from '../courses-catalog.test-kit';

// Код карточки этапа: этап адресуется номером, соседи — `position.index ± 1`.

const trace = requestTrace('r-act');

const world = () =>
  new CatalogWorld()
    .withCourse(
      courseOf(
        1,
        'Алгоритмика',
        [1, 2, 3, 4],
        [
          ['Сортировки', [1]],
          ['Графы', [2, 3]],
          ['Финал', [4]],
        ],
      ),
    )
    .withModule(1, 'Пузырёк', snapshotOf([[1, 'П1', []]]))
    .withModule(
      2,
      'Обход',
      snapshotOf([
        [2, 'П2', []],
        [3, 'П3', []],
      ]),
    )
    .withModule(3, 'Пути', snapshotOf([[4, 'П4', []]]))
    .withModule(4, 'Итог', snapshotOf([[5, 'П5', []]]));

const open = (stage: number) =>
  world()
    .kit()
    .runtime.open(
      StageCardScreenDef.at({ courseId: courseId(1), stage }),
      RuntimeKit.options(),
    );

const actionNames = (screen: Awaited<ReturnType<typeof open>>) =>
  screen.view().actions.map((action) => action.name);

describe('карточка этапа', () => {
  test('средний этап — модули этапа с числом проектов, позиция 2/3, оба соседа; prev ведёт на этап 0', async () => {
    const screen = await open(1);

    expect(screen.view().data).toEqual({
      stage: {
        crumbs: [{ level: 'course', title: 'Алгоритмика' }],
        title: 'Графы',
        position: { index: 1, total: 3 },
        modules: [
          {
            number: 1,
            title: 'Обход',
            label: '1. Обход',
            childCount: 2,
            moduleId: moduleId(2),
          },
          {
            number: 2,
            title: 'Пути',
            label: '2. Пути',
            childCount: 1,
            moduleId: moduleId(3),
          },
        ],
      },
    });
    expect(actionNames(screen)).toEqual(['openModule', 'prev', 'next']);
    expect(
      screen.view().actions.find((action) => action.name === 'openModule')
        ?.rows,
    ).toEqual([
      { value: moduleId(2), label: '1. Обход' },
      { value: moduleId(3), label: '2. Пути' },
    ]);
    expect(await screen.act({ action: 'prev', revision: 1, trace })).toEqual(
      movedTo('stageCard', { courseId: courseId(1), stage: 0 }),
    );
  });

  test('последний этап — «След.» скрыт', async () => {
    expect(actionNames(await open(2))).toEqual(['openModule', 'prev']);
  });

  test('номер вне этапов — карточки нет, листания и модулей нет', async () => {
    const screen = await open(5);

    expect(screen.view().data).toEqual({});
    expect(actionNames(screen)).toEqual([]);
  });

  test('число проектов строки модуля — только опубликованные: черновик, видный автору, не считается', async () => {
    const screen = await world()
      .withModule(2, 'Обход', snapshotOf([[2, 'П2', []]]), ['Черновик'])
      .kit()
      .runtime.open(
        StageCardScreenDef.at({ courseId: courseId(1), stage: 1 }),
        RuntimeKit.options(),
      );

    const modules = (
      screen.view().data as { stage: { modules: { childCount: number }[] } }
    ).stage.modules;
    expect(modules.map((row) => row.childCount)).toEqual([1, 1]);
  });

  test('строки модулей — без снимка контента на каждый модуль: одно чтение модуля', async () => {
    const kit = world().kit();
    await kit.runtime.open(
      StageCardScreenDef.at({ courseId: courseId(1), stage: 1 }),
      RuntimeKit.options(),
    );

    const names = kit.ucs.calls.map((call) => call.uc);
    expect(names.filter((name) => name === 'getModuleSnapshot')).toEqual([]);
    expect(names.filter((name) => name === 'getModule')).toHaveLength(2);
  });
});

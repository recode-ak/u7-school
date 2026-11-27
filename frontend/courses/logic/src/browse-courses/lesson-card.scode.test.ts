import { describe, expect, test } from 'bun:test';
import { LessonCardScreenDef } from '@u7-scl/ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import {
  CatalogWorld,
  courseId,
  courseOf,
  lessonId,
  moduleId,
  projectId,
  snapshotOf,
} from '../courses-catalog.test-kit';

// Код карточки урока: шаги — ответ getStepsByLessons (видимые), статус шага —
// для значка; соседи — по порядку уроков проекта.

const world = () =>
  new CatalogWorld()
    .withCourse(courseOf(1, 'Курс', [1], [['Этап', [1]]]))
    .withModule(
      1,
      'Модуль',
      snapshotOf([
        [
          1,
          'Проект',
          [
            [1, 'У1', 0],
            [2, 'У2', 3],
            [3, 'У3', 0],
          ],
        ],
      ]),
    )
    .withSteps(2, [
      ['Введение', 'published'],
      ['Черновик', 'draft'],
    ]);

const open = (lesson: number) => {
  const kit = world().kit();
  return kit.runtime
    .open(
      LessonCardScreenDef.at({
        courseId: courseId(1),
        moduleId: moduleId(1),
        projectId: projectId(1),
        lessonId: lessonId(lesson),
      }),
      RuntimeKit.options(),
    )
    .then((screen) => ({ kit, screen }));
};

const actionNames = (screen: Awaited<ReturnType<typeof open>>['screen']) =>
  screen.view().actions.map((action) => action.name);

describe('карточка урока', () => {
  test('средний урок — полные крошки предков, позиция и соседи, шаги со статусом; шаги читаются одним запросом по уроку', async () => {
    const { kit, screen } = await open(2);

    expect(screen.view().data).toEqual({
      lesson: {
        crumbs: [
          { level: 'course', title: 'Курс' },
          { level: 'stage', title: 'Этап' },
          { level: 'module', title: 'Модуль' },
          { level: 'project', title: 'Проект' },
        ],
        title: 'У2',
        position: { index: 1, total: 3 },
        prevId: lessonId(1),
        nextId: lessonId(3),
        steps: [
          { title: 'Введение', status: 'published' },
          { title: 'Черновик', status: 'draft' },
        ],
      },
    });
    expect(actionNames(screen)).toEqual(['prev', 'next']);
    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'getStepsByLessons')
        .map((call) => call.input),
    ).toEqual([{ lessonIds: [lessonId(2)] }]);
  });

  test('урок без видимых шагов — шагов нет, последний урок без «След.»', async () => {
    const { screen } = await open(3);

    expect(screen.view().data).toMatchObject({ lesson: { steps: [] } });
    expect(actionNames(screen)).toEqual(['prev']);
  });

  test('урок вне проекта — карточки нет', async () => {
    const { screen } = await open(9);

    expect(screen.view().data).toEqual({});
    expect(screen.view().actions).toEqual([]);
  });
});

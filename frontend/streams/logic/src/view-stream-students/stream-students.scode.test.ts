import { describe, expect, test } from 'bun:test';
import {
  GetStreamProgressUcDef,
  GetStudentProgressUcDef,
  ListEnrollmentRequestsUcDef,
  type Standing,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StreamStudentsScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  type StudentSeed,
  StudentsWorld,
  studentRecordOf,
  students,
  studentUserOf,
} from '../streams-students-world.test-kit';
import {
  movedTo,
  refuse,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код карточки «Студенты потока»: метрики потока и один студент. Порядок,
// положение, процент и сводка — из одного чтения прогресса потока, экран их
// не пересчитывает и не сортирует (DOM-18); листание — по записи студента
// (`studentId` в адресе), а не по номеру: состав меняется, студент остаётся на
// месте. Прогресс читается только у одного студента — текущего, и только если
// запись есть в списке потока (адрес — недоверенные данные). Выбывшие скрыты,
// пока в адресе нет `showLeft`, но студент из адреса показан всегда. Видят все:
// различается только «🎯 Итог» — нужен признак `canManage` потока и невыбывший
// студент — и «↩️ Вернуть в поток»: нужен выбывший студент и признак
// `canReinstate` из `getStream` (управляет потоком и он идёт); признак «идёт»
// экран не выводит из статусов (D-72).

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const TITLE = 'Поток 1';

type Params = { studentId?: string; showLeft?: boolean };

type Data = {
  streamTitle: string;
  summary: {
    total: number;
    studying: number;
    left: number;
    passed: number;
    notMastered: number;
    unfinished: number;
    awaitingOutcome: number;
  };
  student?: {
    studentId: string;
    name: string;
    mark: string;
    state: string;
    status?: { kind: string; days?: number };
    lastActivity?: { hours: number };
    signs?: string[];
    module: { completed: number; total: number };
    projects: { completed: number; total: number };
    currentProject?: { title: string; completed: number; total: number };
    currentLesson?: { title: string };
    medianMinutes?: number;
    category?: { emoji: string; name: string };
  };
  place?: {
    position: { index: number; total: number };
    prevId?: string;
    nextId?: string;
  };
};

/** Мир с потоком 1 и студентами `seeds` в порядке ответа домена; `canManage`, `canReinstate`, `canDecideRequests` — признаки из `getStream`. */
const worldOf = (
  seeds: readonly StudentSeed[],
  canManage = false,
  canReinstate = false,
  canDecideRequests = false,
) =>
  new StudentsWorld()
    .withStream(streamOf(1, { canManage, canReinstate, canDecideRequests }))
    .withStudents(STREAM, seeds);

/** Ментор потока: управляет и решает заявки (`canDecideRequests`). */
const mentorWorld = (seeds: readonly StudentSeed[]) =>
  worldOf(seeds, true, false, true);

const open = (kit: RuntimeKit, params: Params = {}) =>
  kit.runtime.open(
    StreamStudentsScreenDef.at({ streamId: STREAM, ...params }),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as Data;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const act = (screen: Opened, action: string) =>
  screen.act({ action, revision: 1, trace });

/** Запись показанного студента. */
const shownId = (screen: Opened) => dataOf(screen).student?.studentId;

const record = studentRecordOf;

/** Студент в положении `standing`: процент 50, прочее — из `extra`. */
const seed = (
  standing: Standing,
  extra: Partial<StudentSeed> = {},
): StudentSeed => ({ standing, percent: 50, ...extra });

describe('карточка студентов — шапка и выбор студента', () => {
  test('без студента в адресе показан первый по порядку домена; название потока и сводка — по всему потоку', async () => {
    const seeds: StudentSeed[] = [
      ...students(25, 'on_track'),
      ...students(2, 'awaiting_outcome'),
      ...students(3, 'left'),
      ...students(1, 'passed'),
      ...students(1, 'not_mastered'),
      ...students(1, 'unfinished'),
    ];
    const screen = await open(worldOf(seeds).kit());

    expect(dataOf(screen).streamTitle).toBe(TITLE);
    expect(dataOf(screen).summary).toEqual({
      total: 33,
      studying: 27,
      left: 3,
      passed: 1,
      notMastered: 1,
      unfinished: 1,
      awaitingOutcome: 2,
    });
    expect(shownId(screen)).toBe(record(0));
  });

  test('студент из адреса — он и показан, позиция «i из N» по порядку домена', async () => {
    const screen = await open(worldOf(students(5)).kit(), {
      studentId: record(3),
    });

    expect(shownId(screen)).toBe(record(3));
    expect(dataOf(screen).place).toEqual({
      position: { index: 3, total: 5 },
      prevId: record(2),
      nextId: record(4),
    });
  });

  test('порядок листания — как в ответе домена: экран не сортирует, все 8 положений в обратном порядке внимания', async () => {
    const all: readonly Standing[] = [
      'left',
      'unfinished',
      'not_mastered',
      'passed',
      'on_track',
      'lagging',
      'awaiting_outcome',
      'critical',
    ];
    const seeds = all.map((standing, i) => seed(standing, { percent: i * 10 }));

    const screen = await open(worldOf(seeds).kit(), {
      studentId: record(0),
      showLeft: true,
    });

    expect(dataOf(screen).place).toEqual({
      position: { index: 0, total: 8 },
      nextId: record(1),
    });
  });

  test('адрес держит студента при смене состава: добавили студента впереди — тот же студент, позиция новая', async () => {
    const before = worldOf([
      seed('on_track', { no: 1 }),
      seed('on_track', { no: 2 }),
    ]);
    const after = worldOf([
      seed('on_track', { no: 0 }),
      seed('on_track', { no: 1 }),
      seed('on_track', { no: 2 }),
    ]);

    const was = await open(before.kit(), { studentId: record(2) });
    const now = await open(after.kit(), { studentId: record(2) });

    expect(shownId(was)).toBe(record(2));
    expect(dataOf(was).place?.position).toEqual({ index: 1, total: 2 });
    expect(shownId(now)).toBe(record(2));
    expect(dataOf(now).place?.position).toEqual({ index: 2, total: 3 });
    expect(dataOf(now).place?.prevId).toBe(record(1));
  });
});

describe('карточка студентов — блок студента', () => {
  test('блок строится по полям прогресса: имя, значок, состояние, статус, модуль, проекты, проект, урок, темп, категория', async () => {
    const world = worldOf([
      seed('lagging', {
        percent: 35,
        name: 'Дана Вымышленная',
        hours: 100,
        lagReason: 'pause',
        median: 7,
        category: { emoji: '🏃', name: 'Бегун' },
        detail: {
          module: { completed: 7, total: 20 },
          projects: { completed: 2, total: 5 },
          project: { title: 'Проект 2: Функции', completed: 3, total: 8 },
          lesson: 'Урок 4: Замыкания',
        },
      }),
    ]);

    const screen = await open(world.kit());

    expect(dataOf(screen).student).toMatchObject({
      studentId: record(0),
      name: 'Дана Вымышленная',
      mark: '⚠️',
      state: 'studying',
      status: { kind: 'pause', days: 4 },
      lastActivity: { hours: 100 },
      module: { completed: 7, total: 20 },
      projects: { completed: 2, total: 5 },
      currentProject: { title: 'Функции', completed: 3, total: 8 },
      currentLesson: { title: 'Замыкания' },
      medianMinutes: 7,
      category: { emoji: '🏃', name: 'Бегун' },
    });
  });

  test('нет данных — нет и поля: проекта, урока, темпа, категории и последнего занятия', async () => {
    const world = worldOf([
      seed('on_track', { name: 'Алия', noActivity: true }),
    ]);

    const student = dataOf(await open(world.kit())).student;

    for (const absent of [
      'currentProject',
      'currentLesson',
      'medianMinutes',
      'category',
      'lastActivity',
    ]) {
      expect(student).not.toHaveProperty(absent);
    }
  });

  test('профиля нет — «Студент» вместо имени', async () => {
    const screen = await open(worldOf([seed('on_track')]).kit());

    expect(dataOf(screen).student?.name).toBe('Студент');
  });

  test('выбывший: состояние «ушёл», статуса и последнего занятия нет даже при свежей активности, признаки исхода переданы — по ним вид назовёт причину ухода', async () => {
    const world = worldOf([
      seed('left', {
        hours: 30,
        detail: { signs: ['never_started', 'left_voluntarily'] },
      }),
    ]);

    const screen = await open(world.kit(), { showLeft: true });

    const student = dataOf(screen).student;
    expect(student?.state).toBe('left');
    expect(student?.signs).toEqual(['never_started', 'left_voluntarily']);
    expect(student).not.toHaveProperty('status');
    expect(student).not.toHaveProperty('lastActivity');
  });
});

describe('карточка студентов — листание', () => {
  const three = () => worldOf(students(3));

  test('у первого скрыта «◀️ Пред.», «След. ▶️» есть; у последнего наоборот; у среднего обе', async () => {
    const first = await open(three().kit(), { studentId: record(0) });
    const middle = await open(three().kit(), { studentId: record(1) });
    const last = await open(three().kit(), { studentId: record(2) });

    expect(actionNames(first)).toContain('next');
    expect(actionNames(first)).not.toContain('prev');
    expect(actionNames(middle)).toEqual(
      expect.arrayContaining(['prev', 'next']),
    );
    expect(actionNames(last)).toContain('prev');
    expect(actionNames(last)).not.toContain('next');
  });

  test('единственный студент — листания нет', async () => {
    const screen = await open(worldOf(students(1)).kit());

    expect(actionNames(screen)).not.toContain('prev');
    expect(actionNames(screen)).not.toContain('next');
  });

  test('«След. ▶️» и «◀️ Пред.» — карточка соседа по записи', async () => {
    const screen = await open(three().kit(), { studentId: record(1) });

    const next = await act(screen, 'next');
    const prev = await act(screen, 'prev');

    expect(next).toEqual(
      movedTo('streamStudents', { streamId: STREAM, studentId: record(2) }),
    );
    expect(prev).toEqual(
      movedTo('streamStudents', { streamId: STREAM, studentId: record(0) }),
    );
  });

  test('листание не теряет фильтр: showLeft остаётся в адресе соседа', async () => {
    const world = worldOf([...students(2, 'on_track'), seed('left')]);
    const screen = await open(world.kit(), {
      studentId: record(1),
      showLeft: true,
    });

    const next = await act(screen, 'next');

    expect(next).toEqual(
      movedTo('streamStudents', {
        streamId: STREAM,
        studentId: record(2),
        showLeft: true,
      }),
    );
  });

  test('выбывшие скрыты — листание их пропускает; показаны — идёт по ним на месте домена', async () => {
    const world = worldOf([seed('on_track'), seed('left'), seed('on_track')]);

    const hidden = await open(world.kit(), { studentId: record(0) });
    const shown = await open(world.kit(), {
      studentId: record(0),
      showLeft: true,
    });

    expect(dataOf(hidden).place).toEqual({
      position: { index: 0, total: 2 },
      nextId: record(2),
    });
    expect(dataOf(shown).place).toEqual({
      position: { index: 0, total: 3 },
      nextId: record(1),
    });
  });
});

describe('карточка студентов — студент вне выборки', () => {
  test('студент скрыт фильтром, но назван в адресе — показан на своём месте порядка домена, прочие выбывшие скрыты', async () => {
    const world = worldOf([
      seed('on_track'),
      seed('on_track'),
      seed('left'),
      seed('left'),
    ]);

    const screen = await open(world.kit(), { studentId: record(2) });

    expect(shownId(screen)).toBe(record(2));
    expect(dataOf(screen).place).toEqual({
      position: { index: 2, total: 3 },
      prevId: record(1),
    });
  });

  test('записи нет в потоке — отказ «студент не найден», прогресс студента не читается', async () => {
    const kit = worldOf(students(3)).kit();

    const screen = await open(kit, { studentId: record(77) });

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STUDENT_NOT_FOUND' },
    });
    expect(callsOf(kit, 'getStudentProgress')).toHaveLength(0);
  });

  test('запись другого потока — тот же отказ, прогресс студента не читается', async () => {
    const kit = worldOf(students(3))
      .withStream(streamOf(2))
      .withStudents(streamId(2), students(2), 100)
      .kit();

    const screen = await open(kit, { studentId: record(100) });

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STUDENT_NOT_FOUND' },
    });
    expect(callsOf(kit, 'getStudentProgress')).toHaveLength(0);
  });
});

describe('карточка студентов — фильтр «выбывшие»', () => {
  const mixed = (): readonly StudentSeed[] => [
    seed('on_track'),
    seed('awaiting_outcome'),
    seed('passed'),
    seed('not_mastered'),
    seed('unfinished'),
    seed('left'),
  ];

  test('по умолчанию скрыты только выбывшие: окончившие и ждущие итога в листании всегда', async () => {
    const screen = await open(worldOf(mixed()).kit());

    expect(dataOf(screen).place?.position).toEqual({ index: 0, total: 5 });
  });

  test('showLeft — выбывшие в листании вместе со всеми', async () => {
    const screen = await open(worldOf(mixed()).kit(), { showLeft: true });

    expect(dataOf(screen).place?.position).toEqual({ index: 0, total: 6 });
  });

  test('выбывшие есть, скрыты — предлагается «показать»; «скрыть» нет', async () => {
    const screen = await open(worldOf(mixed()).kit());

    expect(actionNames(screen)).toContain('showLeft');
    expect(actionNames(screen)).not.toContain('hideLeft');
  });

  test('выбывшие показаны — предлагается «скрыть»; «показать» нет', async () => {
    const screen = await open(worldOf(mixed()).kit(), { showLeft: true });

    expect(actionNames(screen)).toContain('hideLeft');
    expect(actionNames(screen)).not.toContain('showLeft');
  });

  test.each([false, true])(
    'выбывших нет (showLeft: %s) — переключателей нет',
    async (showLeft) => {
      const screen = await open(worldOf(students(3)).kit(), { showLeft });

      expect(actionNames(screen)).not.toContain('showLeft');
      expect(actionNames(screen)).not.toContain('hideLeft');
    },
  );

  test('«Показать выбывших» — тот же студент остаётся на карточке, в адресе showLeft', async () => {
    const screen = await open(worldOf(mixed()).kit(), { studentId: record(2) });

    const outcome = await act(screen, 'showLeft');

    expect(outcome).toEqual(
      movedTo('streamStudents', {
        streamId: STREAM,
        studentId: record(2),
        showLeft: true,
      }),
    );
  });

  test('«Показать выбывших» с первой карточки (студента в адресе нет) — остаётся первый студент', async () => {
    const screen = await open(worldOf(mixed()).kit());

    const outcome = await act(screen, 'showLeft');

    expect(outcome).toEqual(
      movedTo('streamStudents', {
        streamId: STREAM,
        studentId: record(0),
        showLeft: true,
      }),
    );
  });

  test('«Скрыть выбывших» на невыбывшем — тот же студент, без showLeft', async () => {
    const screen = await open(worldOf(mixed()).kit(), {
      studentId: record(2),
      showLeft: true,
    });

    const outcome = await act(screen, 'hideLeft');

    expect(outcome).toEqual(
      movedTo('streamStudents', { streamId: STREAM, studentId: record(2) }),
    );
  });

  test('«Скрыть выбывших» на выбывшем — канонический адрес: первый невыбывший, без showLeft', async () => {
    const screen = await open(worldOf(mixed()).kit(), {
      studentId: record(5),
      showLeft: true,
    });

    const outcome = await act(screen, 'hideLeft');

    expect(outcome).toEqual(movedTo('streamStudents', { streamId: STREAM }));
  });
});

describe('карточка студентов — кнопки', () => {
  const ALWAYS = ['progress', 'history', 'compare', 'toStream'];

  test.each([
    [false, 'on_track', undefined, false],
    [false, 'awaiting_outcome', undefined, false],
    [false, 'passed', undefined, false],
    [false, 'on_track', { enrolled: true as const }, false],
    [false, 'left', undefined, false],
    [true, 'on_track', undefined, true],
    [true, 'awaiting_outcome', undefined, true],
    [true, 'passed', undefined, true],
    [true, 'on_track', { enrolled: true as const }, true],
    [true, 'left', undefined, false],
  ] as const)(
    'canManage %s, положение %s, признаки %j: «🎯 Итог» %s; прогресс, история, сравнение и «К потоку» — всегда',
    async (canManage, standing, detail, withResult) => {
      const world = worldOf(
        [seed(standing, detail ? { detail } : {})],
        canManage,
      );

      const screen = await open(world.kit(), {
        studentId: record(0),
        showLeft: true,
      });

      expect(actionNames(screen).includes('result')).toBe(withResult);
      expect(actionNames(screen)).toEqual(expect.arrayContaining(ALWAYS));
    },
  );
});

describe('карточка студентов — переходы', () => {
  const world = () => worldOf(students(3), true);

  test('«📊 Прогресс» — прогресс текущего студента по записи', async () => {
    const screen = await open(world().kit(), { studentId: record(1) });

    const outcome = await act(screen, 'progress');

    expect(outcome).toEqual(movedTo('studyProgress', { studentId: record(1) }));
  });

  test('«🎯 Итог» — итог текущего студента этого потока; следующий по карточке назван в адресе, чтобы после итога идти к нему', async () => {
    const screen = await open(world().kit(), { studentId: record(1) });

    const outcome = await act(screen, 'result');

    expect(outcome).toEqual(
      movedTo('studentOutcome', {
        streamId: STREAM,
        studentId: record(1),
        nextStudentId: record(2),
      }),
    );
  });

  test('«🎯 Итог» у последнего студента — следующего в адресе нет', async () => {
    const screen = await open(world().kit(), { studentId: record(2) });

    const outcome = await act(screen, 'result');

    expect(outcome).toEqual(
      movedTo('studentOutcome', { streamId: STREAM, studentId: record(2) }),
    );
  });

  test('«📜 История шагов» — история текущего студента этого потока', async () => {
    const screen = await open(world().kit(), { studentId: record(1) });

    const outcome = await act(screen, 'history');

    expect(outcome).toEqual(
      movedTo('studentHistory', { streamId: STREAM, studentId: record(1) }),
    );
  });

  test('«📋 Сравнить всех» — сравнение потока; фильтр выбывших переходит вместе с ним', async () => {
    const plain = await open(world().kit());
    const shown = await open(world().kit(), { showLeft: true });

    const to = await act(plain, 'compare');
    const toShown = await act(shown, 'compare');

    expect(to).toEqual(movedTo('streamCompare', { streamId: STREAM }));
    expect(toShown).toEqual(
      movedTo('streamCompare', { streamId: STREAM, showLeft: true }),
    );
  });

  test('«⬅️ К потоку» — карточка этого потока', async () => {
    const screen = await open(world().kit());

    const outcome = await act(screen, 'toStream');

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});

describe('карточка студентов — состояния', () => {
  test('студентов нет — блока и места нет, сводка с нулями; остаётся только «⬅️ К потоку»', async () => {
    const screen = await open(worldOf([]).kit());

    expect(dataOf(screen).student).toBeUndefined();
    expect(dataOf(screen).place).toBeUndefined();
    expect(dataOf(screen).summary.total).toBe(0);
    expect(actionNames(screen)).toEqual(['toStream']);
  });

  test('все выбыли и скрыты — блока и места нет, сводка посчитала всех; есть «Показать выбывших» и «К потоку»', async () => {
    const screen = await open(worldOf(students(3, 'left'), true).kit());

    expect(dataOf(screen).student).toBeUndefined();
    expect(dataOf(screen).place).toBeUndefined();
    expect(dataOf(screen).summary).toMatchObject({ total: 3, left: 3 });
    expect([...actionNames(screen)].sort()).toEqual(['showLeft', 'toStream']);
  });

  test('все выбыли, показаны — карточка первого из них, «Скрыть выбывших» есть', async () => {
    const screen = await open(worldOf(students(3, 'left')).kit(), {
      showLeft: true,
    });

    expect(shownId(screen)).toBe(record(0));
    expect(actionNames(screen)).toContain('hideLeft');
  });

  test('потока нет — отказ «не найден», а не пустая карточка', async () => {
    const screen = await open(new StudentsWorld().kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });

  test('отказ чтения имён не закрывает карточку: имя «Студент»', async () => {
    const kit = worldOf([seed('on_track', { name: 'Алия' })]).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(dataOf(screen).student?.name).toBe('Студент');
  });

  test('отказ чтения прогресса потока — отказ экрана', async () => {
    const kit = worldOf(students(2)).kit();
    kit.ucs.answer(
      GetStreamProgressUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });

  test('отказ чтения прогресса студента — отказ экрана текстом, а не карточка без блока', async () => {
    const kit = worldOf(students(2)).kit();
    kit.ucs.answer(
      GetStudentProgressUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });

  test('у записи нет расчётов по программе потока — отказ «поток не найден»', async () => {
    const world = worldOf(students(2)).withoutProgressCalc();

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('карточка студентов — число чтений', () => {
  test.each([2, 5, 25])(
    'студентов %i: прогресс потока и прогресс студента — по одному чтению, состав не читается, имя — только текущего',
    async (count) => {
      const kit = worldOf(students(count)).kit();
      const current = Math.floor(count / 2);

      const screen = await open(kit, { studentId: record(current) });

      expect(shownId(screen)).toBe(record(current));
      expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
        { streamId: STREAM },
      ]);
      expect(callsOf(kit, 'getStreamProgress')).toHaveLength(1);
      expect(callsOf(kit, 'getStreamMembers')).toHaveLength(0);
      expect(
        callsOf(kit, 'getStudentProgress').map((call) => call.input),
      ).toEqual([{ studentId: record(current) }]);
      const named = callsOf(kit, 'getUsersByIds');
      expect(named.length).toBeLessThanOrEqual(1);
      const asked = named.flatMap(
        (call) => (call.input as { userIds: string[] }).userIds,
      );
      expect(asked).toEqual([studentUserOf(current)]);
    },
  );
});

describe('карточка студентов — заявки в идущий поток', () => {
  const REQUESTS_LIMIT = 3;
  const requestOf = (i: number, extra: { name?: string } = {}) => ({
    studentId: `00000000-0000-4000-8000-0000000e${String(i).padStart(4, '0')}`,
    userId: `00000000-0000-4000-8000-0000000a${String(i + 100).padStart(4, '0')}`,
    requestedAt: Date.UTC(2026, 9, 5, 9, i),
    name: `Заявитель ${i}`,
    ...extra,
  });
  const many = (count: number) =>
    Array.from({ length: count }, (_, i) => requestOf(i + 1));

  const idOf = (list: ReturnType<typeof many>, i: number): string =>
    list[i]?.studentId ?? '';

  type Block = {
    total: number;
    rows: { studentId: string; label: string }[];
  };
  const blockOf = (screen: Opened) =>
    (screen.view().data as { requests?: Block }).requests;

  /** Строка списка заявок — действие с `rows`: открывает экран заявки. */
  const rowActionOf = (screen: Opened) =>
    screen.view().actions.find((action) => action.rows !== undefined);

  test('у ментора: блок «Заявки» — всего N и строки «📨 <имя>» в порядке домена (давние первыми, экран не сортирует)', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, many(3));

    const screen = await open(world.kit());

    expect(blockOf(screen)).toStrictEqual({
      total: 3,
      rows: [
        { studentId: idOf(many(3), 0), label: '📨 Заявитель 1' },
        { studentId: idOf(many(3), 1), label: '📨 Заявитель 2' },
        { studentId: idOf(many(3), 2), label: '📨 Заявитель 3' },
      ],
    });
  });

  test('потолок строк — 3, N — всего: заявок 7 — строк 3 (самые давние), total 7', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, many(7));

    const screen = await open(world.kit());

    expect(blockOf(screen)?.total).toBe(7);
    expect(blockOf(screen)?.rows.map((row) => row.studentId)).toEqual(
      many(7)
        .slice(0, REQUESTS_LIMIT)
        .map((request) => request.studentId),
    );
  });

  test('ровно на потолке (3) — все строки, total 3', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, many(3));

    const screen = await open(world.kit());

    expect(blockOf(screen)).toMatchObject({ total: 3 });
    expect(blockOf(screen)?.rows).toHaveLength(3);
  });

  test('имена — одним getUsersByIds только по показанным строкам; читаются listEnrollmentRequests по потоку', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, many(7));
    const kit = world.kit();

    await open(kit);

    expect(
      callsOf(kit, 'listEnrollmentRequests').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
    const named = callsOf(kit, 'getUsersByIds').filter((call) =>
      (call.input as { userIds: string[] }).userIds.some((id) =>
        many(7).some((request) => request.userId === id),
      ),
    );
    expect(named).toHaveLength(1);
    expect(
      named.flatMap((call) => (call.input as { userIds: string[] }).userIds),
    ).toEqual(
      many(7)
        .slice(0, REQUESTS_LIMIT)
        .map((request) => request.userId),
    );
  });

  test('профиля нет — строка «📨 Студент» (ERR-07)', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, [
      {
        studentId: many(1)[0]?.studentId ?? '',
        userId: many(1)[0]?.userId ?? '',
        requestedAt: many(1)[0]?.requestedAt ?? 0,
      },
    ]);

    const screen = await open(world.kit());

    expect(blockOf(screen)?.rows[0]?.label).toBe('📨 Студент');
  });

  test('отказ чтения имён не прячет заявки: строки «📨 Студент»', async () => {
    const kit = mentorWorld(students(2)).withRequests(STREAM, many(2)).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(blockOf(screen)?.rows.map((row) => row.label)).toEqual([
      '📨 Студент',
      '📨 Студент',
    ]);
  });

  test('строка ведёт на экран заявки: действие строки с ключом записи-заявки, переход — поток и запись в адресе', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, many(2));
    const screen = await open(world.kit());
    const action = rowActionOf(screen);

    expect(action?.rows).toEqual([
      { value: idOf(many(2), 0), label: '📨 Заявитель 1' },
      { value: idOf(many(2), 1), label: '📨 Заявитель 2' },
    ]);
    const outcome = await screen.act({
      action: action?.name ?? '',
      input: { studentId: idOf(many(2), 1) },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('enrollmentRequest', {
        streamId: STREAM,
        studentId: idOf(many(2), 1),
      }),
    );
  });

  test('при пустом списке блока и кнопок строк нет', async () => {
    const world = mentorWorld(students(2)).withRequests(STREAM, []);

    const screen = await open(world.kit());

    expect(blockOf(screen)).toBeUndefined();
    expect(rowActionOf(screen)).toBeUndefined();
  });

  test('нет canDecideRequests: заявки не читаются вовсе, блока, кнопок строк и имён заявителей нет', async () => {
    const world = worldOf(students(2), false).withRequests(STREAM, many(3));
    const kit = world.kit();

    const screen = await open(kit);

    expect(callsOf(kit, 'listEnrollmentRequests')).toEqual([]);
    expect(blockOf(screen)).toBeUndefined();
    expect(rowActionOf(screen)).toBeUndefined();
    expect(JSON.stringify(screen.view())).not.toContain('Заявитель');
  });

  test('админ, не ментор (canManage true, canDecideRequests false): заявки не читаются, блока и кнопок строк нет', async () => {
    const world = worldOf(students(2), true, false, false).withRequests(
      STREAM,
      many(3),
    );
    const kit = world.kit();

    const screen = await open(kit);

    expect(callsOf(kit, 'listEnrollmentRequests')).toEqual([]);
    expect(blockOf(screen)).toBeUndefined();
    expect(rowActionOf(screen)).toBeUndefined();
    expect(JSON.stringify(screen.view())).not.toContain('Заявитель');
  });

  test('отказ чтения заявок у ментора — блока нет, карточка открыта', async () => {
    const kit = mentorWorld(students(2)).withRequests(STREAM, many(3)).kit();
    kit.ucs.answer(
      ListEnrollmentRequestsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canManage',
          denyMessage: 'Нет',
        }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(blockOf(screen)).toBeUndefined();
  });

  test('заявки не входят в состав: сводка и total — только студенты потока, листание без заявок', async () => {
    const world = mentorWorld(students(3)).withRequests(STREAM, many(4));

    const screen = await open(world.kit(), { studentId: record(1) });

    expect(dataOf(screen).summary.total).toBe(3);
    expect(dataOf(screen).place?.position).toEqual({ index: 1, total: 3 });
    expect(shownId(screen)).toBe(record(1));
  });

  test('заявки без студентов потока: блок есть, карточки студента и места нет', async () => {
    const world = mentorWorld([]).withRequests(STREAM, many(2));

    const screen = await open(world.kit());

    expect(blockOf(screen)).toMatchObject({ total: 2 });
    expect(dataOf(screen).student).toBeUndefined();
    expect(dataOf(screen).summary.total).toBe(0);
  });
});

describe('карточка студентов — «↩️ Вернуть в поток»: доступность', () => {
  test.each([
    ['left', 'выбывший', true],
    ['on_track', 'учится', false],
    ['awaiting_outcome', 'ждёт итога', false],
    ['passed', 'advanced', false],
    ['not_mastered', 'notAdvanced', false],
    ['unfinished', 'unfinished', false],
  ] as const)(
    'canReinstate true, положение %s (%s): кнопка есть — %j',
    async (standing, _, visible) => {
      const world = worldOf([seed(standing)], true, true);

      const screen = await open(world.kit(), {
        studentId: record(0),
        showLeft: true,
      });

      expect(actionNames(screen).includes('reinstate')).toBe(visible);
    },
  );

  test('зачисленный до старта (enrolled) — кнопки нет', async () => {
    const world = worldOf(
      [seed('on_track', { detail: { enrolled: true } })],
      true,
      true,
    );

    const screen = await open(world.kit(), { studentId: record(0) });

    expect(actionNames(screen)).not.toContain('reinstate');
  });

  test('админ, не ментор: выбывший, canReinstate false при управляющем и идущем потоке (status active, acceptsEntry) — кнопки нет: экран смотрит только canReinstate, «идёт» не выводит (D-72)', async () => {
    const kit = new StudentsWorld()
      .withStream(
        streamOf(1, {
          canManage: true,
          status: 'active',
          isEnrolling: false,
          acceptsEntry: true,
          canReinstate: false,
        }),
      )
      .withStudents(STREAM, [seed('left')])
      .kit();

    const screen = await open(kit, { studentId: record(0), showLeft: true });

    expect(actionNames(screen)).not.toContain('reinstate');
  });

  test('студента на экране нет (все выбыли и скрыты) — кнопки нет, даже при canReinstate', async () => {
    const world = worldOf(students(2, 'left'), true, true);

    const screen = await open(world.kit());

    expect(dataOf(screen).student).toBeUndefined();
    expect([...actionNames(screen)].sort()).toEqual(['showLeft', 'toStream']);
  });
});

describe('карточка студентов — «↩️ Вернуть в поток»: действие', () => {
  const RETURN = 'reinstate';
  /** Три студента, выбывший — третий; поток идёт, зритель управляет. */
  const world = () =>
    worldOf(
      [seed('on_track'), seed('on_track'), seed('left')],
      true,
      true,
      true,
    );
  const confirmed = (screen: Opened) =>
    screen.act({ action: RETURN, confirmed: true, revision: 1, trace });

  test('сначала подтверждение: «Вернуть студента в поток?», UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit, { studentId: record(2), showLeft: true });

    const asked = await act(screen, RETURN);

    expect(asked).toEqual({
      kind: 'confirm',
      label: 'Вернуть студента в поток?',
      description: 'Студент получит сообщение и продолжит с прежним прогрессом',
    });
    expect(callsOf(kit, 'reinstateStudent')).toEqual([]);
  });

  test('с подтверждением: reinstateStudent с потоком из адреса и записью показанного студента', async () => {
    const kit = world().kit();
    const screen = await open(kit, { studentId: record(2), showLeft: true });

    await confirmed(screen);

    expect(callsOf(kit, 'reinstateStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, studentId: record(2) },
    ]);
  });

  test('адрес без студента: показан единственный выбывший — его запись уходит в команду', async () => {
    const kit = worldOf([seed('left')], true, true).kit();
    const screen = await open(kit, { showLeft: true });

    await confirmed(screen);

    expect(callsOf(kit, 'reinstateStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, studentId: record(0) },
    ]);
  });

  test('после выполнения — тот же адрес (студент и showLeft из адреса): экран остаётся и перечитывается', async () => {
    const kit = world().kit();
    const screen = await open(kit, { studentId: record(2), showLeft: true });

    const outcome = await confirmed(screen);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStreamProgress')).toHaveLength(2);
  });

  test('без showLeft в адресе (студент назван адресом) — тот же адрес: экран остаётся и перечитывается', async () => {
    const kit = world().kit();
    const screen = await open(kit, { studentId: record(2) });

    const outcome = await confirmed(screen);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStreamProgress')).toHaveLength(2);
  });

  test('адрес без студента (showLeft, единственный выбывший) — переход на карточку этого студента с showLeft', async () => {
    const screen = await open(worldOf([seed('left')], true, true).kit(), {
      showLeft: true,
    });

    const outcome = await confirmed(screen);

    expect(outcome).toEqual(
      movedTo('streamStudents', {
        streamId: STREAM,
        studentId: record(0),
        showLeft: true,
      }),
    );
  });

  test.each([
    ['NOT_ABANDONED (уже вернули или не выбывал)', StudentErrors.NOT_ABANDONED],
    ['NOT_FOUND (запись исчезла)', StudentErrors.NOT_FOUND],
  ] as const)(
    '%s — перехвачен: экран остаётся и перечитывается, а не отказ',
    async (_, def) => {
      const kit = world().withReinstateRefusal(def.make()).kit();
      const screen = await open(kit, { studentId: record(2), showLeft: true });

      const outcome = await confirmed(screen);

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(callsOf(kit, 'getStreamProgress')).toHaveLength(2);
    },
  );

  test.each([
    ['RETURN_CLOSED', StudentErrors.RETURN_CLOSED.make()],
    ['ALREADY_STUDYING', StudentErrors.ALREADY_STUDYING.make()],
    [
      'ACCESS_DENIED (отказ Policy)',
      CoreErrors.ACCESS_DENIED.make({
        rule: 'canReinstate',
        denyMessage: 'Только ментор потока',
      }),
    ],
  ] as const)(
    'отказ %s не перехвачен: refused с кодом (не текстом), экран не перечитан',
    async (_, error) => {
      const kit = world().withReinstateRefusal(error).kit();
      const screen = await open(kit, { studentId: record(2), showLeft: true });

      const outcome = await confirmed(screen);

      expect(outcome).toMatchObject({
        kind: 'refused',
        refusal: { code: error.code, caught: false },
      });
      expect(callsOf(kit, 'getStreamProgress')).toHaveLength(1);
    },
  );

  test('блок заявок и листание рядом с кнопкой не затронуты: у ментора с заявками и выбывшим есть openRequest, prev, reinstate', async () => {
    const kit = world().withRequests(STREAM, [
      {
        studentId: '00000000-0000-4000-8000-0000000e0001',
        userId: '00000000-0000-4000-8000-0000000a0101',
        requestedAt: Date.UTC(2026, 9, 5, 9, 1),
      },
    ]);

    const screen = await open(kit.kit(), {
      studentId: record(2),
      showLeft: true,
    });

    expect(actionNames(screen)).toEqual(
      expect.arrayContaining(['openRequest', 'prev', 'reinstate']),
    );
    expect(dataOf(screen).place?.position).toEqual({ index: 2, total: 3 });
  });
});

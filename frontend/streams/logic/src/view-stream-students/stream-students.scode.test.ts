import { describe, expect, test } from 'bun:test';
import { type Standing, StudentErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import { movedTo } from '@u7-scl/fe-app/testing';
import { type PersonVo, StreamStudentsScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  type StudentSeed,
  StudentsWorld,
  studentProfileOf,
  studentRecordOf,
  students,
  studentUserOf,
} from '../streams-students-world.test-kit';
import {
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
  statusLabel: string;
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
    person?: PersonVo;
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

  test('статус потока — подпись карточки потока: значок и словами', async () => {
    const kit = new StudentsWorld()
      .withStream(streamOf(1, { status: 'active' }))
      .withStudents(STREAM, students(1, 'on_track'))
      .kit();

    expect(dataOf(await open(kit)).statusLabel).toBe('🔵 Идёт обучение');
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
  test('блок строится по полям прогресса: человек, значок, состояние, статус, модуль, проекты, проект, урок, темп, категория', async () => {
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
      person: ProfilePerson.of(studentProfileOf(0, 'Дана Вымышленная')),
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

  test('профиля нет — человека в блоке и «Профиля» нет, имени-замены код не подставляет', async () => {
    const screen = await open(worldOf([seed('on_track')]).kit());

    expect(dataOf(screen).student).not.toHaveProperty('person');
    expect(dataOf(screen).student).not.toHaveProperty('name');
    expect(actionNames(screen)).not.toContain('profile');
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
    [false, 'on_track', false],
    [true, 'on_track', true],
    [true, 'left', false],
  ] as const)(
    'canManage %s, положение %s: «🎯 Итог» %s; прогресс, история, сравнение и «К потоку» — всегда',
    async (canManage, standing, withResult) => {
      const world = worldOf([seed(standing)], canManage);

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

  test('отказ чтения имён не закрывает карточку: человека в блоке нет', async () => {
    const kit = worldOf([seed('on_track', { name: 'Алия' })]).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(dataOf(screen).student).not.toHaveProperty('person');
    expect(dataOf(screen).student).not.toHaveProperty('name');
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

describe('карточка студентов — «Профиль»', () => {
  const named = () =>
    worldOf([
      seed('on_track', { name: 'Алия' }),
      seed('on_track', { name: 'Дана' }),
    ]);

  test('профиль показанного студента прочитан: «Профиль» доступен', async () => {
    const screen = await open(named().kit());

    expect(
      screen.view().actions.find((action) => action.name === 'profile')
        ?.availability,
    ).toEqual({ kind: 'available' });
  });

  test('«Профиль» ведёт на профиль показанного студента (uuid человека, а не записи студента)', async () => {
    const screen = await open(named().kit(), { studentId: record(1) });

    const outcome = await act(screen, 'profile');

    expect(outcome).toEqual(movedTo('profile', { userId: studentUserOf(1) }));
  });
});

describe('карточка студентов — число чтений', () => {
  test('студентов 25: прогресс потока и прогресс студента — по одному чтению, состав не читается, имя — только текущего', async () => {
    const kit = worldOf(students(25)).kit();

    const screen = await open(kit, { studentId: record(12) });

    expect(shownId(screen)).toBe(record(12));
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(callsOf(kit, 'getStreamProgress')).toHaveLength(1);
    expect(callsOf(kit, 'getStreamMembers')).toHaveLength(0);
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toEqual([{ studentId: record(12) }]);
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [studentUserOf(12)] },
    ]);
  });
});

describe('карточка студентов — «↩️ Вернуть в поток»: доступность', () => {
  test.each([
    ['left', {}, true],
    ['on_track', {}, false],
    ['awaiting_outcome', {}, false],
    ['passed', {}, false],
    ['not_mastered', {}, false],
    ['unfinished', {}, false],
    ['on_track', { detail: { enrolled: true } }, false],
  ] as const)(
    'canReinstate true, положение %s %j: кнопка есть — %j',
    async (standing, extra, visible) => {
      const world = worldOf([seed(standing, extra)], true, true);

      const screen = await open(world.kit(), {
        studentId: record(0),
        showLeft: true,
      });

      expect(actionNames(screen).includes('reinstate')).toBe(visible);
    },
  );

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
    expect(actionNames(screen)).not.toContain('reinstate');
  });
});

describe('карточка студентов — «↩️ Вернуть в поток»: действие', () => {
  const RETURN = 'reinstate';
  /** Три студента, выбывший — третий; поток идёт, зритель управляет. */
  const world = () =>
    worldOf([seed('on_track'), seed('on_track'), seed('left')], true, true);
  const confirmed = (screen: Opened) =>
    screen.act({ action: RETURN, confirmed: true, revision: 1, trace });

  test('сначала подтверждение, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit, { studentId: record(2), showLeft: true });

    const asked = await act(screen, RETURN);

    expect(asked).toMatchObject({ kind: 'confirm' });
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

  test('NOT_ABANDONED (уже вернули или не выбывал) перехвачен: экран остаётся и перечитывается, а не отказ', async () => {
    const kit = world()
      .withReinstateRefusal(StudentErrors.NOT_ABANDONED.make())
      .kit();
    const screen = await open(kit, { studentId: record(2), showLeft: true });

    const outcome = await confirmed(screen);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStreamProgress')).toHaveLength(2);
  });

  test('отказ RETURN_CLOSED не перехвачен: refused с кодом (не текстом), экран не перечитан', async () => {
    const error = StudentErrors.RETURN_CLOSED.make();
    const kit = world().withReinstateRefusal(error).kit();
    const screen = await open(kit, { studentId: record(2), showLeft: true });

    const outcome = await confirmed(screen);

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: error.code, caught: false },
    });
    expect(callsOf(kit, 'getStreamProgress')).toHaveLength(1);
  });
});

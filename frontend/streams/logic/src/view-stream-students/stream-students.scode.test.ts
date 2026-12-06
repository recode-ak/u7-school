import { describe, expect, test } from 'bun:test';
import {
  GetStreamProgressUcDef,
  type Standing,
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
  MENTOR,
  movedTo,
  refuse,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код списка студентов потока: всё из одного чтения прогресса потока (порядок,
// положение, процент, сводка) — экран ничего не пересчитывает и не
// сортирует (DOM-18). Страница и фильтр «выбывшие» — в адресе: канонический
// адрес без `page` и `showLeft`; смена фильтра сбрасывает страницу, номер за
// концом — последняя страница. Имена — одним чтением по пользователям
// показанной страницы. Список публичен: код не смотрит на роль. Подпись
// строки и значки — классы `StudentRowLabel` и `StandingMarks` (свои тесты).

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const TITLE = 'Поток 1';
const PAGE_SIZE = 20;

type Params = { page?: number; showLeft?: boolean };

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
  students: { studentId: string; label: string }[];
  legend: { mark: string; standing: string }[];
  page: number;
  pages: number;
};

/** Мир с потоком 1 и студентами `seeds` в порядке ответа домена. */
const worldOf = (seeds: readonly StudentSeed[]) =>
  new StudentsWorld().withStream(streamOf(1)).withStudents(STREAM, seeds);

const open = (kit: RuntimeKit, params: Params = {}, subject: string = VIEWER) =>
  kit.runtime.open(
    StreamStudentsScreenDef.at({ streamId: STREAM, ...params }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as Data;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Значки легенды показанной страницы. */
const marksOf = (screen: Opened) =>
  dataOf(screen).legend.map((item) => item.mark);

/** Записи студентов на показанной странице, в порядке показа. */
const shownIds = (screen: Opened) =>
  dataOf(screen).students.map((row) => row.studentId);

/** Записи студентов мира с номерами `from…to-1`. */
const ids = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => studentRecordOf(from + i));

const act = (screen: Opened, action: string, input?: object) =>
  screen.act({
    action,
    ...(input === undefined ? {} : { input }),
    revision: 1,
    trace,
  });

const ALL_STANDINGS: readonly Standing[] = [
  'critical',
  'awaiting_outcome',
  'lagging',
  'on_track',
  'passed',
  'not_mastered',
  'unfinished',
  'left',
];

describe('список студентов — шапка, порядок, строки', () => {
  test('название потока и сводка — по всему потоку, не по странице и не по фильтру', async () => {
    const seeds: StudentSeed[] = [
      ...students(25, 'on_track'),
      ...students(2, 'awaiting_outcome'),
      ...students(3, 'left'),
      ...students(1, 'passed'),
      ...students(1, 'not_mastered'),
      ...students(1, 'unfinished'),
    ];
    const world = worldOf(seeds);

    const screen = await open(world.kit());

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
    expect(dataOf(screen).summary).toEqual(world.summaryFor(STREAM));
  });

  test('порядок строк — как в ответе домена, экран не сортирует: все 8 положений в обратном порядке внимания, процент по возрастанию', async () => {
    const seeds: StudentSeed[] = [...ALL_STANDINGS]
      .reverse()
      .map((standing, i) => ({ standing, percent: i * 10 }));

    const screen = await open(worldOf(seeds).kit(), { showLeft: true });

    expect(shownIds(screen)).toEqual(ids(0, 8));
  });

  test('подпись строки — значок положения, имя из профиля и процент прогресса', async () => {
    const world = worldOf([
      { standing: 'critical', percent: 12, name: 'Алия Ментор' },
      { standing: 'awaiting_outcome', percent: 100, name: 'Берик Студентов' },
      { standing: 'left', percent: 40, name: 'Дана Вымышленная' },
    ]);

    const screen = await open(world.kit(), { showLeft: true });

    expect(dataOf(screen).students).toEqual([
      { studentId: studentRecordOf(0), label: '🛑 Алия Ментор — 12%' },
      { studentId: studentRecordOf(1), label: '⏳ Берик Студентов — 100%' },
      { studentId: studentRecordOf(2), label: '🚫 Дана Вымышленная — 40%' },
    ]);
  });

  test('профиля нет — «Студент» вместо имени', async () => {
    const screen = await open(
      worldOf([{ standing: 'on_track', percent: 70 }]).kit(),
    );

    expect(dataOf(screen).students).toEqual([
      { studentId: studentRecordOf(0), label: '🏃 Студент — 70%' },
    ]);
  });

  test('список публичен: студент потока и ментор видят одни и те же данные', async () => {
    const world = worldOf(ALL_STANDINGS.map((standing) => ({ standing })));

    const asStudent = await open(world.kit(), { showLeft: true }, VIEWER);
    const asMentor = await open(world.kit(), { showLeft: true }, MENTOR);

    expect(dataOf(asStudent)).toEqual(dataOf(asMentor));
    expect(actionNames(asStudent)).toEqual(actionNames(asMentor));
  });
});

describe('список студентов — легенда', () => {
  test('только значки показанной страницы: выбывшие скрыты — 🚫 в легенде нет, показаны — есть', async () => {
    const world = worldOf([
      { standing: 'critical' },
      { standing: 'on_track' },
      { standing: 'left' },
    ]);

    const hidden = await open(world.kit());
    const shown = await open(world.kit(), { showLeft: true });

    for (const mark of ['🛑', '🏃']) expect(marksOf(hidden)).toContain(mark);
    expect(marksOf(hidden)).not.toContain('🚫');
    for (const mark of ['🛑', '🏃', '🚫']) {
      expect(marksOf(shown)).toContain(mark);
    }
    for (const absent of ['⏳', '⚠️', '✅', '🟡', '❌']) {
      expect(marksOf(shown)).not.toContain(absent);
    }
  });

  test('легенда следует за страницей: значок 🛑 из второй страницы на первой не показан', async () => {
    const world = worldOf([
      ...students(PAGE_SIZE, 'on_track'),
      { standing: 'critical' },
    ]);

    const first = await open(world.kit());
    const second = await open(world.kit(), { page: 1 });

    expect(marksOf(first)).toContain('🏃');
    expect(marksOf(first)).not.toContain('🛑');
    expect(marksOf(second)).toContain('🛑');
    expect(marksOf(second)).not.toContain('🏃');
  });
});

describe('список студентов — фильтр «выбывшие»', () => {
  const mixed = (): readonly StudentSeed[] => [
    { standing: 'on_track' },
    { standing: 'awaiting_outcome' },
    { standing: 'passed' },
    { standing: 'not_mastered' },
    { standing: 'unfinished' },
    { standing: 'left' },
  ];

  test('по умолчанию скрыты только выбывшие: окончившие и ждущие итога видны всегда', async () => {
    const screen = await open(worldOf(mixed()).kit());

    expect(shownIds(screen)).toEqual(ids(0, 5));
  });

  test('showLeft — выбывшие показаны вместе со всеми', async () => {
    const screen = await open(worldOf(mixed()).kit(), { showLeft: true });

    expect(shownIds(screen)).toEqual(ids(0, 6));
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
      const world = worldOf(students(3, 'on_track'));

      const screen = await open(world.kit(), { showLeft });

      expect(actionNames(screen)).not.toContain('showLeft');
      expect(actionNames(screen)).not.toContain('hideLeft');
    },
  );

  test('«Показать выбывших» с третьей страницы — адрес с showLeft, страница сброшена', async () => {
    const world = worldOf([
      ...students(2 * PAGE_SIZE + 1, 'on_track'),
      { standing: 'left' },
    ]);
    const screen = await open(world.kit(), { page: 2 });

    const outcome = await act(screen, 'showLeft');

    expect(outcome).toEqual(
      movedTo('streamStudents', { streamId: STREAM, showLeft: true }),
    );
  });

  test('«Скрыть выбывших» — канонический адрес без showLeft и page', async () => {
    const world = worldOf([
      ...students(2 * PAGE_SIZE, 'on_track'),
      { standing: 'left' },
    ]);
    const screen = await open(world.kit(), { page: 1, showLeft: true });

    const outcome = await act(screen, 'hideLeft');

    expect(outcome).toEqual(movedTo('streamStudents', { streamId: STREAM }));
  });
});

describe('список студентов — страницы', () => {
  const world = () => worldOf(students(45, 'on_track'));

  test('по 20 строк: первая страница — записи 0…19, страниц три', async () => {
    const screen = await open(world().kit());

    expect(shownIds(screen)).toEqual(ids(0, 20));
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 3 });
  });

  test('вторая страница — записи 20…39; последняя — остаток из пяти', async () => {
    const second = await open(world().kit(), { page: 1 });
    const third = await open(world().kit(), { page: 2 });

    expect(shownIds(second)).toEqual(ids(20, 40));
    expect(shownIds(third)).toEqual(ids(40, 45));
    expect(dataOf(third)).toMatchObject({ page: 2, pages: 3 });
  });

  test('номер за концом — последняя страница, фактический номер в данных', async () => {
    const screen = await open(world().kit(), { page: 9 });

    expect(shownIds(screen)).toEqual(ids(40, 45));
    expect(dataOf(screen)).toMatchObject({ page: 2, pages: 3 });
  });

  test.each([
    [20, 1],
    [21, 2],
  ])('студентов %i — страниц %i', async (count, pages) => {
    const screen = await open(worldOf(students(count)).kit());

    expect(dataOf(screen).pages).toBe(pages);
  });

  test('страниц считает показанный список: выбывшие скрыты — страниц меньше', async () => {
    const seeds = [...students(15, 'on_track'), ...students(10, 'left')];

    const hidden = await open(worldOf(seeds).kit());
    const shown = await open(worldOf(seeds).kit(), { showLeft: true });

    expect(dataOf(hidden)).toMatchObject({ page: 0, pages: 1 });
    expect(shownIds(hidden)).toEqual(ids(0, 15));
    expect(dataOf(shown)).toMatchObject({ page: 0, pages: 2 });
    expect(shownIds(shown)).toEqual(ids(0, 20));
  });

  test('«◀️ Пред.» скрыта на первой странице, «След. ▶️» — на последней', async () => {
    const first = await open(world().kit());
    const middle = await open(world().kit(), { page: 1 });
    const last = await open(world().kit(), { page: 2 });

    expect(actionNames(first)).toContain('next');
    expect(actionNames(first)).not.toContain('prev');
    expect(actionNames(middle)).toEqual(
      expect.arrayContaining(['prev', 'next']),
    );
    expect(actionNames(last)).toContain('prev');
    expect(actionNames(last)).not.toContain('next');
  });

  test('одна страница — листания нет', async () => {
    const screen = await open(worldOf(students(3)).kit());

    expect(actionNames(screen)).not.toContain('prev');
    expect(actionNames(screen)).not.toContain('next');
  });

  test('«След. ▶️» и «◀️ Пред.» — адрес соседней страницы с тем же фильтром', async () => {
    const seeds = [...students(45, 'on_track'), { standing: 'left' as const }];
    const screen = await open(worldOf(seeds).kit(), {
      page: 1,
      showLeft: true,
    });

    const next = await act(screen, 'next');
    const prev = await act(screen, 'prev');

    expect(next).toEqual(
      movedTo('streamStudents', { streamId: STREAM, page: 2, showLeft: true }),
    );
    expect(prev).toEqual(
      movedTo('streamStudents', { streamId: STREAM, showLeft: true }),
    );
  });

  test('листание — от фактической страницы: адрес за концом, «◀️ Пред.» ведёт на предпоследнюю', async () => {
    const screen = await open(world().kit(), { page: 9 });

    const outcome = await act(screen, 'prev');

    expect(outcome).toEqual(
      movedTo('streamStudents', { streamId: STREAM, page: 1 }),
    );
  });
});

describe('список студентов — состояния', () => {
  test('студентов нет — пустой список, сводка с нулями, переключателей и листания нет; «К потоку» остаётся', async () => {
    const screen = await open(worldOf([]).kit());

    expect(dataOf(screen).students).toEqual([]);
    expect(dataOf(screen).summary.total).toBe(0);
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 1 });
    expect(actionNames(screen)).toEqual(['toStream']);
  });

  test('все выбыли и скрыты — список пуст, а «Показать выбывших» есть', async () => {
    const screen = await open(worldOf(students(3, 'left')).kit());

    expect(dataOf(screen).students).toEqual([]);
    expect(dataOf(screen).summary).toMatchObject({ total: 3, left: 3 });
    expect(actionNames(screen)).toContain('showLeft');
  });

  test('потока нет — отказ «не найден», а не пустой список', async () => {
    const world = new StudentsWorld();

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });

  test('отказ чтения имён не закрывает список: строки с именем «Студент»', async () => {
    const kit = worldOf([
      { standing: 'on_track', percent: 70, name: 'Алия' },
    ]).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(dataOf(screen).students).toEqual([
      { studentId: studentRecordOf(0), label: '🏃 Студент — 70%' },
    ]);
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
});

describe('список студентов — число чтений', () => {
  test.each([2, 5, 25])(
    'студентов %i: прогресс потока читается один раз, имена — одним вызовом по показанной странице, состав и прогресс по одному не читаются',
    async (count) => {
      const kit = worldOf(students(count)).kit();

      const screen = await open(kit);

      const shown = Math.min(count, PAGE_SIZE);
      expect(shownIds(screen)).toHaveLength(shown);
      expect(callsOf(kit, 'getStreamProgress')).toHaveLength(1);
      expect(callsOf(kit, 'getStreamMembers')).toHaveLength(0);
      expect(callsOf(kit, 'getStudentProgress')).toHaveLength(0);
      const named = callsOf(kit, 'getUsersByIds');
      expect(named).toHaveLength(1);
      const asked = named.flatMap(
        (call) => (call.input as { userIds: string[] }).userIds,
      );
      expect([...asked].sort()).toEqual(
        Array.from({ length: shown }, (_, i) => studentUserOf(i)).sort(),
      );
    },
  );

  test('имена читаются только у показанных строк: скрытые выбывшие в запрос не попадают', async () => {
    const kit = worldOf([
      ...students(2, 'on_track'),
      ...students(3, 'left'),
    ]).kit();

    await open(kit);

    const asked = callsOf(kit, 'getUsersByIds').flatMap(
      (call) => (call.input as { userIds: string[] }).userIds,
    );
    expect([...asked].sort()).toEqual([studentUserOf(0), studentUserOf(1)]);
  });

  test('название потока — одно чтение getStream', async () => {
    const kit = worldOf(students(3)).kit();

    await open(kit);

    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
  });
});

describe('список студентов — переходы', () => {
  test('строка — прогресс этого студента по записи', async () => {
    const screen = await open(worldOf(students(3)).kit());

    const outcome = await act(screen, 'open', {
      studentId: studentRecordOf(1),
    });

    expect(outcome).toEqual(
      movedTo('studyProgress', { studentId: studentRecordOf(1) }),
    );
  });

  test('«⬅️ К потоку» — карточка этого потока', async () => {
    const screen = await open(worldOf(students(3)).kit());

    const outcome = await act(screen, 'toStream');

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});

import { describe, expect, test } from 'bun:test';
import {
  type StepHistoryEntry,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StudentHistoryScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  GUEST,
  historyStepId,
  issuedAtOf,
  MENTOR,
  MentoringWorld,
  managedStream,
  movedTo,
  refuse,
  STUDENT_NAME,
  STUDENT_RECORD,
  STUDENT_USER,
  streamId,
  streamOf,
  subjectContext,
} from '../mentoring-world.test-kit';

// Код экрана «История шагов»: публичная, как прогресс студента — читает любой,
// кнопок управления нет (`canManage` не нужен). Шаги — как отдал домен (по
// возрастанию выдачи), экран показывает свежие сверху и листает по 10;
// порядок и числа домена он не пересчитывает (DOM-18). Подпись места —
// «Проект · Урок — шаг k/M» из позиции шага с очищенными названиями; дата и
// время на шаг — сырые числа, их оформляет представление по зоне места.
// Зачтённый синхронизацией шаг — без времени; шаг, которого нет в программе, —
// без места; не пройденный — без даты завершения. Запись другого потока
// домен отвергает `NOT_FOUND`, экран отказ не прячет.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const PAGE_SIZE = 10;
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

type Row = {
  place?: string;
  issuedAt: number;
  completedAt?: number;
  studyMs?: number;
  credited: boolean;
};

type Data = {
  streamTitle: string;
  studentName?: string;
  steps: Row[];
  page: number;
  pages: number;
};

/** Шаг истории `n`: пройден через час после выдачи, время в занятиях — 20 минут. */
const entry = (
  n: number,
  extra: Partial<StepHistoryEntry> = {},
): StepHistoryEntry => ({
  stepId: historyStepId(n),
  issuedAt: issuedAtOf(n),
  completedAt: issuedAtOf(n) + HOUR,
  studyMs: 20 * MINUTE,
  credited: false,
  position: {
    projectIndex: 1,
    projectTitle: '🚀 Проект: Основы JavaScript',
    lessonIndex: 1,
    lessonTitle: 'Урок: Переменные',
    stepIndex: n,
    totalSteps: 30,
  },
  ...extra,
});

/** `count` пройденных шагов подряд, по возрастанию выдачи. */
const history = (count: number): readonly StepHistoryEntry[] =>
  Array.from({ length: count }, (_, i) => entry(i + 1));

const worldOf = (entries: readonly StepHistoryEntry[]) =>
  new MentoringWorld()
    .withStream(streamOf(1, { title: 'Fullstack JavaScript — осень' }))
    .withStudent({ status: 'active' })
    .withPerson(STUDENT_USER, STUDENT_NAME)
    .withHistory(entries);

const open = (kit: RuntimeKit, page?: number, subject: string = GUEST) =>
  kit.runtime.open(
    StudentHistoryScreenDef.at({
      streamId: STREAM,
      studentId: STUDENT_RECORD,
      ...(page === undefined ? {} : { page }),
    }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as Data;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const act = (screen: Opened, action: string) =>
  screen.act({ action, revision: 1, trace });

/** Времена выдачи показанных шагов, сверху вниз. */
const issuedOf = (screen: Opened) =>
  dataOf(screen).steps.map((row) => row.issuedAt);

/** Времена выдачи шагов `from…to` в порядке показа: свежие сверху. */
const newestFirst = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => issuedAtOf(to - i));

describe('история шагов — публичность', () => {
  test('гость, студент этой записи и ментор потока видят одно и то же: данные и действия не зависят от зрителя, отказа нет', async () => {
    const world = worldOf(history(12));
    const asGuest = await open(world.kit(), undefined, GUEST);
    const asStudent = await open(world.kit(), undefined, STUDENT_USER);
    const asMentor = await open(world.kit(), undefined, MENTOR);

    expect(asGuest.view().status).toBe('ready');
    expect(dataOf(asGuest)).toMatchObject({
      streamTitle: 'Fullstack JavaScript — осень',
      studentName: STUDENT_NAME,
    });
    expect(dataOf(asStudent)).toEqual(dataOf(asGuest));
    expect(dataOf(asMentor)).toEqual(dataOf(asGuest));
    expect(actionNames(asStudent)).toEqual(actionNames(asGuest));
    expect(actionNames(asMentor)).toEqual(actionNames(asGuest));
  });

  test('действий управления нет: итог и снятие здесь не предлагаются никому', async () => {
    const world = worldOf(history(3)).withStream(managedStream(1));

    const screen = await open(world.kit(), undefined, MENTOR);

    expect(actionNames(screen)).toEqual(['toStudent']);
  });
});

describe('история шагов — чтения', () => {
  test('история читается одним вызовом с потоком и записью; название потока — getStream, имя — getUsersByIds', async () => {
    const kit = worldOf(history(3)).kit();

    await open(kit);

    expect(callsOf(kit, 'getStudentHistory').map((call) => call.input)).toEqual(
      [{ streamId: STREAM, studentId: STUDENT_RECORD }],
    );
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
  });

  test('профиля студента нет — имени в данных нет, экран открыт', async () => {
    const world = new MentoringWorld()
      .withStream(streamOf(1))
      .withStudent({ status: 'active' })
      .withHistory(history(2));

    const screen = await open(world.kit());

    expect(screen.view().status).toBe('ready');
    expect('studentName' in dataOf(screen)).toBe(false);
  });

  test('отказ getUsersByIds — имени нет, история показана', async () => {
    const kit = worldOf(history(2)).kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect('studentName' in dataOf(screen)).toBe(false);
    expect(dataOf(screen).steps).toHaveLength(2);
  });

  test('записи нет — отказ «студент не найден»', async () => {
    const world = new MentoringWorld().withStream(streamOf(1));

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StudentErrors.NOT_FOUND.code },
    });
  });

  test('запись другого потока: домен отвечает «не найден», и экран показывает отказ, а не чужую историю', async () => {
    const world = new MentoringWorld()
      .withStream(streamOf(1))
      .withStream(streamOf(2))
      .withStudent({ status: 'active', n: 2 })
      .withHistory(history(3));

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StudentErrors.NOT_FOUND.code },
    });
  });

  test('потока нет — отказ «поток не найден»', async () => {
    const world = new MentoringWorld()
      .withStudent({ status: 'active' })
      .withHistory(history(2));

    const screen = await open(world.kit());

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: StreamErrors.NOT_FOUND.code },
    });
  });
});

describe('история шагов — порядок и строки', () => {
  test('свежие сверху: домен отдаёт по возрастанию выдачи, экран показывает обратный порядок', async () => {
    const screen = await open(worldOf(history(4)).kit());

    expect(issuedOf(screen)).toEqual(newestFirst(1, 4));
  });

  test('пройденный шаг: место «Проект · Урок — шаг k/M» с очищенными названиями, выдан, пройден, время на шаг', async () => {
    const screen = await open(worldOf([entry(2)]).kit());

    expect(dataOf(screen).steps).toHaveLength(1);
    expect(dataOf(screen).steps[0]).toMatchObject({
      place: 'Основы JavaScript · Переменные — шаг 2/30',
      issuedAt: issuedAtOf(2),
      completedAt: issuedAtOf(2) + HOUR,
      studyMs: 20 * MINUTE,
      credited: false,
    });
  });

  test('зачтён синхронизацией: признак есть, времени на шаг нет', async () => {
    const screen = await open(
      worldOf([entry(1, { credited: true, studyMs: undefined })]).kit(),
    );

    const [row] = dataOf(screen).steps;
    expect(row?.credited).toBe(true);
    expect('studyMs' in (row as Row)).toBe(false);
    expect(row?.completedAt).toBe(issuedAtOf(1) + HOUR);
  });

  test('не пройден: выдан есть, даты завершения и времени нет', async () => {
    const screen = await open(
      worldOf([entry(1, { completedAt: undefined, studyMs: undefined })]).kit(),
    );

    const [row] = dataOf(screen).steps;
    expect(row?.issuedAt).toBe(issuedAtOf(1));
    expect('completedAt' in (row as Row)).toBe(false);
    expect('studyMs' in (row as Row)).toBe(false);
    expect(row?.credited).toBe(false);
  });

  test('шага нет в программе (позиции нет): места в строке нет, остальное — как есть', async () => {
    const screen = await open(
      worldOf([entry(1, { position: undefined })]).kit(),
    );

    const [row] = dataOf(screen).steps;
    expect('place' in (row as Row)).toBe(false);
    expect(row?.issuedAt).toBe(issuedAtOf(1));
    expect(row?.studyMs).toBe(20 * MINUTE);
  });

  test('завершён вне занятий: времени на шаг нет, дата завершения есть', async () => {
    const screen = await open(
      worldOf([entry(1, { studyMs: undefined })]).kit(),
    );

    const [row] = dataOf(screen).steps;
    expect('studyMs' in (row as Row)).toBe(false);
    expect(row?.completedAt).toBe(issuedAtOf(1) + HOUR);
  });
});

describe('история шагов — страницы', () => {
  const world = () => worldOf(history(25));

  test('по 10 шагов: первая страница — 25…16, страниц три', async () => {
    const screen = await open(world().kit());

    expect(issuedOf(screen)).toEqual(newestFirst(16, 25));
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 3 });
    expect(dataOf(screen).steps).toHaveLength(PAGE_SIZE);
  });

  test('вторая страница — 15…6; последняя — остаток из пяти: 5…1', async () => {
    const second = await open(world().kit(), 1);
    const third = await open(world().kit(), 2);

    expect(issuedOf(second)).toEqual(newestFirst(6, 15));
    expect(issuedOf(third)).toEqual(newestFirst(1, 5));
    expect(dataOf(third)).toMatchObject({ page: 2, pages: 3 });
  });

  test('номер за концом — последняя страница, фактический номер в данных', async () => {
    const screen = await open(world().kit(), 9);

    expect(issuedOf(screen)).toEqual(newestFirst(1, 5));
    expect(dataOf(screen)).toMatchObject({ page: 2, pages: 3 });
  });

  test.each([
    [10, 1],
    [11, 2],
  ])('шагов %i — страниц %i', async (count, pages) => {
    const screen = await open(worldOf(history(count)).kit());

    expect(dataOf(screen).pages).toBe(pages);
  });

  test('«◀️ Пред.» скрыта на первой странице, «След. ▶️» — на последней; одна страница — листания нет', async () => {
    const first = await open(world().kit());
    const middle = await open(world().kit(), 1);
    const last = await open(world().kit(), 2);
    const single = await open(worldOf(history(3)).kit());

    expect(actionNames(first)).toContain('next');
    expect(actionNames(first)).not.toContain('prev');
    expect(actionNames(middle)).toEqual(
      expect.arrayContaining(['prev', 'next']),
    );
    expect(actionNames(last)).toContain('prev');
    expect(actionNames(last)).not.toContain('next');
    expect(actionNames(single)).not.toContain('prev');
    expect(actionNames(single)).not.toContain('next');
  });

  test('«След. ▶️» и «◀️ Пред.» — адрес соседней страницы; первая страница — без номера', async () => {
    const screen = await open(world().kit(), 1);

    const next = await act(screen, 'next');
    const prev = await act(screen, 'prev');

    expect(next).toEqual(
      movedTo('studentHistory', {
        streamId: STREAM,
        studentId: STUDENT_RECORD,
        page: 2,
      }),
    );
    expect(prev).toEqual(
      movedTo('studentHistory', {
        streamId: STREAM,
        studentId: STUDENT_RECORD,
      }),
    );
  });

  test('листание — от фактической страницы: адрес за концом, «◀️ Пред.» ведёт на предпоследнюю', async () => {
    const screen = await open(world().kit(), 9);

    const outcome = await act(screen, 'prev');

    expect(outcome).toEqual(
      movedTo('studentHistory', {
        streamId: STREAM,
        studentId: STUDENT_RECORD,
        page: 1,
      }),
    );
  });
});

describe('история шагов — пусто и возврат', () => {
  test('шагов нет: список пуст, страница одна, листания нет, «К студенту» остаётся', async () => {
    const screen = await open(worldOf([]).kit());

    expect(dataOf(screen).steps).toEqual([]);
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 1 });
    expect(actionNames(screen)).toEqual(['toStudent']);
  });

  test('«⬅️ К студенту» — прогресс этой записи', async () => {
    const screen = await open(worldOf(history(2)).kit());

    const outcome = await act(screen, 'toStudent');

    expect(outcome).toEqual(
      movedTo('studyProgress', { studentId: STUDENT_RECORD }),
    );
  });
});

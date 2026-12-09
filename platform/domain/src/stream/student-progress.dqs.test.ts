import { describe, expect, it } from 'bun:test';
import { LocalZone } from '@u7-scl/kernel';
import { SchoolDay } from './school-day';
import { StudentAr } from './student/student.ar';
import { closedSession, stored } from './student/student.fixture';
import type { StudentState, StudySession } from './student/student.state';
import { StudentProgressDqs } from './student-progress.dqs';

// Перенос расчётов `StreamDs` (stream-ds.test.ts): computeProgress,
// buildNavigationTree, buildLessonSteps, computeProjectLevelProgress,
// computeStreamProjectProgress, getStepLessonProgress, computeStepTimeStats,
// computeAvgTime, computeStudentCard, stepPosition.
// Вход — студент (`StudentAr`) и снимок контента; даты — числа UTC.

const P1 = '55555555-5555-4555-8555-555555555555';
const P2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const L11 = '66666666-6666-4666-8666-666666666666';
const L12 = '99999999-9999-4999-8999-999999999999';
const L21 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const A = '77777777-7777-4777-8777-777777777777';
const B = '88888888-8888-4888-8888-888888888888';
const C = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const D = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const UNKNOWN = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

// П1: У1.1 [A, B], У1.2 [C]; П2: У2.1 [D]
const snapshot = [
  {
    projectId: P1,
    projectTitle: 'П1',
    lessons: [
      { lessonId: L11, lessonTitle: 'У1.1', stepIds: [A, B] },
      { lessonId: L12, lessonTitle: 'У1.2', stepIds: [C] },
    ],
  },
  {
    projectId: P2,
    projectTitle: 'П2',
    lessons: [{ lessonId: L21, lessonTitle: 'У2.1', stepIds: [D] }],
  },
];

type Snapshot = typeof snapshot;

const MIN = 60_000;
const T = Date.UTC(2026, 7, 1, 10);
type Step = StudentState['steps'][number];
/** Шаг, выданный в `issuedAt` (по умолчанию `T`) и завершённый через `minutes`. */
const done = (stepId: string, minutes = 1, issuedAt = T): Step => ({
  stepId,
  status: 'completed',
  issuedAt,
  completedAt: issuedAt + minutes * MIN,
});
const open = (stepId: string): Step => ({
  stepId,
  status: 'issued',
  issuedAt: T,
});
const studentOf = (steps: Step[], extra: Partial<StudentState> = {}) =>
  StudentAr.restore(
    stored('active', {
      steps,
      currentStepId: steps.at(-1)?.stepId ?? A,
      ...extra,
    }),
  );

/** Занятие студента, закрытое им самим: от `from` до `to` минут после `T`. */
const lesson = (
  from: number,
  to: number,
  extra: Parameters<typeof closedSession>[3] = {},
) => closedSession(T + from * MIN, T + to * MIN, 'self', extra);
/** Занятие на сутки: накрывает любой шаг тестов, где время — не предмет проверки. */
const WHOLE = lesson(-10, 24 * 60);
/** Студент с занятиями `sessions`: время шага считается только в них (Р-6). */
const timed = (steps: Step[], ...sessions: StudySession[]) =>
  studentOf(steps, { studySessions: sessions });

/** DQS над снимком (по умолчанию — полный `snapshot`) и студентом. */
const dqs = (student: StudentAr, snap: Snapshot = snapshot) =>
  new StudentProgressDqs(snap, student);

describe('StudentProgressDqs.computeProgress', () => {
  it('0/4 — только начал', () => {
    expect(dqs(studentOf([open(A)])).computeProgress()).toEqual({
      completed: 0,
      total: 4,
      percent: 0,
    });
  });

  it('3/4 — многопроектный', () => {
    expect(
      dqs(studentOf([done(A), done(B), done(C), open(D)])).computeProgress(),
    ).toEqual({ completed: 3, total: 4, percent: 75 });
  });

  it('частичный снимок: шаги чужих проектов не считаются', () => {
    const only = snapshot.slice(1);
    expect(dqs(studentOf([done(A), done(D)]), only).computeProgress()).toEqual({
      completed: 1,
      total: 1,
      percent: 100,
    });
  });

  it('пустой снимок — 0/0, 0%', () => {
    expect(dqs(studentOf([]), []).computeProgress()).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });
});

describe('StudentProgressDqs.buildNavigationTree', () => {
  it('без активности все узлы locked', () => {
    const tree = dqs(studentOf([])).buildNavigationTree();
    expect(tree.projects.map((p) => p.status)).toEqual(['locked', 'locked']);
    expect(tree.projects[0]?.lessons[0]?.steps).toEqual([
      { stepId: A, status: 'locked', index: 1 },
      { stepId: B, status: 'locked', index: 2 },
    ]);
  });

  it('1/2 шагов: шаг completed, выданный current, урок и проект current', () => {
    const tree = dqs(studentOf([done(A), open(B)])).buildNavigationTree();
    const lesson = tree.projects[0]?.lessons[0];
    expect(lesson?.steps.map((s) => s.status)).toEqual([
      'completed',
      'current',
    ]);
    expect(lesson).toMatchObject({
      status: 'current',
      completedSteps: 1,
      totalSteps: 2,
    });
    expect(tree.projects[0]).toMatchObject({
      projectId: P1,
      title: 'П1',
      status: 'current',
      completedLessons: 1,
      totalLessons: 2,
    });
    expect(tree.projects[1]?.status).toBe('locked');
  });

  it('всё пройдено — проекты completed', () => {
    const tree = dqs(
      studentOf([done(A), done(B), done(C), done(D)]),
    ).buildNavigationTree();
    expect(tree.projects.map((p) => p.status)).toEqual([
      'completed',
      'completed',
    ]);
  });
});

describe('StudentProgressDqs.buildLessonSteps', () => {
  it('шаги урока: completed + current, невыданный — locked, индексы 1-based, заголовки', () => {
    const view = dqs(studentOf([done(A), open(B)])).buildLessonSteps(L11);
    expect(view).toEqual({
      lessonTitle: 'У1.1',
      lessonIndex: 1,
      projectTitle: 'П1',
      projectIndex: 1,
      steps: [
        { stepId: A, status: 'completed', index: 1 },
        { stepId: B, status: 'current', index: 2 },
      ],
    });
    const locked = dqs(studentOf([done(A)])).buildLessonSteps(L11);
    expect(locked?.steps.map((s) => s.status)).toEqual(['completed', 'locked']);
  });

  it('урока нет — null', () => {
    expect(dqs(studentOf([])).buildLessonSteps(UNKNOWN)).toBeNull();
  });
});

describe('StudentProgressDqs.computeProjectLevelProgress', () => {
  it('0/2 — нет завершённых уроков', () => {
    expect(dqs(studentOf([done(A)])).computeProjectLevelProgress(0)).toEqual({
      completed: 0,
      total: 2,
      percent: 0,
    });
  });

  it('урок завершён, когда завершены все его шаги', () => {
    expect(
      dqs(studentOf([done(A), done(B)])).computeProjectLevelProgress(0),
    ).toEqual({ completed: 1, total: 2, percent: 50 });
  });

  it('индекса проекта нет — 0/0', () => {
    expect(dqs(studentOf([])).computeProjectLevelProgress(9)).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });
});

describe('StudentProgressDqs.computeStreamProjectProgress', () => {
  it('0/2, 1/2, 2/2', () => {
    const f = (steps: Step[]) =>
      dqs(studentOf(steps)).computeStreamProjectProgress();
    expect(f([done(A)])).toEqual({ completed: 0, total: 2, percent: 0 });
    expect(f([done(A), done(B), done(C)])).toEqual({
      completed: 1,
      total: 2,
      percent: 50,
    });
    expect(f([done(A), done(B), done(C), done(D)])).toEqual({
      completed: 2,
      total: 2,
      percent: 100,
    });
  });
});

describe('StudentProgressDqs.getStepLessonProgress', () => {
  it('считает завершённые шаги своего урока', () => {
    expect(dqs(studentOf([done(A), done(C)])).getStepLessonProgress(A)).toEqual(
      { completed: 1, total: 2, percent: 50 },
    );
  });

  it('урок ищется по шагу, а не по заголовку (одноимённые уроки)', () => {
    const twins = [
      {
        projectId: P1,
        projectTitle: 'П1',
        lessons: [{ lessonId: L11, lessonTitle: 'Урок', stepIds: [A] }],
      },
      {
        projectId: P2,
        projectTitle: 'П2',
        lessons: [{ lessonId: L21, lessonTitle: 'Урок', stepIds: [B, C] }],
      },
    ];
    expect(dqs(studentOf([done(B)]), twins).getStepLessonProgress(C)).toEqual({
      completed: 1,
      total: 2,
      percent: 50,
    });
  });

  it('неизвестный шаг — нулевой прогресс', () => {
    expect(dqs(studentOf([])).getStepLessonProgress(UNKNOWN)).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });
});

describe('StudentProgressDqs.stepPosition', () => {
  it('индексы и заголовки (1-based) и размер урока; неизвестный шаг — null', () => {
    expect(dqs(studentOf([])).stepPosition(C)).toMatchObject({
      projectIndex: 1,
      projectTitle: 'П1',
      lessonIndex: 2,
      lessonTitle: 'У1.2',
    });
    expect(dqs(studentOf([])).stepPosition(UNKNOWN)).toBeNull();
  });
});

const NO_TIME = { runner: 0, fast: 0, normal: 0, deep: 0 };
const NO_AVG = { medianMinutes: null, dominant: null };

/** Статистика и медиана по шагам, с занятиями `sessions`. */
const timing = (steps: Step[], ...sessions: StudySession[]) => {
  const progress = dqs(timed(steps, ...sessions));
  return {
    stats: progress.computeStepTimeStats(),
    avg: progress.computeAvgTime(),
  };
};

describe('StudentProgressDqs.computeStepTimeStats', () => {
  it('нет шагов → все нули; незавершённые пропускаются', () => {
    expect(timing([], WHOLE).stats).toEqual(NO_TIME);
    expect(timing([open(A)], WHOLE).stats).toEqual(NO_TIME);
  });

  it('границы: <1 мин runner, 1–5 fast, 5–15 normal, ≥15 deep', () => {
    const stats = (minutes: number) => timing([done(A, minutes)], WHOLE).stats;
    expect(stats(0.5)).toMatchObject({ runner: 1 });
    expect(stats(1)).toMatchObject({ fast: 1 });
    expect(stats(5)).toMatchObject({ normal: 1 });
    expect(stats(15)).toMatchObject({ deep: 1 });
    expect(stats(20)).toMatchObject({ deep: 1 });
  });

  it('пачка: шаг нулевой длины внутри занятия — «🏃», а не вне статистики', () => {
    const { stats, avg } = timing([done(A, 0)], WHOLE);
    expect(stats).toEqual({ ...NO_TIME, runner: 1 });
    expect(avg.dominant).toMatchObject({ emoji: '🏃', name: 'Бегун' });
  });
});

describe('StudentProgressDqs: время шага по занятиям (Р-6)', () => {
  it('шаг без занятий не учитывается: не ноль, а вне статистики, медиана null', () => {
    const { stats, avg } = timing([done(A, 5)]);
    expect(stats).toEqual(NO_TIME);
    expect(avg).toEqual(NO_AVG);
  });
});

describe('StudentProgressDqs.computeAvgTime', () => {
  it('нет завершённых → null/null', () => {
    expect(timing([open(A)], WHOLE).avg).toEqual(NO_AVG);
  });

  it('один шаг за 2 минуты → медиана 2, доминанта Спринтер', () => {
    const { avg } = timing([done(A, 2)], WHOLE);
    expect(avg.medianMinutes).toBe(2);
    expect(avg.dominant).toMatchObject({ emoji: '⚡', name: 'Спринтер' });
  });

  it('медиана двух шагов (1 и 5 минут) — 3', () => {
    expect(timing([done(A, 1), done(B, 5)], WHOLE).avg.medianMinutes).toBe(3);
  });
});

describe('StudentProgressDqs.computeStudentCard', () => {
  it('прогресс модуля и текущего проекта, урок, время, занятия, lag из аргумента', () => {
    const timeout = closedSession(T + 2000 * MIN, T + 2010 * MIN, 'timeout');
    const card = dqs(
      timed([done(A, 3), open(B)], WHOLE, timeout),
    ).computeStudentCard({
      lagLevel: 'lagging',
      lagReason: 'pace',
      hoursSinceLastActivity: 2,
      hasActivity: true,
    });
    expect(card.moduleProgress).toEqual({
      completed: 1,
      total: 4,
      percent: 25,
    });
    expect(card.currentProject).toEqual({
      title: 'П1',
      progress: { completed: 0, total: 2, percent: 0 },
    });
    expect(card.currentLesson).toEqual({ title: 'У1.1' });
    expect(card.medianTimeMinutes).toBe(3);
    expect(card.timeCategories).toHaveLength(4);
    expect(card.sessions).toEqual({ count: 2, unclosedPercent: 50 });
    expect(card.lagLevel).toBe('lagging');
    expect(card.lagReason).toBe('pace');
    expect(card.hasActivity).toBe(true);
    expect(card.hoursSinceLastActivity).toBe(2);
  });

  it('без lag-аргумента: on_track и 0 часов', () => {
    const card = dqs(studentOf([])).computeStudentCard();
    expect(card.lagLevel).toBe('on_track');
    expect(card.hoursSinceLastActivity).toBe(0);
    expect(card.lagReason).toBeUndefined();
    expect(card.hasActivity).toBe(false);
  });

  it('текущего шага нет в снимке — без проекта и урока', () => {
    const card = dqs(
      studentOf([], { currentStepId: UNKNOWN }),
    ).computeStudentCard();
    expect(card.currentProject).toBeUndefined();
    expect(card.currentLesson).toBeUndefined();
    expect(card.medianTimeMinutes).toBeNull();
  });
});

describe('StudentProgressDqs: зачтённые синхронизацией шаги (ФР-6а)', () => {
  const credit = (stepId: string): Step => ({
    stepId,
    status: 'completed',
    issuedAt: T,
    completedAt: T,
    completionSource: 'content_sync',
  });

  it('помеченный шаг — не время: ни в категориях, ни в медиане; настоящий шаг считается', () => {
    const mixed = timing([credit(A), done(B, 5)], WHOLE);
    expect(mixed.stats).toEqual({ ...NO_TIME, normal: 1 });
    expect(mixed.avg.medianMinutes).toBe(5);

    const onlyCredit = timing([credit(A)], WHOLE);
    expect(onlyCredit.stats).toEqual(NO_TIME);
    expect(onlyCredit.avg).toEqual(NO_AVG);
  });

  it('computeProgress считает помеченный шаг завершённым', () => {
    expect(
      dqs(studentOf([credit(A), done(B), open(C)])).computeProgress(),
    ).toEqual({ completed: 2, total: 4, percent: 50 });
  });

  it('buildNavigationTree показывает помеченный шаг как completed', () => {
    const tree = dqs(studentOf([credit(A), open(B)])).buildNavigationTree();
    expect(tree.projects[0]?.lessons[0]?.steps).toEqual([
      { stepId: A, status: 'completed', index: 1 },
      { stepId: B, status: 'current', index: 2 },
    ]);
  });
});

describe('StudentProgressDqs.awaitsOutcome', () => {
  const ALL = [done(A), done(B), done(C), done(D)];
  const credit = (stepId: string): Step => ({
    stepId,
    status: 'completed',
    issuedAt: T,
    completedAt: T,
    completionSource: 'content_sync',
  });

  it('учится и все шаги снимка пройдены — ждёт итога', () => {
    expect(dqs(studentOf(ALL)).awaitsOutcome()).toBe(true);
  });

  it('шаг выдан, но не пройден — не ждёт', () => {
    expect(
      dqs(studentOf([done(A), done(B), done(C), open(D)])).awaitsOutcome(),
    ).toBe(false);
  });

  it('часть шагов снимка не выдана — не ждёт', () => {
    expect(dqs(studentOf([done(A), done(B)])).awaitsOutcome()).toBe(false);
  });

  it('пустой снимок — не ждёт, даже когда шаги студента пройдены', () => {
    expect(dqs(studentOf(ALL), []).awaitsOutcome()).toBe(false);
  });

  it('пройденный шаг вне снимка не засчитывается: A–C и чужой шаг — не ждёт', () => {
    expect(
      dqs(
        studentOf([done(A), done(B), done(C), done(UNKNOWN)]),
      ).awaitsOutcome(),
    ).toBe(false);
  });

  it.each(['advanced', 'not_advanced', 'unfinished'] as const)(
    'итог поставлен (%s) — не ждёт',
    (status) => {
      expect(dqs(studentOf(ALL, { status })).awaitsOutcome()).toBe(false);
    },
  );

  it('ушёл из потока — не ждёт', () => {
    expect(dqs(studentOf(ALL, { status: 'abandoned' })).awaitsOutcome()).toBe(
      false,
    );
  });

  it('последний шаг зачтён синхронизацией — ждёт итога: состояние, а не событие', () => {
    expect(
      dqs(studentOf([done(A), done(B), done(C), credit(D)])).awaitsOutcome(),
    ).toBe(true);
  });

  it('в снимок добавили шаг — снимается; после его прохождения возвращается', () => {
    const E = '12121212-1212-4121-8121-121212121212';
    const grown = [
      ...snapshot,
      {
        projectId: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        projectTitle: 'П3',
        lessons: [
          {
            lessonId: '13131313-1313-4131-8131-131313131313',
            lessonTitle: 'У3.1',
            stepIds: [E],
          },
        ],
      },
    ];

    expect(dqs(studentOf(ALL), grown).awaitsOutcome()).toBe(false);
    expect(dqs(studentOf([...ALL, done(E)]), grown).awaitsOutcome()).toBe(true);
  });
});

describe('StudentProgressDqs.buildStepHistory', () => {
  const credit = (stepId: string, issuedAt: number): Step => ({
    stepId,
    status: 'completed',
    issuedAt,
    completedAt: issuedAt,
    completionSource: 'content_sync',
  });

  it('нет шагов — пустая история', () => {
    expect(dqs(studentOf([])).buildStepHistory()).toEqual([]);
  });

  it('по возрастанию выдачи, а не в порядке записей', () => {
    const history = dqs(
      studentOf([
        done(B, 1, T + 60 * MIN),
        done(A),
        { ...open(C), issuedAt: T + 120 * MIN },
      ]),
    ).buildStepHistory();

    expect(history.map((entry) => entry.stepId)).toEqual([A, B, C]);
  });

  it('завершённый в занятии шаг: даты, время на шаг, не зачтён, позиция в программе', () => {
    const [entry] = dqs(timed([done(A, 5)], WHOLE)).buildStepHistory();

    expect(entry).toEqual({
      stepId: A,
      issuedAt: T,
      completedAt: T + 5 * MIN,
      studyMs: 5 * MIN,
      credited: false,
      position: {
        projectIndex: 1,
        projectTitle: 'П1',
        lessonIndex: 1,
        lessonTitle: 'У1.1',
        stepIndex: 1,
        totalSteps: 2,
      },
    });
  });

  it('studyMs — то же время, что у `studyTimeOf`: ночь и ожидание вне занятий не входят', () => {
    const student = timed([done(A, 600)], lesson(0, 5), lesson(595, 600));

    const [entry] = dqs(student).buildStepHistory();

    expect(entry?.studyMs).toBe(student.studyTimeOf(A));
    expect(entry?.studyMs).toBe(10 * MIN);
  });

  it('шаг без занятий — studyMs пусто, но даты есть', () => {
    const [entry] = dqs(studentOf([done(A, 5)])).buildStepHistory();

    expect(entry?.completedAt).toBe(T + 5 * MIN);
    expect(entry?.studyMs).toBeUndefined();
  });

  it('выданный, но не завершённый шаг — без completedAt и studyMs', () => {
    const [entry] = dqs(timed([open(A)], WHOLE)).buildStepHistory();

    expect(entry).toMatchObject({ stepId: A, issuedAt: T, credited: false });
    expect(entry?.completedAt).toBeUndefined();
    expect(entry?.studyMs).toBeUndefined();
  });

  it('зачтённый синхронизацией шаг — credited, время не считается', () => {
    const [entry] = dqs(timed([credit(A, T)], WHOLE)).buildStepHistory();

    expect(entry).toMatchObject({ stepId: A, credited: true, completedAt: T });
    expect(entry?.studyMs).toBeUndefined();
  });

  it('шага нет в снимке — позиции нет; запись в истории остаётся', () => {
    const [entry] = dqs(studentOf([done(UNKNOWN)])).buildStepHistory();

    expect(entry?.stepId).toBe(UNKNOWN);
    expect(entry?.position).toBeUndefined();
  });
});

// Сумма времени и дни в обучении — для сводки человека и экрана прогресса (Р-4, Р-9).

describe('StudentProgressDqs.studyTime — сумма времени на шагах', () => {
  it('сумма времени по шагам, у которых оно есть', () => {
    const student = timed([done(A, 3), done(B, 5)], WHOLE);

    expect(dqs(student).studyTime()).toBe(8 * MIN);
  });

  it('шаг без времени (завершён вне занятий) в сумму не входит', () => {
    const outside = done(B, 5, T + 2 * 24 * 60 * MIN);
    const student = timed([done(A, 3), outside], WHOLE);

    expect(dqs(student).studyTime()).toBe(3 * MIN);
  });

  it('шаг нулевой длины внутри занятия — 0, а не «нет данных»', () => {
    expect(dqs(timed([done(A, 0)], WHOLE)).studyTime()).toBe(0);
  });

  it('ни у одного шага нет времени — undefined: нет занятий, шаги выданы или зачтены синхронизацией', () => {
    const synced: Step = {
      stepId: B,
      status: 'completed',
      issuedAt: T,
      completedAt: T,
      completionSource: 'content_sync',
    };

    expect(dqs(studentOf([done(A, 5)])).studyTime()).toBeUndefined();
    expect(dqs(timed([open(A)], WHOLE)).studyTime()).toBeUndefined();
    expect(dqs(timed([synced], WHOLE)).studyTime()).toBeUndefined();
    expect(dqs(timed([], WHOLE)).studyTime()).toBeUndefined();
  });
});

describe('StudentProgressDqs.daysInStudy — дни в обучении по дням школы', () => {
  const school = new SchoolDay(LocalZone.of('Asia/Oral'));
  const DAY = 24 * 60 * MIN;
  /** 2026-06-01 10:00 UTC = 15:00 по Уральску. */
  const ENROLLED = Date.UTC(2026, 5, 1, 10);
  const daysOf = (
    status: StudentState['status'],
    at: number,
    extra: Partial<StudentState> = {},
  ) =>
    dqs(
      StudentAr.restore(stored(status, { enrolledAt: ENROLLED, ...extra })),
    ).daysInStudy(school, at);

  it('в день записи — 1-й день', () => {
    expect(daysOf('active', ENROLLED)).toBe(1);
    expect(daysOf('active', ENROLLED + 3 * 60 * MIN)).toBe(1);
  });

  it('через двое суток — 3-й день', () => {
    expect(daysOf('active', ENROLLED + 2 * DAY)).toBe(3);
  });

  it('зачислен до старта потока (enrolled) тоже считается от дня записи', () => {
    expect(daysOf('enrolled', ENROLLED + DAY)).toBe(2);
  });

  it('не меньше 1: «сейчас» раньше записи (расхождение часов) — 1', () => {
    expect(daysOf('active', ENROLLED - 5 * DAY)).toBe(1);
  });

  it('день школы, а не UTC: запись 23:30 по школе, «сейчас» 00:30 — уже 2-й день', () => {
    const late = Date.UTC(2026, 5, 1, 18, 30);

    expect(
      daysOf('active', Date.UTC(2026, 5, 1, 19, 30), { enrolledAt: late }),
    ).toBe(2);
  });

  it('у закрытой записи конец — endedAt, а не «сейчас»: ушедший', () => {
    const left = daysOf('abandoned', ENROLLED + 400 * DAY, {
      abandonDetails: { who: 'self', cause: 'voluntary' },
      updatedAt: ENROLLED + 2 * DAY,
    });

    expect(left).toBe(3);
  });

  it('у закрытой записи конец — endedAt, а не «сейчас»: завершил (completedAt, не updatedAt)', () => {
    const graduate = daysOf('advanced', ENROLLED + 400 * DAY, {
      completedAt: ENROLLED + 4 * DAY,
      updatedAt: ENROLLED + 9 * DAY,
    });

    expect(graduate).toBe(5);
  });

  it('у живой записи конец — «сейчас», updatedAt не участвует', () => {
    expect(
      daysOf('active', ENROLLED + 6 * DAY, { updatedAt: ENROLLED + DAY }),
    ).toBe(7);
  });

  it.each(['requested', 'declined'] as const)(
    '%s — не участник, дней нет',
    (status) => {
      expect(daysOf(status, ENROLLED + 2 * DAY)).toBeUndefined();
    },
  );
});

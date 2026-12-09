import { describe, expect, it } from 'bun:test';
import { LocalZone } from '@u7-scl/kernel';
import { testUuid } from 'dmg-core/testing';
import { SchoolDay } from './school-day';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import { StudentAr } from './student/student.ar';
import {
  closedSession,
  completed,
  DAY,
  MINUTE,
  STEP_1,
  STREAM,
  stored,
  T0,
} from './student/student.fixture';
import type { StudentState } from './student/student.state';
import { UserStudyDqs } from './user-study.dqs';

// Сводка человека «Учёба» (Р-2…Р-8): сборка строк потоков и итогов из записей
// человека и потоков. Здесь — сборка, а не правила частей: исход записи — Ar
// (`studyOutcome`, student.ar.test.ts), моменты и конец участия — Ar, дни и
// недели — `StudyCalendar`, прогресс и время — `StudentProgressDqs`.
// Зона школы — Asia/Oral (UTC+5); T0 — понедельник 2026-06-01, 15:00 по школе.

const SCHOOL_DAY = new SchoolDay(LocalZone.of('Asia/Oral'));
const WEEK = 7 * DAY;
/** «Сейчас» для сборки: через 100 дней — далеко после всех записей тестов. */
const AT = T0 + 100 * DAY;

const OTHER_STREAM = testUuid(2, '22222222');
const THIRD_STREAM = testUuid(3, '22222222');

/** Момент `week`-й недели от T0 (T0 — понедельник), `days` суток позже. */
const inWeek = (week: number, days = 0) => T0 + week * WEEK + days * DAY;

/** Шаги, завершённые в моменты `ats` (у каждого свой id: учебной работой считаются все). */
const workedAt = (...ats: number[]): StudentState['steps'] =>
  ats.map((at, i) => completed(testUuid(100 + i), at - MINUTE, at));

let counter = 0;
/** Запись человека с уникальным uuid; поток и поля — через `extra`. */
const record = (
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) => {
  counter += 1;
  return StudentAr.restore(
    stored(status, { uuid: testUuid(counter), ...extra }),
  );
};

const stream = () => StreamAr.restore(streamStored('active'));

/** Сборка «сейчас» = AT по зоне школы. */
const build = (
  records: readonly StudentAr[],
  streams: readonly StreamAr[] = [stream()],
  at = AT,
) => new UserStudyDqs(records).build(streams, SCHOOL_DAY, at);

describe('UserStudyDqs.streamIds — какие потоки загрузить', () => {
  it('различные потоки записей-участников; заявки и отклонённые не просят потока', () => {
    const ids = new UserStudyDqs([
      record('active'),
      record('advanced'),
      record('abandoned', { streamId: OTHER_STREAM }),
      record('requested', { streamId: THIRD_STREAM }),
      record('declined', { streamId: THIRD_STREAM }),
    ]).streamIds();

    expect([...ids].sort()).toEqual([STREAM, OTHER_STREAM].sort());
  });

  it('записей нет — потоков нет', () => {
    expect(new UserStudyDqs([]).streamIds()).toEqual([]);
  });
});

describe('UserStudyDqs.build — строки потоков', () => {
  it('заявки и отклонённые в ответ не входят; причина отказа не просачивается', () => {
    const member = record('active');
    const result = build([
      member,
      record('requested', { streamId: OTHER_STREAM }),
      record('declined', {
        streamId: THIRD_STREAM,
        declineReason: 'ПРИЧИНА-ОТКАЗА',
      }),
    ]);

    expect(result.streams.map((row) => row.studentId)).toEqual([member.uuid]);
    expect(JSON.stringify(result)).not.toContain('ПРИЧИНА-ОТКАЗА');
  });

  it('строка живой записи: запись, поток, название, дата, статус и шаги k из n по снимку потока', () => {
    const own = record('active', {
      steps: [completed(STEP_1, T0, T0 + MINUTE)],
    });

    expect(build([own]).streams).toStrictEqual([
      {
        studentId: own.uuid,
        streamId: STREAM,
        title: 'Поток JS-1',
        enrolledAt: T0,
        status: 'active',
        steps: { completed: 1, total: 2, percent: 50 },
      },
    ]);
  });

  it('исход как есть: «снят ментором» и «снят за бездействие» различимы по cause, who не отдаётся', () => {
    const byMentor = record('abandoned', {
      abandonDetails: { who: 'mentor', cause: 'by_mentor' },
    });
    const byInactivity = record('abandoned', {
      abandonDetails: { who: 'mentor', cause: 'inactivity' },
    });

    const rows = build([byMentor, byInactivity]).streams;
    const rowOf = (ar: StudentAr) =>
      rows.find((row) => row.studentId === ar.uuid);

    expect(rowOf(byMentor)).toMatchObject({
      status: 'abandoned',
      cause: 'by_mentor',
    });
    expect(rowOf(byInactivity)).toMatchObject({
      status: 'abandoned',
      cause: 'inactivity',
    });
    expect(JSON.stringify(rows)).not.toContain('"who"');
  });

  it('у записи без причины ухода (старая) и у завершённой поля cause нет', () => {
    const legacy = record('abandoned');
    const graduate = record('advanced', { completedAt: T0 + DAY });

    const rows = build([legacy, graduate]).streams;

    expect(rows).toHaveLength(2);
    for (const row of rows) expect('cause' in row).toBe(false);
  });

  it('конец участия: endedAt у закрытых записей, у живой поля нет', () => {
    const live = record('active');
    const graduate = record('advanced', {
      completedAt: T0 + 2 * DAY,
      updatedAt: T0 + 3 * DAY,
    });

    const rows = build([live, graduate]).streams;
    const liveRow = rows.find((row) => row.studentId === live.uuid);
    const graduateRow = rows.find((row) => row.studentId === graduate.uuid);

    expect(liveRow).toBeDefined();
    expect('endedAt' in (liveRow ?? {})).toBe(false);
    expect(graduateRow?.endedAt).toBe(T0 + 2 * DAY);
  });

  it('потока нет среди найденных — строка остаётся без названия, шагов и времени (даже если время у шагов есть)', () => {
    const orphan = record('abandoned', {
      streamId: OTHER_STREAM,
      steps: [completed(STEP_1, T0, T0 + 10 * MINUTE)],
      studySessions: [closedSession(T0 - MINUTE, T0 + 30 * MINUTE, 'self')],
    });

    const [row] = build([orphan], [stream()]).streams;

    expect(row).toMatchObject({
      studentId: orphan.uuid,
      streamId: OTHER_STREAM,
      enrolledAt: T0,
      status: 'abandoned',
    });
    expect('title' in (row ?? {})).toBe(false);
    expect('steps' in (row ?? {})).toBe(false);
    expect('studyMs' in (row ?? {})).toBe(false);
  });

  it('порядок как у OwnStudentDqs.ordered(): живая первой, затем свежие сверху', () => {
    const old = record('abandoned', { enrolledAt: T0 });
    const fresh = record('advanced', { enrolledAt: T0 + 2 * DAY });
    const live = record('active', { enrolledAt: T0 + DAY });

    const ids = build([old, fresh, live]).streams.map((row) => row.studentId);

    expect(ids).toEqual([live.uuid, fresh.uuid, old.uuid]);
  });

  it('время на шагах: studyMs — сумма по шагам со временем', () => {
    const timed = record('active', {
      steps: [
        completed(STEP_1, T0, T0 + 10 * MINUTE),
        completed(testUuid(7), T0, T0 + 5 * MINUTE),
      ],
      studySessions: [closedSession(T0 - MINUTE, T0 + 30 * MINUTE, 'self')],
    });

    expect(build([timed]).streams[0]?.studyMs).toBe(15 * MINUTE);
  });

  it('нет шагов со временем — поля studyMs нет', () => {
    const noTime = record('active', {
      steps: [completed(STEP_1, T0, T0 + 10 * MINUTE)],
    });

    expect('studyMs' in (build([noTime]).streams[0] ?? {})).toBe(false);
  });
});

describe('UserStudyDqs.build — итоги summary', () => {
  it('нет участий — ответ без summary; заявки и отклонённые участием не считаются', () => {
    expect(build([])).toStrictEqual({ streams: [] });
    expect(build([record('requested'), record('declined')])).toStrictEqual({
      streams: [],
    });
  });

  it('since — самое раннее зачисление среди участий; ранняя заявка не в счёт', () => {
    const result = build([
      record('active', { enrolledAt: T0 + 5 * DAY }),
      record('abandoned', { enrolledAt: T0 + 2 * DAY }),
      record('requested', { enrolledAt: T0 - 10 * DAY }),
    ]);

    expect(result.summary?.since).toBe(T0 + 2 * DAY);
  });

  it('нет моментов учёбы — summary только с since, без lastStudyAt, studyDays и rhythm', () => {
    const result = build([
      record('active', {
        steps: [
          { ...completed(STEP_1, T0, T0), completionSource: 'content_sync' },
        ],
      }),
    ]);

    expect(result.summary).toStrictEqual({ since: T0 });
  });

  it('lastStudyAt — последний момент по всем записям; studyDays — различные дни школы между записями', () => {
    // Записи 1 и 2: оба занимались во вторник (2 июня); у записи 2 ещё четверг.
    const tuesday = inWeek(0, 1);
    const thursday = inWeek(0, 3);
    const result = build([
      record('active', { steps: workedAt(tuesday, tuesday + 60 * MINUTE) }),
      record('advanced', {
        completedAt: thursday,
        steps: workedAt(tuesday + 120 * MINUTE, thursday),
      }),
    ]);

    expect(result.summary?.lastStudyAt).toBe(thursday);
    expect(result.summary?.studyDays).toBe(2);
  });

  it('день школы, а не UTC: 23:30 и 00:30 по школе — два дня учёбы', () => {
    const result = build([
      record('active', {
        steps: workedAt(
          Date.UTC(2026, 5, 1, 18, 30),
          Date.UTC(2026, 5, 1, 19, 30),
        ),
      }),
    ]);

    expect(result.summary?.studyDays).toBe(2);
  });
});

describe('UserStudyDqs.build — ритм (от 4 недель периода)', () => {
  const rhythmOf = (...records: StudentAr[]) => build(records).summary?.rhythm;

  it('период 3 недели — ритма нет', () => {
    const three = record('abandoned', {
      steps: workedAt(inWeek(0), inWeek(2)),
      updatedAt: inWeek(2, 1),
    });

    expect(rhythmOf(three)).toBeUndefined();
    expect('rhythm' in (build([three]).summary ?? {})).toBe(false);
  });

  it('период 4 недели — ритм есть: период, активные недели, длиннейшая серия', () => {
    const four = record('abandoned', {
      steps: workedAt(inWeek(0), inWeek(3)),
      updatedAt: inWeek(3, 1),
    });

    expect(rhythmOf(four)).toStrictEqual({
      periodWeeks: 4,
      activeWeeks: 2,
      longestStreak: 1,
    });
  });

  it('пауза между потоками в период не входит и не рвёт «активные»: 2+2 недели → период 4, а не 8', () => {
    const first = record('abandoned', {
      steps: workedAt(inWeek(0), inWeek(1)),
      updatedAt: inWeek(1, 1),
    });
    const second = record('abandoned', {
      steps: workedAt(inWeek(6), inWeek(7)),
      updatedAt: inWeek(7, 1),
    });

    expect(rhythmOf(first, second)).toStrictEqual({
      periodWeeks: 4,
      activeWeeks: 4,
      longestStreak: 2,
    });
  });

  it('активные недели входят в период, даже если запись «закончилась» раньше последнего занятия', () => {
    const early = record('abandoned', {
      steps: workedAt(inWeek(0), inWeek(3)),
      updatedAt: inWeek(0),
    });

    expect(rhythmOf(early)).toStrictEqual({
      periodWeeks: 4,
      activeWeeks: 2,
      longestStreak: 1,
    });
  });

  it('живая запись тянется до «сейчас»: занятие в 0-й неделе, сейчас — 3-я неделя → период 4', () => {
    const live = record('active', { steps: workedAt(inWeek(0)) });

    expect(
      build([live], [stream()], inWeek(3, 1)).summary?.rhythm,
    ).toStrictEqual({ periodWeeks: 4, activeWeeks: 1, longestStreak: 1 });
  });

  it('запись без занятий отрезка не даёт: её длинная «жизнь» период не растягивает', () => {
    const worked = record('abandoned', {
      steps: workedAt(inWeek(0), inWeek(3)),
      updatedAt: inWeek(3, 1),
    });
    const idle = record('abandoned', { updatedAt: inWeek(10) });

    expect(rhythmOf(worked, idle)?.periodWeeks).toBe(4);
  });
});

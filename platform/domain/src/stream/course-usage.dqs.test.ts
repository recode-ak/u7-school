import { describe, expect, it } from 'bun:test';
import { testUuid } from 'dmg-core/testing';
import { CourseUsageDqs } from './course-usage.dqs';
import { StreamAr } from './stream/stream.ar';
import { stored } from './stream/stream.fixture';
import type { StreamState } from './stream/stream.state';

// «Использование курса» для авторства: потоки курса = потоки модулей из
// `moduleIds` (прямое совпадение, DISC-OS-37), проведённые = стартовавшие
// (`StreamAr.isConducted` — его проверяет stream.ar.test.ts). Шаги модулей
// приходят готовыми числами (`stepsByModule`): читает их UC.

const [M1, M2, M3] = [1, 2, 3].map((n) => testUuid(n, '33333333')) as [
  string,
  string,
  string,
];
const school = (n: number) => testUuid(n, '44444444');
const mentor = (n: number) => testUuid(n, '55555555');

let counter = 0;
const stream = (
  status: StreamState['status'],
  moduleId: string,
  extra: Partial<StreamState> = {},
) => {
  counter += 1;
  return StreamAr.restore(
    stored(status, {
      uuid: testUuid(counter, '22222222'),
      moduleId,
      schoolId: school(1),
      mentorId: mentor(1),
      ...extra,
    }),
  );
};

const STEPS = { [M1]: 10, [M2]: 4, [M3]: 7 };
const usage = (
  streams: readonly StreamAr[],
  moduleIds: string[],
  stepsByModule: Record<string, number> = STEPS,
) => new CourseUsageDqs(streams).usage(moduleIds, stepsByModule);

describe('CourseUsageDqs.usage — потоки курса', () => {
  it('считаются потоки только модулей из moduleIds; поток вне курса — нет', () => {
    const result = usage(
      [stream('active', M1), stream('active', M2), stream('active', M3)],
      [M1, M2],
    );

    expect(result.streams).toBe(2);
  });

  it('набор не считается; active, completed и archived — считаются', () => {
    const result = usage(
      [
        stream('enrollment', M1),
        stream('active', M1),
        stream('completed', M1),
        stream('archived', M1),
      ],
      [M1],
    );

    expect(result.streams).toBe(3);
  });

  it('модуль в двух курсах: его потоки считаются в каждом из курсов', () => {
    const streams = [stream('active', M1), stream('completed', M2)];

    expect(usage(streams, [M1, M2]).streams).toBe(2);
    expect(usage(streams, [M1, M3]).streams).toBe(1);
  });
});

describe('CourseUsageDqs.usage — школы и менторы', () => {
  it('различные школы и менторы проведённых потоков; повтор считается раз', () => {
    const result = usage(
      [
        stream('active', M1, { schoolId: school(1), mentorId: mentor(1) }),
        stream('completed', M1, { schoolId: school(1), mentorId: mentor(2) }),
        stream('archived', M2, { schoolId: school(2), mentorId: mentor(2) }),
      ],
      [M1, M2],
    );

    expect(result).toMatchObject({ streams: 3, schools: 2, mentors: 2 });
  });

  it('школа и ментор потока в наборе, вне курса и без старта не считаются', () => {
    const result = usage(
      [
        stream('active', M1, { schoolId: school(1), mentorId: mentor(1) }),
        stream('enrollment', M1, { schoolId: school(2), mentorId: mentor(2) }),
        stream('active', M3, { schoolId: school(3), mentorId: mentor(3) }),
      ],
      [M1],
    );

    expect(result).toMatchObject({ streams: 1, schools: 1, mentors: 1 });
  });
});

describe('CourseUsageDqs.usage — шаги и пустые случаи', () => {
  it('steps — сумма шагов модулей курса, независимо от потоков', () => {
    expect(usage([], [M1, M2]).steps).toBe(14);
  });

  it('модуль без записи в stepsByModule даёт 0 шагов', () => {
    expect(usage([], [M1, M2], { [M1]: 10 }).steps).toBe(10);
  });

  it('пустой курс — все нули', () => {
    expect(usage([stream('active', M1)], [])).toEqual({
      steps: 0,
      streams: 0,
      schools: 0,
      mentors: 0,
    });
  });
});

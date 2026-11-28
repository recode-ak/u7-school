import { describe, expect, it } from 'bun:test';
import { OutsiderWatchDcs } from './outsider-watch.dcs';
import { StreamAr } from './stream/stream.ar';
import { MENTOR, OTHER_MENTOR, stored } from './stream/stream.fixture';
import type { StreamState } from './stream/stream.state';
import { StudentAr } from './student/student.ar';
import { stored as studentStored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// Предупреждение о постороннем в группе студентов: студент школы — есть живая
// запись студента, событие — по одному на ментора потоков, где идёт набор или
// учёба. Порядок — первое вхождение в `streams`; поток решает DCS и меняет его.

const S = (n: number) =>
  `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, '0')}`;
const OUTSIDER = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';
const AT = Date.UTC(2026, 5, 2, 10);

const streamOf = (
  n: number,
  status: StreamState['status'],
  mentorId = MENTOR,
) => StreamAr.restore(stored(status, { uuid: S(n), mentorId }));

const recordOf = (status: StudentState['status']) =>
  StudentAr.restore(studentStored(status));

/** Адресаты — их uuid; событие и рост версии видно на самом потоке. */
const notified = (
  streams: readonly StreamAr[],
  records: readonly StudentAr[],
  userId: string | undefined = OUTSIDER,
) => {
  const result = new OutsiderWatchDcs(streams, records).noteOutsiders(
    userId,
    AT,
  );
  if (!result.ok) throw new Error('DCS не отказывает');
  return result.value.map((stream) => stream.view().uuid);
};

describe('OutsiderWatchDcs', () => {
  it.each(['enrolled', 'active'] as const)(
    'живая запись (%s) — студент школы: тишина, поток не меняется',
    (status) => {
      const stream = streamOf(1, 'active');

      expect(notified([stream], [recordOf(status)])).toEqual([]);
      expect(stream.view().version).toBe(0);
    },
  );

  it.each(['abandoned', 'advanced', 'not_advanced'] as const)(
    'запись %s — не студент: поток в адресатах',
    (status) => {
      expect(notified([streamOf(1, 'active')], [recordOf(status)])).toEqual([
        S(1),
      ]);
    },
  );

  it('записей нет — посторонний: событие потока с userId, версия растёт', () => {
    const stream = streamOf(1, 'active');

    expect(notified([stream], [])).toEqual([S(1)]);
    expect(stream.view().version).toBe(1);
    expect(stream.view().updatedAt).toBe(AT);
  });

  it('без userId — незнакомый: поток в адресатах', () => {
    expect(notified([streamOf(1, 'active')], [], undefined)).toEqual([S(1)]);
  });

  it('два потока одного ментора — один адресат (первый по порядку)', () => {
    const second = streamOf(2, 'active');

    expect(
      notified(
        [
          streamOf(1, 'enrollment'),
          second,
          streamOf(3, 'active', OTHER_MENTOR),
        ],
        [],
      ),
    ).toEqual([S(1), S(3)]);
    expect(second.view().version).toBe(0);
  });

  it('два ментора — два адресата в порядке потоков', () => {
    expect(
      notified(
        [
          streamOf(1, 'active', OTHER_MENTOR),
          streamOf(2, 'active'),
          streamOf(3, 'active'),
        ],
        [],
      ),
    ).toEqual([S(1), S(2)]);
  });

  it.each(['completed', 'archived'] as const)(
    'поток %s не считается: адресатов нет',
    (status) => {
      expect(notified([streamOf(1, status)], [])).toEqual([]);
    },
  );

  it('потоков нет — адресатов нет', () => {
    expect(notified([], [])).toEqual([]);
  });
});

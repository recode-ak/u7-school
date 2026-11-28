import { describe, expect, it } from 'bun:test';
import { OutsiderWatchDqs } from './outsider-watch.dqs';
import { StreamAr } from './stream/stream.ar';
import { MENTOR, OTHER_MENTOR, stored } from './stream/stream.fixture';
import type { StreamState } from './stream/stream.state';
import { StudentAr } from './student/student.ar';
import { stored as studentStored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// Предупреждение о постороннем в группе студентов (О-1): «студент школы» —
// есть живая запись студента (П-2), событие — по одному на ментора потоков,
// где идёт набор или учёба. Порядок — первое вхождение в `streams`.

const S = (n: number) =>
  `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, '0')}`;

const streamOf = (
  n: number,
  status: StreamState['status'],
  mentorId = MENTOR,
) => StreamAr.restore(stored(status, { uuid: S(n), mentorId }));

const recordOf = (status: StudentState['status']) =>
  StudentAr.restore(studentStored(status));

const uuids = (streams: readonly StreamAr[]) =>
  streams.map((stream) => stream.view().uuid);

describe('OutsiderWatchDqs', () => {
  it.each(['enrolled', 'active'] as const)(
    'живая запись (%s) — студент школы: тишина',
    (status) => {
      const dqs = new OutsiderWatchDqs(
        [streamOf(1, 'active')],
        [recordOf(status)],
      );

      expect(uuids(dqs.outsiderStreams())).toEqual([]);
    },
  );

  it.each(['abandoned', 'advanced', 'not_advanced'] as const)(
    'запись %s — не студент: поток в адресатах',
    (status) => {
      const dqs = new OutsiderWatchDqs(
        [streamOf(1, 'active')],
        [recordOf(status)],
      );

      expect(uuids(dqs.outsiderStreams())).toEqual([S(1)]);
    },
  );

  it('записей нет — посторонний: поток в адресатах', () => {
    const dqs = new OutsiderWatchDqs([streamOf(1, 'active')], []);

    expect(uuids(dqs.outsiderStreams())).toEqual([S(1)]);
  });

  it('два потока одного ментора — один адресат (первый по порядку)', () => {
    const dqs = new OutsiderWatchDqs(
      [
        streamOf(1, 'enrollment'),
        streamOf(2, 'active'),
        streamOf(3, 'active', OTHER_MENTOR),
      ],
      [],
    );

    expect(uuids(dqs.outsiderStreams())).toEqual([S(1), S(3)]);
  });

  it('два ментора — два адресата в порядке потоков', () => {
    const dqs = new OutsiderWatchDqs(
      [
        streamOf(1, 'active', OTHER_MENTOR),
        streamOf(2, 'active'),
        streamOf(3, 'active'),
      ],
      [],
    );

    expect(uuids(dqs.outsiderStreams())).toEqual([S(1), S(2)]);
  });

  it.each(['completed', 'archived'] as const)(
    'поток %s не считается: адресатов нет',
    (status) => {
      const dqs = new OutsiderWatchDqs([streamOf(1, status)], []);

      expect(uuids(dqs.outsiderStreams())).toEqual([]);
    },
  );

  it('потоков нет — адресатов нет', () => {
    expect(uuids(new OutsiderWatchDqs([], []).outsiderStreams())).toEqual([]);
  });
});

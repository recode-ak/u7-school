import { describe, expect, it } from 'bun:test';
import { OwnStudentDqs } from './own-student.dqs';
import { StudentAr } from './student/student.ar';
import { DAY, STREAM, stored, T0 } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// Своя запись в потоке: записи пользователя уже отобраны вызывающим
// (`findByUser`), DQS выбирает среди них запись потока — самую новую по
// `enrolledAt`. Её же берут команда выбора «что дальше» и запрос чтения.

const OTHER_STREAM = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const UUIDS = [
  'a1111111-1111-4111-8111-111111111111',
  'a2222222-2222-4222-8222-222222222222',
  'a3333333-3333-4333-8333-333333333333',
];

/** Запись с отдельным uuid, потоком и моментом зачисления. */
const record = (
  index: number,
  extra: { streamId?: string; enrolledAt?: number } = {},
  status: StudentState['status'] = 'advanced',
) =>
  StudentAr.restore(
    stored(status, {
      uuid: UUIDS[index] as string,
      streamId: extra.streamId ?? STREAM,
      enrolledAt: extra.enrolledAt ?? T0,
    }),
  );

describe('OwnStudentDqs.inStream', () => {
  it('записей нет — undefined', () => {
    expect(new OwnStudentDqs([]).inStream(STREAM)).toBeUndefined();
  });

  it('единственная запись потока — она сама', () => {
    const only = record(0);

    expect(new OwnStudentDqs([only]).inStream(STREAM)).toBe(only);
  });

  it('записи другого потока не берёт — undefined', () => {
    const elsewhere = record(0, { streamId: OTHER_STREAM });

    expect(new OwnStudentDqs([elsewhere]).inStream(STREAM)).toBeUndefined();
  });

  it('среди записей разных потоков выбирает запись нужного', () => {
    const elsewhere = record(0, {
      streamId: OTHER_STREAM,
      enrolledAt: T0 + DAY,
    });
    const here = record(1);

    expect(new OwnStudentDqs([elsewhere, here]).inStream(STREAM)).toBe(here);
  });

  it('несколько записей потока — самая новая по enrolledAt, порядок во входе не важен', () => {
    const older = record(0, { enrolledAt: T0 }, 'abandoned');
    const newest = record(1, { enrolledAt: T0 + 2 * DAY });
    const middle = record(2, { enrolledAt: T0 + DAY });

    expect(new OwnStudentDqs([older, newest, middle]).inStream(STREAM)).toBe(
      newest,
    );
    expect(new OwnStudentDqs([middle, older, newest]).inStream(STREAM)).toBe(
      newest,
    );
  });

  it('статус не важен: свежая выбывшая запись важнее старой завершённой', () => {
    const graduate = record(0, { enrolledAt: T0 }, 'advanced');
    const left = record(1, { enrolledAt: T0 + DAY }, 'abandoned');

    expect(new OwnStudentDqs([graduate, left]).inStream(STREAM)).toBe(left);
  });
});
